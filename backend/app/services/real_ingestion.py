"""Real data ingestion service - fetches from RSS feeds and APIs."""
import feedparser
import re
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from ..models import Incident, IncidentSource, CyberAdvisory, SourceConfiguration, SourceSyncLog
from ..adapters.base import BaseSourceAdapter


def utcnow():
    return datetime.now(timezone.utc)


def parse_feedparser_date(entry) -> Optional[datetime]:
    """Extract datetime from feedparser entry."""
    if hasattr(entry, 'published_parsed') and entry.published_parsed:
        try:
            return datetime(*entry.published_parsed[:6], tzinfo=timezone.utc)
        except Exception:
            pass
    if hasattr(entry, 'updated_parsed') and entry.updated_parsed:
        try:
            return datetime(*entry.updated_parsed[:6], tzinfo=timezone.utc)
        except Exception:
            pass
    return None


def extract_location_from_text(text: str) -> Optional[tuple]:
    """Try to extract location hints from text. Returns (lat, lng, location_name) or None."""
    # Kanpur coordinates for reference
    kanpur_hints = [
        ('kanpur', 26.4499, 80.3319, 'Kanpur'),
        ('uttar pradesh', 26.8467, 80.9462, 'Uttar Pradesh'),
        ('lucknow', 26.8467, 80.9462, 'Lucknow'),
        ('delhi', 28.6139, 77.2090, 'Delhi'),
        ('mumbai', 19.0760, 72.8777, 'Mumbai'),
        ('chennai', 13.0827, 80.2707, 'Chennai'),
        ('kolkata', 22.5726, 88.3639, 'Kolkata'),
        ('bangalore', 12.9716, 77.5946, 'Bangalore'),
        ('hyderabad', 17.3850, 78.4867, 'Hyderabad'),
        ('pune', 18.5204, 73.8567, 'Pune'),
        ('jaipur', 26.9124, 75.7873, 'Jaipur'),
        ('ahmedabad', 23.0225, 72.5714, 'Ahmedabad'),
    ]
    text_lower = text.lower()
    for hint, lat, lng, name in kanpur_hints:
        if hint in text_lower:
            return (lat, lng, name)
    return None


def classify_incident_text(title: str, description: str) -> Dict[str, str]:
    """Classify incident category and severity from text."""
    text = f"{title} {description}".lower()

    # Category classification
    category = 'public_safety'
    if any(w in text for w in ['fire', 'blaze', 'burning', 'inferno']):
        category = 'fire'
    elif any(w in text for w in ['accident', 'crash', 'collision', 'hit-and-run', 'hit and run']):
        category = 'road_accident'
    elif any(w in text for w in ['flood', 'waterlogging', 'flash flood', 'heavy rain']):
        category = 'flooding'
    elif any(w in text for w in ['power outage', 'electricity', 'blackout', 'power cut']):
        category = 'infrastructure_hazard'
    elif any(w in text for w in ['storm', 'cyclone', 'heat wave', 'cold wave', 'weather']):
        category = 'weather_hazard'
    elif any(w in text for w in ['protest', 'strike', 'dharna', 'rally', 'demonstration']):
        category = 'public_disruption'
    elif any(w in text for w in ['murder', 'rape', 'assault', 'kidnapping', 'terror', 'bomb']):
        category = 'public_safety'
    elif any(w in text for w in ['bridge collapse', 'building collapse', 'gas leak', 'pipeline']):
        category = 'infrastructure_hazard'

    # Severity classification
    severity = 'moderate'
    if any(w in text for w in ['dead', 'killed', 'fatal', 'critical', 'emergency', 'urgent', 'massacre']):
        severity = 'critical'
    elif any(w in text for w in ['injured', 'severe', 'major', 'serious', 'hospitalized']):
        severity = 'high'
    elif any(w in text for w in ['minor', 'small', 'low', 'slight']):
        severity = 'low'

    return {'category': category, 'severity': severity}


def classify_cyber_text(title: str, description: str) -> Dict[str, str]:
    """Classify cyber advisory category and risk from text."""
    text = f"{title} {description}".lower()

    category = 'cyber_news'
    if any(w in text for w in ['phishing', 'phish']):
        category = 'phishing'
    elif any(w in text for w in ['ransomware', 'ransom']):
        category = 'ransomware'
    elif any(w in text for w in ['malware', 'trojan', 'virus', 'worm', 'spyware']):
        category = 'malware'
    elif any(w in text for w in ['breach', 'data leak', 'data breach', 'exposed']):
        category = 'data_breach'
    elif any(w in text for w in ['vulnerability', 'cve-', 'patch', 'zero-day', '0day']):
        category = 'vulnerability'
    elif any(w in text for w in ['scam', 'fraud', 'upi', 'investment']):
        category = 'investment_fraud'
    elif any(w in text for w in ['job', 'recruitment', 'hiring scam']):
        category = 'fake_job'
    elif any(w in text for w in ['advisory', 'warning', 'alert', 'cisa', 'cert']):
        category = 'security_advisory'

    risk_level = 'medium'
    if any(w in text for w in ['critical', 'zero-day', 'actively exploited', 'massive', 'millions']):
        risk_level = 'critical'
    elif any(w in text for w in ['high', 'severe', 'widespread', 'ransomware', 'breach']):
        risk_level = 'high'
    elif any(w in text for w in ['low', 'minor', 'informational']):
        risk_level = 'low'

    return {'category': category, 'risk_level': risk_level}


