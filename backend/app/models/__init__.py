"""SPIDER-SENSE Database Models.

All models use SQLAlchemy 2.0 declarative style.
Geospatial columns use Float lat/lng for SQLite compatibility; PostGIS
migration path is documented in README.
"""
from sqlalchemy import (
    Column, Integer, String, Text, Float, Boolean, DateTime, ForeignKey,
    JSON, Enum as SQLEnum, Index
)
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from ..database import Base
import enum


def utcnow():
    return datetime.now(timezone.utc)


# ---------------- Enums ----------------
class IncidentCategory(str, enum.Enum):
    ROAD_ACCIDENT = "road_accident"
    FIRE = "fire"
    PUBLIC_SAFETY = "public_safety"
    INFRASTRUCTURE_HAZARD = "infrastructure_hazard"
    WEATHER_HAZARD = "weather_hazard"
    FLOODING = "flooding"
    PUBLIC_DISRUPTION = "public_disruption"
    OFFICIAL_EMERGENCY = "official_emergency"
    COMMUNITY_REPORT = "community_report"


class Severity(str, enum.Enum):
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    CRITICAL = "critical"


class VerificationStatus(str, enum.Enum):
    OFFICIAL = "official"
    VERIFIED = "verified"
    MULTIPLE_SOURCES = "multiple_sources"
    UNVERIFIED = "unverified"
    DISPUTED = "disputed"
    RESOLVED = "resolved"


class IncidentStatus(str, enum.Enum):
    ACTIVE = "active"
    MONITORING = "monitoring"
    RESOLVED = "resolved"
    ARCHIVED = "archived"


class DataSourceType(str, enum.Enum):
    RSS = "rss"
    API = "api"
    GOVERNMENT_ADVISORY = "government_advisory"
    WEATHER = "weather"
    COMMUNITY = "community"
    MANUAL = "manual"
    SIMULATED = "simulated"


class DataSourceStatus(str, enum.Enum):
    REAL = "real"
    SIMULATED = "simulated"
    SYNTHETIC = "synthetic"
    UNVERIFIED = "unverified"
    ERROR = "error"
    DISABLED = "disabled"


class CyberCategory(str, enum.Enum):
    PHISHING = "phishing"
    UPI_FRAUD = "upi_fraud"
    DIGITAL_ARREST = "digital_arrest"
    FAKE_JOB = "fake_job"
    INVESTMENT_FRAUD = "investment_fraud"
    MALWARE = "malware"
    RANSOMWARE = "ransomware"
    VULNERABILITY = "vulnerability"
    DATA_BREACH = "data_breach"
    SECURITY_ADVISORY = "security_advisory"
    CYBER_NEWS = "cyber_news"
    AWARENESS = "awareness"


class RiskLevel(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class CameraStatus(str, enum.Enum):
    ONLINE = "online"
    OFFLINE = "offline"
    CONNECTING = "connecting"
    ERROR = "error"
    ACCESS_RESTRICTED = "access_restricted"


class StreamType(str, enum.Enum):
    RTSP = "rtsp"
    HLS = "hls"
    WEBRTC = "webrtc"
    ONVIF = "onvif"
    SIMULATED = "simulated"


class NotificationChannel(str, enum.Enum):
    BROWSER = "browser"
    DESKTOP = "desktop"
    TELEGRAM = "telegram"
    EMAIL = "email"


# ---------------- Models ----------------
class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    monitoring_areas = relationship("MonitoringArea", back_populates="user", cascade="all, delete-orphan")
    notification_prefs = relationship("NotificationPreference", back_populates="user", cascade="all, delete-orphan")
    saved_incidents = relationship("SavedIncident", back_populates="user", cascade="all, delete-orphan")


class MonitoringArea(Base):
    __tablename__ = "monitoring_areas"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    region = Column(String(255), nullable=True)  # e.g. KANPUR, UTTAR PRADESH, INDIA
    center_lat = Column(Float, nullable=False)
    center_lng = Column(Float, nullable=False)
    radius_km = Column(Float, default=10.0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)

    user = relationship("User", back_populates="monitoring_areas")


class Incident(Base):
    __tablename__ = "incidents"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(SQLEnum(IncidentCategory), nullable=False, index=True)
    severity = Column(SQLEnum(Severity), default=Severity.MODERATE, index=True)
    verification_status = Column(SQLEnum(VerificationStatus), default=VerificationStatus.UNVERIFIED, index=True)
    status = Column(SQLEnum(IncidentStatus), default=IncidentStatus.ACTIVE, index=True)
    lat = Column(Float, nullable=True)
    lng = Column(Float, nullable=True)
    approximate_location = Column(String(255), nullable=True)
    reported_at = Column(DateTime, default=utcnow, index=True)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)
    is_simulated = Column(Boolean, default=False, index=True)
    source_name = Column(String(255), nullable=True)
    source_url = Column(String(500), nullable=True)
    ai_summary = Column(Text, nullable=True)
    tags = Column(JSON, default=list)
    cluster_id = Column(Integer, ForeignKey("incident_clusters.id"), nullable=True)
    created_at = Column(DateTime, default=utcnow)

    sources = relationship("IncidentSource", back_populates="incident", cascade="all, delete-orphan")
    cluster = relationship("IncidentCluster", back_populates="incidents")

    __table_args__ = (
        Index("ix_incidents_lat_lng", "lat", "lng"),
    )


