import { useState, useEffect, useCallback } from 'react';
import { fetchCyberAdvisories, fetchCyberSummary } from '../services/api';
import type { CyberAdvisory, CyberCategory, RiskLevel } from '../types';
import { Shield, Search, AlertTriangle, ExternalLink, CheckCircle, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

const categories: CyberCategory[] = [
  'phishing', 'upi_fraud', 'digital_arrest', 'fake_job', 'investment_fraud',
  'malware', 'ransomware', 'vulnerability', 'data_breach',
  'security_advisory', 'cyber_news', 'awareness',
];

const riskLevels: RiskLevel[] = ['low', 'medium', 'high', 'critical'];

const riskColors: Record<string, string> = {
  critical: 'border-spider-error/50 bg-spider-error/5 text-spider-error',
  high: 'border-spider-orange/50 bg-spider-orange/5 text-spider-orange',
  medium: 'border-spider-info/50 bg-spider-info/5 text-spider-info',
  low: 'border-spider-success/50 bg-spider-success/5 text-spider-success',
};

export function CyberPage() {
  const [advisories, setAdvisories] = useState<CyberAdvisory[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('');
  const [riskLevel, setRiskLevel] = useState<string>('');
  const [selectedAdvisory, setSelectedAdvisory] = useState<CyberAdvisory | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page_size: 50 };
      if (search) params.search = search;
      if (category) params.category = category;
      if (riskLevel) params.risk_level = riskLevel;

      const [advData, sumData] = await Promise.all([
        fetchCyberAdvisories(params),
        fetchCyberSummary(),
      ]);
      setAdvisories(advData.items);
      setSummary(sumData);
    } catch (e) {
      console.error('Failed to load cyber data:', e);
    } finally {
      setLoading(false);
    }
  }, [search, category, riskLevel]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-spider-border bg-spider-surface">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-spider-crimson" />
            <div>
              <h1 className="text-sm font-bold text-spider-text tracking-wider">CYBER INTELLIGENCE</h1>
              <p className="text-[10px] text-spider-text-muted">Threat advisories and cybersecurity awareness</p>
            </div>
          </div>
          {summary && (
            <div className="flex items-center gap-4">
              <div className="text-center">
                <p className="text-lg font-bold text-spider-text font-mono">{summary.total}</p>
                <p className="text-[9px] text-spider-text-muted uppercase">Total</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-spider-error font-mono">{summary.high_risk}</p>
                <p className="text-[9px] text-spider-text-muted uppercase">High Risk</p>
              </div>
              {summary.simulated > 0 && (
                <span className="simulated-badge">SIMULATED DATA</span>
              )}
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 px-4 py-2 border-b border-spider-border bg-spider-surface/50">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-spider-text-muted" />
            <input
              type="text"
              placeholder="Search advisories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text-dim px-2 py-1.5 focus:outline-none focus:border-spider-crimson/50"
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c} value={c}>{c.replace('_', ' ')}</option>
            ))}
          </select>
          <select
            value={riskLevel}
            onChange={(e) => setRiskLevel(e.target.value)}
            className="bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text-dim px-2 py-1.5 focus:outline-none focus:border-spider-crimson/50"
          >
            <option value="">All Risk Levels</option>
            {riskLevels.map(r => (
              <option key={r} value={r}>{r.toUpperCase()}</option>
            ))}
          </select>
        </div>

        {/* Advisory list */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-spider-crimson/30 border-t-spider-crimson rounded-full animate-spin" />
            </div>
          ) : advisories.length === 0 ? (
            <div className="text-center py-12 text-spider-text-muted">
              <Shield className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No cyber advisories found.</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {advisories.map((advisory) => (
                <motion.div
                  key={advisory.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`panel rounded-sm border p-4 cursor-pointer transition-all hover:border-spider-crimson/30 ${
                    riskColors[advisory.risk_level] || 'border-spider-border'
                  }`}
                  onClick={() => setSelectedAdvisory(advisory)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-mono text-spider-text-muted uppercase">
                          {advisory.category.replace('_', ' ')}
                        </span>
                        {advisory.is_simulated && <span className="simulated-badge">SIM</span>}
                        <span className={`text-[10px] font-mono font-semibold uppercase ${
                          advisory.risk_level === 'critical' ? 'text-spider-error' :
                          advisory.risk_level === 'high' ? 'text-spider-orange' :
                          advisory.risk_level === 'medium' ? 'text-spider-info' : 'text-spider-success'
                        }`}>
                          {advisory.risk_level} RISK
                        </span>
                      </div>
                      <h3 className="text-sm font-medium text-spider-text mb-1">{advisory.title}</h3>
                      <p className="text-xs text-spider-text-dim line-clamp-2">{advisory.description}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="text-[10px] text-spider-text-muted">{advisory.source_name}</span>
                      {advisory.publication_date && (
                        <span className="text-[10px] text-spider-text-muted flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(advisory.publication_date).toLocaleDateString('en-IN')}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Advisory detail panel */}
      {selectedAdvisory && (
        <div className="w-96 border-l border-spider-border bg-spider-surface overflow-y-auto">
          <div className="p-4">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono text-spider-text-muted uppercase">
                    {selectedAdvisory.category.replace('_', ' ')}
                  </span>
                  {selectedAdvisory.is_simulated && <span className="simulated-badge">SIMULATED</span>}
                </div>
                <h2 className="text-base font-bold text-spider-text">{selectedAdvisory.title}</h2>
              </div>
              <button
                onClick={() => setSelectedAdvisory(null)}
                className="text-spider-text-muted hover:text-spider-text text-xl"
              >
                ×
              </button>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              <span className={`px-2 py-1 text-[10px] font-mono rounded-sm border ${riskColors[selectedAdvisory.risk_level]}`}>
                {selectedAdvisory.risk_level.toUpperCase()} RISK
              </span>
              <span className="px-2 py-1 text-[10px] font-mono rounded-sm border border-spider-border text-spider-text-dim">
                {selectedAdvisory.verification_status.replace('_', ' ').toUpperCase()}
              </span>
            </div>

            <div className="space-y-3 mb-4">
              <div>
                <p className="text-[10px] text-spider-text-muted uppercase mb-1">Source</p>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-spider-text">{selectedAdvisory.source_name}</span>
                  {selectedAdvisory.source_url && (
                    <a href={selectedAdvisory.source_url} target="_blank" rel="noopener noreferrer" className="text-spider-info hover:underline">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
              {selectedAdvisory.publication_date && (
                <div>
                  <p className="text-[10px] text-spider-text-muted uppercase mb-1">Published</p>
                  <p className="text-sm text-spider-text">{new Date(selectedAdvisory.publication_date).toLocaleString('en-IN')}</p>
                </div>
              )}
              {selectedAdvisory.geographic_relevance && (
                <div>
                  <p className="text-[10px] text-spider-text-muted uppercase mb-1">Geographic Relevance</p>
                  <p className="text-sm text-spider-text">{selectedAdvisory.geographic_relevance}</p>
                </div>
              )}
              {selectedAdvisory.affected_sector && (
                <div>
                  <p className="text-[10px] text-spider-text-muted uppercase mb-1">Affected Sector</p>
                  <p className="text-sm text-spider-text">{selectedAdvisory.affected_sector}</p>
                </div>
              )}
            </div>

            {selectedAdvisory.description && (
              <div className="mb-4">
                <h3 className="text-[10px] font-mono text-spider-text-muted uppercase tracking-wider mb-2">Description</h3>
                <p className="text-sm text-spider-text-dim leading-relaxed">{selectedAdvisory.description}</p>
              </div>
            )}

            {selectedAdvisory.ai_summary && (
              <div className="mb-4 p-3 bg-spider-surface-2/50 border border-spider-border rounded-sm">
                <h3 className="text-[10px] font-mono text-spider-crimson uppercase tracking-wider mb-2">AI Summary</h3>
                <p className="text-sm text-spider-text-dim leading-relaxed">{selectedAdvisory.ai_summary}</p>
              </div>
            )}

            {selectedAdvisory.recommended_actions && selectedAdvisory.recommended_actions.length > 0 && (
              <div className="mb-4">
                <h3 className="text-[10px] font-mono text-spider-success uppercase tracking-wider mb-2 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> Recommended Actions
                </h3>
                <ul className="space-y-1.5">
                  {selectedAdvisory.recommended_actions.map((action, i) => (
                    <li key={i} className="text-xs text-spider-text-dim flex items-start gap-2">
                      <span className="text-spider-success mt-0.5">•</span>
                      {action}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
