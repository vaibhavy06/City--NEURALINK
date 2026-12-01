import { useState, useEffect } from 'react';
import { fetchAnalyticsOverview, fetchAnalyticsTrends } from '../services/api';
import type { AnalyticsOverview, AnalyticsTrends } from '../types';
import { BarChart3, TrendingUp, Shield, AlertTriangle, Camera, Database } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';

const COLORS = ['#c41e3a', '#ff8c00', '#4a9eff', '#00c853', '#a855f7', '#6a6a7a', '#e8e8f0'];

export function AnalyticsPage() {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [trends, setTrends] = useState<AnalyticsTrends | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [ov, tr] = await Promise.all([fetchAnalyticsOverview(), fetchAnalyticsTrends()]);
      setOverview(ov);
      setTrends(tr);
    } catch (e) {
      console.error('Failed to load analytics:', e);
    } finally {
      setLoading(false);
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
      <div className="flex items-center gap-3 mb-6">
        <BarChart3 className="w-5 h-5 text-spider-crimson" />
        <div>
          <h1 className="text-sm font-bold text-spider-text tracking-wider">ANALYTICS</h1>
          <p className="text-[10px] text-spider-text-muted">Data-driven insights from ingested sources</p>
        </div>
      </div>

      {/* Overview cards */}
      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="panel rounded-sm border border-spider-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-spider-crimson" />
              <span className="text-[10px] text-spider-text-muted uppercase">Total Incidents</span>
            </div>
            <p className="text-2xl font-bold text-spider-text font-mono">{overview.total_incidents}</p>
            <p className="text-[10px] text-spider-text-muted">{overview.active_incidents} active</p>
          </div>
          <div className="panel rounded-sm border border-spider-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-spider-info" />
              <span className="text-[10px] text-spider-text-muted uppercase">Cyber Advisories</span>
            </div>
            <p className="text-2xl font-bold text-spider-text font-mono">{overview.total_cyber_advisories}</p>
            <p className="text-[10px] text-spider-text-muted">{overview.verified_incidents} verified incidents</p>
          </div>
          <div className="panel rounded-sm border border-spider-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <Camera className="w-4 h-4 text-spider-orange" />
              <span className="text-[10px] text-spider-text-muted uppercase">Cameras</span>
            </div>
            <p className="text-2xl font-bold text-spider-text font-mono">{overview.total_cameras_online}</p>
            <p className="text-[10px] text-spider-text-muted">{overview.total_cameras_offline} offline</p>
          </div>
          <div className="panel rounded-sm border border-spider-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <Database className="w-4 h-4 text-spider-success" />
              <span className="text-[10px] text-spider-text-muted uppercase">Data Coverage</span>
            </div>
            <p className="text-2xl font-bold text-spider-text font-mono">{overview.real_data_count}</p>
            <p className="text-[10px] text-spider-text-muted">{overview.simulated_data_count} simulated</p>
          </div>
        </div>
      )}

      {/* Data coverage note */}
      {overview && (
        <div className="mb-6 p-3 bg-spider-info/10 border border-spider-info/30 rounded-sm">
          <p className="text-xs text-spider-info">{overview.data_coverage_note}</p>
        </div>
      )}

      {trends && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Incidents by category */}
          <div className="panel rounded-sm border border-spider-border p-4">
            <h3 className="text-xs font-mono font-semibold text-spider-text uppercase mb-4">Incidents by Category</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={trends.incidents_by_category}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" />
                <XAxis dataKey="category" tick={{ fill: '#6a6a7a', fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
                <YAxis tick={{ fill: '#6a6a7a', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ background: '#12121a', border: '1px solid #2a2a3a', borderRadius: 4 }}
                  labelStyle={{ color: '#e8e8f0', fontSize: 11 }}
                  itemStyle={{ color: '#a0a0b0', fontSize: 11 }}
                />
                <Bar dataKey="count" fill="#c41e3a" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Incidents by verification */}
          <div className="panel rounded-sm border border-spider-border p-4">
            <h3 className="text-xs font-mono font-semibold text-spider-text uppercase mb-4">Verification Status</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={trends.incidents_by_verification}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ category, count }) => `${category}: ${count}`}
                  labelLine={false}
                >
                  {trends.incidents_by_verification.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#12121a', border: '1px solid #2a2a3a', borderRadius: 4 }}
                  labelStyle={{ color: '#e8e8f0', fontSize: 11 }}
                  itemStyle={{ color: '#a0a0b0', fontSize: 11 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Incidents over time */}
          <div className="panel rounded-sm border border-spider-border p-4">
            <h3 className="text-xs font-mono font-semibold text-spider-text uppercase mb-4">Incidents Over Time (7 days)</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={trends.incidents_over_time}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" />
                <XAxis dataKey="date" tick={{ fill: '#6a6a7a', fontSize: 10 }} />
                <YAxis tick={{ fill: '#6a6a7a', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ background: '#12121a', border: '1px solid #2a2a3a', borderRadius: 4 }}
                  labelStyle={{ color: '#e8e8f0', fontSize: 11 }}
                  itemStyle={{ color: '#a0a0b0', fontSize: 11 }}
                />
                <Line type="monotone" dataKey="count" stroke="#c41e3a" strokeWidth={2} dot={{ fill: '#c41e3a', r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Cyber by category */}
          <div className="panel rounded-sm border border-spider-border p-4">
            <h3 className="text-xs font-mono font-semibold text-spider-text uppercase mb-4">Cyber Advisories by Category</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={trends.cyber_by_category}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" />
                <XAxis dataKey="category" tick={{ fill: '#6a6a7a', fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
                <YAxis tick={{ fill: '#6a6a7a', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ background: '#12121a', border: '1px solid #2a2a3a', borderRadius: 4 }}
                  labelStyle={{ color: '#e8e8f0', fontSize: 11 }}
                  itemStyle={{ color: '#a0a0b0', fontSize: 11 }}
                />
                <Bar dataKey="count" fill="#ff8c00" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Cyber by risk */}
          <div className="panel rounded-sm border border-spider-border p-4">
            <h3 className="text-xs font-mono font-semibold text-spider-text uppercase mb-4">Cyber Advisories by Risk Level</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={trends.cyber_by_risk}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ category, count }) => `${category}: ${count}`}
                  labelLine={false}
                >
                  {trends.cyber_by_risk.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#12121a', border: '1px solid #2a2a3a', borderRadius: 4 }}
                  labelStyle={{ color: '#e8e8f0', fontSize: 11 }}
                  itemStyle={{ color: '#a0a0b0', fontSize: 11 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Source distribution */}
          <div className="panel rounded-sm border border-spider-border p-4">
            <h3 className="text-xs font-mono font-semibold text-spider-text uppercase mb-4">Source Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={trends.source_distribution} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" />
                <XAxis type="number" tick={{ fill: '#6a6a7a', fontSize: 10 }} />
                <YAxis dataKey="category" type="category" tick={{ fill: '#6a6a7a', fontSize: 9 }} width={100} />
                <Tooltip
                  contentStyle={{ background: '#12121a', border: '1px solid #2a2a3a', borderRadius: 4 }}
                  labelStyle={{ color: '#e8e8f0', fontSize: 11 }}
                  itemStyle={{ color: '#a0a0b0', fontSize: 11 }}
                />
                <Bar dataKey="count" fill="#4a9eff" radius={[0, 2, 2, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
