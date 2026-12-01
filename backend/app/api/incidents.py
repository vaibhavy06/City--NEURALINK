"""Incident API endpoints."""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc, func, or_
from typing import Optional, List
from datetime import datetime, timezone, timedelta
from ..database import get_db
from ..models import Incident, IncidentSource, IncidentCluster
from ..schemas import IncidentOut, IncidentListResponse, IncidentFilters

router = APIRouter()


def utcnow():
    return datetime.now(timezone.utc)


@router.get("/incidents", response_model=IncidentListResponse)
def list_incidents(
    category: Optional[str] = None,
    severity: Optional[str] = None,
    verification_status: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    is_simulated: Optional[bool] = None,
    min_lat: Optional[float] = None,
    max_lat: Optional[float] = None,
    min_lng: Optional[float] = None,
    max_lng: Optional[float] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    sort_by: str = "reported_at",
    sort_order: str = "desc",
    db: Session = Depends(get_db),
):
    query = db.query(Incident)

    if category:
        query = query.filter(Incident.category == category)
    if severity:
        query = query.filter(Incident.severity == severity)
    if verification_status:
        query = query.filter(Incident.verification_status == verification_status)
    if status:
        query = query.filter(Incident.status == status)
    if is_simulated is not None:
        query = query.filter(Incident.is_simulated == is_simulated)
    if search:
        search_term = f"%{search}%"
        query = query.filter(or_(
            Incident.title.ilike(search_term),
            Incident.description.ilike(search_term),
            Incident.approximate_location.ilike(search_term),
        ))
    if min_lat is not None:
        query = query.filter(Incident.lat >= min_lat)
    if max_lat is not None:
        query = query.filter(Incident.lat <= max_lat)
    if min_lng is not None:
        query = query.filter(Incident.lng >= min_lng)
    if max_lng is not None:
        query = query.filter(Incident.lng <= max_lng)

    # Sorting
    sort_column = getattr(Incident, sort_by, Incident.reported_at)
    if sort_order == "asc":
        query = query.order_by(asc(sort_column))
    else:
        query = query.order_by(desc(sort_column))

    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()

    return IncidentListResponse(
        items=[IncidentOut.model_validate(i) for i in items],
        total=total, page=page, page_size=page_size
    )


@router.get("/incidents/nearby")
def get_nearby_incidents(
    lat: float,
    lng: float,
    radius_km: float = 10.0,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    """Get incidents within a radius using Haversine approximation."""
    # Simple bounding box filter first
    lat_delta = radius_km / 111.0
    lng_delta = radius_km / (111.0 * max(0.1, abs(__import__('math').cos(__import__('math').radians(lat)))))

    query = db.query(Incident).filter(
        Incident.lat.between(lat - lat_delta, lat + lat_delta),
        Incident.lng.between(lng - lng_delta, lng + lng_delta),
    )
    incidents = query.limit(limit * 3).all()

    # Filter by actual distance
    import math
    results = []
    for inc in incidents:
        if inc.lat is None or inc.lng is None:
            continue
        dlat = math.radians(inc.lat - lat)
        dlng = math.radians(inc.lng - lng)
        a = math.sin(dlat/2)**2 + math.cos(math.radians(lat)) * math.cos(math.radians(inc.lat)) * math.sin(dlng/2)**2
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
        distance = 6371 * c  # Earth radius in km
        if distance <= radius_km:
            results.append({
                "incident": IncidentOut.model_validate(inc).model_dump(),
                "distance_km": round(distance, 2),
            })

    results.sort(key=lambda x: x["distance_km"])
    return {"items": results[:limit], "total": len(results)}


@router.get("/incidents/summary")
def get_incidents_summary(db: Session = Depends(get_db)):
    total = db.query(Incident).count()
    active = db.query(Incident).filter(Incident.status == "active").count()
    verified = db.query(Incident).filter(Incident.verification_status.in_(["official", "verified", "multiple_sources"])).count()
    unverified = db.query(Incident).filter(Incident.verification_status == "unverified").count()
    simulated = db.query(Incident).filter(Incident.is_simulated == True).count()

    # By category
    category_counts = db.query(Incident.category, func.count(Incident.id)).group_by(Incident.category).all()

    # Last 24h
    since_24h = utcnow() - timedelta(hours=24)
    last_24h = db.query(Incident).filter(Incident.reported_at >= since_24h).count()

    return {
        "total": total,
        "active": active,
        "verified": verified,
        "unverified": unverified,
        "simulated": simulated,
        "last_24h": last_24h,
        "by_category": {cat: count for cat, count in category_counts},
    }


@router.get("/incidents/{incident_id}", response_model=IncidentOut)
def get_incident(incident_id: int, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(Incident.id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return IncidentOut.model_validate(incident)


@router.get("/incidents/{incident_id}/related")
def get_related_incidents(incident_id: int, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(Incident.id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    # Find incidents in same cluster
    if incident.cluster_id:
        related = db.query(Incident).filter(
            Incident.cluster_id == incident.cluster_id,
            Incident.id != incident_id,
        ).all()
    else:
        # Find incidents nearby in time and location
        related = db.query(Incident).filter(
            Incident.id != incident_id,
            Incident.category == incident.category,
            Incident.reported_at >= (incident.reported_at - timedelta(hours=6)),
        ).limit(10).all()

    return {"items": [IncidentOut.model_validate(r).model_dump() for r in related]}


@router.get("/clusters")
def list_clusters(db: Session = Depends(get_db)):
    clusters = db.query(IncidentCluster).all()
    return {
        "items": [{
            "id": c.id,
            "category": c.category.value if c.category else None,
            "centroid_lat": c.centroid_lat,
            "centroid_lng": c.centroid_lng,
            "report_count": c.report_count,
            "source_count": c.source_count,
            "verification_status": c.verification_status.value if c.verification_status else None,
            "title": c.title,
        } for c in clusters]
    }
