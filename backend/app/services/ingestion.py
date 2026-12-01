"""Data ingestion pipeline."""
from typing import List, Dict, Any
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from ..models import Incident, IncidentSource, SourceConfiguration, SourceSyncLog
from ..adapters.base import BaseSourceAdapter, RSSSourceAdapter, APIAdapter, GovernmentAdvisoryAdapter, WeatherAdapter, ManualReportAdapter
from ..config import get_settings

settings = get_settings()


def utcnow():
    return datetime.now(timezone.utc)


def get_adapter(source: SourceConfiguration) -> BaseSourceAdapter:
    """Get the appropriate adapter for a source."""
    config = {
        "name": source.name,
        "source_type": source.source_type.value,
        "url": source.url,
        **(source.config or {}),
    }

    adapter_map = {
        "rss": RSSSourceAdapter,
        "api": APIAdapter,
        "government_advisory": GovernmentAdvisoryAdapter,
        "weather": WeatherAdapter,
        "manual": ManualReportAdapter,
        "community": ManualReportAdapter,
        "simulated": ManualReportAdapter,
    }

    adapter_class = adapter_map.get(source.source_type.value, ManualReportAdapter)
    return adapter_class(config)


def ingest_source(db: Session, source: SourceConfiguration) -> Dict[str, Any]:
    """Ingest data from a single source."""
    sync_log = SourceSyncLog(
        source_id=source.id,
        started_at=utcnow(),
        status="running",
    )
    db.add(sync_log)
    db.commit()

    try:
        adapter = get_adapter(source)
        raw_items = adapter.fetch()

        ingested = 0
        for raw_item in raw_items:
            try:
                normalized = adapter.normalize(raw_item)
                if not adapter.validate(normalized):
                    continue
                normalized = adapter.classify(normalized)

                # Deduplication check
                if _is_duplicate(db, normalized):
                    continue

                # Create incident
                incident = Incident(
                    title=normalized.get("title", "Untitled"),
                    description=normalized.get("description"),
                    category=normalized.get("category", "public_safety"),
                    severity=normalized.get("severity", "moderate"),
                    verification_status=normalized.get("verification_status", "unverified"),
                    status=normalized.get("status", "active"),
                    lat=normalized.get("lat"),
                    lng=normalized.get("lng"),
                    approximate_location=normalized.get("location"),
                    reported_at=utcnow(),
                    is_simulated=source.is_simulated,
                    source_name=normalized.get("source_name", source.name),
                    source_url=normalized.get("url"),
                    tags=[],
                )
                db.add(incident)
                db.flush()

                # Create source link
                src = IncidentSource(
                    incident_id=incident.id,
                    source_name=normalized.get("source_name", source.name),
                    source_url=normalized.get("url"),
                    source_type=source.source_type,
                    published_at=utcnow(),
                    raw_content=str(raw_item)[:1000],
                )
                db.add(src)
                ingested += 1

            except Exception as e:
                print(f"Error processing item from {source.name}: {e}")
                continue

        # Update source status
        source.last_sync_at = utcnow()
        source.last_error = None
        source.reports_ingested += ingested
        source.data_status = "real" if not source.is_simulated else "simulated"

        sync_log.completed_at = utcnow()
        sync_log.status = "success"
        sync_log.items_fetched = len(raw_items)
        sync_log.items_ingested = ingested
        db.commit()

        return {"status": "success", "fetched": len(raw_items), "ingested": ingested}

    except Exception as e:
        source.last_error = str(e)
        source.data_status = "error"
        sync_log.completed_at = utcnow()
        sync_log.status = "error"
        sync_log.error_message = str(e)
        db.commit()
        return {"status": "error", "error": str(e)}


def _is_duplicate(db: Session, item: Dict[str, Any]) -> bool:
    """Check if an item is a duplicate of an existing incident."""
    title = item.get("title", "")
    if not title:
        return False

    # Check for similar titles in last 24h
    from datetime import timedelta
    since = utcnow() - timedelta(hours=24)
    existing = db.query(Incident).filter(
        Incident.title.ilike(f"%{title[:50]}%"),
        Incident.reported_at >= since,
    ).first()
    return existing is not None


def ingest_all_sources(db: Session) -> Dict[str, Any]:
    """Ingest from all enabled sources."""
    sources = db.query(SourceConfiguration).filter(SourceConfiguration.is_enabled == True).all()
    results = {}
    for source in sources:
        if source.is_simulated:
            # Skip simulated sources in real ingestion
            continue
        results[source.name] = ingest_source(db, source)
    return results
