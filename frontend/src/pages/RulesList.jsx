import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

export default function RulesList() {
  const navigate = useNavigate()
  const [rules, setRules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function fetchRules() {
    setLoading(true)
    try {
      const data = await api.get('/rules')
      setRules(Array.isArray(data) ? data : (data.items || data.rules || []))
    } catch (err) {
      setError('Failed to load rules.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchRules() }, [])

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete rule "${name}"?`)) return
    try {
      await api.delete(`/rules/${id}`)
      setRules(r => r.filter(x => x.id !== id))
    } catch (err) {
      alert('Failed to delete rule.')
    }
  }

  function formatDate(str) {
    if (!str) return '-'
    try {
      return new Date(str).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    } catch {
      return str
    }
  }

  return (
    <div>
      <div className="page-header">
        <span className="page-title">Rules</span>
        <button className="btn btn-primary" onClick={() => navigate('/rules/new')}>
          + Create New Rule
        </button>
      </div>

      {error && <div className="error-msg">{error}</div>}

      {loading ? (
        <div className="loading"><div className="spinner" /> Loading rules...</div>
      ) : rules.length === 0 ? (
        <div className="card">
          <div className="empty-state">No rules yet. Create your first rule to get started.</div>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Actions</th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rules.map(rule => (
                  <tr key={rule.id}>
                    <td>
                      <span
                        style={{ cursor: 'pointer', color: '#818cf8', fontWeight: 500 }}
                        onClick={() => navigate(`/rules/${rule.id}/edit`)}
                      >
                        {rule.name}
                      </span>
                    </td>
                    <td>
                      <span style={{
                        display: 'inline-block',
                        padding: '2px 8px',
                        borderRadius: '99px',
                        background: '#1e2540',
                        border: '1px solid #374151',
                        fontSize: '11px',
                        fontWeight: 700,
                        fontFamily: 'monospace',
                        color: '#a5b4fc',
                      }}>
                        P{rule.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${rule.is_active ? 'badge-success' : 'badge-gray'}`}>
                        {rule.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ color: '#94a3b8' }}>
                      {Array.isArray(rule.actions) ? rule.actions.length : '-'}
                    </td>
                    <td style={{ color: '#64748b', fontSize: '12px' }}>
                      {formatDate(rule.created_at)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => navigate(`/rules/${rule.id}/edit`)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(rule.id, rule.name)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
