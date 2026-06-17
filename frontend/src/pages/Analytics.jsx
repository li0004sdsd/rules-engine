import React, { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import api from '../api'

const COLORS = ['#6366f1', '#818cf8', '#a5b4fc', '#c7d2fe', '#4f46e5', '#4338ca', '#3730a3', '#312e81', '#1e1b4b', '#0f0e3a']

const DARK_TOOLTIP = {
  contentStyle: { background: '#1a1f2e', border: '1px solid #2d3748', borderRadius: 6 },
  labelStyle: { color: '#e2e8f0' },
  itemStyle: { color: '#a5b4fc' },
}

export default function Analytics() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/analytics')
      .then(d => setData(d))
      .catch(() => setError('Failed to load analytics.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loading"><div className="spinner" /> Loading analytics...</div>
  if (error) return <div className="error-msg" style={{ margin: 24 }}>{error}</div>
  if (!data) return null

  const topRules = (data.top_triggered_rules || []).slice(0, 10).map(r => ({
    name: r.rule_name || r.name || 'Unknown',
    count: r.matched_count || r.count || 0,
  }))

  const actionCounts = data.action_type_counts || data.action_counts || []
  const pieData = Array.isArray(actionCounts)
    ? actionCounts.map(a => ({ name: a.type || a.action_type || a.name, value: a.count || a.total || 0 }))
    : Object.entries(actionCounts).map(([name, value]) => ({ name, value }))

  const matchRate = data.overall_match_rate ?? data.match_rate ?? 0

  return (
    <div>
      <div className="page-header">
        <span className="page-title">Analytics</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Rules</div>
          <div className="stat-value">{data.total_rules ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Rules</div>
          <div className="stat-value" style={{ color: '#6ee7b7' }}>{data.active_rules ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Evaluations</div>
          <div className="stat-value">{data.total_evaluations ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Match Rate</div>
          <div className="stat-value" style={{ color: '#818cf8' }}>{matchRate}%</div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Top 10 Triggered Rules</span>
          </div>
          {topRules.length === 0 ? (
            <div className="empty-state">No rule trigger data available.</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={topRules} margin={{ top: 8, right: 8, left: 0, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip {...DARK_TOOLTIP} />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Action Execution by Type</span>
          </div>
          {pieData.length === 0 ? (
            <div className="empty-state">No action execution data available.</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={{ stroke: '#4b5563' }}
                >
                  {pieData.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip {...DARK_TOOLTIP} />
                <Legend
                  formatter={(val) => <span style={{ color: '#94a3b8', fontSize: 12 }}>{val}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {data.conflicts && data.conflicts.length > 0 && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-header">
            <span className="card-title" style={{ color: '#fcd34d' }}>Rule Conflicts</span>
            <span className="badge badge-warning">{data.conflicts.length} conflict{data.conflicts.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="conflicts-list">
            {data.conflicts.map((c, i) => (
              <div key={i} className="conflict-item">
                <div className="conflict-title">
                  {c.rule_name_1 || c.rule1} vs {c.rule_name_2 || c.rule2}
                </div>
                <div className="conflict-desc">
                  {c.conflict_reason || c.reason || `Both have priority ${c.priority}`}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
