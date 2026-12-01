import { useState } from 'react';
import { useApp } from '../store/AppContext';
import { fetchMonitoringAreas, createMonitoringArea, updateMonitoringArea, deleteMonitoringArea, fetchNotificationPreferences, updateNotificationPreference } from '../services/api';
import { useEffect } from 'react';
import { Settings as SettingsIcon, MapPin, Bell, Moon, Monitor, Shield, Plus, Trash2, Save } from 'lucide-react';

export function SettingsPage() {
  const { monitoringAreas, refreshMonitoringAreas, reducedMotion, setReducedMotion } = useApp();
  const [prefs, setPrefs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'general' | 'monitoring' | 'notifications' | 'appearance' | 'privacy'>('general');

  useEffect(() => {
    fetchNotificationPreferences().then(setPrefs).catch(() => {});
  }, []);

  const tabs = [
    { id: 'general', label: 'General', icon: SettingsIcon },
    { id: 'monitoring', label: 'Monitoring', icon: MapPin },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'appearance', label: 'Appearance', icon: Monitor },
    { id: 'privacy', label: 'Privacy', icon: Shield },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <SettingsIcon className="w-5 h-5 text-spider-crimson" />
          <div>
            <h1 className="text-sm font-bold text-spider-text tracking-wider">SETTINGS</h1>
            <p className="text-[10px] text-spider-text-muted">Configure your SPIDER-SENSE experience</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 border-b border-spider-border">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 text-xs font-mono transition-colors border-b-2 ${
                  activeTab === tab.id
                    ? 'border-spider-crimson text-spider-crimson'
                    : 'border-transparent text-spider-text-muted hover:text-spider-text'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* General */}
        {activeTab === 'general' && (
          <div className="panel rounded-sm border border-spider-border p-4 space-y-4">
            <h2 className="text-xs font-mono font-semibold text-spider-text uppercase">General Settings</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-spider-text">Default Region</p>
                  <p className="text-[10px] text-spider-text-muted">Kanpur, Uttar Pradesh, India</p>
                </div>
                <span className="text-xs text-spider-text-dim font-mono">KANPUR</span>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-spider-text">Demo Mode</p>
                  <p className="text-[10px] text-spider-text-muted">Using simulated data for demonstration</p>
                </div>
                <span className="simulated-badge">ACTIVE</span>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-spider-text">Data Retention</p>
                  <p className="text-[10px] text-spider-text-muted">How long to keep incident data</p>
                </div>
                <select className="bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text-dim px-2 py-1">
                  <option>30 days</option>
                  <option>90 days</option>
                  <option>1 year</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Monitoring Areas */}
        {activeTab === 'monitoring' && (
          <div className="space-y-4">
            <div className="panel rounded-sm border border-spider-border p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-mono font-semibold text-spider-text uppercase">Monitoring Areas</h2>
                <button className="flex items-center gap-1 px-3 py-1.5 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson text-xs font-mono rounded-sm hover:bg-spider-crimson/30">
                  <Plus className="w-3.5 h-3.5" /> Add Area
                </button>
              </div>
              <div className="space-y-2">
                {monitoringAreas.map(area => (
                  <div key={area.id} className="flex items-center justify-between p-3 bg-spider-bg border border-spider-border rounded-sm">
                    <div>
                      <p className="text-sm text-spider-text">{area.name}</p>
                      <p className="text-[10px] text-spider-text-muted">{area.region} • {area.radius_km}km radius</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-mono ${area.is_active ? 'text-spider-success' : 'text-spider-text-muted'}`}>
                        {area.is_active ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                      <button
                        onClick={async () => { await updateMonitoringArea(area.id, { is_active: !area.is_active }); refreshMonitoringAreas(); }}
                        className="px-2 py-1 text-[10px] font-mono border border-spider-border rounded-sm text-spider-text-dim hover:border-spider-crimson/50"
                      >
                        {area.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        onClick={async () => { await deleteMonitoringArea(area.id); refreshMonitoringAreas(); }}
                        className="p-1 text-spider-text-muted hover:text-spider-error"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Notifications */}
        {activeTab === 'notifications' && (
          <div className="panel rounded-sm border border-spider-border p-4">
            <h2 className="text-xs font-mono font-semibold text-spider-text uppercase mb-4">Notification Preferences</h2>
            <div className="space-y-3">
              {prefs.length === 0 ? (
                <p className="text-sm text-spider-text-muted">No notification preferences configured.</p>
              ) : (
                prefs.map(pref => (
                  <div key={pref.id} className="flex items-center justify-between p-3 bg-spider-bg border border-spider-border rounded-sm">
                    <div>
                      <p className="text-sm text-spider-text capitalize">{pref.channel}</p>
                      <p className="text-[10px] text-spider-text-muted">
                        Min severity: {pref.min_severity} • Min verification: {pref.min_verification}
                      </p>
                    </div>
                    <button
                      onClick={async () => { await updateNotificationPreference(pref.id, { is_enabled: !pref.is_enabled }); setPrefs(await fetchNotificationPreferences()); }}
                      className={`px-3 py-1 text-[10px] font-mono rounded-sm border ${
                        pref.is_enabled
                          ? 'bg-spider-success/20 border-spider-success/40 text-spider-success'
                          : 'bg-spider-surface-2 border-spider-border text-spider-text-muted'
                      }`}
                    >
                      {pref.is_enabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Appearance */}
        {activeTab === 'appearance' && (
          <div className="panel rounded-sm border border-spider-border p-4 space-y-4">
            <h2 className="text-xs font-mono font-semibold text-spider-text uppercase">Appearance</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-spider-text">Reduced Motion</p>
                  <p className="text-[10px] text-spider-text-muted">Disable animations for accessibility</p>
                </div>
                <button
                  onClick={() => setReducedMotion(!reducedMotion)}
                  className={`w-12 h-6 rounded-full transition-colors ${reducedMotion ? 'bg-spider-crimson' : 'bg-spider-surface-3'}`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full transition-transform ${reducedMotion ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-spider-text">Map Style</p>
                  <p className="text-[10px] text-spider-text-muted">Dark Matter (current)</p>
                </div>
                <span className="text-xs text-spider-text-dim font-mono">DARK</span>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-spider-text">Radar Animation</p>
                  <p className="text-[10px] text-spider-text-muted">Ambient radar scan overlay</p>
                </div>
                <span className="text-xs text-spider-text-dim font-mono">ENABLED</span>
              </div>
            </div>
          </div>
        )}

        {/* Privacy */}
        {activeTab === 'privacy' && (
          <div className="panel rounded-sm border border-spider-border p-4 space-y-4">
            <h2 className="text-xs font-mono font-semibold text-spider-text uppercase">Privacy & Security</h2>
            <div className="space-y-3">
              <div className="p-3 bg-spider-bg border border-spider-border rounded-sm">
                <p className="text-sm text-spider-text mb-1">Data Collection</p>
                <p className="text-[10px] text-spider-text-muted">
                  SPIDER-SENSE does not track individuals or collect precise location data without explicit consent.
                  Community reports are anonymized (reporter hash only).
                </p>
              </div>
              <div className="p-3 bg-spider-bg border border-spider-border rounded-sm">
                <p className="text-sm text-spider-text mb-1">Camera Access</p>
                <p className="text-[10px] text-spider-text-muted">
                  Only authorized cameras are accessible. No facial recognition, license plate recognition,
                  or individual tracking is performed.
                </p>
              </div>
              <div className="p-3 bg-spider-bg border border-spider-border rounded-sm">
                <p className="text-sm text-spider-text mb-1">Simulated Data</p>
                <p className="text-[10px] text-spider-text-muted">
                  Demo mode uses clearly labeled simulated data. Real integrations require live source connections.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
