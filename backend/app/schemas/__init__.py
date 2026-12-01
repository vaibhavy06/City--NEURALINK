"""Pydantic schemas for API request/response validation."""
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


# ---- Enums mirrored for schema use ----
class IncidentCategory(str, Enum):
    ROAD_ACCIDENT = "road_accident"
    FIRE = "fire"
    PUBLIC_SAFETY = "public_safety"
    INFRASTRUCTURE_HAZARD = "infrastructure_hazard"
    WEATHER_HAZARD = "weather_hazard"
    FLOODING = "flooding"
    PUBLIC_DISRUPTION = "public_disruption"
    OFFICIAL_EMERGENCY = "official_emergency"
    COMMUNITY_REPORT = "community_report"


class Severity(str, Enum):
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    CRITICAL = "critical"


class VerificationStatus(str, Enum):
    OFFICIAL = "official"
    VERIFIED = "verified"
    MULTIPLE_SOURCES = "multiple_sources"
    UNVERIFIED = "unverified"
    DISPUTED = "disputed"
    RESOLVED = "resolved"


class IncidentStatus(str, Enum):
    ACTIVE = "active"
    MONITORING = "monitoring"
    RESOLVED = "resolved"
    ARCHIVED = "archived"


class CyberCategory(str, Enum):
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


class RiskLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class CameraStatus(str, Enum):
    ONLINE = "online"
    OFFLINE = "offline"
    CONNECTING = "connecting"
    ERROR = "error"
    ACCESS_RESTRICTED = "access_restricted"


class StreamType(str, Enum):
    RTSP = "rtsp"
    HLS = "hls"
    WEBRTC = "webrtc"
    ONVIF = "onvif"
    SIMULATED = "simulated"


# ---- Incident ----
class IncidentSourceOut(BaseModel):
    id: int
    source_name: str
    source_url: Optional[str] = None
    source_type: Optional[str] = None
    published_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


class IncidentOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    category: IncidentCategory
    severity: Severity
    verification_status: VerificationStatus
    status: IncidentStatus
    lat: Optional[float] = None
    lng: Optional[float] = None
    approximate_location: Optional[str] = None
    reported_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    is_simulated: bool = False
    source_name: Optional[str] = None
    source_url: Optional[str] = None
    ai_summary: Optional[str] = None
    tags: Optional[list] = None
    cluster_id: Optional[int] = None
    sources: List[IncidentSourceOut] = []
    model_config = {"from_attributes": True}


class IncidentListResponse(BaseModel):
    items: List[IncidentOut]
    total: int
    page: int
    page_size: int


class IncidentFilters(BaseModel):
    category: Optional[IncidentCategory] = None
    severity: Optional[Severity] = None
    verification_status: Optional[VerificationStatus] = None
    status: Optional[IncidentStatus] = None
    search: Optional[str] = None
    min_lat: Optional[float] = None
    max_lat: Optional[float] = None
    min_lng: Optional[float] = None
    max_lng: Optional[float] = None
    is_simulated: Optional[bool] = None
    page: int = 1
    page_size: int = 50
    sort_by: str = "reported_at"
    sort_order: str = "desc"


# ---- Cyber ----
class CyberAdvisoryOut(BaseModel):
    id: int
    title: str
    category: CyberCategory
    risk_level: RiskLevel
    publication_date: Optional[datetime] = None
    source_name: str
    source_url: Optional[str] = None
    description: Optional[str] = None
    ai_summary: Optional[str] = None
    geographic_relevance: Optional[str] = "India"
    affected_sector: Optional[str] = None
    recommended_actions: Optional[list] = None
    verification_status: VerificationStatus
    is_simulated: bool = False
    model_config = {"from_attributes": True}


class CyberAdvisoryFilters(BaseModel):
    category: Optional[CyberCategory] = None
    risk_level: Optional[RiskLevel] = None
    search: Optional[str] = None
    is_simulated: Optional[bool] = None
    page: int = 1
    page_size: int = 50


# ---- Briefing ----
class BriefingOut(BaseModel):
    id: int
    region: str
    period_hours: int
    content: str
    incident_count: int
    verified_count: int
    unverified_count: int
    cyber_advisory_count: int
    generated_at: Optional[datetime] = None
    is_simulated: bool = False
    model_config = {"from_attributes": True}


class BriefingRequest(BaseModel):
    region: str = "Kanpur, Uttar Pradesh, India"
    period_hours: int = 24


# ---- Monitoring Area ----
class MonitoringAreaOut(BaseModel):
    id: int
    name: str
    region: Optional[str] = None
    center_lat: float
    center_lng: float
    radius_km: float
    is_active: bool
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


