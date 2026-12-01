import { useState, useEffect } from 'react';
import { useApp } from '../../store/AppContext';
import { fetchLatestBriefing, generateBriefing } from '../../services/api';
import type { Briefing } from '../../types';
import { Brain, RefreshCw, Clock, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';

export function BriefingPanel() {
  const { selectedRegion } = useApp();
  const [briefing, setBriefing] = useState<Briefing | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadBriefing = async () => {
    setLoading(true);
    try {
      const b = await fetchLatestBriefing(selectedRegion);
      setBriefing(b);
    } catch (e) {
      console.error('Failed to load briefing:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBriefing();
  }, [selectedRegion]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const b = await generateBriefing(selectedRegion, 24);
      setBriefing(b);
    } catch (e) {
      console.error('Failed to generate briefing:', e);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="panel rounded-sm border border-spider-border overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-spider-border bg-spider-surface-2/50">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-spider-crimson" />
          <span className="text-xs font-mono font-semibold text-spider-text uppercase tracking-wider">AI Briefing</span>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="p-1 text-spider-text-muted hover:text-spider-crimson transition-colors disabled:opacity-50"
          title="Generate new briefing"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Content */}
      <div className="p-3 max-h-64 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-4">
            <div className="w-5 h-5 border-2 border-spider-crimson/30 border-t-spider-crimson rounded-full animate-spin" />
          </div>
        ) : briefing ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-3"
          >
            {/* Stats */}
            <div className="grid grid-cols-3 gap-2">
              <div className="text-center p-2 bg-spider-bg rounded-sm border border-spider-border">
                <p className="text-lg font-bold text-spider-text font-mono">{briefing.incident_count}</p>
                <p className="text-[9px] text-spider-text-muted uppercase">Incidents</p>
              </div>
              <div className="text-center p-2 bg-spider-bg rounded-sm border border-spider-border">
                <p className="text-lg font-bold text-spider-success font-mono">{briefing.verified_count}</p>
                <p className="text-[9px] text-spider-text-muted uppercase">Verified</p>
              </div>
              <div className="text-center p-2 bg-spider-bg rounded-sm border border-spider-border">
                <p className="text-lg font-bold text-spider-crimson font-mono">{briefing.cyber_advisory_count}</p>
                <p className="text-[9px] text-spider-text-muted uppercase">Cyber</p>
              </div>
            </div>

            {/* Region + time */}
            <div className="flex items-center gap-3 text-[10px] text-spider-text-muted">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {briefing.region.split(',')[0]}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {briefing.generated_at ? new Date(briefing.generated_at).toLocaleString('en-IN') : 'N/A'}
              </span>
              {briefing.is_simulated && <span className="simulated-badge">SIM</span>}
            </div>

            {/* Content */}
            <div className="text-xs text-spider-text-dim leading-relaxed whitespace-pre-wrap">
              {briefing.content}
            </div>
          </motion.div>
        ) : (
          <div className="text-center py-4 text-spider-text-muted text-xs">
            No briefing available. Click refresh to generate one.
          </div>
        )}
      </div>
    </div>
  );
}
