import React, { useState } from 'react'
import api from '../api'

const EXAMPLE_CONTEXT = JSON.stringify(
  { user_type: 'premium', order_value: 150, country: 'US' },
  null,
  2
)

export default function Evaluate() {
  const [contextInput, setContextInput] = useState(EXAMPLE_CONTEXT)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleEvaluate() {
    setError('')
    setResult(null)
    let parsed
    try {
      parsed = JSON.parse(contextInput)
    } catch {
      setError('Invalid JSON in context input.')
      return
    }
    setLoading(true)
    try {
      const data = await api.post('/evaluate', { context: parsed })
      setResult(data)
    } catch (err) {
      setError(err?.detail || err?.message || 'Evaluation failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <span className="page-title">Evaluate Rules</span>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <span className="card-title">Context Input</span>
        </div>
        <div className="form-group">
          <label className="form-label">Context JSON</label>
          <textarea
            className="form-textarea"
            value={contextInput}
            onChange={e => setContextInput(e.target.value)}
            style={{ minHeight: 160, fontFamily: 'monospace', fontSize: 13 }}
          />
        </div>
        {error && <div className="error-msg">{error}</div>}
        <button className="btn btn-primary" onClick={handleEvaluate} disabled={loading}>
          {loading ? 'Evaluating...' : 'Evaluate'}
        </button>
      </div>

      {result && (
        <div className="result-section">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <span className="card-title">Results</span>
            {result.evaluation_time_ms !== undefined && (
              <span className="time-badge">{result.evaluation_time_ms} ms</span>
            )}
          </div>

          {(!result.matched_rules || result.matched_rules.length === 0) ? (
            <div className="card">
              <div className="empty-state">No rules matched for the given context.</div>
            </div>
          ) : (
            <>
              <div className="card" style={{ marginBottom: 16 }}>
                <div className="result-label">Matched Rules ({result.matched_rules.length})</div>
                {result.matched_rules.map((r, i) => (
                  <div key={r.id || i} className="match-item">
                    <span style={{ fontWeight: 500 }}>{r.name}</span>
                    <span style={{
                      fontSize: 11,
                      color: '#a5b4fc',
                      background: '#1e2540',
                      border: '1px solid #374151',
                      borderRadius: 99,
                      padding: '2px 8px',
                      fontFamily: 'monospace',
                    }}>
                      P{r.priority}
                    </span>
                  </div>
                ))}
              </div>

              {result.executed_actions && result.executed_actions.length > 0 && (
                <div className="card">
                  <div className="result-label">Executed Actions ({result.executed_actions.length})</div>
                  {result.executed_actions.map((a, i) => (
                    <div key={i} className="action-exec-item">
                      <span style={{ color: '#818cf8', fontWeight: 600 }}>{a.type}</span>
                      {a.params && Object.keys(a.params).length > 0 && (
                        <span style={{ color: '#64748b', marginLeft: 8 }}>
                          {JSON.stringify(a.params)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
