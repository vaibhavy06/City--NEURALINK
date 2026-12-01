import { useState, useEffect, useCallback } from 'react';
import { useApp } from '../store/AppContext';
import { IntelligenceMap } from '../components/map/IntelligenceMap';
import { IncidentFeed } from '../components/incidents/IncidentFeed';
import { IncidentDetails } from '../components/incidents/IncidentDetails';
import { BriefingPanel } from '../components/intelligence/BriefingPanel';
import { IntelligenceAssistant } from '../components/intelligence/IntelligenceAssistant';
import { CommunityReportForm } from '../components/reports/CommunityReportForm';
import { NotificationCenter } from '../components/notifications/NotificationCenter';
import { fetchIncidents, fetchCameras, fetchMonitoringAreas } from '../services/api';
import type { Incident, CameraConfiguration, MonitoringArea } from '../types';
import { Radar, Radio, Camera, Eye, EyeOff, Plus, Search, MapPin, Navigation } from 'lucide-react';
import { motion } from 'framer-motion';
import { fetchNearbyIncidents } from '../services/api';

export function RadarPage() {
  const { radarEnabled, setRadarEnabled, selectedIncident, setSelectedIncident, monitoringAreas } = useApp();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [cameras, setCameras] = useState<CameraConfiguration[]>([]);
  const [areas, setAreas] = useState<MonitoringArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [showReportForm, setShowReportForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [nearbyIncidents, setNearbyIncidents] = useState<any[]>([]);
  const [monitoringRadius, setMonitoringRadius] = useState(2); // km
  const [layerVisibility, setLayerVisibility] = useState({
    incidents: true,
    cameras: true,
    monitoringAreas: true,
    radar: true,
  });

  const loadData = useCallback(async () => {
    try {
      const [incData, camData, areaData] = await Promise.all([
        fetchIncidents({ page_size: 100, sort_by: 'reported_at', sort_order: 'desc' }),
        fetchCameras(),
        fetchMonitoringAreas(),
      ]);
      setIncidents(incData.items);
      setCameras(camData);
      setAreas(areaData);
    } catch (e) {
      console.error('Failed to load radar data:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // Poll for updates every 30 seconds
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [loadData]);

  // GPS tracking for nearby incidents
  useEffect(() => {
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        const loc = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };
        setUserLocation(loc);

        // Fetch nearby incidents within monitoring radius
        try {
          const nearby = await fetchNearbyIncidents(loc.lat, loc.lng, monitoringRadius);
          setNearbyIncidents(nearby.items || []);
        } catch (e) {
          console.error('Failed to fetch nearby incidents:', e);
        }
      },
      (error) => {
        console.error('GPS error:', error);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [monitoringRadius]);

  const filteredIncidents = incidents.filter(inc => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      inc.title.toLowerCase().includes(q) ||
      inc.description?.toLowerCase().includes(q) ||
      inc.approximate_location?.toLowerCase().includes(q) ||
      inc.category.toLowerCase().includes(q)
    );
  });

  const visibleIncidents = layerVisibility.incidents ? filteredIncidents : [];
  const visibleCameras = layerVisibility.cameras ? cameras : [];
  const visibleAreas = layerVisibility.monitoringAreas ? areas : [];

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Left Panel: Incident Feed */}
      <div className="w-80 border-r border-spider-border bg-spider-surface flex flex-col shrink-0">
        {/* Panel Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-spider-border">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-spider-crimson" />
            <span className="text-xs font-mono font-semibold text-spider-text uppercase tracking-wider">Live Feed</span>
          </div>
          <NotificationCenter />
        </div>

        {/* Search */}
        <div className="px-3 py-2 border-b border-spider-border">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-spider-text-muted" />
            <input
              type="text"
              placeholder="Search incidents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50"
            />
          </div>
        </div>

        {/* Nearby incidents (GPS-based) */}
        {userLocation && nearbyIncidents.length > 0 && (
          <div className="px-3 py-2 border-b border-spider-border bg-spider-info/5">
            <div className="flex items-center gap-2 mb-1">
              <Navigation className="w-3.5 h-3.5 text-spider-info" />
              <span className="text-[10px] font-mono text-spider-info uppercase">Nearby ({monitoringRadius}km)</span>
            </div>
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {nearbyIncidents.slice(0, 3).map((item: any) => (
                <div key={item.incident.id} className="text-[10px] text-spider-text-dim flex items-center gap-2">
                  <MapPin className="w-2.5 h-2.5 text-spider-crimson" />
                  <span className="truncate">{item.incident.title}</span>
                  <span className="text-spider-text-muted">{item.distance_km}km</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Layer toggles */}
        <div className="px-3 py-2 border-b border-spider-border">
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setLayerVisibility(prev => ({ ...prev, incidents: !prev.incidents }))}
              className={`px-2 py-1 text-[10px] font-mono rounded-sm border transition-colors ${
                layerVisibility.incidents
                  ? 'bg-spider-crimson/20 border-spider-crimson/40 text-spider-crimson'
                  : 'bg-spider-bg border-spider-border text-spider-text-muted'
              }`}
            >
              Incidents
            </button>
            <button
              onClick={() => setLayerVisibility(prev => ({ ...prev, cameras: !prev.cameras }))}
              className={`px-2 py-1 text-[10px] font-mono rounded-sm border transition-colors ${
                layerVisibility.cameras
                  ? 'bg-spider-info/20 border-spider-info/40 text-spider-info'
                  : 'bg-spider-bg border-spider-border text-spider-text-muted'
              }`}
            >
              Cameras
            </button>
            <button
              onClick={() => setLayerVisibility(prev => ({ ...prev, monitoringAreas: !prev.monitoringAreas }))}
              className={`px-2 py-1 text-[10px] font-mono rounded-sm border transition-colors ${
                layerVisibility.monitoringAreas
                  ? 'bg-spider-success/20 border-spider-success/40 text-spider-success'
                  : 'bg-spider-bg border-spider-border text-spider-text-muted'
              }`}
            >
              Zones
            </button>
            <button
              onClick={() => setRadarEnabled(!radarEnabled)}
              className={`px-2 py-1 text-[10px] font-mono rounded-sm border transition-colors ${
                radarEnabled
                  ? 'bg-spider-orange/20 border-spider-orange/40 text-spider-orange'
                  : 'bg-spider-bg border-spider-border text-spider-text-muted'
              }`}
            >
              Radar
            </button>
          </div>
        </div>

        {/* Incident Feed */}
        <div className="flex-1 overflow-hidden">
          <IncidentFeed compact={true} maxHeight="100%" />
        </div>

        {/* Report Button */}
        <div className="p-3 border-t border-spider-border">
          <button
            onClick={() => setShowReportForm(!showReportForm)}
            className="w-full py-2 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson text-xs font-mono rounded-sm hover:bg-spider-crimson/30 transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" />
            Report Incident
          </button>
        </div>
      </div>

      {/* Center: Map */}
      <div className="flex-1 relative overflow-hidden">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-spider-bg z-10">
            <div className="text-center">
              <div className="w-12 h-12 border-2 border-spider-crimson/30 border-t-spider-crimson rounded-full animate-spin mx-auto mb-4" />
              <p className="text-sm text-spider-text-dim font-mono">Initializing radar...</p>
            </div>
          </div>
        ) : (
          <IntelligenceMap
            incidents={visibleIncidents}
            cameras={visibleCameras}
            monitoringAreas={visibleAreas}
            onIncidentClick={setSelectedIncident}
          />
        )}

        {/* Map overlay info */}
        <div className="absolute top-4 left-4 panel rounded-sm px-3 py-2 border border-spider-border">
          <div className="flex items-center gap-2">
            <Radar className="w-4 h-4 text-spider-crimson" />
            <div>
              <p className="text-xs font-mono font-semibold text-spider-text">KANPUR SECTOR</p>
              <p className="text-[10px] text-spider-text-muted">{filteredIncidents.length} incidents tracked</p>
            </div>
          </div>
        </div>

        {/* Simulated data warning */}
        {incidents.some(i => i.is_simulated) && (
          <div className="absolute top-4 right-4 panel rounded-sm px-3 py-2 border border-spider-orange/30">
            <p className="text-[10px] text-spider-orange font-mono">SIMULATED DATA ACTIVE</p>
          </div>
        )}
      </div>

      {/* Right Panel: AI Briefing + Assistant */}
      <div className="w-96 border-l border-spider-border bg-spider-surface flex flex-col shrink-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          <BriefingPanel />
          <IntelligenceAssistant />
        </div>
      </div>

      {/* Incident Details Panel */}
      <IncidentDetails />

      {/* Report Form Modal */}
      {showReportForm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowReportForm(false)}>
          <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <CommunityReportForm onClose={() => setShowReportForm(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
