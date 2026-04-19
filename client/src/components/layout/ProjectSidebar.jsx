import { Link, useLocation, useParams } from 'react-router-dom'
import { 
  CloudUpload, 
  Pencil, 
  Database, 
  Layers, 
  Zap, 
  Rocket, 
  ChevronDown,
  ChevronRight,
  Circle,
  BarChart3
} from 'lucide-react'
import { useState } from 'react'
import { useProject, useClasses } from '../../hooks/useApi.js'

export default function ProjectSidebar() {
  const { projectId } = useParams()
  const location = useLocation()
  const [classesOpen, setClassesOpen] = useState(true)
  
  const { data: project } = useProject(projectId)
  const { data: classes = [] } = useClasses(projectId)

  const NAV_ITEMS = [
    { to: `/projects/${projectId}/upload`,   icon: CloudUpload, label: 'Upload' },
    { to: `/projects/${projectId}/annotate`, icon: Pencil, label: 'Annotate' },
    { to: `/projects/${projectId}/dataset`,  icon: Database, label: 'Dataset' },
    { to: `/projects/${projectId}/versions`, icon: Layers, label: 'Generate' },
    { to: `/projects/${projectId}/train`,    icon: Zap, label: 'Train' },
    { to: `/projects/${projectId}/deploy`,   icon: Rocket, label: 'Deploy / Test' },
  ]

  return (
    <aside className="sidebar glass-panel" style={{ width: 260, borderRight: '1px solid rgba(255,255,255,0.05)' }}>
      {/* Project Brand */}
      <div style={{ padding: '24px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="flex flex-col gap-2">
          <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Current Project
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {project?.name || 'Loading...'}
          </div>
          <div className="badge-task" style={{ alignSelf: 'flex-start' }}>
            {project?.type || '...'}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ padding: '16px 0' }}>
        {NAV_ITEMS.map(item => {
          const isActive = location.pathname === item.to
          const Icon = item.icon
          return (
            <Link key={item.to} to={item.to} className={`nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="divider" style={{ margin: '0 16px' }} />

      {/* Classes List */}
      <div style={{ padding: '16px 0', flex: 1, overflowY: 'auto' }}>
        <div 
          onClick={() => setClassesOpen(!classesOpen)}
          style={{ 
            display: 'flex', alignItems: 'center', gap: 8, padding: '0 24px', 
            marginBottom: 12, cursor: 'pointer', userSelect: 'none' 
          }}
        >
          {classesOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Classes ({classes.length})
          </span>
        </div>

        {classesOpen && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {classes.map(cls => (
              <div key={cls.id} className="nav-item" style={{ margin: '0 12px', padding: '8px 12px', pointerEvents: 'none' }}>
                <Circle size={8} fill={cls.color} color={cls.color} />
                <span style={{ fontSize: '0.85rem' }}>{cls.name}</span>
              </div>
            ))}
            {classes.length === 0 && (
              <div style={{ padding: '0 24px', fontSize: '0.8rem', color: 'var(--text-dim)', fontStyle: 'italic' }}>
                No classes defined
              </div>
            )}
          </div>
        )}
      </div>

      {/* Image Summary Stats */}
      <div style={{ marginTop: 'auto', padding: '24px', background: 'rgba(0,0,0,0.1)' }}>
        <div className="flex flex-col gap-3">
          <div className="flex justify-between items-center text-xs">
            <span className="text-muted">Total Images</span>
            <span style={{ fontWeight: 700 }}>{project?.image_count || 0}</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-muted">Annotated</span>
            <span style={{ fontWeight: 700, color: 'var(--neon-green)' }}>{project?.annotated_count || 0}</span>
          </div>
          <div className="usage-bar-track" style={{ height: 6 }}>
            <div className="usage-bar-fill" style={{ width: `${project?.progress || 0}%`, background: 'var(--color-primary)' }} />
          </div>
        </div>
      </div>
    </aside>
  )
}
