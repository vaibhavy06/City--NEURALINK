import { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../store/AppContext';
import { fetchIncidents } from '../../services/api';
import type { Incident, IncidentCategory, Severity, VerificationStatus } from '../../types';
import { IncidentCard } from './IncidentCard';
import { Search, Filter, X, RefreshCw } from 'lucide-react';

const categories: IncidentCategory[] = [
  'road_accident', 'fire', 'public_safety', 'infrastructure_hazard',
  'weather_hazard', 'flooding', 'public_disruption', 'official_emergency', 'community_report',
];

const severities: Severity[] = ['low', 'moderate', 'high', 'critical'];
const verifications: VerificationStatus[] = ['official', 'verified', 'multiple_sources', 'unverified', 'disputed', 'resolved'];

interface IncidentFeedProps {
  onIncidentSelect?: (incident: Incident) => void;
  compact?: boolean;
  maxHeight?: string;
}

export function IncidentFeed({ onIncidentSelect, compact = false, maxHeight = '100%' }: IncidentFeedProps) {
  const { setSelectedIncident } = useApp();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('');
  const [severity, setSeverity] = useState<string>('');
  const [verification, setVerification] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {
        page,
        page_size: compact ? 20 : 50,
        sort_by: 'reported_at',
        sort_order: 'desc',
      };
      if (search) params.search = search;
      if (category) params.category = category;
      if (severity) params.severity = severity;
      if (verification) params.verification_status = verification;

      const data = await fetchIncidents(params);
      setIncidents(data.items);
      setTotal(data.total);
    } catch (e) {
      console.error('Failed to load incidents:', e);
    } finally {
      setLoading(false);
    }
  }, [page, search, category, severity, verification, compact]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setSeverity('');
    setVerification('');
    setPage(1);
  };

  const hasFilters = search || category || severity || verification;

  return (
    <div className="flex flex-col h-full" style={{ maxHeight }}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-spider-border">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-mono font-semibold text-spider-text uppercase tracking-wider">Incident Feed</h2>
          <span className="text-[10px] text-spider-text-muted font-mono">({total})</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`p-1.5 rounded-sm transition-colors ${showFilters ? 'bg-spider-crimson/20 text-spider-crimson' : 'text-spider-text-muted hover:text-spider-text'}`}
          >
            <Filter className="w-4 h-4" />
          </button>
          <button
            onClick={loadIncidents}
            className="p-1.5 text-spider-text-muted hover:text-spider-text rounded-sm transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-3 py-2 border-b border-spider-border">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-spider-text-muted" />
          <input
            type="text"
            placeholder="Search incidents..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-8 pr-3 py-1.5 bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50"
          />
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="px-3 py-2 border-b border-spider-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-spider-text-muted uppercase">Filters</span>
            {hasFilters && (
              <button onClick={clearFilters} className="text-[10px] text-spider-crimson hover:underline flex items-center gap-1">
                <X className="w-3 h-3" /> Clear
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <select
              value={category}
              onChange={(e) => { setCategory(e.target.value); setPage(1); }}
              className="bg-spider-bg border border-spider-border rounded-sm text-[10px] text-spider-text-dim px-2 py-1 focus:outline-none focus:border-spider-crimson/50"
            >
              <option value="">All Categories</option>
              {categories.map(c => (
                <option key={c} value={c}>{c.replace('_', ' ')}</option>
              ))}
            </select>
            <select
              value={severity}
              onChange={(e) => { setSeverity(e.target.value); setPage(1); }}
              className="bg-spider-bg border border-spider-border rounded-sm text-[10px] text-spider-text-dim px-2 py-1 focus:outline-none focus:border-spider-crimson/50"
            >
              <option value="">All Severity</option>
              {severities.map(s => (
                <option key={s} value={s}>{s.toUpperCase()}</option>
              ))}
            </select>
            <select
              value={verification}
              onChange={(e) => { setVerification(e.target.value); setPage(1); }}
              className="bg-spider-bg border border-spider-border rounded-sm text-[10px] text-spider-text-dim px-2 py-1 focus:outline-none focus:border-spider-crimson/50"
            >
              <option value="">All Status</option>
              {verifications.map(v => (
                <option key={v} value={v}>{v.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Incident list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-6 h-6 border-2 border-spider-crimson/30 border-t-spider-crimson rounded-full animate-spin" />
          </div>
        ) : incidents.length === 0 ? (
          <div className="text-center py-8 text-spider-text-muted text-xs">
            No incidents found matching your criteria.
          </div>
        ) : (
          incidents.map(incident => (
            <IncidentCard
              key={incident.id}
              incident={incident}
              compact={compact}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      {!compact && total > 50 && (
        <div className="flex items-center justify-center gap-2 px-3 py-2 border-t border-spider-border">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-2 py-1 text-xs text-spider-text-dim disabled:opacity-30 hover:text-spider-text"
          >
            Prev
          </button>
          <span className="text-[10px] text-spider-text-muted font-mono">Page {page}</span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={page * 50 >= total}
            className="px-2 py-1 text-xs text-spider-text-dim disabled:opacity-30 hover:text-spider-text"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
