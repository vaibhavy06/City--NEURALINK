import { useState } from 'react';
import { submitReport } from '../../services/api';
import type { IncidentCategory } from '../../types';
import { FileText, MapPin, Send, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const categories: { value: IncidentCategory; label: string }[] = [
  { value: 'road_accident', label: 'Road Accident' },
  { value: 'fire', label: 'Fire' },
  { value: 'public_safety', label: 'Public Safety' },
  { value: 'infrastructure_hazard', label: 'Infrastructure' },
  { value: 'weather_hazard', label: 'Weather' },
  { value: 'flooding', label: 'Flooding' },
  { value: 'public_disruption', label: 'Public Disruption' },
  { value: 'community_report', label: 'Community Report' },
];

export function CommunityReportForm({ onClose }: { onClose?: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IncidentCategory>('community_report');
  const [location, setLocation] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await submitReport({
        title,
        description,
        category,
        approximate_location: location,
        lat: lat ? parseFloat(lat) : undefined,
        lng: lng ? parseFloat(lng) : undefined,
      });
      setSubmitted(true);
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="panel rounded-sm border border-spider-border p-6 text-center"
      >
        <div className="w-12 h-12 bg-spider-success/20 rounded-full flex items-center justify-center mx-auto mb-3">
          <Send className="w-6 h-6 text-spider-success" />
        </div>
        <h3 className="text-sm font-semibold text-spider-text mb-1">Report Submitted</h3>
        <p className="text-xs text-spider-text-dim mb-4">
          Your report has been submitted for review. It is marked as <strong>UNVERIFIED</strong> and <strong>COMMUNITY SUBMITTED</strong>.
        </p>
        <button
          onClick={() => { setSubmitted(false); setTitle(''); setDescription(''); setLocation(''); setLat(''); setLng(''); if (onClose) onClose(); }}
          className="px-4 py-2 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson text-xs font-mono rounded-sm hover:bg-spider-crimson/30"
        >
          Submit Another
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="panel rounded-sm border border-spider-border p-4"
    >
      <div className="flex items-center gap-2 mb-4">
        <FileText className="w-4 h-4 text-spider-crimson" />
        <h3 className="text-xs font-mono font-semibold text-spider-text uppercase tracking-wider">Submit Community Report</h3>
      </div>

      <div className="mb-3 p-2 bg-spider-orange/10 border border-spider-orange/30 rounded-sm">
        <p className="text-[10px] text-spider-orange flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" />
          All community reports are marked UNVERIFIED. Do not include personal information or allegations against identifiable individuals.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-[10px] text-spider-text-muted uppercase block mb-1">Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Brief description of the incident"
            className="w-full px-3 py-2 bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50"
            maxLength={200}
          />
        </div>

        <div>
          <label className="text-[10px] text-spider-text-muted uppercase block mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as IncidentCategory)}
            className="w-full px-3 py-2 bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text focus:outline-none focus:border-spider-crimson/50"
          >
            {categories.map(c => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[10px] text-spider-text-muted uppercase block mb-1">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Provide details about what you observed..."
            rows={3}
            className="w-full px-3 py-2 bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50 resize-none"
            maxLength={2000}
          />
        </div>

        <div>
          <label className="text-[10px] text-spider-text-muted uppercase block mb-1 flex items-center gap-1">
            <MapPin className="w-3 h-3" /> Approximate Location
          </label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g., GT Road near Naveen Market"
            className="w-full px-3 py-2 bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50"
            maxLength={200}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-spider-text-muted uppercase block mb-1">Latitude (optional)</label>
            <input
              type="number"
              step="any"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="26.4499"
              className="w-full px-3 py-2 bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50"
            />
          </div>
          <div>
            <label className="text-[10px] text-spider-text-muted uppercase block mb-1">Longitude (optional)</label>
            <input
              type="number"
              step="any"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="80.3319"
              className="w-full px-3 py-2 bg-spider-bg border border-spider-border rounded-sm text-xs text-spider-text placeholder:text-spider-text-muted focus:outline-none focus:border-spider-crimson/50"
            />
          </div>
        </div>

        {error && (
          <p className="text-xs text-spider-error">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson text-xs font-mono rounded-sm hover:bg-spider-crimson/30 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {submitting ? (
            <div className="w-4 h-4 border-2 border-spider-crimson/30 border-t-spider-crimson rounded-full animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          Submit Report
        </button>
      </form>
    </motion.div>
  );
}
