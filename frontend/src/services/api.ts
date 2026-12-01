// SPIDER-SENSE API Service Layer
import axios from 'axios';
import type {
  Incident, IncidentListResponse, CyberAdvisory, Briefing, MonitoringArea,
  SourceConfiguration, CameraConfiguration, CameraGroup, AnalyticsOverview,
  AnalyticsTrends, AssistantResponse, SystemHealth, NotificationPreference,
  NotificationHistory, CommunityReport, Cluster,
} from '../types';

const API_BASE = '/api/v1';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

// ---- Incidents ----
export async function fetchIncidents(params?: Record<string, any>): Promise<IncidentListResponse> {
  const res = await api.get('/incidents', { params });
  return res.data;
}

export async function fetchIncident(id: number): Promise<Incident> {
  const res = await api.get(`/incidents/${id}`);
  return res.data;
}

export async function fetchNearbyIncidents(lat: number, lng: number, radiusKm = 10): Promise<any> {
  const res = await api.get('/incidents/nearby', { params: { lat, lng, radius_km: radiusKm } });
  return res.data;
}

export async function fetchIncidentSummary(): Promise<any> {
  const res = await api.get('/incidents/summary');
  return res.data;
}

export async function fetchClusters(): Promise<{ items: Cluster[] }> {
  const res = await api.get('/clusters');
  return res.data;
}

// ---- Cyber ----
export async function fetchCyberAdvisories(params?: Record<string, any>): Promise<{ items: CyberAdvisory[]; total: number }> {
  const res = await api.get('/cyber/advisories', { params });
  return res.data;
}

export async function fetchCyberAdvisory(id: number): Promise<CyberAdvisory> {
  const res = await api.get(`/cyber/advisories/${id}`);
  return res.data;
}

export async function fetchCyberSummary(): Promise<any> {
  const res = await api.get('/cyber/summary');
  return res.data;
}

// ---- Briefings ----
export async function fetchBriefings(region?: string): Promise<Briefing[]> {
  const res = await api.get('/briefings', { params: { region } });
  return res.data;
}

export async function fetchLatestBriefing(region?: string): Promise<Briefing> {
  const res = await api.get('/briefings/latest', { params: { region } });
  return res.data;
}

export async function generateBriefing(region: string, periodHours: number): Promise<Briefing> {
  const res = await api.post('/briefings/generate', { region, period_hours: periodHours });
  return res.data;
}

// ---- Monitoring Areas ----
export async function fetchMonitoringAreas(): Promise<MonitoringArea[]> {
  const res = await api.get('/monitoring-areas');
  return res.data;
}

export async function createMonitoringArea(data: Partial<MonitoringArea>): Promise<MonitoringArea> {
  const res = await api.post('/monitoring-areas', data);
  return res.data;
}

export async function updateMonitoringArea(id: number, data: Partial<MonitoringArea>): Promise<MonitoringArea> {
  const res = await api.put(`/monitoring-areas/${id}`, data);
  return res.data;
}

export async function deleteMonitoringArea(id: number): Promise<void> {
  await api.delete(`/monitoring-areas/${id}`);
}

// ---- Sources ----
export async function fetchSources(): Promise<SourceConfiguration[]> {
  const res = await api.get('/sources');
  return res.data;
}

export async function fetchSourcesStatus(): Promise<any> {
  const res = await api.get('/sources/status');
  return res.data;
}

export async function syncSource(id: number): Promise<any> {
  const res = await api.post(`/sources/${id}/sync`);
  return res.data;
}

// ---- Analytics ----
export async function fetchAnalyticsOverview(): Promise<AnalyticsOverview> {
  const res = await api.get('/analytics/overview');
  return res.data;
}

export async function fetchAnalyticsTrends(): Promise<AnalyticsTrends> {
  const res = await api.get('/analytics/trends');
  return res.data;
}

// ---- Assistant ----
export async function askAssistant(query: string, region?: string): Promise<AssistantResponse> {
  const res = await api.post('/assistant/query', { query, region });
  return res.data;
}

// ---- Cameras ----
export async function fetchCameras(): Promise<CameraConfiguration[]> {
  const res = await api.get('/cameras');
  return res.data;
}

export async function fetchCameraGroups(): Promise<CameraGroup[]> {
  const res = await api.get('/cameras/groups');
  return res.data;
}

export async function fetchCameraStatus(id: number): Promise<any> {
  const res = await api.get(`/cameras/${id}/status`);
  return res.data;
}

export async function logCameraView(id: number): Promise<any> {
  const res = await api.post(`/cameras/${id}/view`);
  return res.data;
}

export async function createCamera(data: Partial<CameraConfiguration>): Promise<CameraConfiguration> {
  const res = await api.post('/cameras', data);
  return res.data;
}

// ---- Reports ----
export async function submitReport(data: Partial<CommunityReport>): Promise<CommunityReport> {
  const res = await api.post('/reports', data);
  return res.data;
}

export async function fetchReports(status?: string): Promise<CommunityReport[]> {
  const res = await api.get('/reports', { params: { status } });
  return res.data;
}

// ---- Notifications ----
export async function fetchNotificationPreferences(): Promise<NotificationPreference[]> {
  const res = await api.get('/notifications/preferences');
  return res.data;
}

export async function updateNotificationPreference(id: number, data: Partial<NotificationPreference>): Promise<NotificationPreference> {
  const res = await api.put(`/notifications/preferences/${id}`, data);
  return res.data;
}

export async function fetchNotificationHistory(): Promise<NotificationHistory[]> {
  const res = await api.get('/notifications/history');
  return res.data;
}

export async function fetchUnreadCount(): Promise<{ count: number }> {
  const res = await api.get('/notifications/unread-count');
  return res.data;
}

// ---- Health ----
export async function fetchSystemHealth(): Promise<SystemHealth> {
  const res = await api.get('/system/health');
  return res.data;
}

// ---- Auth ----
export async function getCurrentUser(): Promise<any> {
  const res = await api.get('/auth/me');
  return res.data;
}

export default api;
