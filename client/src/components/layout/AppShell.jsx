import { useState, useEffect } from 'react'
import { Link, useLocation, useParams, useNavigate } from 'react-router-dom'
import { 
  LayoutDashboard, 
  FolderOpen, 
  GitBranch, 
  Activity, 
  Network, 
  Rocket, 
  Settings,
  Moon,
  Zap,
  HardDrive,
  Cpu as CpuIcon,
  Search,
  Plus
} from 'lucide-react'
import { useHealth, useGpuInfo, useCreateProject } from '../../hooks/useApi.js'
import { useToast } from '../../store/toastStore.js'
import Toast from '../ui/Toast.jsx'
import NewProjectModal from '../modals/NewProjectModal.jsx'
import ProjectSidebar from './ProjectSidebar.jsx'

const NAV_ITEMS = [
  { to: '/home',      icon: LayoutDashboard, label: 'Home', exact: true },
  { to: '/projects',  icon: FolderOpen, label: 'Projects' },
  { to: '/workflows', icon: GitBranch, label: 'Workflows' },
  { to: '/models',    icon: Network, label: 'Models' },
  { to: '/deploy',    icon: Rocket, label: 'Deployments' },
]

function Sidebar() {
  const location = useLocation()
  const { data: health } = useHealth()
  const { data: gpu } = useGpuInfo()

  const diskUsedPercent = health?.disk ? (health.disk.used / health.disk.total) * 100 : 0
  const diskFreeGb = health?.disk ? (health.disk.free / (1024 ** 3)).toFixed(1) : 0

  return (
    <aside className="sidebar glass-panel">
      {/* Brand */}
      <div style={{ padding: '24px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="flex items-center gap-3">
          <div style={{ 
            width: 32, height: 32, 
            background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))', 
            borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 15px rgba(139, 92, 246, 0.3)'
          }}>
            <Zap size={18} fill="white" color="white" />
          </div>
          <span style={{ fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.03em' }}>VisionForge</span>
        </div>
      </div>

      <div className="divider" style={{ margin: '16px 16px 8px' }} />

      {/* Nav */}
      <nav style={{ flex: 1, padding: '0 0 20px' }}>
        {NAV_ITEMS.map(item => {
          const isActive = location.pathname === item.to || (item.to !== '/home' && location.pathname.startsWith(item.to))
          const Icon = item.icon
          return (
            <Link key={item.to} to={item.to} className={`nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={18} strokeWidth={2.5} />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* System Status / Bottom Actions */}
      <div style={{ marginTop: 'auto', padding: '16px' }}>
        <Link to="/settings" className="nav-item" style={{ margin: '0 0 16px' }}>
          <Settings size={18} strokeWidth={2.5} />
          <span>Settings</span>
        </Link>
        
        <div className="system-status-bar" style={{ borderRadius: 12, overflow: 'hidden' }}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: gpu?.available ? 'var(--neon-green)' : 'var(--neon-orange)' }} />
              <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                {gpu?.available ? 'GPU MODE' : 'CPU MODE'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 mb-3">
            <CpuIcon size={12} className="text-muted" />
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {gpu?.name || 'Local Infrastructure'}
            </span>
          </div>
          
          <div className="flex items-center justify-between mb-1">
            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>STORAGE</span>
            <span style={{ fontSize: '0.65rem', fontWeight: 600 }}>{diskFreeGb}GB FREE</span>
          </div>
          <div className="usage-bar-track">
            <div className="usage-bar-fill" style={{ width: `${diskUsedPercent}%` }} />
          </div>
        </div>
      </div>
    </aside>
  )
}

function TopHeader({ onNewProject }) {
  return (
    <header className="top-header" style={{ background: 'transparent', border: 'none', padding: '24px 40px' }}>
      <div className="flex items-center justify-between w-full">
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Workspace</h1>
        
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2" style={{ 
            background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', 
            padding: '4px 12px', borderRadius: 10, width: 300 
          }}>
            <Search size={14} className="text-muted" />
            <input 
              type="text" 
              placeholder="Search projects..." 
              style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '0.85rem', outline: 'none', width: '100%' }}
            />
          </div>
          
          <div className="flex items-center gap-3">
            <button className="btn-secondary" style={{ width: 36, height: 36, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Moon size={16} />
            </button>
            <button className="btn-primary" style={{ height: 36, padding: '0 16px' }} onClick={onNewProject}>
              <Plus size={16} /> New Project
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}

function StatusBar() {
  return (
    <footer style={{ 
      height: 32, background: 'rgba(0,0,0,0.3)', borderTop: '1px solid rgba(255,255,255,0.05)', 
      display: 'flex', alignItems: 'center', padding: '0 20px', gap: 16, fontSize: '0.7rem', color: 'var(--text-muted)',
      backdropFilter: 'blur(8px)'
    }}>
      <div className="flex items-center gap-2">
        <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--neon-green)' }} />
        <span>Connected to Local Node</span>
      </div>
      <div style={{ marginLeft: 'auto' }}>
        VisionForge Engine v0.1.0 • Built for Agents
      </div>
    </footer>
  )
}

export default function AppShell({ children }) {
  const { toasts } = useToast()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const createProject = useCreateProject()
  
  const isProjectRoute = location.pathname.startsWith('/projects/') && !location.pathname.endsWith('/projects')

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key.toLowerCase() === 'n' && !isModalOpen && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        setIsModalOpen(true)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isModalOpen])

  const handleCreate = async (data) => {
    const p = await createProject.mutateAsync(data)
    setIsModalOpen(false)
    navigate(`/projects/${p.id}/dataset`)
  }

  return (
    <div className="app-shell">
      {isProjectRoute ? <ProjectSidebar /> : <Sidebar />}
      <div className="main-content">
        <TopHeader onNewProject={() => setIsModalOpen(true)} />
        <main style={{ flex: 1, padding: '0 40px 40px', overflowY: 'auto' }}>
          {children}
        </main>
        <StatusBar />
      </div>

      {isModalOpen && (
        <NewProjectModal 
          onClose={() => setIsModalOpen(false)}
          onCreate={handleCreate}
        />
      )}

      {/* Toast notifications */}
      <div className="toast-container">
        {toasts.map(t => <Toast key={t.id} {...t} />)}
      </div>
    </div>
  )
}
