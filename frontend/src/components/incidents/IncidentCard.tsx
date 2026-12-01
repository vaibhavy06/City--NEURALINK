import type { Incident } from '../../types';
import { useApp } from '../../store/AppContext';
import { AlertTriangle, MapPin, Clock, Shield, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';

const severityColors: Record<string, string> = {
  critical: 'border-spider-error/50 bg-spider-error/5',
  high: 'border-spider-orange/50 bg-spider-orange/5',
  moderate: 'border-spider-info/50 bg-spider-info/5',
  low: 'border-spider-success/50 bg-spider-success/5',
};

const verificationLabels: Record<string, string> = {
  official: 'OFFICIAL', verified: 'VERIFIED', multiple_sources: 'MULTI-SRC',
  unverified: 'UNVERIFIED', disputed: 'DISPUTED', resolved: 'RESOLVED',
};

export function IncidentCard({ incident, compact = false }: { incident: Incident; compact?: boolean }) {
  const { setSelectedIncident, reducedMotion } = useApp();

  const timeAgo = incident.reported_at
    ? getTimeAgo(new Date(incident.reported_at))
    : 'Unknown';

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className={`
        border rounded-sm p-3 cursor-pointer transition-all duration-200
        hover:border-spider-crimson/50 hover:bg-spider-surface-2/50
        ${severityColors[incident.severity] || 'border-spider-border bg-spider-surface'}
        ${compact ? 'p-2' : ''}
      `}
      onClick={() => setSelectedIncident(incident)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono text-spider-text-muted uppercase tracking-wider">
              {incident.category.replace('_', ' ')}
            </span>
            {incident.is_simulated && <span className="simulated-badge">SIM</span>}
          </div>
          <h3 className={`font-medium text-spider-text leading-tight ${compact ? 'text-xs' : 'text-sm'}`}>
            {incident.title}
          </h3>
          {!compact && incident.description && (
            <p className="text-xs text-spider-text-dim mt-1 line-clamp-2">{incident.description}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className={`text-[10px] font-mono font-semibold uppercase ${getSeverityTextClass(incident.severity)}`}>
            {incident.severity}
          </span>
          <span className={`text-[10px] font-mono ${getVerificationTextClass(incident.verification_status)}`}>
            {verificationLabels[incident.verification_status] || incident.verification_status}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 mt-2 text-[10px] text-spider-text-muted">
        {incident.approximate_location && (
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            <span className="truncate max-w-[120px]">{incident.approximate_location}</span>
          </span>
        )}
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {timeAgo}
        </span>
        {incident.source_name && (
          <span className="flex items-center gap-1 truncate max-w-[100px]">
            <Shield className="w-3 h-3" />
            {incident.source_name}
          </span>
        )}
      </div>
    </motion.div>
  );
}

function getSeverityTextClass(severity: string): string {
  switch (severity) {
    case 'critical': return 'severity-critical';
    case 'high': return 'severity-high';
    case 'moderate': return 'severity-moderate';
    case 'low': return 'severity-low';
    default: return 'text-spider-text-muted';
  }
}

function getVerificationTextClass(verification: string): string {
  switch (verification) {
    case 'official': return 'verification-official';
    case 'verified': return 'verification-verified';
    case 'multiple_sources': return 'verification-multiple_sources';
    case 'unverified': return 'verification-unverified';
    case 'disputed': return 'verification-disputed';
    case 'resolved': return 'verification-resolved';
    default: return 'text-spider-text-muted';
  }
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}
