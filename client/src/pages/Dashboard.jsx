import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { 
  Zap, 
  Plus, 
  Search, 
  FolderOpen, 
  Activity, 
  Network, 
  Rocket, 
  Clock, 
  Tag, 
  ChevronRight, 
  MoreVertical,
  ArrowUpRight,
  ArrowDownRight,
  Hexagon,
  Box,
  LayoutGrid,
  Pencil,
  Trash2,
  X,
  Target,
  Image as ImageIcon
} from 'lucide-react'
import { 
  useProjects, 
  useWorkspaceStats, 
  useWorkspaceActivity, 
  useCreateProject 
} from '../hooks/useApi.js'

// Simple relative time helper
function relativeTime(timestamp) {
  if (!timestamp) return '—'
  const seconds = Math.floor(Date.now() / 1000 - timestamp)
  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  
  const { data: projects = [], isLoading: projectsLoading } = useProjects()
  const { data: statsData } = useWorkspaceStats()
  const { data: activityData } = useWorkspaceActivity()
  const createProject = useCreateProject()

  const stats = statsData?.stats || { projects: 0, images: 0, annotated: 0, models: 0 }
  const trends = statsData?.trends || {}
  const activities = activityData?.activity || []

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto' }}>
      {/* Stats Ribbon */}
      <div className="stats-ribbon">
        {[
          { label: 'Total Projects', value: stats.projects, key: 'projects', icon: FolderOpen },
          { label: 'Total Images', value: stats.images, key: 'images', icon: ImageIcon },
          { label: 'Annotated', value: stats.annotated, key: 'annotated', icon: Target },
          { label: 'Trained Models', value: stats.models, key: 'models', icon: Zap },
        ].map(s => {
          const trend = trends[s.key]
          return (
            <div key={s.label} className="stat-card">
              <div className="flex justify-between items-start mb-2">
                <span className="stat-label">{s.label}</span>
                <s.icon size={16} className="text-muted" />
              </div>
              <div className="stat-value">{s.value}</div>
              {trend && trend.value !== 0 && (
                <div className={`stat-trend ${trend.direction === 'up' ? 'trend-up' : 'trend-down'}`}>
                  {trend.direction === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                  <span>{trend.value}% vs last week</span>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex gap-8" style={{ alignItems: 'flex-start' }}>
        {/* Main Content: Projects Grid */}
        <div style={{ flex: 1 }}>
          <div className="flex justify-between items-center mb-6">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Projects</h2>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2" style={{ 
                background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', 
                padding: '6px 16px', borderRadius: 8, width: 240 
              }}>
                <Search size={14} className="text-muted" />
                <input 
                  type="text" 
                  placeholder="Filter projects..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '0.85rem', outline: 'none', width: '100%' }}
                />
              </div>
            </div>
          </div>

          {!projectsLoading && filteredProjects.length === 0 ? (
            <div className="stitched-card p-12 text-center" style={{ background: 'rgba(255,255,255,0.01)' }}>
              <div style={{ padding: 20, background: 'rgba(139,92,246,0.1)', borderRadius: '50%', width: 80, height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
                <FolderOpen size={40} className="text-primary" />
              </div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: 12 }}>No projects found</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>Start by creating your first computer vision project.</p>
              <button className="btn-primary" style={{ margin: '0 auto' }} onClick={() => setIsModalOpen(true)}>
                <Plus size={18} /> Create New Project
              </button>
            </div>
          ) : (
            <div className="dashboard-grid">
              {filteredProjects.map(p => (
                <div key={p.id} className="stitched-card project-card" onClick={() => navigate(`/projects/${p.id}/dataset`)}>
                  <div className="project-card-header">
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} className="thumb-preview">
                        {p.thumbnails?.[i-1] ? (
                          <img src={`/api/data/${p.id}/thumbs/${p.thumbnails[i-1]}`} alt="thumbnail" />
                        ) : (
                          <div style={{ width: '100%', height: '100%', background: 'rgba(255,255,255,0.02)' }} />
                        )}
                      </div>
                    ))}
                    
                    <div className="card-actions-overlay" onClick={e => e.stopPropagation()}>
                      <button className="btn-card-action" onClick={() => navigate(`/projects/${p.id}/annotate`)} title="Annotate"><Pencil size={14} /></button>
                      <button className="btn-card-action" onClick={() => navigate(`/projects/${p.id}/train`)} title="Train"><Zap size={14} /></button>
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="flex justify-between items-start mb-2">
                      <h4 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{p.name}</h4>
                      <div className="badge-task">{p.type}</div>
                    </div>
                    
                    <div className="progress-track" style={{ height: 6, marginBottom: 16 }}>
                      <div className="progress-bar" style={{ width: `${p.progress}%`, background: 'var(--color-primary)' }} />
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-2 items-center text-xs text-muted">
                      <span className="flex items-center gap-1"><ImageIcon size={12} /> <b style={{color: 'var(--text-primary)'}}>{p.image_count}</b> images</span>
                      <span className="flex items-center gap-1"><Tag size={12} /> <b style={{color: 'var(--text-primary)'}}>{p.class_count}</b> classes</span>
                      <span className="flex items-center gap-1 ml-auto"><Clock size={12} /> {relativeTime(p.updated_at)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar: Activity Feed */}
        <div style={{ width: 340, display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="activity-feed">
            <div className="flex justify-between items-center mb-6">
              <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Recent Activity</h3>
              <Activity size={16} className="text-muted" />
            </div>
            
            <div className="activity-list">
              {activities.length === 0 ? (
                <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                  No recent activity logged.
                </div>
              ) : (
                activities.map(a => (
                  <div key={a.id} className="activity-item">
                    <div className="activity-icon-box">
                      {a.type === 'create' ? <Plus size={14} /> : 
                       a.type === 'train' ? <Zap size={14} /> : 
                       a.type === 'upload' ? <ArrowUpRight size={14} /> : 
                       <Activity size={14} />}
                    </div>
                    <div className="activity-content">
                      <div className="activity-description">
                        {a.description}
                      </div>
                      <div className="activity-time">{relativeTime(a.timestamp)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <button style={{ 
              width: '100%', background: 'none', border: 'none', 
              color: 'var(--color-primary)', fontSize: '0.8rem', fontWeight: 600,
              padding: '12px 0 0', cursor: 'pointer', textAlign: 'center',
              borderTop: '1px solid rgba(255,255,255,0.05)', marginTop: 12
            }}>
              View all activity
            </button>
          </div>

          {/* System Status Panel */}
          <div className="stitched-card p-6" style={{ background: 'rgba(139, 92, 246, 0.05)' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 16 }}>System Status</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="flex justify-between items-center">
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>GPU Engine</span>
                <span className="status-pill" style={{ background: 'rgba(74, 222, 128, 0.1)', color: 'var(--neon-green)', borderColor: 'rgba(74, 222, 128, 0.2)' }}>Healthy</span>
              </div>
              <div style={{ padding: '10px 12px', background: 'rgba(0,0,0,0.2)', borderRadius: 8, fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                NVIDIA RTX 4090 • CUDA 12.4
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-muted">Inference worker</span>
                <span style={{ color: 'var(--neon-green)' }}>Running</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-muted">Training worker</span>
                <span style={{ color: 'var(--text-muted)' }}>Idle</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* New Project Modal removed - now in AppShell */}
    </div>
  )
}