class MonitoringAreaCreate(BaseModel):
    name: str
    region: Optional[str] = None
    center_lat: float
    center_lng: float
    radius_km: float = 10.0
    is_active: bool = True


class MonitoringAreaUpdate(BaseModel):
    name: Optional[str] = None
    region: Optional[str] = None
    center_lat: Optional[float] = None
    center_lng: Optional[float] = None
    radius_km: Optional[float] = None
    is_active: Optional[bool] = None


# ---- Notification ----
class NotificationPreferenceOut(BaseModel):
    id: int
    channel: str
    categories: Optional[list] = None
    min_severity: Severity
    min_verification: VerificationStatus
    quiet_hours_start: Optional[str] = None
    quiet_hours_end: Optional[str] = None
    frequency: str = "immediate"
    is_enabled: bool
    model_config = {"from_attributes": True}


class NotificationPreferenceUpdate(BaseModel):
    channel: str
    categories: Optional[list] = None
    min_severity: Optional[Severity] = None
    min_verification: Optional[VerificationStatus] = None
    quiet_hours_start: Optional[str] = None
    quiet_hours_end: Optional[str] = None
    frequency: Optional[str] = None
    is_enabled: Optional[bool] = None


class NotificationHistoryOut(BaseModel):
    id: int
    channel: str
    title: str
    body: Optional[str] = None
    status: str
    sent_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


# ---- Source ----
class SourceConfigurationOut(BaseModel):
    id: int
    name: str
    source_type: str
    data_status: str
    url: Optional[str] = None
    is_enabled: bool
    is_simulated: bool
    last_sync_at: Optional[datetime] = None
    last_error: Optional[str] = None
    reports_ingested: int
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


class SourceSyncLogOut(BaseModel):
    id: int
    source_id: int
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    status: str
    items_fetched: int
    items_ingested: int
    error_message: Optional[str] = None
    model_config = {"from_attributes": True}


# ---- Community Report ----
class CommunityReportCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=500)
    description: Optional[str] = Field(None, max_length=5000)
    category: IncidentCategory
    lat: Optional[float] = None
    lng: Optional[float] = None
    approximate_location: Optional[str] = Field(None, max_length=255)
    image_url: Optional[str] = None


class CommunityReportOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    category: IncidentCategory
    lat: Optional[float] = None
    lng: Optional[float] = None
    approximate_location: Optional[str] = None
    reported_at: Optional[datetime] = None
    image_url: Optional[str] = None
    status: str
    is_simulated: bool = False
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


# ---- Camera ----
class CameraGroupOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    model_config = {"from_attributes": True}


class CameraConfigurationOut(BaseModel):
    id: int
    name: str
    group_id: Optional[int] = None
    approximate_location: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    stream_type: StreamType
    auth_status: str
    status: CameraStatus
    last_connection: Optional[datetime] = None
    health_status: str
    is_simulated: bool
    # NOTE: stream_url_encrypted is NEVER exposed via API
    model_config = {"from_attributes": True}


class CameraConfigurationCreate(BaseModel):
    name: str
    group_id: Optional[int] = None
    approximate_location: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    stream_type: StreamType = StreamType.SIMULATED
    stream_url: Optional[str] = None  # will be encrypted before storage
    auth_status: str = "authorized"


# ---- Analytics ----
class AnalyticsOverview(BaseModel):
    total_incidents: int
    active_incidents: int
    verified_incidents: int
    unverified_incidents: int
    total_cyber_advisories: int
    total_community_reports: int
    total_cameras_online: int
    total_cameras_offline: int
    simulated_data_count: int
    real_data_count: int
    data_coverage_note: str = "Data coverage reflects ingested sources only, not real-world incidence."


class CategoryCount(BaseModel):
    category: str
    count: int


class TimeSeriesPoint(BaseModel):
    date: str
    count: int


class AnalyticsTrends(BaseModel):
    incidents_by_category: List[CategoryCount]
    incidents_by_verification: List[CategoryCount]
    incidents_over_time: List[TimeSeriesPoint]
    cyber_by_category: List[CategoryCount]
    cyber_by_risk: List[CategoryCount]
    source_distribution: List[CategoryCount]


# ---- Assistant ----
class AssistantQuery(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    region: Optional[str] = "Kanpur, Uttar Pradesh, India"


class AssistantResponse(BaseModel):
    answer: str
    sources: List[dict] = []
    is_ai_generated: bool = False
    fallback_used: bool = False
    timestamp: Optional[datetime] = None


# ---- System Health ----
class SystemHealth(BaseModel):
    status: str  # operational | degraded | down
    frontend: str
    backend: str
    database: str
    workers: str
    sources_active: int
    sources_error: int
    last_sync_at: Optional[datetime] = None
    version: str
    demo_mode: bool
    timestamp: Optional[datetime] = None
