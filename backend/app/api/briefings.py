"""AI Briefing endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from datetime import datetime, timezone, timedelta
from ..database import get_db
from ..models import AIBriefing, Incident, CyberAdvisory, IncidentCategory, VerificationStatus
from ..schemas import BriefingOut, BriefingRequest
from ..services.ai_service import generate_briefing

router = APIRouter()


def utcnow():
    return datetime.now(timezone.utc)


@router.get("/briefings", response_model=list[BriefingOut])
def list_briefings(
    region: str = "Kanpur, Uttar Pradesh, India",
    limit: int = 10,
    db: Session = Depends(get_db),
):
    briefings = db.query(AIBriefing).filter(
        AIBriefing.region.ilike(f"%{region.split(',')[0]}%")
    ).order_by(desc(AIBriefing.generated_at)).limit(limit).all()
    return [BriefingOut.model_validate(b) for b in briefings]


@router.get("/briefings/latest", response_model=BriefingOut)
def get_latest_briefing(
    region: str = "Kanpur, Uttar Pradesh, India",
    db: Session = Depends(get_db),
):
    briefing = db.query(AIBriefing).filter(
        AIBriefing.region.ilike(f"%{region.split(',')[0]}%")
    ).order_by(desc(AIBriefing.generated_at)).first()
    if not briefing:
        raise HTTPException(status_code=404, detail="No briefing available")
    return BriefingOut.model_validate(briefing)


@router.post("/briefings/generate", response_model=BriefingOut)
def generate_new_briefing(request: BriefingRequest, db: Session = Depends(get_db)):
    """Generate a new AI briefing based on current data."""
    since = utcnow() - timedelta(hours=request.period_hours)

    incidents = db.query(Incident).filter(Incident.reported_at >= since).all()
    cyber = db.query(CyberAdvisory).filter(CyberAdvisory.publication_date >= since).all()

    verified = [i for i in incidents if i.verification_status in [VerificationStatus.OFFICIAL, VerificationStatus.VERIFIED, VerificationStatus.MULTIPLE_SOURCES]]
    unverified = [i for i in incidents if i.verification_status == VerificationStatus.UNVERIFIED]

    content = generate_briefing(
        region=request.region,
        period_hours=request.period_hours,
        incidents=incidents,
        cyber_advisories=cyber,
        verified_count=len(verified),
        unverified_count=len(unverified),
    )

    briefing = AIBriefing(
        region=request.region,
        period_hours=request.period_hours,
        content=content,
        incident_count=len(incidents),
        verified_count=len(verified),
        unverified_count=len(unverified),
        cyber_advisory_count=len(cyber),
        generated_at=utcnow(),
        is_simulated=any(i.is_simulated for i in incidents) if incidents else False,
    )
    db.add(briefing)
    db.commit()
    db.refresh(briefing)
    return BriefingOut.model_validate(briefing)
