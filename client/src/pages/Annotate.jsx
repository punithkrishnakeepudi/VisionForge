import { useState, useMemo } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { 
  Play, 
  CheckCircle2, 
  Clock, 
  Inbox, 
  Search, 
  Check, 
  AlertCircle,
  MoreVertical,
  Layers,
  ArrowRight
} from 'lucide-react'
import { useImages, useBulkImages } from '../hooks/useApi.js'
import AnnotatorCanvasView from '../components/annotate/AnnotatorCanvas.jsx'

export default function Annotate() {
  const { projectId } = useParams()
  const [searchParams] = useSearchParams()
  const [viewMode, setViewMode] = useState('board') // 'board', 'canvas'
  const [currentImageId, setCurrentImageId] = useState(null)
  const [reviewMode, setReviewMode] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  const { data: imagesData, isLoading } = useImages(projectId, { limit: 1000 })
  const images = imagesData?.images || []
  const bulkUpdate = useBulkImages(projectId)

  const COLUMNS = [
    { id: 'unassigned', label: 'Unassigned', icon: Inbox, color: 'var(--text-muted)' },
    { id: 'annotating', label: 'Annotating', icon: Play, color: 'var(--neon-blue)' },
    { id: 'in_review', label: 'In Review', icon: Clock, color: 'var(--neon-orange)' },
    { id: 'approved', label: 'Approved', icon: CheckCircle2, color: 'var(--neon-green)' }
  ]

  const mappedImages = useMemo(() => {
    return images.filter(img => img.original_name?.toLowerCase().includes(searchTerm.toLowerCase())).map(img => {
      // Map legacy statuses
      let status = img.status
      if (status === 'unannotated') status = 'unassigned'
      if (status === 'annotated') status = 'approved'
      if (!COLUMNS.map(c => c.id).includes(status)) status = 'unassigned'
      return { ...img, boardStatus: status }
    })
  }, [images, searchTerm])

  const groupedImages = useMemo(() => {
    const acc = { unassigned: [], annotating: [], in_review: [], approved: [] }
    mappedImages.forEach(img => acc[img.boardStatus].push(img))
    return acc
  }, [mappedImages])

  const handleDragStart = (e, imgId) => {
    e.dataTransfer.setData('imageId', imgId)
  }

  const handleDrop = async (e, status) => {
    const imgId = e.dataTransfer.getData('imageId')
    if (imgId) {
      await bulkUpdate.mutateAsync({ imageIds: [imgId], status })
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
  }

  const openCanvas = (imgId, review = false) => {
    setCurrentImageId(imgId)
    setReviewMode(review)
    setViewMode('canvas')
  }

  const startAnnotating = () => {
    if (groupedImages.unassigned.length > 0) {
      // Move first unassigned to annotating
      bulkUpdate.mutateAsync({ imageIds: [groupedImages.unassigned[0].id], status: 'annotating' })
      openCanvas(groupedImages.unassigned[0].id)
    } else if (groupedImages.annotating.length > 0) {
      openCanvas(groupedImages.annotating[0].id)
    }
  }

  if (viewMode === 'canvas') {
    return (
      <AnnotatorCanvasView 
        projectId={projectId} 
        currentImageId={currentImageId} 
        onExit={() => setViewMode('board')} 
        reviewMode={reviewMode}
      />
    )
  }

  const total = images.length
  const approvedCount = groupedImages.approved.length
  const progress = total > 0 ? Math.round((approvedCount / total) * 100) : 0

  if (total === 0 && !isLoading && !searchTerm) {
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <Inbox size={48} className="text-muted" strokeWidth={1} />
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>No Images Available</h2>
          <p className="text-muted text-sm mt-2">Upload some dataset arrays to start the annotation pipeline.</p>
        </div>
        <Link to={`/projects/${projectId}/upload`} className="btn-primary" style={{ marginTop: 16 }}>
          Go to Upload Data
        </Link>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 1600, margin: '0 auto', display: 'flex', flexDirection: 'column', height: '100%', paddingTop: 20 }}>
      {/* Header */}
      <div className="flex justify-between items-end mb-6">
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 12 }}>Pipeline Board</h1>
          
          <div className="flex items-center gap-6 text-sm">
            <div style={{ width: 200 }}>
              <div className="flex justify-between mb-1 text-xs">
                <span className="text-muted">Progress</span>
                <span className="font-mono text-secondary">{approvedCount} / {total} ({progress}%)</span>
              </div>
              <div className="progress-track">
                <div className="progress-bar" style={{ width: `${progress}%`, background: 'var(--neon-green)' }} />
              </div>
            </div>
            
            <div className="flex gap-4">
              {COLUMNS.map(c => (
                <div key={c.id} className="flex items-center gap-2">
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: c.color }} />
                  <span className="text-muted text-xs font-mono">{groupedImages[c.id].length}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <div className="search-bar" style={{ width: 250 }}>
            <Search size={16} className="text-muted" />
            <input 
              type="text" 
              placeholder="Search images..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            className="btn-primary" 
            style={{ fontWeight: 800, padding: '0 24px' }}
            onClick={startAnnotating}
            disabled={total === 0 || (groupedImages.unassigned.length === 0 && groupedImages.annotating.length === 0)}
          >
            <Play size={16} fill="currentColor" /> Start Annotating
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, flex: 1, minHeight: 0, paddingBottom: 24 }}>
        {COLUMNS.map(col => (
          <div 
            key={col.id}
            onDrop={e => handleDrop(e, col.id)}
            onDragOver={handleDragOver}
            className="glass-panel"
            style={{ display: 'flex', flexDirection: 'column', borderRadius: 12, overflow: 'hidden' }}
          >
            {/* Column Header */}
            <div style={{ 
              padding: '16px', borderBottom: '1px solid var(--glass-border)', 
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: 'rgba(255,255,255,0.02)'
            }}>
              <div className="flex items-center gap-2">
                <col.icon size={16} style={{ color: col.color }} />
                <span style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{col.label}</span>
                <span className="badge-glass font-mono ml-2 opacity-70">{groupedImages[col.id].length}</span>
              </div>
              
              {col.id === 'unassigned' && groupedImages.unassigned.length > 0 && (
                <button 
                  onClick={() => bulkUpdate.mutateAsync({ imageIds: groupedImages.unassigned.map(i => i.id), status: 'annotating' })}
                  className="btn-glass-primary text-xs" style={{ padding: '4px 8px' }}
                >
                  Assign to me
                </button>
              )}
              {col.id === 'in_review' && groupedImages.in_review.length > 0 && (
                <button 
                  onClick={() => bulkUpdate.mutateAsync({ imageIds: groupedImages.in_review.map(i => i.id), status: 'approved' })}
                  className="btn-glass-primary text-xs" style={{ padding: '4px 8px', color: 'var(--neon-green)', borderColor: 'var(--neon-green)' }}
                >
                  Approve All
                </button>
              )}
            </div>

            {/* Column Body */}
            <div style={{ padding: 12, flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {Array.from(new Set(groupedImages[col.id].map(i => i.batch_name || 'Default Batch'))).map(batchName => {
                const batchImages = groupedImages[col.id].filter(i => (i.batch_name || 'Default Batch') === batchName)
                return (
                  <div key={batchName} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.05em', color: 'var(--text-dim)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Layers size={12} />
                      {batchName} ({batchImages.length})
                    </div>
                    {batchImages.map(img => (
                      <div
                        key={img.id}
                        draggable
                        onDragStart={e => handleDragStart(e, img.id)}
                        onClick={() => openCanvas(img.id)}
                        className="stitched-card"
                        style={{ 
                          padding: 8, cursor: 'pointer', background: 'rgba(255,255,255,0.01)',
                          display: 'flex', alignItems: 'center', gap: 12, transition: 'all 0.2s',
                          opacity: col.id === 'approved' ? 0.7 : 1
                        }}
                        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                        onMouseLeave={e => e.currentTarget.style.transform = 'none'}
                      >
                        <div style={{ width: 48, height: 48, borderRadius: 6, background: '#111', overflow: 'hidden', flexShrink: 0, position: 'relative' }}>
                          <img 
                            src={img.thumb_path ? img.thumb_path.replace('/home/punith/antigravity/anotation-tool', '') : `/data/projects/${projectId}/images/${img.filename}`} 
                            alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                            onError={e => { e.target.style.display = 'none' }}
                          />
                          {col.id === 'annotating' && (
                            <div style={{ position: 'absolute', inset: 0, border: '2px solid var(--color-primary)', borderRadius: 6 }} />
                          )}
                        </div>
                        
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: 4 }}>
                            {img.original_name}
                          </div>
                          <div className="flex justify-between items-center text-xs">
                            <span style={{ color: 'var(--text-dim)' }}>
                              {img.annotation_count || 0} objects
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              })}
              
              {groupedImages[col.id].length === 0 && (
                <div style={{ 
                  height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '1px dashed var(--glass-border)', borderRadius: 8, color: 'var(--text-dim)',
                  fontSize: '0.8rem', fontStyle: 'italic'
                }}>
                  Drop images here
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
