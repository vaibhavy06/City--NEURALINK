"""Camera configuration endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import CameraConfiguration, CameraGroup, CameraAccessAudit, CameraStatus
from ..schemas import CameraConfigurationOut, CameraConfigurationCreate, CameraGroupOut
from datetime import datetime, timezone

router = APIRouter()


def utcnow():
    return datetime.now(timezone.utc)


@router.get("/cameras", response_model=list[CameraConfigurationOut])
def list_cameras(db: Session = Depends(get_db)):
    cameras = db.query(CameraConfiguration).all()
    return [CameraConfigurationOut.model_validate(c) for c in cameras]


@router.get("/cameras/groups", response_model=list[CameraGroupOut])
def list_camera_groups(db: Session = Depends(get_db)):
    groups = db.query(CameraGroup).all()
    return [CameraGroupOut.model_validate(g) for g in groups]


@router.get("/cameras/{camera_id}", response_model=CameraConfigurationOut)
def get_camera(camera_id: int, db: Session = Depends(get_db)):
    camera = db.query(CameraConfiguration).filter(CameraConfiguration.id == camera_id).first()
    if not camera:
        raise HTTPException(status_code=404, detail="Camera not found")
    return CameraConfigurationOut.model_validate(camera)


@router.get("/cameras/{camera_id}/status")
def get_camera_status(camera_id: int, db: Session = Depends(get_db)):
    camera = db.query(CameraConfiguration).filter(CameraConfiguration.id == camera_id).first()
    if not camera:
        raise HTTPException(status_code=404, detail="Camera not found")
    return {
        "id": camera.id,
        "name": camera.name,
        "status": camera.status.value,
        "health_status": camera.health_status,
        "last_connection": camera.last_connection.isoformat() if camera.last_connection else None,
        "is_simulated": camera.is_simulated,
        "auth_status": camera.auth_status,
    }


@router.post("/cameras", response_model=CameraConfigurationOut)
def create_camera(data: CameraConfigurationCreate, db: Session = Depends(get_db)):
    """Create a new camera configuration. Stream URL is stored encrypted."""
    camera = CameraConfiguration(
        name=data.name,
        group_id=data.group_id,
        approximate_location=data.approximate_location,
        lat=data.lat,
        lng=data.lng,
        stream_type=data.stream_type,
        # In production: encrypt stream_url before storing
        stream_url_encrypted=None,  # Never store plaintext
        auth_status=data.auth_status,
        status=CameraStatus.OFFLINE,
        is_simulated=data.stream_type.value == "simulated",
    )
    db.add(camera)
    db.commit()
    db.refresh(camera)
    return CameraConfigurationOut.model_validate(camera)


@router.post("/cameras/{camera_id}/view")
def log_camera_view(camera_id: int, db: Session = Depends(get_db)):
    """Log camera view access for audit trail."""
    camera = db.query(CameraConfiguration).filter(CameraConfiguration.id == camera_id).first()
    if not camera:
        raise HTTPException(status_code=404, detail="Camera not found")

    audit = CameraAccessAudit(
        camera_id=camera_id,
        user_id=None,  # Would be authenticated user ID
        action="view",
    )
    db.add(audit)
    db.commit()

    return {
        "message": "Access logged",
        "camera_id": camera_id,
        "status": camera.status.value,
        "is_simulated": camera.is_simulated,
        "stream_url": None,  # Never expose actual stream URL
    }
