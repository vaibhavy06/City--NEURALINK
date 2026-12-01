"""Source management endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from ..database import get_db
from ..models import SourceConfiguration, SourceSyncLog
from ..schemas import SourceConfigurationOut, SourceSyncLogOut

router = APIRouter()


@router.get("/sources", response_model=list[SourceConfigurationOut])
def list_sources(db: Session = Depends(get_db)):
    sources = db.query(SourceConfiguration).order_by(SourceConfiguration.name).all()
    return [SourceConfigurationOut.model_validate(s) for s in sources]


@router.get("/sources/status")
def get_sources_status(db: Session = Depends(get_db)):
    sources = db.query(SourceConfiguration).all()
    return {
        "total": len(sources),
        "enabled": sum(1 for s in sources if s.is_enabled),
        "simulated": sum(1 for s in sources if s.is_simulated),
        "real": sum(1 for s in sources if not s.is_simulated and s.data_status.value == "real"),
        "error": sum(1 for s in sources if s.data_status.value == "error"),
        "items": [{
            "id": s.id,
            "name": s.name,
            "source_type": s.source_type.value,
            "data_status": s.data_status.value,
            "is_enabled": s.is_enabled,
            "is_simulated": s.is_simulated,
            "last_sync_at": s.last_sync_at.isoformat() if s.last_sync_at else None,
            "last_error": s.last_error,
            "reports_ingested": s.reports_ingested,
        } for s in sources]
    }


@router.get("/sources/{source_id}/sync-logs", response_model=list[SourceSyncLogOut])
def get_source_sync_logs(source_id: int, limit: int = 20, db: Session = Depends(get_db)):
    logs = db.query(SourceSyncLog).filter(
        SourceSyncLog.source_id == source_id
    ).order_by(desc(SourceSyncLog.started_at)).limit(limit).all()
    return [SourceSyncLogOut.model_validate(l) for l in logs]


@router.post("/sources/{source_id}/sync")
def trigger_source_sync(source_id: int, db: Session = Depends(get_db)):
    """Trigger a manual sync for a source."""
    source = db.query(SourceConfiguration).filter(SourceConfiguration.id == source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Source not found")
    if not source.is_enabled:
        raise HTTPException(status_code=400, detail="Source is disabled")

    if source.is_simulated:
        return {"message": "Simulated source sync complete", "items_ingested": 0}

    if source.source_type.value == "rss":
        from ..services.real_ingestion import ingest_rss_source
        result = ingest_rss_source(db, source)
        return result

    return {"message": "Sync queued. Real sync requires adapter implementation and live source access.", "items_ingested": 0}


@router.post("/sources/ingest-all")
def ingest_all(db: Session = Depends(get_db)):
    """Trigger ingestion from all enabled RSS sources."""
    from ..services.real_ingestion import ingest_all_rss_sources
    results = ingest_all_rss_sources(db)
    return {"results": results}
