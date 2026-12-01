import { useApp } from '../../store/AppContext';
import { fetchIncident, fetchCyberAdvisory } from '../../services/api';
import { useEffect, useState } from 'react';
import { X, ExternalLink, MapPin, Clock, Shield, Tag, AlertTriangle, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Incident } from '../../types';

export function IncidentDetails() {
  const { selectedIncident, setSelectedIncident } = useApp();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedIncident) {
      setIncident(selectedIncident);
      // Fetch full details
      fetchIncident(selectedIncident.id).then(setIncident).catch(() => {});
    } else {
      setIncident(null);
    }
  }, [selectedIncident]);

  if (!incident) return null;

  const getTimeAgo = (dateStr?: string) => {
    if (!dateStr) return 'Unknown';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 300 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 300 }}
        transition={{ duration: 0.2 }}
        className="fixed right-0 top-14 bottom-8 w-full max-w-md bg-spider-surface border-l border-spider-border z-50 overflow-y-auto"
      >
        <div className="p-4">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-mono text-spider-text-muted uppercase tracking-wider">
                  {incident.category.replace('_', ' ')}
                </span>
                {incident.is_simulated && <span className="simulated-badge">SIMULATED</span>}
              </div>
              <h2 className="text-lg font-bold text-spider-text leading-tight">{incident.title}</h2>
            </div>
            <button
              onClick={() => setSelectedIncident(null)}
              className="p-1.5 text-spider-text-muted hover:text-spider-text rounded-sm"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Status badges */}
          <div className="flex flex-wrap gap-2 mb-4">
            <span className={`px-2 py-1 text-[10px] font-mono rounded-sm border ${getSeverityBadgeClass(incident.severity)}`}>
              {incident.severity.toUpperCase()}
            </span>
            <span className={`px-2 py-1 text-[10px] font-mono rounded-sm border ${getVerificationBadgeClass(incident.verification_status)}`}>
              {incident.verification_status.replace('_', ' ').toUpperCase()}
            </span>
            <span className="px-2 py-1 text-[10px] font-mono rounded-sm border border-spider-border text-spider-text-dim">
              {incident.status.toUpperCase()}
            </span>
          </div>

          {/* Details */}
          <div className="space-y-3 mb-4">
            {incident.approximate_location && (
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-spider-crimson mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-spider-text-muted uppercase">Location</p>
                  <p className="text-sm text-spider-text">{incident.approximate_location}</p>
                </div>
              </div>
            )}
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-spider-crimson mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] text-spider-text-muted uppercase">Reported</p>
                <p className="text-sm text-spider-text">{getTimeAgo(incident.reported_at)} ({incident.reported_at ? new Date(incident.reported_at).toLocaleString('en-IN') : 'N/A'})</p>
              </div>
            </div>
            {incident.source_name && (
              <div className="flex items-start gap-2">
                <Shield className="w-4 h-4 text-spider-crimson mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-spider-text-muted uppercase">Source</p>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-spider-text">{incident.source_name}</p>
                    {incident.source_url && (
                      <a href={incident.source_url} target="_blank" rel="noopener noreferrer" className="text-spider-info hover:underline">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          {incident.description && (
            <div className="mb-4">
              <h3 className="text-[10px] font-mono text-spider-text-muted uppercase tracking-wider mb-2">Description</h3>
              <p className="text-sm text-spider-text-dim leading-relaxed">{incident.description}</p>
            </div>
          )}

          {/* AI Summary */}
          {incident.ai_summary && (
            <div className="mb-4 p-3 bg-spider-surface-2/50 border border-spider-border rounded-sm">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-3.5 h-3.5 text-spider-crimson" />
                <h3 className="text-[10px] font-mono text-spider-crimson uppercase tracking-wider">AI Summary</h3>
              </div>
              <p className="text-sm text-spider-text-dim leading-relaxed">{incident.ai_summary}</p>
            </div>
          )}

          {/* Tags */}
          {incident.tags && incident.tags.length > 0 && (
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Tag className="w-3.5 h-3.5 text-spider-text-muted" />
                <h3 className="text-[10px] font-mono text-spider-text-muted uppercase tracking-wider">Tags</h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {incident.tags.map((tag, i) => (
                  <span key={i} className="px-2 py-0.5 bg-spider-surface-2 border border-spider-border rounded-sm text-[10px] text-spider-text-dim">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Sources */}
          {incident.sources && incident.sources.length > 0 && (
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-3.5 h-3.5 text-spider-text-muted" />
                <h3 className="text-[10px] font-mono text-spider-text-muted uppercase tracking-wider">Sources ({incident.sources.length})</h3>
              </div>
              <div className="space-y-2">
                {incident.sources.map((src) => (
                  <div key={src.id} className="flex items-center justify-between p-2 bg-spider-bg border border-spider-border rounded-sm">
                    <div>
                      <p className="text-xs text-spider-text">{src.source_name}</p>
                      {src.published_at && (
                        <p className="text-[10px] text-spider-text-muted">{new Date(src.published_at).toLocaleString('en-IN')}</p>
                      )}
                    </div>
                    {src.source_url && (
                      <a href={src.source_url} target="_blank" rel="noopener noreferrer" className="text-spider-info hover:underline">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-4 border-t border-spider-border">
            <button className="flex-1 py-2 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson text-xs font-mono rounded-sm hover:bg-spider-crimson/30 transition-colors">
              Save Incident
            </button>
            <button className="flex-1 py-2 bg-spider-surface-2 border border-spider-border text-spider-text-dim text-xs font-mono rounded-sm hover:border-spider-crimson/50 transition-colors">
              View on Map
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function getSeverityBadgeClass(severity: string): string {
  switch (severity) {
    case 'critical': return 'border-spider-error/50 text-spider-error bg-spider-error/10';
    case 'high': return 'border-spider-orange/50 text-spider-orange bg-spider-orange/10';
    case 'moderate': return 'border-spider-info/50 text-spider-info bg-spider-info/10';
    case 'low': return 'border-spider-success/50 text-spider-success bg-spider-success/10';
    default: return 'border-spider-border text-spider-text-dim';
  }
}

function getVerificationBadgeClass(verification: string): string {
  switch (verification) {
    case 'official': return 'border-spider-success/50 text-spider-success bg-spider-success/10';
    case 'verified': return 'border-spider-info/50 text-spider-info bg-spider-info/10';
    case 'multiple_sources': return 'border-purple-500/50 text-purple-400 bg-purple-500/10';
    case 'unverified': return 'border-spider-orange/50 text-spider-orange bg-spider-orange/10';
    case 'disputed': return 'border-spider-error/50 text-spider-error bg-spider-error/10';
    case 'resolved': return 'border-spider-border text-spider-text-muted bg-spider-surface-2';
    default: return 'border-spider-border text-spider-text-dim';
  }
}