def is_duplicate(db: Session, title: str, source_url: str) -> bool:
    """Check if an item is a duplicate."""
    # Check by URL first
    if source_url:
        existing = db.query(Incident).filter(Incident.source_url == source_url).first()
        if existing:
            return True

    # Check by title similarity (first 80 chars)
    title_prefix = title[:80]
    since = utcnow() - timedelta(hours=48)
    existing = db.query(Incident).filter(
        Incident.title.ilike(f"%{title_prefix}%"),
        Incident.reported_at >= since,
    ).first()
    return existing is not None


def is_duplicate_cyber(db: Session, title: str, source_url: str) -> bool:
    """Check if a cyber advisory is a duplicate."""
    if source_url:
        existing = db.query(CyberAdvisory).filter(CyberAdvisory.source_url == source_url).first()
        if existing:
            return True

    title_prefix = title[:80]
    since = utcnow() - timedelta(days=7)
    existing = db.query(CyberAdvisory).filter(
        CyberAdvisory.title.ilike(f"%{title_prefix}%"),
        CyberAdvisory.publication_date >= since,
    ).first()
    return existing is not None


def ingest_rss_source(db: Session, source: SourceConfiguration) -> Dict[str, Any]:
    """Ingest data from an RSS source."""
    sync_log = SourceSyncLog(
        source_id=source.id,
        started_at=utcnow(),
        status="running",
    )
    db.add(sync_log)
    db.commit()

    try:
        feed = feedparser.parse(source.url)
        if not feed.entries:
            sync_log.completed_at = utcnow()
            sync_log.status = "success"
            sync_log.items_fetched = 0
            sync_log.items_ingested = 0
            db.commit()
            return {"status": "success", "fetched": 0, "ingested": 0}

        config = source.config or {}
        category_filter = config.get("category_filter", "incident")
        ingested = 0

        for entry in feed.entries[:30]:  # Limit to 30 items per feed
            try:
                title = entry.get("title", "").strip()
                description = entry.get("summary", entry.get("description", ""))
                # Clean HTML from description
                description = re.sub(r'<[^>]+>', '', description).strip()[:500]
                url = entry.get("link", "")
                published = parse_feedparser_date(entry)

                if not title:
                    continue

                # Determine if this is cyber or incident content
                is_cyber = category_filter == "cyber" or any(
                    w in title.lower() for w in ['cyber', 'hacker', 'malware', 'ransomware', 'phishing', 'breach', 'vulnerability', 'exploit']
                )

                if is_cyber:
                    # Ingest as cyber advisory
                    if is_duplicate_cyber(db, title, url):
                        continue

                    classification = classify_cyber_text(title, description)
                    advisory = CyberAdvisory(
                        title=title[:500],
                        category=classification['category'],
                        risk_level=classification['risk_level'],
                        publication_date=published or utcnow(),
                        source_name=source.name,
                        source_url=url,
                        description=description,
                        ai_summary=f"Cybersecurity advisory from {source.name}. {description[:200]}..." if description else None,
                        geographic_relevance=config.get("region_filter", "Global"),
                        affected_sector="General",
                        recommended_actions=[
                            "Review the original advisory for detailed recommendations",
                            "Keep software and systems updated",
                            "Enable security best practices",
                        ],
                        verification_status="unverified",
                        is_simulated=False,
                    )
                    db.add(advisory)
                    ingested += 1
                else:
                    # Ingest as incident
                    if is_duplicate(db, title, url):
                        continue

                    classification = classify_incident_text(title, description)
                    location_info = extract_location_from_text(f"{title} {description}")
                    loc_lat = location_info[1] if location_info else None
                    loc_lng = location_info[2] if location_info else None
                    loc_name = location_info[3] if location_info else None

                    incident = Incident(
                        title=title[:500],
                        description=description,
                        category=classification['category'],
                        severity=classification['severity'],
                        verification_status="unverified",
                        status="active",
                        lat=loc_lat,
                        lng=loc_lng,
                        approximate_location=loc_name,
                        reported_at=published or utcnow(),
                        is_simulated=False,
                        source_name=source.name,
                        source_url=url,
                        ai_summary=None,
                        tags=[source.source_type.value, "rss", "real-data"],
                    )
                    db.add(incident)
                    db.flush()

                    # Link source
                    src = IncidentSource(
                        incident_id=incident.id,
                        source_name=source.name,
                        source_url=url,
                        source_type=source.source_type,
                        published_at=published or utcnow(),
                        raw_content=description[:500],
                    )
                    db.add(src)
                    ingested += 1

            except Exception as e:
                print(f"Error processing RSS entry from {source.name}: {e}")
                continue

        # Update source status
        source.last_sync_at = utcnow()
        source.last_error = None
        source.reports_ingested += ingested
        source.data_status = "real"

        sync_log.completed_at = utcnow()
        sync_log.status = "success"
        sync_log.items_fetched = len(feed.entries)
        sync_log.items_ingested = ingested
        db.commit()

        return {"status": "success", "fetched": len(feed.entries), "ingested": ingested}

    except Exception as e:
        source.last_error = str(e)
        source.data_status = "error"
        sync_log.completed_at = utcnow()
        sync_log.status = "error"
        sync_log.error_message = str(e)
        db.commit()
        return {"status": "error", "error": str(e)}


def ingest_all_rss_sources(db: Session) -> Dict[str, Any]:
    """Ingest from all enabled RSS sources."""
    sources = db.query(SourceConfiguration).filter(
        SourceConfiguration.is_enabled == True,
        SourceConfiguration.source_type == "rss",
        SourceConfiguration.is_simulated == False,
    ).all()

    results = {}
    for source in sources:
        print(f"Ingesting from {source.name}...")
        results[source.name] = ingest_rss_source(db, source)
        print(f"  -> {results[source.name]}")

    return results
