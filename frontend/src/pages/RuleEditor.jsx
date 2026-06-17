import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api'

let nodeIdCounter = 1
function genId() { return ++nodeIdCounter }

function makeGroup(logic = 'AND') {
  return { id: genId(), type: 'group', logic, conditions: [] }
}

function makeCondition() {
  return { id: genId(), type: 'condition', field: '', operator: 'eq', value: '' }
}

function serializeNode(node) {
  if (node.type === 'group') {
    return {
      type: 'group',
      logic: node.logic,
      conditions: node.conditions.map(serializeNode),
    }
  }
  return {
    type: 'condition',
    field: node.field,
    operator: node.operator,
    value: node.value,
  }
}

function deserializeNode(raw) {
  if (!raw) return makeGroup()
  if (raw.type === 'group') {
    return {
      id: genId(),
      type: 'group',
      logic: raw.logic || 'AND',
      conditions: (raw.conditions || []).map(deserializeNode),
    }
  }
  return {
    id: genId(),
    type: 'condition',
    field: raw.field || '',
    operator: raw.operator || 'eq',
    value: raw.value !== undefined ? String(raw.value) : '',
  }
}

function ConditionNode({ node, onChange, onRemove, depth }) {
  function updateLogic(logic) {
    onChange({ ...node, logic })
  }

  function updateChild(id, updated) {
    onChange({ ...node, conditions: node.conditions.map(c => c.id === id ? updated : c) })
  }

  function removeChild(id) {
    onChange({ ...node, conditions: node.conditions.filter(c => c.id !== id) })
  }

  function addCondition() {
    onChange({ ...node, conditions: [...node.conditions, makeCondition()] })
  }

  function addGroup() {
    onChange({ ...node, conditions: [...node.conditions, makeGroup()] })
  }

  function updateField(key, val) {
    onChange({ ...node, [key]: val })
  }

  const indent = depth > 0 ? { marginLeft: 16 } : {}

  if (node.type === 'group') {
    return (
      <div className="condition-group" style={indent}>
        <div className="condition-group-header">
          <select
            className="form-select"
            style={{ width: 80 }}
            value={node.logic}
            onChange={e => updateLogic(e.target.value)}
          >
            <option value="AND">AND</option>
            <option value="OR">OR</option>
          </select>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>Group</span>
          <div style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
            <button type="button" className="btn btn-sm btn-secondary" onClick={addCondition}>+ Condition</button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={addGroup}>+ Group</button>
            {onRemove && (
              <button type="button" className="btn btn-sm btn-danger" onClick={onRemove}>Remove</button>
            )}
          </div>
        </div>
        <div className="condition-group-children">
          {node.conditions.length === 0 && (
            <div style={{ fontSize: 12, color: '#64748b', padding: '4px 0' }}>No conditions. Add one above.</div>
          )}
          {node.conditions.map(child => (
            <ConditionNode
              key={child.id}
              node={child}
              onChange={updated => updateChild(child.id, updated)}
              onRemove={() => removeChild(child.id)}
              depth={depth + 1}
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="condition-leaf">
      <input
        className="form-input"
        style={{ flex: 2, minWidth: 120 }}
        placeholder="field"
        value={node.field}
        onChange={e => updateField('field', e.target.value)}
      />
      <select
        className="form-select"
        style={{ flex: 1.5, minWidth: 110 }}
        value={node.operator}
        onChange={e => updateField('operator', e.target.value)}
      >
        <option value="eq">eq (=)</option>
        <option value="neq">neq (!=)</option>
        <option value="gt">gt (&gt;)</option>
        <option value="lt">lt (&lt;)</option>
        <option value="gte">gte (&gt;=)</option>
        <option value="lte">lte (&lt;=)</option>
        <option value="contains">contains</option>
        <option value="not_contains">not_contains</option>
        <option value="in">in</option>
        <option value="not_in">not_in</option>
      </select>
      <input
        className="form-input"
        style={{ flex: 2, minWidth: 120 }}
        placeholder="value"
        value={node.value}
        onChange={e => updateField('value', e.target.value)}
      />
      {onRemove && (
        <button type="button" className="btn btn-sm btn-danger" onClick={onRemove}>Remove</button>
      )}
    </div>
  )
}

export default function RuleEditor() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = Boolean(id)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState(0)
  const [isActive, setIsActive] = useState(true)
  const [conditionTree, setConditionTree] = useState(makeGroup)
  const [actions, setActions] = useState([])
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEdit) return
    api.get(`/rules/${id}`)
      .then(rule => {
        setName(rule.name || '')
        setDescription(rule.description || '')
        setPriority(rule.priority ?? 0)
        setIsActive(rule.is_active !== false)
        setConditionTree(rule.condition_tree ? deserializeNode(rule.condition_tree) : makeGroup())
        setActions((rule.actions || []).map(a => ({
          id: genId(),
          type: a.type || '',
          params: typeof a.params === 'object' ? JSON.stringify(a.params, null, 2) : (a.params || '{}'),
        })))
      })
      .catch(() => setError('Failed to load rule.'))
      .finally(() => setLoading(false))
  }, [id, isEdit])

  function addAction() {
    setActions(a => [...a, { id: genId(), type: '', params: '{}' }])
  }

  function updateAction(actionId, key, val) {
    setActions(a => a.map(x => x.id === actionId ? { ...x, [key]: val } : x))
  }

  function removeAction(actionId) {
    setActions(a => a.filter(x => x.id !== actionId))
  }

  async function handleSave(e) {
    e.preventDefault()
    setError('')
    setSaving(true)

    let parsedActions = []
    for (const a of actions) {
      let params
      try {
        params = JSON.parse(a.params || '{}')
      } catch {
        setError(`Invalid JSON in action params for type "${a.type}"`)
        setSaving(false)
        return
      }
      parsedActions.push({ type: a.type, params })
    }

    const payload = {
      name,
      description,
      priority: Number(priority),
      is_active: isActive,
      condition_tree: serializeNode(conditionTree),
      actions: parsedActions,
    }

    try {
      if (isEdit) {
        await api.put(`/rules/${id}`, payload)
      } else {
        await api.post('/rules', payload)
      }
      navigate('/rules')
    } catch (err) {
      setError(err?.detail || err?.message || 'Save failed.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="loading"><div className="spinner" /> Loading...</div>

  return (
    <div>
      <div className="page-header">
        <span className="page-title">{isEdit ? 'Edit Rule' : 'Create Rule'}</span>
        <button className="btn btn-secondary" onClick={() => navigate('/rules')}>Cancel</button>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <form onSubmit={handleSave}>
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header"><span className="card-title">Basic Info</span></div>
          <div className="form-group">
            <label className="form-label">Name</label>
            <input
              className="form-input"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Rule name"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Optional description"
            />
          </div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <label className="form-label">Priority</label>
              <input
                className="form-input"
                type="number"
                value={priority}
                onChange={e => setPriority(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Active</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 0' }}>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={e => setIsActive(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: '#6366f1', cursor: 'pointer' }}
                />
                <span style={{ fontSize: 13, color: '#94a3b8' }}>{isActive ? 'Active' : 'Inactive'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <span className="card-title">Condition Tree</span>
            <span style={{ fontSize: 12, color: '#64748b' }}>Define when this rule matches</span>
          </div>
          <div className="condition-builder">
            <ConditionNode
              node={conditionTree}
              onChange={setConditionTree}
              onRemove={null}
              depth={0}
            />
          </div>
        </div>

        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <span className="card-title">Actions</span>
            <button type="button" className="btn btn-sm btn-secondary" onClick={addAction}>+ Add Action</button>
          </div>
          {actions.length === 0 && (
            <div className="empty-state" style={{ padding: '24px' }}>No actions. Add one to define what happens when the rule matches.</div>
          )}
          {actions.map(action => (
            <div key={action.id} className="action-item">
              <div className="action-item-fields">
                <div className="form-group" style={{ marginBottom: 8 }}>
                  <label className="form-label" style={{ fontSize: 12 }}>Type</label>
                  <input
                    className="form-input"
                    value={action.type}
                    onChange={e => updateAction(action.id, 'type', e.target.value)}
                    placeholder="e.g. send_email, add_tag, webhook"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: 12 }}>Params (JSON)</label>
                  <textarea
                    className="form-textarea"
                    value={action.params}
                    onChange={e => updateAction(action.id, 'params', e.target.value)}
                    placeholder="{}"
                    style={{ minHeight: 60, fontFamily: 'monospace', fontSize: 12 }}
                  />
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                style={{ marginTop: 24 }}
                onClick={() => removeAction(action.id)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/rules')}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Rule')}
          </button>
        </div>
      </form>
    </div>
  )
}
