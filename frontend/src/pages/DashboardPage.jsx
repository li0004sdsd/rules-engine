import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { rulesAPI, analyticsAPI } from '../services/api'
import { List, Play, ScrollText, BarChart2, TrendingUp, CheckCircle } from 'lucide-react'

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState(null)
  const [rules, setRules] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([analyticsAPI.get(), rulesAPI.list({ limit: 5 })])
      .then(([a, r]) => { setAnalytics(a); setRules(r) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loading"><div className="spinner" />加载中...</div>

  const stats = [
    { label: '规则总数', value: analytics?.total_rules ?? 0, icon: List, color: '#6366f1' },
    { label: '活跃规则', value: analytics?.active_rules ?? 0, icon: CheckCircle, color: '#10b981' },
    { label: '总评估次数', value: analytics?.total_evaluations ?? 0, icon: Play, color: '#3b82f6' },
    { label: '总匹配次数', value: analytics?.total_matches ?? 0, icon: TrendingUp, color: '#f59e0b' },
  ]

  return (
    <div>
      <div className="page-header">
        <div className="page-title">仪表盘</div>
        <div className="page-sub">营销自动化规则引擎概览</div>
      </div>

      <div className="grid-4 mb-4">
        {stats.map(s => (
          <div key={s.label} className="stat-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span className="stat-label">{s.label}</span>
              <s.icon size={18} color={s.color} />
            </div>
            <div className="stat-value">{s.value}</div>
            {s.label === '总评估次数' && analytics && (
              <div className="stat-sub">匹配率 {analytics.overall_match_rate}%</div>
            )}
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">最近规则</span>
            <button className="btn btn-sm btn-secondary" onClick={() => navigate('/rules')}>查看全部</button>
          </div>
          {rules.length === 0 ? (
            <div className="empty-state"><p>暂无规则，点击"查看全部"创建</p></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>规则名称</th>
                    <th>优先级</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map(r => (
                    <tr key={r.id}>
                      <td>{r.name}</td>
                      <td><span className="priority-badge" style={{ background: '#e0e7ff', color: '#4338ca' }}>P{r.priority}</span></td>
                      <td><span className={`badge ${r.is_active ? 'badge-success' : 'badge-gray'}`}>{r.is_active ? '活跃' : '禁用'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">触发最多的规则</span>
            <button className="btn btn-sm btn-secondary" onClick={() => navigate('/analytics')}>查看分析</button>
          </div>
          {!analytics?.top_triggered_rules?.length ? (
            <div className="empty-state"><p>暂无触发数据</p></div>
          ) : (
            <div>
              {analytics.top_triggered_rules.slice(0, 5).map((r, i) => (
                <div key={r.rule_id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: i < 4 ? '1px solid var(--border)' : 'none' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>{r.rule_name}</div>
                    <div className="text-sm text-muted">{r.total_evaluations} 次评估</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: 'var(--primary)', fontSize: 14 }}>{r.matched_count}</div>
                    <div className="text-sm text-muted">{r.match_rate}%</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {analytics?.conflicts?.length > 0 && (
        <div className="card mt-4">
          <div className="card-header">
            <span className="card-title" style={{ color: '#c2410c' }}>规则冲突检测</span>
            <span className="badge badge-warning">{analytics.conflicts.length} 个冲突</span>
          </div>
          {analytics.conflicts.slice(0, 3).map((c, i) => (
            <div key={i} className="conflict-item">
              <div className="conflict-title">{c.rule_name_1} vs {c.rule_name_2}</div>
              <div className="conflict-desc">{c.conflict_reason}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
