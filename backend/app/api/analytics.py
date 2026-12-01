"""Analytics API endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timezone, timedelta
from ..database import get_db
from ..models import Incident, CyberAdvisory, CommunityReport, CameraConfiguration, SourceConfiguration
from ..schemas import AnalyticsOverview, AnalyticsTrends, CategoryCount, TimeSeriesPoint

router = APIRouter()


def utcnow():
    return datetime.now(timezone.utc)


@router.get("/analytics/overview", response_model=AnalyticsOverview)
def get_analytics_overview(db: Session = Depends(get_db)):
    total_incidents = db.query(Incident).count()
    active_incidents = db.query(Incident).filter(Incident.status == "active").count()
    verified_incidents = db.query(Incident).filter(
        Incident.verification_status.in_(["official", "verified", "multiple_sources"])
    ).count()
    unverified_incidents = db.query(Incident).filter(Incident.verification_status == "unverified").count()
    total_cyber = db.query(CyberAdvisory).count()
    total_community = db.query(CommunityReport).count()

    cameras = db.query(CameraConfiguration).all()
    cameras_online = sum(1 for c in cameras if c.status.value == "online")
    cameras_offline = sum(1 for c in cameras if c.status.value == "offline")

    simulated = db.query(Incident).filter(Incident.is_simulated == True).count() + \
                db.query(CyberAdvisory).filter(CyberAdvisory.is_simulated == True).count()
    real = total_incidents + total_cyber - simulated

    return AnalyticsOverview(
        total_incidents=total_incidents,
        active_incidents=active_incidents,
        verified_incidents=verified_incidents,
        unverified_incidents=unverified_incidents,
        total_cyber_advisories=total_cyber,
        total_community_reports=total_community,
        total_cameras_online=cameras_online,
        total_cameras_offline=cameras_offline,
        simulated_data_count=simulated,
        real_data_count=max(0, real),
    )


@router.get("/analytics/trends", response_model=AnalyticsTrends)
def get_analytics_trends(db: Session = Depends(get_db)):
    # Incidents by category
    cat_counts = db.query(Incident.category, func.count(Incident.id)).group_by(Incident.category).all()
    incidents_by_category = [CategoryCount(category=cat.value if cat else "unknown", count=count) for cat, count in cat_counts]

    # Incidents by verification
    ver_counts = db.query(Incident.verification_status, func.count(Incident.id)).group_by(Incident.verification_status).all()
    incidents_by_verification = [CategoryCount(category=ver.value if ver else "unknown", count=count) for ver, count in ver_counts]

    # Incidents over time (last 7 days)
    since = utcnow() - timedelta(days=7)
    incidents = db.query(Incident).filter(Incident.reported_at >= since).all()
    time_map = {}
    for i in incidents:
        if i.reported_at:
            date_str = i.reported_at.strftime("%Y-%m-%d")
            time_map[date_str] = time_map.get(date_str, 0) + 1
    incidents_over_time = [TimeSeriesPoint(date=d, count=c) for d, c in sorted(time_map.items())]

    # Cyber by category
    cyber_cat_counts = db.query(CyberAdvisory.category, func.count(CyberAdvisory.id)).group_by(CyberAdvisory.category).all()
    cyber_by_category = [CategoryCount(category=cat.value if cat else "unknown", count=count) for cat, count in cyber_cat_counts]

    # Cyber by risk
    cyber_risk_counts = db.query(CyberAdvisory.risk_level, func.count(CyberAdvisory.id)).group_by(CyberAdvisory.risk_level).all()
    cyber_by_risk = [CategoryCount(category=risk.value if risk else "unknown", count=count) for risk, count in cyber_risk_counts]

    # Source distribution
    source_counts = db.query(SourceConfiguration.name, SourceConfiguration.reports_ingested).all()
    source_distribution = [CategoryCount(category=name, count=count) for name, count in source_counts]

    return AnalyticsTrends(
        incidents_by_category=incidents_by_category,
        incidents_by_verification=incidents_by_verification,
        incidents_over_time=incidents_over_time,
        cyber_by_category=cyber_by_category,
        cyber_by_risk=cyber_by_risk,
        source_distribution=source_distribution,
    )
