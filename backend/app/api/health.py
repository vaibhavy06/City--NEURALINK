"""Health check endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime, timezone
from ..database import get_db
from ..config import get_settings
from ..schemas import SystemHealth
from ..models import SourceConfiguration, DataSourceStatus

router = APIRouter()
settings = get_settings()


def utcnow():
    return datetime.now(timezone.utc)


@router.get("/system/health", response_model=SystemHealth)
def system_health(db: Session = Depends(get_db)):
    # Check database
    db_status = "operational"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "down"

    # Check sources
    sources = db.query(SourceConfiguration).all()
    sources_active = sum(1 for s in sources if s.is_enabled and s.data_status != DataSourceStatus.ERROR)
    sources_error = sum(1 for s in sources if s.data_status == DataSourceStatus.ERROR)

    last_sync = max((s.last_sync_at for s in sources if s.last_sync_at), default=None)

    overall = "operational" if db_status == "operational" else "degraded"

    return SystemHealth(
        status=overall,
        frontend="operational",
        backend="operational",
        database=db_status,
        workers="operational" if settings.worker_enabled else "disabled",
        sources_active=sources_active,
        sources_error=sources_error,
        last_sync_at=last_sync,
        version="1.0.0",
        demo_mode=settings.demo_mode,
        timestamp=utcnow(),
    )
