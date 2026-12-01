"""Monitoring area management endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import MonitoringArea, User
from ..schemas import MonitoringAreaOut, MonitoringAreaCreate, MonitoringAreaUpdate

router = APIRouter()


@router.get("/monitoring-areas", response_model=list[MonitoringAreaOut])
def list_monitoring_areas(db: Session = Depends(get_db)):
    # For demo, return all monitoring areas for the demo user
    user = db.query(User).filter(User.email == "demo@spidersense.local").first()
    if not user:
        return []
    areas = db.query(MonitoringArea).filter(MonitoringArea.user_id == user.id).all()
    return [MonitoringAreaOut.model_validate(a) for a in areas]


@router.post("/monitoring-areas", response_model=MonitoringAreaOut)
def create_monitoring_area(data: MonitoringAreaCreate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == "demo@spidersense.local").first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    area = MonitoringArea(
        user_id=user.id,
        name=data.name,
        region=data.region,
        center_lat=data.center_lat,
        center_lng=data.center_lng,
        radius_km=data.radius_km,
        is_active=data.is_active,
    )
    db.add(area)
    db.commit()
    db.refresh(area)
    return MonitoringAreaOut.model_validate(area)


@router.put("/monitoring-areas/{area_id}", response_model=MonitoringAreaOut)
def update_monitoring_area(area_id: int, data: MonitoringAreaUpdate, db: Session = Depends(get_db)):
    area = db.query(MonitoringArea).filter(MonitoringArea.id == area_id).first()
    if not area:
        raise HTTPException(status_code=404, detail="Monitoring area not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(area, key, value)

    db.commit()
    db.refresh(area)
    return MonitoringAreaOut.model_validate(area)


@router.delete("/monitoring-areas/{area_id}")
def delete_monitoring_area(area_id: int, db: Session = Depends(get_db)):
    area = db.query(MonitoringArea).filter(MonitoringArea.id == area_id).first()
    if not area:
        raise HTTPException(status_code=404, detail="Monitoring area not found")
    db.delete(area)
    db.commit()
    return {"message": "Monitoring area deleted"}
