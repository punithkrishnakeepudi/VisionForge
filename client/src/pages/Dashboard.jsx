import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../store/toastStore.js'
import { useProjects, useCreateProject, useDeleteProject } from '../hooks/useApi.js'

// ─── Helpers ──────────────────────────────────────────────────────────
function relativeTime(unixSeconds) {
  if (!unixSeconds) return 'Never'
  const diff = Math.floor(Date.now() / 1000) - unixSeconds
  if (diff < 60)     return 'just now'
  if (diff < 3600)   return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400)  return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

function typeColor(type) {
  const map = {
    'Object Detection':      'badge-neon',
    'Instance Segmentation': 'badge-neon badge-violet',
    'Semantic Segmentation': 'badge-neon badge-cyan',
    'Keypoint Detection':    'badge-neon badge-green',
    'Image Classification':  'badge-neon badge-yellow',
  }
  return map[type] || 'badge-neon'
}

function typeEmoji(type) {
  const map = {
    'Object Detection':      '⬡',
    'Instance Segmentation': '◈',
    'Semantic Segmentation': '▩',
    'Keypoint Detection':    '⊕',
    'Image Classification':  '◎',
  }
  return map[type] || '⬡'
}

// ─── Animated counter ──────────────────────────────────────────────────
function AnimatedNumber({ target, duration = 1800 }) {
  const [count, setCount] = useState(0)
  const ref = useRef(null)
  const animated = useRef(false)

  useEffect(() => {
    if (target === 0) { setCount(0); return }
    animated.current = false
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !animated.current) {
        animated.current = true
        const startTime = performance.now()
        const tick = (now) => {
          const elapsed = (now - startTime) / duration
          const eased = 1 - Math.pow(1 - Math.min(elapsed, 1), 3)
          setCount(Math.round(eased * target))
          if (elapsed < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      }
    })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [target, duration])

  return <span ref={ref}>{count.toLocaleString()}</span>
}

// ─── Skeleton ──────────────────────────────────────────────────────────
function Skeleton({ style }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)',
      borderRadius: 12,
      animation: 'pulse 1.5s ease-in-out infinite',
      ...style,
    }} />
  )
}

