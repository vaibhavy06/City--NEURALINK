"""Notification endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import desc
from ..database import get_db
from ..models import NotificationPreference, NotificationHistory, User, Incident
from ..schemas import NotificationPreferenceOut, NotificationPreferenceUpdate, NotificationHistoryOut

router = APIRouter()


@router.get("/notifications/preferences", response_model=list[NotificationPreferenceOut])
def get_notification_preferences(db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == "demo@spidersense.local").first()
    if not user:
        return []
    prefs = db.query(NotificationPreference).filter(NotificationPreference.user_id == user.id).all()
    return [NotificationPreferenceOut.model_validate(p) for p in prefs]


@router.put("/notifications/preferences/{pref_id}", response_model=NotificationPreferenceOut)
def update_notification_preference(pref_id: int, data: NotificationPreferenceUpdate, db: Session = Depends(get_db)):
    pref = db.query(NotificationPreference).filter(NotificationPreference.id == pref_id).first()
    if not pref:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Preference not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(pref, key, value)

    db.commit()
    db.refresh(pref)
    return NotificationPreferenceOut.model_validate(pref)


@router.get("/notifications/history", response_model=list[NotificationHistoryOut])
def get_notification_history(limit: int = 50, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == "demo@spidersense.local").first()
    if not user:
        return []
    history = db.query(NotificationHistory).filter(
        NotificationHistory.user_id == user.id
    ).order_by(desc(NotificationHistory.created_at)).limit(limit).all()
    return [NotificationHistoryOut.model_validate(h) for h in history]


@router.get("/notifications/unread-count")
def get_unread_count(db: Session = Depends(get_db)):
    """Get count of unread notifications (simplified - counts pending)."""
    user = db.query(User).filter(User.email == "demo@spidersense.local").first()
    if not user:
        return {"count": 0}
    count = db.query(NotificationHistory).filter(
        NotificationHistory.user_id == user.id,
        NotificationHistory.status == "pending"
    ).count()
    return {"count": count}
