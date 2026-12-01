// SPIDER-SENSE TypeScript Types

export type IncidentCategory =
  | 'road_accident' | 'fire' | 'public_safety' | 'infrastructure_hazard'
  | 'weather_hazard' | 'flooding' | 'public_disruption' | 'official_emergency'
  | 'community_report';

export type Severity = 'low' | 'moderate' | 'high' | 'critical';
export type VerificationStatus = 'official' | 'verified' | 'multiple_sources' | 'unverified' | 'disputed' | 'resolved';
export type IncidentStatus = 'active' | 'monitoring' | 'resolved' | 'archived';

export type CyberCategory =
  | 'phishing' | 'upi_fraud' | 'digital_arrest' | 'fake_job' | 'investment_fraud'
  | 'malware' | 'ransomware' | 'vulnerability' | 'data_breach'
  | 'security_advisory' | 'cyber_news' | 'awareness';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export type CameraStatus = 'online' | 'offline' | 'connecting' | 'error' | 'access_restricted';
export type StreamType = 'rtsp' | 'hls' | 'webrtc' | 'onvif' | 'simulated';

export interface IncidentSource {
  id: number;
  source_name: string;
  source_url?: string;
  source_type?: string;
  published_at?: string;
}

export interface Incident {
  id: number;
  title: string;
  description?: string;
  category: IncidentCategory;
  severity: Severity;
  verification_status: VerificationStatus;
  status: IncidentStatus;
  lat?: number;
  lng?: number;
  approximate_location?: string;
  reported_at?: string;
  updated_at?: string;
  is_simulated: boolean;
  source_name?: string;
  source_url?: string;
  ai_summary?: string;
  tags?: string[];
  cluster_id?: number;
  sources: IncidentSource[];
}

export interface IncidentListResponse {
  items: Incident[];
  total: number;
  page: number;
  page_size: number;
}

export interface CyberAdvisory {
  id: number;
  title: string;
  category: CyberCategory;
  risk_level: RiskLevel;
  publication_date?: string;
  source_name: string;
  source_url?: string;
  description?: string;
  ai_summary?: string;
  geographic_relevance?: string;
  affected_sector?: string;
  recommended_actions?: string[];
  verification_status: VerificationStatus;
  is_simulated: boolean;
}

export interface Briefing {
  id: number;
  region: string;
  period_hours: number;
  content: string;
  incident_count: number;
  verified_count: number;
  unverified_count: number;
  cyber_advisory_count: number;
  generated_at?: string;
  is_simulated: boolean;
}

export interface MonitoringArea {
  id: number;
  name: string;
  region?: string;
  center_lat: number;
  center_lng: number;
  radius_km: number;
  is_active: boolean;
  created_at?: string;
}

export interface SourceConfiguration {
  id: number;
  name: string;
  source_type: string;
  data_status: string;
  url?: string;
  is_enabled: boolean;
  is_simulated: boolean;
  last_sync_at?: string;
  last_error?: string;
  reports_ingested: number;
  created_at?: string;
}

export interface CameraGroup {
  id: number;
  name: string;
  description?: string;
}

export interface CameraConfiguration {
  id: number;
  name: string;
  group_id?: number;
  approximate_location?: string;
  lat?: number;
  lng?: number;
  stream_type: StreamType;
  auth_status: string;
  status: CameraStatus;
  last_connection?: string;
  health_status: string;
  is_simulated: boolean;
}

export interface AnalyticsOverview {
  total_incidents: number;
  active_incidents: number;
  verified_incidents: number;
  unverified_incidents: number;
  total_cyber_advisories: number;
  total_community_reports: number;
  total_cameras_online: number;
  total_cameras_offline: number;
  simulated_data_count: number;
  real_data_count: number;
  data_coverage_note: string;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface TimeSeriesPoint {
  date: string;
  count: number;
}

export interface AnalyticsTrends {
  incidents_by_category: CategoryCount[];
  incidents_by_verification: CategoryCount[];
  incidents_over_time: TimeSeriesPoint[];
  cyber_by_category: CategoryCount[];
  cyber_by_risk: CategoryCount[];
  source_distribution: CategoryCount[];
}

export interface AssistantResponse {
  answer: string;
  sources: { type: string; title: string; source: string; url?: string; timestamp?: string; is_simulated: boolean }[];
  is_ai_generated: boolean;
  fallback_used: boolean;
  timestamp?: string;
}

export interface SystemHealth {
  status: string;
  frontend: string;
  backend: string;
  database: string;
  workers: string;
  sources_active: number;
  sources_error: number;
  last_sync_at?: string;
  version: string;
  demo_mode: boolean;
  timestamp?: string;
}

export interface NotificationPreference {
  id: number;
  channel: string;
  categories?: string[];
  min_severity: Severity;
  min_verification: VerificationStatus;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
  frequency: string;
  is_enabled: boolean;
}

export interface NotificationHistory {
  id: number;
  channel: string;
  title: string;
  body?: string;
  status: string;
  sent_at?: string;
  created_at?: string;
}

export interface CommunityReport {
  id: number;
  title: string;
  description?: string;
  category: IncidentCategory;
  lat?: number;
  lng?: number;
  approximate_location?: string;
  reported_at?: string;
  image_url?: string;
  status: string;
  is_simulated: boolean;
  created_at?: string;
}

export interface Cluster {
  id: number;
  category?: string;
  centroid_lat?: number;
  centroid_lng?: number;
  report_count: number;
  source_count: number;
  verification_status?: string;
  title?: string;
}

export type Page = 'radar' | 'incidents' | 'cyber' | 'video' | 'analytics' | 'reports' | 'voice' | 'chat' | 'brainstorm' | 'sources' | 'settings';