class IncidentSource(Base):
    __tablename__ = "incident_sources"
    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False, index=True)
    source_name = Column(String(255), nullable=False)
    source_url = Column(String(500), nullable=True)
    source_type = Column(SQLEnum(DataSourceType), default=DataSourceType.MANUAL)
    published_at = Column(DateTime, default=utcnow)
    raw_content = Column(Text, nullable=True)

    incident = relationship("Incident", back_populates="sources")


class IncidentCluster(Base):
    __tablename__ = "incident_clusters"
    id = Column(Integer, primary_key=True, index=True)
    category = Column(SQLEnum(IncidentCategory), nullable=True)
    centroid_lat = Column(Float, nullable=True)
    centroid_lng = Column(Float, nullable=True)
    report_count = Column(Integer, default=1)
    source_count = Column(Integer, default=1)
    verification_status = Column(SQLEnum(VerificationStatus), default=VerificationStatus.UNVERIFIED)
    title = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    incidents = relationship("Incident", back_populates="cluster")


class CyberAdvisory(Base):
    __tablename__ = "cyber_advisories"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    category = Column(SQLEnum(CyberCategory), nullable=False, index=True)
    risk_level = Column(SQLEnum(RiskLevel), default=RiskLevel.MEDIUM, index=True)
    publication_date = Column(DateTime, default=utcnow, index=True)
    source_name = Column(String(255), nullable=False)
    source_url = Column(String(500), nullable=True)
    description = Column(Text, nullable=True)
    ai_summary = Column(Text, nullable=True)
    geographic_relevance = Column(String(255), default="India")
    affected_sector = Column(String(255), nullable=True)
    recommended_actions = Column(JSON, default=list)
    verification_status = Column(SQLEnum(VerificationStatus), default=VerificationStatus.UNVERIFIED)
    is_simulated = Column(Boolean, default=False, index=True)
    created_at = Column(DateTime, default=utcnow)


class SourceConfiguration(Base):
    __tablename__ = "source_configurations"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    source_type = Column(SQLEnum(DataSourceType), nullable=False)
    data_status = Column(SQLEnum(DataSourceStatus), default=DataSourceStatus.REAL)
    url = Column(String(500), nullable=True)
    config = Column(JSON, default=dict)  # adapter-specific config
    is_enabled = Column(Boolean, default=True)
    is_simulated = Column(Boolean, default=False)
    last_sync_at = Column(DateTime, nullable=True)
    last_error = Column(Text, nullable=True)
    reports_ingested = Column(Integer, default=0)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


