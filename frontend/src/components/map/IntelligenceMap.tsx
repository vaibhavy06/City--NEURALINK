import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useApp } from '../../store/AppContext';
import type { Incident, MonitoringArea, CameraConfiguration } from '../../types';

interface IntelligenceMapProps {
  incidents: Incident[];
  cameras?: CameraConfiguration[];
  monitoringAreas?: MonitoringArea[];
  onIncidentClick?: (incident: Incident) => void;
  onMapClick?: (lngLat: { lng: number; lat: number }) => void;
}

// Dark map style - CartoDB Dark Matter
const DARK_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

// Kanpur center
const KANPUR_CENTER: [number, number] = [80.3319, 26.4499];

export function IntelligenceMap({
  incidents,
  cameras = [],
  monitoringAreas = [],
  onIncidentClick,
  onMapClick,
}: IntelligenceMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const { mapCenter, setMapCenter, radarEnabled, reducedMotion, selectedIncident } = useApp();
  const [mapLoaded, setMapLoaded] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: DARK_STYLE,
      center: [mapCenter.lng, mapCenter.lat],
      zoom: mapCenter.zoom,
      attributionControl: false,
    });

    map.current.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.current.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

    // Add geolocation control for live GPS tracking
    const geolocate = new maplibregl.GeolocateControl({
      positionOptions: { enableHighAccuracy: true, timeout: 10000 },
      trackUserLocation: true,
    });
    map.current.addControl(geolocate, 'top-right');
    geolocate.on('trackuserlocationend', () => {
      // GPS tracking started
    });

    map.current.on('load', () => {
      setMapLoaded(true);
      // Add radar-like grid overlay
      addRadarGrid();
    });

    map.current.on('click', (e) => {
      if (onMapClick) {
        onMapClick({ lng: e.lngLat.lng, lat: e.lngLat.lat });
      }
    });

    map.current.on('moveend', () => {
      if (map.current) {
        const center = map.current.getCenter();
        setMapCenter({
          lat: center.lat,
          lng: center.lng,
          zoom: map.current.getZoom(),
        });
      }
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Add radar grid circles
  const addRadarGrid = () => {
    if (!map.current) return;

    // Add concentric circles around Kanpur center
    const center = KANPUR_CENTER;
    const radii = [2, 5, 10, 15, 20]; // km approx

    radii.forEach((r, i) => {
      // Create a circle polygon
      const circle = createCirclePolygon(center[0], center[1], r / 111.0); // rough km to degrees
      map.current!.addSource(`radar-circle-${i}`, {
        type: 'geojson',
        data: circle,
      });
      map.current!.addLayer({
        id: `radar-circle-layer-${i}`,
        type: 'line',
        source: `radar-circle-${i}`,
        paint: {
          'line-color': i === 2 ? 'rgba(196, 30, 58, 0.3)' : 'rgba(74, 158, 255, 0.15)',
          'line-width': i === 2 ? 1.5 : 1,
          'line-dasharray': [2, 2],
        },
      });
    });
  };

  // Update markers when incidents change
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Clear existing markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    // Add incident markers
    incidents.forEach(incident => {
      if (incident.lat == null || incident.lng == null) return;

      const el = document.createElement('div');
      el.className = 'incident-marker';
      const color = getSeverityColor(incident.severity);
      el.innerHTML = `
        <div class="relative">
          <div class="w-3 h-3 rounded-full ${incident.is_simulated ? 'border-2 border-dashed' : ''}"
               style="background: ${color}; box-shadow: 0 0 8px ${color};"></div>
          ${incident.is_simulated ? '<div class="absolute -top-1 -right-1 w-2 h-2 bg-spider-orange rounded-full"></div>' : ''}
        </div>
      `;

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([incident.lng, incident.lat])
        .addTo(map.current!);

      marker.getElement().addEventListener('click', (e) => {
        e.stopPropagation();
        if (onIncidentClick) onIncidentClick(incident);
      });

      markersRef.current.push(marker);
    });

    // Add camera markers
    cameras.forEach(camera => {
      if (camera.lat == null || camera.lng == null) return;
      if (camera.status === 'access_restricted') return; // Don't show restricted cameras

      const el = document.createElement('div');
      el.className = 'camera-marker';
      const statusColor = camera.status === 'online' ? '#00c853' : camera.status === 'connecting' ? '#ff8c00' : '#ff3d3d';
      el.innerHTML = `
        <div class="w-3 h-3 rounded-sm border"
             style="border-color: ${statusColor}; background: ${statusColor}20;"></div>
      `;

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([camera.lng, camera.lat])
        .addTo(map.current!);

      markersRef.current.push(marker);
    });

    // Add monitoring area circles
    monitoringAreas.forEach((area, i) => {
      if (!map.current) return;
      const sourceId = `monitoring-area-${area.id}`;
      const circle = createCirclePolygon(area.center_lng, area.center_lat, area.radius_km / 111.0);

      if (map.current.getSource(sourceId)) {
        map.current.removeLayer(`${sourceId}-fill`);
        map.current.removeLayer(`${sourceId}-outline`);
        map.current.removeSource(sourceId);
      }

      map.current.addSource(sourceId, {
        type: 'geojson',
        data: circle,
      });
      map.current.addLayer({
        id: `${sourceId}-fill`,
        type: 'fill',
        source: sourceId,
        paint: { 'fill-color': 'rgba(196, 30, 58, 0.1)' },
      });
      map.current.addLayer({
        id: `${sourceId}-outline`,
        type: 'line',
        source: sourceId,
        paint: { 'line-color': 'rgba(196, 30, 58, 0.4)', 'line-width': 1, 'line-dasharray': [3, 3] },
      });
    });

    // Fly to selected incident
    if (selectedIncident?.lat && selectedIncident?.lng) {
      map.current.flyTo({
        center: [selectedIncident.lng, selectedIncident.lat],
        zoom: 14,
        duration: reducedMotion ? 0 : 1000,
      });
    }
  }, [incidents, cameras, monitoringAreas, mapLoaded, onIncidentClick, selectedIncident, reducedMotion]);

  return (
    <div className="relative w-full h-full">
      <div ref={mapContainer} className="w-full h-full" />
      {/* Radar overlay */}
      {radarEnabled && (
        <div className="absolute top-4 right-4 w-32 h-32 pointer-events-none opacity-60">
          <div className="w-full h-full rounded-full border border-spider-crimson/30 bg-spider-bg/50 overflow-hidden">
            <div className="radar-scan-line" />
            {/* Grid lines */}
            <div className="absolute inset-0">
              <div className="absolute top-1/2 left-0 right-0 h-px bg-spider-crimson/10" />
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-spider-crimson/10" />
              <div className="absolute inset-0 rounded-full border border-spider-crimson/10" />
            </div>
          </div>
        </div>
      )}
      {/* Map controls overlay */}
      <div className="absolute bottom-4 left-4 flex gap-2">
        <button
          onClick={() => {
            map.current?.flyTo({ center: KANPUR_CENTER, zoom: 12, duration: 1000 });
          }}
          className="px-3 py-1.5 bg-spider-surface/90 border border-spider-border rounded-sm text-xs text-spider-text-dim hover:text-spider-text hover:border-spider-crimson/50 transition-colors"
        >
          Reset to Kanpur
        </button>
      </div>
    </div>
  );
}

function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'critical': return '#ff3d3d';
    case 'high': return '#ff8c00';
    case 'moderate': return '#4a9eff';
    case 'low': return '#00c853';
    default: return '#a0a0b0';
  }
}

function createCirclePolygon(lng: number, lat: number, radiusDeg: number): GeoJSON.Feature {
  const points: [number, number][] = [];
  const numPoints = 64;
  for (let i = 0; i <= numPoints; i++) {
    const angle = (i / numPoints) * 2 * Math.PI;
    points.push([
      lng + radiusDeg * Math.cos(angle),
      lat + radiusDeg * Math.sin(angle),
    ]);
  }
  return {
    type: 'Feature',
    geometry: {
      type: 'Polygon',
      coordinates: [points],
    },
    properties: {},
  };
}
