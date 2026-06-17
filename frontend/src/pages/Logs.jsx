import React, { useEffect, useState } from 'react'
import api from '../api'

const LIMIT = 20

export default function Logs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [skip, setSkip] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [expanded, setExpanded] = useState(null)

  async function fetchLogs(newSkip) {
    setLoading(true)
    setError('')
    try {
      const data = await api.get('/logs', { params: { skip: newSkip, limit: LIMIT } })
      const items = Array.isArray(data) ? data : (data.items || data.logs || [])
      setLogs(items)
      setHasMore(items.length === LIMIT)
    } catch (err) {
      setError('Failed to load logs.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchLogs(0) }, [])

  function handlePrev() {
    const newSkip = Math.max(0, skip - LIMIT)
    setSkip(newSkip)
    setExpanded(null)
    fetchLogs(newSkip)
  }

  function handleNext() {
    const newSkip = skip + LIMIT
    setSkip(newSkip)
    setExpanded(null)
    fetchLogs(newSkip)
  }

  function toggleExpand(id) {
    setExpanded(prev => prev === id ? null : id)
  }

  function formatTs(str) {
    if (!str) return '-'
    try {
      return new Date(str).toLocaleString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
      })
    } catch {
      return str
    }
  }

  return (
    <div>
      <div className="page-header">
        <span className="page-title">Evaluation Logs</span>
      </div>

      {error && <div className="error-msg">{error}</div>}

      {loading ? (
        <div className="loading"><div className="spinner" /> Loading logs...</div>
      ) : logs.length === 0 ? (
        <div className="card">
          <div className="empty-state">No evaluation logs found.</div>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Matched Rules</th>
                  <th>Actions</th>
                  <th>Eval Time</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => {
                  const logId = log.id || log.evaluation_id
                  const isExp = expanded === logId
                  return (
                    <React.Fragment key={logId}>
                      <tr className="expandable" onClick={() => toggleExpand(logId)}>
                        <td style={{ fontSize: 12, color: '#94a3b8' }}>{formatTs(log.timestamp || log.created_at)}</td>
                        <td>
                          <span className="badge badge-success">
                            {log.matched_rules_count ?? (Array.isArray(log.matched_rules) ? log.matched_rules.length : '-')}
                          </span>
                        </td>
                        <td>
                          <span style={{ color: '#94a3b8', fontSize: 13 }}>
                            {log.actions_count ?? (Array.isArray(log.executed_actions) ? log.executed_actions.length : '-')}
                          </span>
                        </td>
                        <td>
                          {log.evaluation_time_ms !== undefined ? (
                            <span style={{ fontSize: 12, color: '#6366f1', fontFamily: 'monospace' }}>
                              {log.evaluation_time_ms} ms
                            </span>
                          ) : '-'}
                        </td>
                        <td style={{ color: isExp ? '#818cf8' : '#64748b', fontSize: 12 }}>
                          {isExp ? '▲ Hide' : '▼ Show'}
                        </td>
                      </tr>
                      {isExp && (
                        <tr className="expand-row">
                          <td colSpan={5}>
                            <div className="expand-content">
                              {log.context && (
                                <div style={{ marginBottom: 12 }}>
                                  <div className="result-label">Context</div>
                                  <pre className="json-block">{JSON.stringify(log.context, null, 2)}</pre>
                                </div>
                              )}
                              {log.matched_rules && Array.isArray(log.matched_rules) && log.matched_rules.length > 0 && (
                                <div style={{ marginBottom: 12 }}>
                                  <div className="result-label">Matched Rules</div>
                                  {log.matched_rules.map((r, i) => (
                                    <div key={i} className="action-exec-item">
                                      <span style={{ color: '#818cf8', fontWeight: 600 }}>
                                        {r.name || r.rule_name || r}
                                      </span>
                                      {r.priority !== undefined && (
                                        <span style={{ color: '#64748b', marginLeft: 8 }}>P{r.priority}</span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                              {log.executed_actions && Array.isArray(log.executed_actions) && log.executed_actions.length > 0 && (
                                <div>
                                  <div className="result-label">Executed Actions</div>
                                  {log.executed_actions.map((a, i) => (
                                    <div key={i} className="action-exec-item">
                                      <span style={{ color: '#818cf8', fontWeight: 600 }}>{a.type}</span>
                                      {a.params && (
                                        <span style={{ color: '#64748b', marginLeft: 8 }}>
                                          {JSON.stringify(a.params)}
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <button
              className="btn btn-sm btn-secondary"
              onClick={handlePrev}
              disabled={skip === 0 || loading}
            >
              Previous
            </button>
            <span className="pagination-info">
              {skip + 1} – {skip + logs.length}
            </span>
            <button
              className="btn btn-sm btn-secondary"
              onClick={handleNext}
              disabled={!hasMore || loading}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
