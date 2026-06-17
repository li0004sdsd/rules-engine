import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { authAPI } from '../services/api'
import useAuthStore from '../store/authStore'

export default function AuthPage() {
  const [tab, setTab] = useState('login')
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()

  function handleChange(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      let res
      if (tab === 'login') {
        res = await authAPI.login({ username: form.username, password: form.password })
      } else {
        if (!form.email) { toast.error('请输入邮箱'); setLoading(false); return }
        res = await authAPI.register(form)
      }
      setAuth(res.user, res.access_token)
      toast.success(tab === 'login' ? '登录成功' : '注册成功')
      navigate('/')
    } catch (err) {
      toast.error(err?.detail || '操作失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>营销自动化规则引擎</h1>
          <p>Marketing Automation Rules Engine</p>
        </div>
        <div className="auth-tabs">
          <button className={`auth-tab${tab === 'login' ? ' active' : ''}`} onClick={() => setTab('login')}>登录</button>
          <button className={`auth-tab${tab === 'register' ? ' active' : ''}`} onClick={() => setTab('register')}>注册</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">用户名</label>
            <input
              className="form-input"
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="输入用户名"
              required
            />
          </div>
          {tab === 'register' && (
            <div className="form-group">
              <label className="form-label">邮箱</label>
              <input
                className="form-input"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="输入邮箱"
              />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">密码</label>
            <input
              className="form-input"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="输入密码"
              required
            />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '11px' }} disabled={loading}>
            {loading ? '处理中...' : tab === 'login' ? '登录' : '注册'}
          </button>
        </form>
        <div className="auth-footer">
          {tab === 'login' ? '还没有账号？' : '已有账号？'}
          <button style={{ background: 'none', color: 'var(--primary)', fontWeight: 600, marginLeft: 4 }} onClick={() => setTab(tab === 'login' ? 'register' : 'login')}>
            {tab === 'login' ? '立即注册' : '去登录'}
          </button>
        </div>
      </div>
    </div>
  )
}
