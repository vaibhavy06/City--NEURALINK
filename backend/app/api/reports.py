"""Community report submission endpoints."""
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from datetime import datetime, timezone
import hashlib
from ..database import get_db
from ..models import CommunityReport, Incident, IncidentSource
from ..schemas import CommunityReportCreate, CommunityReportOut
from ..config import get_settings

router = APIRouter()
settings = get_settings()


def utcnow():
    return datetime.now(timezone.utc)


@router.post("/reports", response_model=CommunityReportOut)
def submit_report(data: CommunityReportCreate, request: Request, db: Session = Depends(get_db)):
    """Submit a community report. All reports are marked UNVERIFIED."""
    # Rate limiting (simple in-memory check would go here)
    # For demo, we allow submissions but mark them clearly

    # Hash reporter IP for privacy (not stored raw)
    client_ip = request.client.host if request.client else "unknown"
    reporter_hash = hashlib.sha256(client_ip.encode()).hexdigest()[:16]

    report = CommunityReport(
        title=data.title,
        description=data.description,
        category=data.category,
        lat=data.lat,
        lng=data.lng,
        approximate_location=data.approximate_location,
        image_url=data.image_url,
        reporter_hash=reporter_hash,
        status="pending",
        is_simulated=False,
    )
    db.add(report)
    db.flush()

    # Also create an incident entry marked as community report / unverified
    incident = Incident(
        title=data.title,
        description=data.description,
        category=data.category,
        severity="moderate",  # Default for community reports
        verification_status="unverified",
        status="active",
        lat=data.lat,
        lng=data.lng,
        approximate_location=data.approximate_location,
        reported_at=utcnow(),
        is_simulated=False,
        source_name="Community Report",
        source_url=None,
        ai_summary=None,
        tags=["community-report", "unverified"],
    )
    db.add(incident)
    db.flush()

    # Link incident source
    source = IncidentSource(
        incident_id=incident.id,
        source_name="Community Report",
        source_type="community",
        published_at=utcnow(),
        raw_content=data.description[:500] if data.description else None,
    )
    db.add(source)

    db.commit()
    db.refresh(report)
    return CommunityReportOut.model_validate(report)


@router.get("/reports", response_model=list[CommunityReportOut])
def list_reports(
    status: str = "pending",
    limit: int = 50,
    db: Session = Depends(get_db),
):
    reports = db.query(CommunityReport).filter(
        CommunityReport.status == status
    ).order_by(CommunityReport.reported_at.desc()).limit(limit).all()
    return [CommunityReportOut.model_validate(r) for r in reports]
