"""Background alert engine and ingestion worker."""
import threading
import time
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session
from ..database import SessionLocal
from ..models import (
    Incident, NotificationHistory, NotificationPreference, MonitoringArea,
    User, SourceConfiguration, SourceSyncLog, DataSourceStatus
)
from ..config import get_settings

settings = get_settings()


def utcnow():
    return datetime.now(timezone.utc)


class AlertEngine:
    """Background alert engine that processes incidents and sends notifications."""

    def __init__(self):
        self._running = False
        self._thread = None
        self._interval = settings.worker_interval_seconds

    def start(self):
        if self._running:
            return
        self._running = True
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()
        print(f"Alert engine started (interval: {self._interval}s)")

    def stop(self):
        self._running = False
        if self._thread:
            self._thread.join(timeout=5)
        print("Alert engine stopped")

    def _run(self):
        while self._running:
            try:
                self._process_cycle()
            except Exception as e:
                print(f"Alert engine error: {e}")
            time.sleep(self._interval)

    def _process_cycle(self):
        """Process one cycle of the alert engine."""
        db = SessionLocal()
        try:
            # 1. Check for new incidents since last check
            # 2. Match against monitoring areas
            # 3. Match against notification preferences
            # 4. Create notification history entries
            # 5. Log sync status

            # For demo mode, we process existing incidents
            if settings.demo_mode:
                self._process_demo_incidents(db)
            else:
                self._process_real_incidents(db)

        finally:
            db.close()

    def _process_demo_incidents(self, db: Session):
        """Process simulated incidents for demo notifications."""
        # Get recent incidents (last 24h) that haven't been notified
        since = utcnow() - timedelta(hours=24)
        recent_incidents = db.query(Incident).filter(
            Incident.reported_at >= since,
            Incident.is_simulated == True,
        ).all()

        # Get demo user
        user = db.query(User).filter(User.email == "demo@spidersense.local").first()
        if not user:
            return

        # Get monitoring areas
        areas = db.query(MonitoringArea).filter(
            MonitoringArea.user_id == user.id,
            MonitoringArea.is_active == True,
        ).all()

        # Get notification preferences
        prefs = db.query(NotificationPreference).filter(
            NotificationPreference.user_id == user.id,
            NotificationPreference.is_enabled == True,
        ).all()

        if not prefs:
            return

        # Process each incident
        for incident in recent_incidents:
            # Check if already notified (avoid duplicates)
            existing = db.query(NotificationHistory).filter(
                NotificationHistory.incident_id == incident.id,
                NotificationHistory.status == "sent",
            ).first()
            if existing:
                continue

            # Check geographic relevance
            if incident.lat and incident.lng:
                in_area = any(
                    self._is_within_radius(incident.lat, incident.lng, area.center_lat, area.center_lng, area.radius_km)
                    for area in areas
                )
                if not in_area:
                    continue

            # Check severity threshold
            severity_order = {"low": 0, "moderate": 1, "high": 2, "critical": 3}
            incident_severity = severity_order.get(incident.severity.value, 1)

            for pref in prefs:
                pref_severity = severity_order.get(pref.min_severity.value, 1)
                if incident_severity < pref_severity:
                    continue

                # Check category match
                if pref.categories and incident.category.value not in pref.categories:
                    continue

                # Check quiet hours
                if self._is_quiet_hours(pref.quiet_hours_start, pref.quiet_hours_end):
                    continue

                # Create notification
                notif = NotificationHistory(
                    user_id=user.id,
                    incident_id=incident.id,
                    channel=pref.channel,
                    title=f"SPIDER-SENSE ALERT: {incident.title[:100]}",
                    body=f"Category: {incident.category.value.replace('_', ' ').upper()}\nSeverity: {incident.severity.value.upper()}\nVerification: {incident.verification_status.value.upper()}\nLocation: {incident.approximate_location or 'Unknown'}\n\n{'SIMULATED DATA' if incident.is_simulated else 'REAL DATA'}",
                    status="sent",
                    sent_at=utcnow(),
                )
                db.add(notif)

        db.commit()

    def _process_real_incidents(self, db: Session):
        """Process real incidents (when live sources are connected)."""
        # Same logic as demo but for real incidents
        # This would be expanded with actual source polling
        pass

    def _is_within_radius(self, lat1, lng1, lat2, lng2, radius_km) -> bool:
        """Check if a point is within a radius using Haversine formula."""
        import math
        R = 6371  # Earth radius in km
        dlat = math.radians(lat2 - lat1)
        dlng = math.radians(lng2 - lng1)
        a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng/2)**2
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
        distance = R * c
        return distance <= radius_km

    def _is_quiet_hours(self, start: str, end: str) -> bool:
        """Check if current time is within quiet hours."""
        if not start or not end:
            return False
        try:
            now = datetime.now()
            current_time = now.strftime("%H:%M")
            # Simple string comparison for HH:MM format
            if start <= end:
                return start <= current_time <= end
            else:
                # Overnight quiet hours (e.g., 22:00 - 06:00)
                return current_time >= start or current_time <= end
        except Exception:
            return False


# Global worker instance
_worker = None


def start_worker() -> AlertEngine:
    """Start the background alert engine."""
    global _worker
    if _worker is None:
        _worker = AlertEngine()
        _worker.start()
    return _worker


def stop_worker():
    """Stop the background alert engine."""
    global _worker
    if _worker:
        _worker.stop()
        _worker = None
