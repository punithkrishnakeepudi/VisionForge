import { Link, useLocation, useParams } from 'react-router-dom'
import { useToast } from '../../store/toastStore.js'
import Toast from '../ui/Toast.jsx'

const NAV_ITEMS = [
  { to: '/dashboard', icon: '⊞', label: 'Dashboard', exact: true },
]

const PROJECT_NAV = [
  { suffix: '/dataset',  icon: '⊟', label: 'Dataset' },
  { suffix: '/annotate', icon: '✏', label: 'Annotate' },
  { suffix: '/versions', icon: '⊕', label: 'Versions' },
  { suffix: '/train',    icon: '⚡', label: 'Train' },
  { suffix: '/evaluate', icon: '◎', label: 'Evaluate' },
  { suffix: '/deploy',   icon: '→', label: 'Deploy' },
]

function Sidebar() {
  const location = useLocation()
  const { projectId } = useParams()

  return (
    <aside className="sidebar glass-panel">
      {/* Logo */}
      <div className="nav-logo">
        <div className="nav-logo-icon">⬡</div>
        <span className="nav-logo-text">VisionForge</span>
      </div>

      {/* Global Nav */}
      <div style={{ padding: '8px 0' }}>
        {NAV_ITEMS.map(item => {
          const isActive = location.pathname === item.to
          return (
            <Link key={item.to} to={item.to} className={`nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-item-icon" style={{ fontSize: 16 }}>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          )
        })}
      </div>

      {/* Project Nav */}
      {projectId && (
        <>
          <div className="nav-section">Current Project</div>
          {PROJECT_NAV.map(item => {
            const to = `/projects/${projectId}${item.suffix}`
            const isActive = location.pathname === to
            return (
              <Link key={to} to={to} className={`nav-item ${isActive ? 'active' : ''}`}>
                <span className="nav-item-icon" style={{ fontSize: 16 }}>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            )
          })}
        </>
      )}

      {/* Bottom: version */}
      <div style={{ marginTop: 'auto', padding: '12px 16px', borderTop: '1px solid var(--glass-border)' }}>
        <span className="text-muted text-xs font-mono">v0.1.0-alpha</span>
      </div>
    </aside>
  )
}

function TopHeader() {
  return (
    <header className="top-header">
      <div className="flex items-center gap-2 flex-1">
        <span className="text-muted text-sm">VisionForge</span>
        <span className="text-muted" style={{ opacity: 0.4 }}>/</span>
        <span className="text-secondary text-sm">Dashboard</span>
      </div>

      <div className="gpu-pill">
        <div className="gpu-dot glow-pulse-green" />
        <span>RTX 4090 — CUDA</span>
      </div>

      <div className="flex items-center gap-2 text-muted text-xs font-mono">
        <span>Disk</span>
        <div className="progress-glass" style={{ width: 80 }}>
          <div className="progress-fill" style={{ width: '45%' }} />
        </div>
        <span>45%</span>
      </div>

      <button className="btn-icon" title="Toggle theme">◐</button>
    </header>
  )
}

function StatusBar() {
  return (
    <div className="status-bar">
      <span className="ws-dot" />
      <span>Connected</span>
      <span style={{ opacity: 0.3 }}>|</span>
      <span>3 processes running</span>
      <span style={{ opacity: 0.3 }}>|</span>
      <span className="font-mono">v0.1.0</span>
    </div>
  )
}

export default function AppShell({ children }) {
  const { toasts } = useToast()

  return (
    <>
      {/* Background blobs */}
      <div className="parallax-blob blob-blue" />
      <div className="parallax-blob blob-violet" />
      <div className="parallax-blob blob-cyan" />

      <div className="app-shell">
        <Sidebar />
        <div className="main-area">
          <TopHeader />
          <main className="page-content">
            {children}
          </main>
          <StatusBar />
        </div>
      </div>

      {/* Toast notifications */}
      <div className="toast-container">
        {toasts.map(t => <Toast key={t.id} {...t} />)}
      </div>
    </>
  )
}
