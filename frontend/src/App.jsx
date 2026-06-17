import React from 'react'
import { Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import RulesList from './pages/RulesList'
import RuleEditor from './pages/RuleEditor'
import Evaluate from './pages/Evaluate'
import Logs from './pages/Logs'
import Analytics from './pages/Analytics'

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/login" replace />
  return children
}

function Sidebar() {
  const navigate = useNavigate()

  function handleLogout() {
    localStorage.removeItem('token')
    navigate('/login')
  }

  return (
    <nav className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-brand-icon">RE</span>
        <span className="sidebar-brand-text">Rules Engine</span>
      </div>
      <div className="sidebar-nav">
        <NavLink to="/rules" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
          Rules
        </NavLink>
        <NavLink to="/evaluate" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
          Evaluate
        </NavLink>
        <NavLink to="/logs" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
          Logs
        </NavLink>
        <NavLink to="/analytics" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
          Analytics
        </NavLink>
      </div>
      <div className="sidebar-footer">
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  )
}

function Layout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/rules" element={
        <ProtectedRoute>
          <Layout><RulesList /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/rules/new" element={
        <ProtectedRoute>
          <Layout><RuleEditor /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/rules/:id/edit" element={
        <ProtectedRoute>
          <Layout><RuleEditor /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/evaluate" element={
        <ProtectedRoute>
          <Layout><Evaluate /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/logs" element={
        <ProtectedRoute>
          <Layout><Logs /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/analytics" element={
        <ProtectedRoute>
          <Layout><Analytics /></Layout>
        </ProtectedRoute>
      } />
      <Route path="*" element={<Navigate to="/rules" replace />} />
    </Routes>
  )
}
