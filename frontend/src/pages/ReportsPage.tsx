import { useState, useEffect } from 'react';
import { fetchReports } from '../services/api';
import { CommunityReportForm } from '../components/reports/CommunityReportForm';
import type { CommunityReport } from '../types';
import { FileText, MapPin, Clock, Plus } from 'lucide-react';

export function ReportsPage() {
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const data = await fetchReports('pending');
      setReports(data);
    } catch (e) {
      console.error('Failed to load reports:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-spider-crimson" />
            <div>
              <h1 className="text-sm font-bold text-spider-text tracking-wider">COMMUNITY REPORTS</h1>
              <p className="text-[10px] text-spider-text-muted">User-submitted incident reports (unverified)</p>
            </div>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-3 py-1.5 bg-spider-crimson/20 border border-spider-crimson/40 text-spider-crimson text-xs font-mono rounded-sm hover:bg-spider-crimson/30"
          >
            <Plus className="w-3.5 h-3.5" /> New Report
          </button>
        </div>

        {showForm && (
          <div className="mb-6">
            <CommunityReportForm onClose={() => { setShowForm(false); loadReports(); }} />
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-spider-crimson/30 border-t-spider-crimson rounded-full animate-spin" />
          </div>
        ) : reports.length === 0 ? (
          <div className="text-center py-12 text-spider-text-muted">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No community reports submitted yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map(report => (
              <div key={report.id} className="panel rounded-sm border border-spider-border p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-mono text-spider-text-muted uppercase">
                        {report.category.replace('_', ' ')}
                      </span>
                      <span className="simulated-badge">UNVERIFIED</span>
                      <span className="text-[10px] text-spider-text-muted">COMMUNITY SUBMITTED</span>
                    </div>
                    <h3 className="text-sm font-medium text-spider-text">{report.title}</h3>
                    {report.description && (
                      <p className="text-xs text-spider-text-dim mt-1 line-clamp-2">{report.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-[10px] text-spider-text-muted">
                      {report.approximate_location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {report.approximate_location}
                        </span>
                      )}
                      {report.reported_at && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(report.reported_at).toLocaleString('en-IN')}
                        </span>
                      )}
                      <span className="text-spider-orange">Status: {report.status}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
