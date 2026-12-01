// SPIDER-SENSE Global State Store (React Context)
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Page, Incident, SystemHealth, MonitoringArea, NotificationHistory } from '../types';
import { fetchSystemHealth, fetchMonitoringAreas, fetchUnreadCount } from '../services/api';

interface AppState {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  selectedIncident: Incident | null;
  setSelectedIncident: (incident: Incident | null) => void;
  health: SystemHealth | null;
  refreshHealth: () => Promise<void>;
  monitoringAreas: MonitoringArea[];
  refreshMonitoringAreas: () => Promise<void>;
  unreadNotifications: number;
  refreshUnreadCount: () => Promise<void>;
  radarEnabled: boolean;
  setRadarEnabled: (enabled: boolean) => void;
  demoMode: boolean;
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
  selectedRegion: string;
  setSelectedRegion: (region: string) => void;
  mapCenter: { lat: number; lng: number; zoom: number };
  setMapCenter: (center: { lat: number; lng: number; zoom: number }) => void;
  mapRef: React.MutableRefObject<any>;
  time: Date;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentPage, setCurrentPage] = useState<Page>('radar');
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [monitoringAreas, setMonitoringAreas] = useState<MonitoringArea[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [radarEnabled, setRadarEnabled] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState('KANPUR, UTTAR PRADESH, INDIA');
  const [mapCenter, setMapCenter] = useState({ lat: 26.4499, lng: 80.3319, zoom: 12 });
  const [time, setTime] = useState(new Date());
  const mapRef = React.useRef<any>(null);

  const refreshHealth = useCallback(async () => {
    try {
      const h = await fetchSystemHealth();
      setHealth(h);
    } catch (e) {
      console.error('Failed to fetch health:', e);
    }
  }, []);

  const refreshMonitoringAreas = useCallback(async () => {
    try {
      const areas = await fetchMonitoringAreas();
      setMonitoringAreas(areas);
    } catch (e) {
      console.error('Failed to fetch monitoring areas:', e);
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const { count } = await fetchUnreadCount();
      setUnreadNotifications(count);
    } catch (e) {
      console.error('Failed to fetch unread count:', e);
    }
  }, []);

  // Initial data load
  useEffect(() => {
    refreshHealth();
    refreshMonitoringAreas();
    refreshUnreadCount();
  }, [refreshHealth, refreshMonitoringAreas, refreshUnreadCount]);

  // Clock update
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Health polling
  useEffect(() => {
    const interval = setInterval(refreshHealth, 30000);
    return () => clearInterval(interval);
  }, [refreshHealth]);

  // Notification polling
  useEffect(() => {
    const interval = setInterval(refreshUnreadCount, 60000);
    return () => clearInterval(interval);
  }, [refreshUnreadCount]);

  const value: AppState = {
    currentPage,
    setCurrentPage,
    selectedIncident,
    setSelectedIncident,
    health,
    refreshHealth,
    monitoringAreas,
    refreshMonitoringAreas,
    unreadNotifications,
    refreshUnreadCount,
    radarEnabled,
    setRadarEnabled,
    demoMode: health?.demo_mode ?? true,
    reducedMotion,
    setReducedMotion,
    selectedRegion,
    setSelectedRegion,
    mapCenter,
    setMapCenter,
    mapRef,
    time,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
