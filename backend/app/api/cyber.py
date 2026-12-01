"""Cyber intelligence API endpoints."""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_
from typing import Optional
from ..database import get_db
from ..models import CyberAdvisory
from ..schemas import CyberAdvisoryOut

router = APIRouter()


@router.get("/cyber/advisories")
def list_advisories(
    category: Optional[str] = None,
    risk_level: Optional[str] = None,
    search: Optional[str] = None,
    is_simulated: Optional[bool] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    query = db.query(CyberAdvisory)

    if category:
        query = query.filter(CyberAdvisory.category == category)
    if risk_level:
        query = query.filter(CyberAdvisory.risk_level == risk_level)
    if is_simulated is not None:
        query = query.filter(CyberAdvisory.is_simulated == is_simulated)
    if search:
        search_term = f"%{search}%"
        query = query.filter(or_(
            CyberAdvisory.title.ilike(search_term),
            CyberAdvisory.description.ilike(search_term),
            CyberAdvisory.source_name.ilike(search_term),
        ))

    query = query.order_by(desc(CyberAdvisory.publication_date))
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [CyberAdvisoryOut.model_validate(a).model_dump() for a in items],
        "total": total, "page": page, "page_size": page_size
    }


@router.get("/cyber/advisories/{advisory_id}", response_model=CyberAdvisoryOut)
def get_advisory(advisory_id: int, db: Session = Depends(get_db)):
    advisory = db.query(CyberAdvisory).filter(CyberAdvisory.id == advisory_id).first()
    if not advisory:
        raise HTTPException(status_code=404, detail="Advisory not found")
    return CyberAdvisoryOut.model_validate(advisory)


@router.get("/cyber/summary")
def get_cyber_summary(db: Session = Depends(get_db)):
    from sqlalchemy import func
    total = db.query(CyberAdvisory).count()
    high_risk = db.query(CyberAdvisory).filter(CyberAdvisory.risk_level.in_(["high", "critical"])).count()
    simulated = db.query(CyberAdvisory).filter(CyberAdvisory.is_simulated == True).count()

    category_counts = db.query(CyberAdvisory.category, func.count(CyberAdvisory.id)).group_by(CyberAdvisory.category).all()
    risk_counts = db.query(CyberAdvisory.risk_level, func.count(CyberAdvisory.id)).group_by(CyberAdvisory.risk_level).all()

    return {
        "total": total,
        "high_risk": high_risk,
        "simulated": simulated,
        "by_category": {cat: count for cat, count in category_counts},
        "by_risk": {risk: count for risk, count in risk_counts},
    }
