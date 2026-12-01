"""Authentication endpoints (simplified for demo - no real auth in MVP)."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User
from ..schemas import MonitoringAreaOut
from ..services.seed import utcnow

router = APIRouter()


@router.get("/auth/me")
def get_current_user(db: Session = Depends(get_db)):
    """Return demo user. In production, this would validate JWT/session."""
    user = db.query(User).filter(User.email == "demo@spidersense.local").first()
    if not user:
        return {"id": 0, "email": "demo@spidersense.local", "full_name": "Demo Operator", "is_admin": True}
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "is_admin": user.is_admin,
        "is_active": user.is_active,
    }


@router.post("/auth/login")
def login(db: Session = Depends(get_db)):
    """Demo login - returns demo user. Production would validate credentials."""
    user = db.query(User).filter(User.email == "demo@spidersense.local").first()
    if user:
        return {
            "access_token": "demo-token",
            "token_type": "bearer",
            "user": {"id": user.id, "email": user.email, "full_name": user.full_name, "is_admin": user.is_admin}
        }
    return {"access_token": "demo-token", "token_type": "bearer", "user": {"id": 0, "email": "demo@spidersense.local", "full_name": "Demo Operator", "is_admin": True}}
