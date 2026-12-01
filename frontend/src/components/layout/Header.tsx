import { useApp } from '../../store/AppContext';
import { Radar, Shield, Bell, User, Globe, Activity, Clock } from 'lucide-react';
import { useState, useEffect } from 'react';

export function Header() {
  const { health, selectedRegion, time, unreadNotifications, demoMode } = useApp();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const statusColor = health?.status === 'operational' ? 'text-spider-success' :
                      health?.status === 'degraded' ? 'text-spider-warning' : 'text-spider-error';

  const formatTime = (d: Date) => d.toLocaleTimeString('en-IN', { hour12: false });
  const formatDate = (d: Date) => d.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <header className="h-14 bg-spider-surface border-b border-spider-border flex items-center justify-between px-4 shrink-0 z-50">
      {/* Left: Logo + Region */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-spider-crimson rounded-sm flex items-center justify-center">
            <Radar className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-widest text-spider-text glow-text">RNA</h1>
            <p className="text-[10px] text-spider-text-muted tracking-wider">REGIONAL INTELLIGENCE</p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-spider-surface-2 rounded-sm border border-spider-border">
          <Globe className="w-3.5 h-3.5 text-spider-crimson" />
          <span className="text-xs text-spider-text-dim font-mono">{selectedRegion}</span>
        </div>
      </div>

      {/* Center: Status indicators */}
      <div className="hidden lg:flex items-center gap-6">
        <div className="flex items-center gap-2">
          <Activity className={`w-3.5 h-3.5 ${statusColor}`} />
          <span className={`text-xs font-mono ${statusColor}`}>{health?.status?.toUpperCase() || 'LOADING'}</span>
        </div>
        <div className="flex items-center gap-2">
          <Shield className="w-3.5 h-3.5 text-spider-info" />
          <span className="text-xs text-spider-text-dim font-mono">{health?.sources_active || 0} SOURCES</span>
        </div>
        {demoMode && (
          <div className="px-2 py-0.5 bg-spider-orange/20 border border-spider-orange/40 rounded-sm">
            <span className="text-[10px] text-spider-orange font-mono font-semibold">DEMO MODE</span>
          </div>
        )}
      </div>

      {/* Right: Time + Notifications + Profile */}
      <div className="flex items-center gap-4">
        <div className="hidden sm:flex flex-col items-end">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3 text-spider-text-muted" />
            <span className="text-sm font-mono text-spider-text">{formatTime(currentTime)}</span>
          </div>
          <span className="text-[10px] text-spider-text-muted">{formatDate(currentTime)}</span>
        </div>
        <button className="relative p-2 hover:bg-spider-surface-2 rounded-sm transition-colors">
          <Bell className="w-4.5 h-4.5 text-spider-text-dim" />
          {unreadNotifications > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-spider-crimson rounded-full text-[9px] flex items-center justify-center font-bold">
              {unreadNotifications}
            </span>
          )}
        </button>
        <div className="w-8 h-8 bg-spider-surface-3 rounded-sm flex items-center justify-center border border-spider-border">
          <User className="w-4 h-4 text-spider-text-dim" />
        </div>
      </div>
    </header>
  );
}