// ─── Project Card ──────────────────────────────────────────────────────
function ProjectCard({ project, onClick, onDelete }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const [showMenu, setShowMenu] = useState(false)
  const cardRef = useRef(null)

  const handleMouseMove = (e) => {
    const card = cardRef.current
    if (!card) return
    const { left, top, width, height } = card.getBoundingClientRect()
    const x = ((e.clientX - left) / width - 0.5) * 8
    const y = -((e.clientY - top) / height - 0.5) * 8
    setTilt({ x, y })
  }
  const handleMouseLeave = () => { setTilt({ x: 0, y: 0 }); setShowMenu(false) }

  return (
    <div
      ref={cardRef}
      className="glass-card"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        padding: '20px',
        cursor: 'pointer',
        transform: `perspective(1000px) rotateX(${tilt.y}deg) rotateY(${tilt.x}deg) translateY(-2px)`,
        transition: 'transform 0.1s ease, box-shadow 0.3s ease',
        position: 'relative',
      }}
    >
      {/* Context menu button */}
      <button
        className="btn-icon"
        style={{ position: 'absolute', top: 12, right: 12, opacity: 0.6, fontSize: 16, zIndex: 2 }}
        onClick={(e) => { e.stopPropagation(); setShowMenu(m => !m) }}
      >
        ⋯
      </button>
      {showMenu && (
        <div className="glass-card" style={{
          position: 'absolute', top: 40, right: 12, zIndex: 10,
          padding: '8px 0', minWidth: 140,
        }}>
          <button
            style={{ width:'100%', padding:'8px 16px', textAlign:'left', background:'none', border:'none', color:'var(--text-primary)', cursor:'pointer', fontSize:13 }}
            onClick={(e) => { e.stopPropagation(); onClick() }}
          >📂 Open</button>
          <button
            style={{ width:'100%', padding:'8px 16px', textAlign:'left', background:'none', border:'none', color:'var(--neon-red,#ff6b6b)', cursor:'pointer', fontSize:13 }}
            onClick={(e) => { e.stopPropagation(); onDelete(); setShowMenu(false) }}
          >🗑 Delete</button>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-3 mb-3" onClick={onClick}>
        <div style={{
          width: 44, height: 44, borderRadius: 10,
          background: 'rgba(79,158,255,0.12)',
          border: '1px solid rgba(79,158,255,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 22, flexShrink: 0,
        }}>
          {typeEmoji(project.type)}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="font-semibold text-base" style={{ color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {project.name}
          </div>
          <span className={typeColor(project.type)} style={{ fontSize: 10, marginTop: 2, display: 'inline-block' }}>
            {project.type}
          </span>
        </div>
        <div className="text-muted text-xs">{relativeTime(project.updated_at)}</div>
      </div>

      {/* Progress */}
      <div onClick={onClick}>
        <div className="flex justify-between text-xs text-secondary mb-1">
          <span>Progress</span>
          <span className="font-mono" style={{ color: project.progress === 100 ? 'var(--neon-green)' : 'var(--neon-blue)' }}>
            {project.progress || 0}%
          </span>
        </div>
        <div className="progress-glass">
          <div
            className="progress-fill"
            style={{
              width: `${project.progress || 0}%`,
              background: project.progress === 100
                ? 'linear-gradient(90deg, var(--neon-green), var(--neon-cyan))'
                : 'linear-gradient(90deg, var(--neon-blue), var(--neon-cyan))',
            }}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="flex gap-4 mt-4" onClick={onClick}>
        <div>
          <div className="font-mono text-sm font-semibold" style={{ color: 'var(--neon-blue)' }}>
            {(project.image_count || 0).toLocaleString()}
          </div>
          <div className="text-xs text-muted">images</div>
        </div>
        <div>
          <div className="font-mono text-sm font-semibold" style={{ color: 'var(--neon-cyan)' }}>
            {(project.annotated_count || 0).toLocaleString()}
          </div>
          <div className="text-xs text-muted">annotated</div>
        </div>
        <div>
          <div className="font-mono text-sm font-semibold" style={{ color: 'var(--neon-violet)' }}>
            {project.class_count || 0}
          </div>
          <div className="text-xs text-muted">classes</div>
        </div>
        <div className="ml-auto text-right">
          <div className="font-mono text-xs text-muted">
            {project.train_count || 0}/{project.val_count || 0}/{project.test_count || 0}
          </div>
          <div className="text-xs text-muted">train/val/test</div>
        </div>
      </div>
    </div>
  )
}

// ─── Create Project Modal ──────────────────────────────────────────────
function CreateProjectModal({ onClose, onCreate, loading }) {
  const [name, setName] = useState('')
  const [type, setType] = useState('Object Detection')
  const [desc, setDesc] = useState('')

  const PROJECT_TYPES = [
    'Object Detection', 'Image Classification',
    'Instance Segmentation', 'Semantic Segmentation', 'Keypoint Detection',
  ]

  const handleCreate = () => {
    if (!name.trim() || loading) return
    onCreate({ name, type, description: desc })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="glass-modal" style={{ width: 480, padding: 32 }} onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold" style={{
            background: 'linear-gradient(135deg, var(--neon-blue), var(--neon-violet))',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>
            New Project
          </h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        <div className="flex flex-col gap-4">
          <div className="form-group">
            <label className="form-label">Project Name</label>
            <input
              className="input-glass"
              placeholder="e.g. Traffic Signs Detection"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCreate()}
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">Project Type</label>
            <select className="input-glass" value={type} onChange={e => setType(e.target.value)}>
              {PROJECT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Description (optional)</label>
            <textarea
              className="input-glass"
              placeholder="Describe your project..."
              value={desc}
              onChange={e => setDesc(e.target.value)}
              rows={3}
              style={{ resize: 'vertical' }}
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button className="btn-glass-primary flex-1" onClick={onClose}>Cancel</button>
          <button
            className="btn-solid-primary flex-1"
            onClick={handleCreate}
            disabled={!name.trim() || loading}
            style={{ opacity: (!name.trim() || loading) ? 0.5 : 1 }}
          >
            {loading ? '⟳ Creating...' : '✦ Create Project'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Delete Confirm Modal ──────────────────────────────────────────────
function DeleteConfirmModal({ project, onClose, onConfirm, loading }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="glass-modal" style={{ width: 420, padding: 32 }} onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-bold mb-3" style={{ color: 'var(--neon-red,#ff6b6b)' }}>Delete Project</h2>
        <p className="text-secondary mb-6">
          Are you sure you want to delete <strong style={{ color: 'var(--text-primary)' }}>{project?.name}</strong>?
          This will permanently remove all images, annotations, and trained models.
        </p>
        <div className="flex gap-3">
          <button className="btn-glass-primary flex-1" onClick={onClose}>Cancel</button>
          <button
            className="btn-solid-primary flex-1"
            style={{ background: 'rgba(255,107,107,0.2)', borderColor: 'rgba(255,107,107,0.4)' }}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? '⟳ Deleting...' : '🗑 Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Dashboard ─────────────────────────────────────────────────────────
export default function Dashboard() {
  const navigate = useNavigate()
  const { addToast } = useToast()
  const [showModal, setShowModal] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [search, setSearch] = useState('')

  const { data: projects = [], isLoading } = useProjects()
  const createProject = useCreateProject()
  const deleteProject = useDeleteProject()

  const filtered = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  // Derived stats from real data
  const totalImages      = projects.reduce((s, p) => s + (p.image_count || 0), 0)
  const totalAnnotations = projects.reduce((s, p) => s + (p.annotation_count || 0), 0)
  const activeProjects   = projects.length
  const trainedModels    = 0 // will come from training API

  const STATS = [
    { label: 'Total Images',    value: totalImages,      color: 'var(--neon-blue)' },
    { label: 'Annotations',     value: totalAnnotations, color: 'var(--neon-cyan)' },
    { label: 'Active Projects', value: activeProjects,   color: 'var(--neon-violet)' },
    { label: 'Trained Models',  value: trainedModels,    color: 'var(--neon-green)' },
  ]

  const handleCreate = async (data) => {
    try {
      const project = await createProject.mutateAsync(data)
      setShowModal(false)
      addToast(`Project "${project.name}" created!`, 'success')
    } catch (err) {
      addToast(err.message || 'Failed to create project', 'error')
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteProject.mutateAsync(deleteTarget.id)
      addToast(`Project "${deleteTarget.name}" deleted`, 'info')
      setDeleteTarget(null)
    } catch (err) {
      addToast(err.message || 'Failed to delete project', 'error')
    }
  }

  return (
    <div>
      {/* Hero */}
      <div className="mb-8">
        <h1 style={{
          fontSize: 'var(--text-hero)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1,
          background: 'linear-gradient(135deg, var(--text-primary) 0%, var(--neon-blue) 60%, var(--neon-violet) 100%)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
          marginBottom: 12,
        }}>
          VisionForge
        </h1>
        <p className="text-secondary text-lg" style={{ maxWidth: 560 }}>
          Open-source computer vision data platform. Annotate, train, and deploy — entirely on your machine.
        </p>
      </div>

      {/* Stats Row */}
      <div className="grid mb-8" style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        {STATS.map((stat) => (
          <div key={stat.label} className="glass-card p-4">
            {isLoading
              ? <Skeleton style={{ height: 36, width: '60%', marginBottom: 8 }} />
              : <div className="font-mono text-3xl font-bold" style={{ color: stat.color }}>
                  <AnimatedNumber target={stat.value} />
                </div>
            }
            <div className="text-secondary text-sm mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Projects Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Projects</h2>
        <div className="flex items-center gap-3">
          <input
            className="input-glass"
            placeholder="Search projects..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: 220, padding: '8px 14px' }}
          />
          <button className="btn-solid-primary" onClick={() => setShowModal(true)}>
            + New Project
          </button>
        </div>
      </div>

      {/* Project Grid */}
      {isLoading ? (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {[1,2,3].map(i => <Skeleton key={i} style={{ height: 180, borderRadius: 16 }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'64px 0', gap:24 }}>
          <div style={{ fontSize: 64, opacity: 0.3 }}>⬡</div>
          <div className="text-secondary text-lg text-center">
            {search ? `No projects matching "${search}"` : 'No projects yet'}
          </div>
          <button className="btn-solid-primary glow-pulse" onClick={() => setShowModal(true)}>
            ✦ Create your first project
          </button>
        </div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {filtered.map(project => (
            <ProjectCard
              key={project.id}
              project={project}
              onClick={() => navigate(`/projects/${project.id}/dataset`)}
              onDelete={() => setDeleteTarget(project)}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {showModal && (
        <CreateProjectModal
          onClose={() => setShowModal(false)}
          onCreate={handleCreate}
          loading={createProject.isPending}
        />
      )}
      {deleteTarget && (
        <DeleteConfirmModal
          project={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          loading={deleteProject.isPending}
        />
      )}
    </div>
  )
}
