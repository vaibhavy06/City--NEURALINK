import { useState, useEffect } from 'react';
import { fetchSources, fetchSourcesStatus, syncSource } from '../services/api';
import type { SourceConfiguration } from '../types';
import { Database, RefreshCw, CheckCircle, XCircle, AlertTriangle, Globe, FileText, Cloud, Radio, Shield, Users } from 'lucide-react';
import { motion } from 'framer-motion';

const typeIcons: Record<string, any> = {
  rss: FileText,
  api: Globe,
  government_advisory: Shield,
  weather: Cloud,
  community: Users,
  manual: FileText,
  simulated: Radio,
};

const statusColors: Record<string, string> = {
  real: 'text-spider-success',
  simulated: 'text-spider-orange',
  synthetic: 'text-spider-orange',
  unverified: 'text-spider-warning',
  error: 'text-spider-error',
  disabled: 'text-spider-text-muted',
};

export function SourcesPage() {
  const [sources, setSources] = useState<SourceConfiguration[]>([]);
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<number | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [srcData, statData] = await Promise.all([fetchSources(), fetchSourcesStatus()]);
      setSources(srcData);
      setStatus(statData);
    } catch (e) {
      console.error('Failed to load sources:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async (sourceId: number) => {
    setSyncing(sourceId);
    try {
      await syncSource(sourceId);
      await loadData();
    } catch (e) {
      console.error('Sync failed:', e);
    } finally {
      setSyncing(null);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-spider-crimson/30 border-t-spider-crimson rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Database className="w-5 h-5 text-spider-crimson" />
          <div>
            <h1 className="text-sm font-bold text-spider-text tracking-wider">SOURCE MANAGEMENT</h1>
            <p className="text-[10px] text-spider-text-muted">Data source configuration and status</p>
          </div>
        </div>
        {status && (
          <div className="flex items-center gap-4">
            <div className="text-center">
              <p className="text-lg font-bold text-spider-text font-mono">{status.total}</p>
              <p className="text-[9px] text-spider-text-muted uppercase">Total</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-spider-success font-mono">{status.enabled}</p>
              <p className="text-[9px] text-spider-text-muted uppercase">Enabled</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-spider-orange font-mono">{status.simulated}</p>
              <p className="text-[9px] text-spider-text-muted uppercase">Simulated</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-spider-info font-mono">{status.real}</p>
              <p className="text-[9px] text-spider-text-muted uppercase">Real</p>
            </div>
          </div>
        )}
      </div>

      {/* Sources grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sources.map((source) => {
          const Icon = typeIcons[source.source_type] || FileText;
          const isSimulated = source.is_simulated || source.data_status === 'simulated';

          return (
            <motion.div
              key={source.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`panel rounded-sm border p-4 ${
                isSimulated ? 'border-spider-orange/30' : 'border-spider-border'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-sm flex items-center justify-center ${
                    isSimulated ? 'bg-spider-orange/20' : 'bg-spider-crimson/20'
                  }`}>
                    <Icon className={`w-4 h-4 ${isSimulated ? 'text-spider-orange' : 'text-spider-crimson'}`} />
                  </div>
                  <div>
                    <h3 className="text-xs font-medium text-spider-text">{source.name}</h3>
                    <p className="text-[9px] text-spider-text-muted uppercase">{source.source_type.replace('_', ' ')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {isSimulated ? (
                    <span className="simulated-badge">SIM</span>
                  ) : source.data_status === 'real' ? (
                    <CheckCircle className="w-4 h-4 text-spider-success" />
                  ) : source.data_status === 'error' ? (
                    <XCircle className="w-4 h-4 text-spider-error" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-spider-warning" />
                  )}
                </div>
              </div>

              <div className="space-y-2 mb-3">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-spider-text-muted">Status</span>
                  <span className={`font-mono ${statusColors[source.data_status] || 'text-spider-text-dim'}`}>
                    {source.data_status.toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-spider-text-muted">Reports</span>
                  <span className="text-spider-text font-mono">{source.reports_ingested}</span>
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-spider-text-muted">Last Sync</span>
                  <span className="text-spider-text-dim font-mono">
                    {source.last_sync_at ? new Date(source.last_sync_at).toLocaleString('en-IN') : 'Never'}
                  </span>
                </div>
                {source.last_error && (
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-spider-text-muted">Error</span>
                    <span className="text-spider-error truncate max-w-[150px]">{source.last_error}</span>
                  </div>
                )}
              </div>

              {source.url && (
                <p className="text-[9px] text-spider-text-muted truncate mb-3">{source.url}</p>
              )}

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSync(source.id)}
                  disabled={syncing === source.id || !source.is_enabled}
                  className="flex-1 py-1.5 bg-spider-surface-2 border border-spider-border text-spider-text-dim text-[10px] font-mono rounded-sm hover:border-spider-crimson/50 transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
                >
                  {syncing === source.id ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3 h-3" />
                  )}
                  Sync
                </button>
                <button
                  className={`px-3 py-1.5 text-[10px] font-mono rounded-sm border ${
                    source.is_enabled
                      ? 'bg-spider-success/20 border-spider-success/40 text-spider-success'
                      : 'bg-spider-surface-2 border-spider-border text-spider-text-muted'
                  }`}
                >
                  {source.is_enabled ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
