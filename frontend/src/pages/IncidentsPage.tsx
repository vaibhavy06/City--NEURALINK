import { useState, useEffect } from 'react';
import { IncidentFeed } from '../components/incidents/IncidentFeed';
import { IncidentDetails } from '../components/incidents/IncidentDetails';
import { CommunityReportForm } from '../components/reports/CommunityReportForm';
import { fetchIncidentSummary } from '../services/api';
import { AlertTriangle, Plus, Filter } from 'lucide-react';

export function IncidentsPage() {
  const [summary, setSummary] = useState<any>(null);
  const [showReportForm, setShowReportForm] = useState(false);

  useEffect(() => {
    fetchIncidentSummary().then(setSummary).catch(() => {});
  }, []);

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Page header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-spider-border bg-spider-surface">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-spider-crimson" />
            <div>
              <h1 className="text-sm font-bold text-spider-text tracking-wider">INCIDENT INTELLIGENCE</h1>
              <p className="text-[10px] text-spider-text-muted">Public safety incidents and reports</p>
            </div>
          </div>
          <button
            onClick={() => setShowReportForm(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson text-xs font-mono rounded-sm hover:bg-spider-crimson/30 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Report Incident
          </button>
        </div>

        {/* Summary stats */}
        {summary && (
          <div className="flex items-center gap-6 px-4 py-2 border-b border-spider-border bg-spider-surface/50">
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-spider-text font-mono">{summary.total}</span>
              <span className="text-[10px] text-spider-text-muted uppercase">Total</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-spider-success font-mono">{summary.active}</span>
              <span className="text-[10px] text-spider-text-muted uppercase">Active</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-spider-info font-mono">{summary.verified}</span>
              <span className="text-[10px] text-spider-text-muted uppercase">Verified</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-spider-orange font-mono">{summary.unverified}</span>
              <span className="text-[10px] text-spider-text-muted uppercase">Unverified</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-spider-crimson font-mono">{summary.last_24h}</span>
              <span className="text-[10px] text-spider-text-muted uppercase">Last 24h</span>
            </div>
          </div>
        )}

        {/* Incident feed */}
        <div className="flex-1 overflow-hidden">
          <IncidentFeed compact={false} maxHeight="100%" />
        </div>
      </div>

      {/* Incident details panel */}
      <IncidentDetails />

      {/* Report form modal */}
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