class NotificationPreference(Base):
    __tablename__ = "notification_preferences"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    channel = Column(SQLEnum(NotificationChannel), nullable=False)
    categories = Column(JSON, default=list)  # list of category strings
    min_severity = Column(SQLEnum(Severity), default=Severity.MODERATE)
    min_verification = Column(SQLEnum(VerificationStatus), default=VerificationStatus.UNVERIFIED)
    quiet_hours_start = Column(String(5), nullable=True)  # HH:MM
    quiet_hours_end = Column(String(5), nullable=True)
    frequency = Column(String(20), default="immediate")  # immediate | hourly | daily
    is_enabled = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)

    user = relationship("User", back_populates="notification_prefs")


class NotificationHistory(Base):
    __tablename__ = "notification_history"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=True)
    advisory_id = Column(Integer, ForeignKey("cyber_advisories.id"), nullable=True)
    channel = Column(SQLEnum(NotificationChannel), nullable=False)
    title = Column(String(500), nullable=False)
    body = Column(Text, nullable=True)
    status = Column(String(50), default="pending")  # pending | sent | failed | suppressed
    sent_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow)


class CommunityReport(Base):
    __tablename__ = "community_reports"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(SQLEnum(IncidentCategory), nullable=False)
    lat = Column(Float, nullable=True)
    lng = Column(Float, nullable=True)
    approximate_location = Column(String(255), nullable=True)
    reported_at = Column(DateTime, default=utcnow)
    image_url = Column(String(500), nullable=True)
    reporter_hash = Column(String(64), nullable=True)  # hashed, not raw IP
    status = Column(String(50), default="pending")  # pending | approved | rejected
    is_simulated = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)


class SavedIncident(Base):
    __tablename__ = "saved_incidents"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    created_at = Column(DateTime, default=utcnow)

    user = relationship("User", back_populates="saved_incidents")
    incident = relationship("Incident")


class AIBriefing(Base):
    __tablename__ = "ai_briefings"
    id = Column(Integer, primary_key=True, index=True)
    region = Column(String(255), nullable=False)
    period_hours = Column(Integer, default=24)
    content = Column(Text, nullable=False)
    incident_count = Column(Integer, default=0)
    verified_count = Column(Integer, default=0)
    unverified_count = Column(Integer, default=0)
    cyber_advisory_count = Column(Integer, default=0)
    generated_at = Column(DateTime, default=utcnow)
    is_simulated = Column(Boolean, default=False)


class SourceSyncLog(Base):
    __tablename__ = "source_sync_logs"
    id = Column(Integer, primary_key=True, index=True)
    source_id = Column(Integer, ForeignKey("source_configurations.id"), nullable=False, index=True)
    started_at = Column(DateTime, default=utcnow)
    completed_at = Column(DateTime, nullable=True)
    status = Column(String(50), default="running")  # running | success | error
    items_fetched = Column(Integer, default=0)
    items_ingested = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)

    source = relationship("SourceConfiguration")


class CameraGroup(Base):
    __tablename__ = "camera_groups"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)

    cameras = relationship("CameraConfiguration", back_populates="group")


class CameraConfiguration(Base):
    __tablename__ = "camera_configurations"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    group_id = Column(Integer, ForeignKey("camera_groups.id"), nullable=True)
    approximate_location = Column(String(255), nullable=True)
    lat = Column(Float, nullable=True)
    lng = Column(Float, nullable=True)
    stream_type = Column(SQLEnum(StreamType), default=StreamType.SIMULATED)
    # Credentials stored encrypted in production; here we store a reference, never plaintext
    stream_url_encrypted = Column(Text, nullable=True)
    auth_status = Column(String(50), default="authorized")
    status = Column(SQLEnum(CameraStatus), default=CameraStatus.OFFLINE)
    last_connection = Column(DateTime, nullable=True)
    health_status = Column(String(50), default="unknown")
    is_simulated = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    group = relationship("CameraGroup", back_populates="cameras")


class CameraAccessAudit(Base):
    __tablename__ = "camera_access_audit"
    id = Column(Integer, primary_key=True, index=True)
    camera_id = Column(Integer, ForeignKey("camera_configurations.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(50), nullable=False)  # view | connect | disconnect
    ip_address = Column(String(45), nullable=True)
    accessed_at = Column(DateTime, default=utcnow)
