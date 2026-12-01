import { useApp } from '../../store/AppContext';
import { useState, useEffect } from 'react';
import { fetchIncidentSummary } from '../../services/api';
import { Activity, Database, Wifi, AlertTriangle } from 'lucide-react';

export function BottomTelemetry() {
  const { health, time } = useApp();
  const [summary, setSummary] = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const s = await fetchIncidentSummary();
        setSummary(s);
      } catch (e) {
        console.error('Failed to load summary:', e);
      }
    };
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, []);

  const statusColor = health?.status === 'operational' ? 'text-spider-success' :
                      health?.status === 'degraded' ? 'text-spider-warning' : 'text-spider-error';

  return (
    <footer className="h-8 bg-spider-surface border-t border-spider-border flex items-center justify-between px-4 shrink-0 z-40">
      {/* Left: System status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <div className={`w-2 h-2 rounded-full ${statusColor.replace('text-', 'bg-')} animate-pulse`} />
          <span className={`text-[10px] font-mono ${statusColor}`}>{health?.status?.toUpperCase() || 'LOADING'}</span>
        </div>
        <div className="hidden sm:flex items-center gap-1.5">
          <Database className="w-3 h-3 text-spider-text-muted" />
          <span className="text-[10px] text-spider-text-muted font-mono">DB: {health?.database?.toUpperCase() || 'N/A'}</span>
        </div>
        <div className="hidden sm:flex items-center gap-1.5">
          <Wifi className="w-3 h-3 text-spider-text-muted" />
          <span className="text-[10px] text-spider-text-muted font-mono">SRC: {health?.sources_active || 0}</span>
        </div>
      </div>

      {/* Center: Incident counts */}
      <div className="hidden md:flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <AlertTriangle className="w-3 h-3 text-spider-orange" />
          <span className="text-[10px] text-spider-text-dim font-mono">ACTIVE: {summary?.active || 0}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Activity className="w-3 h-3 text-spider-crimson" />
          <span className="text-[10px] text-spider-text-dim font-mono">24H: {summary?.last_24h || 0}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-spider-text-muted font-mono">VERIFIED: {summary?.verified || 0}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-spider-text-muted font-mono">UNVERIFIED: {summary?.unverified || 0}</span>
        </div>
      </div>

      {/* Right: Time + Version */}
      <div className="flex items-center gap-3">
        <span className="text-[10px] text-spider-text-muted font-mono">
          {time.toLocaleTimeString('en-IN', { hour12: false })}
        </span>
        <span className="text-[10px] text-spider-text-muted font-mono">v{health?.version || '1.0.0'}</span>
      </div>
    </footer>
  );
}
