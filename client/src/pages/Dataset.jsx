import { useState, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  Upload, 
  Image as ImageIcon, 
  Package, 
  FileDown, 
  Plus, 
  Search, 
  Grid, 
  List, 
  Trash2, 
  Move, 
  Check, 
  Loader2,
  Edit,
  X
} from 'lucide-react'
import { useImages, usePatchImage, useBulkImages, useDeleteImages } from '../hooks/useApi.js'
import api from '../lib/api.js'

const SPLITS = ['all', 'train', 'val', 'test']
const STATUSES = ['all', 'annotated', 'unannotated']

const SPLIT_COLOR = {
  train: 'var(--neon-blue)',
  val:   'var(--neon-violet)',
  test:  'var(--neon-cyan)',
}

function UploadZone({ projectId, split, onDone }) {
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState(null)
  const inputRef = useRef()

  const doUpload = async (files) => {
    if (!files.length) return
    setUploading(true)
    setError(null)
    setProgress(0)
    try {
      await api.upload(projectId, files, split, setProgress)
      onDone()
    } catch (e) {
      setError(e.message)
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    doUpload(Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/')))
  }, [split])

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => !uploading && inputRef.current.click()}
      style={{
        border: `2px dashed ${dragging ? 'var(--neon-blue)' : 'var(--glass-border)'}`,
        borderRadius: 12,
        padding: '32px 24px',
        textAlign: 'center',
        cursor: uploading ? 'not-allowed' : 'pointer',
        background: dragging ? 'rgba(79,158,255,0.06)' : 'rgba(10,25,60,0.2)',
        transition: 'all 0.2s ease',
        boxShadow: dragging ? '0 0 24px rgba(79,158,255,0.15)' : 'none',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={e => doUpload(Array.from(e.target.files))}
      />
      {uploading ? (
        <>
          <div style={{ marginBottom: 16 }}>
            <Upload size={36} className="text-blue" />
          </div>
          <div className="text-sm text-secondary mb-3">Uploading… {progress}%</div>
          <div className="progress-glass" style={{ height: 6, maxWidth: 260, margin: '0 auto' }}>
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </>
      ) : (
        <>
          <div style={{ marginBottom: 16, opacity: 0.5 }}>
            <ImageIcon size={48} />
          </div>
          <div className="text-sm font-semibold" style={{ color: 'var(--neon-blue)' }}>
            Drop images here or click to browse
          </div>
          <div className="text-xs text-muted mt-1">JPG, PNG, BMP, WEBP — batches supported</div>
          {error && <div className="text-xs mt-2" style={{ color: 'var(--neon-red)' }}>{error}</div>}
        </>
      )}
    </div>
  )
}

function ImageCard({ image, selected, onSelect, onAnnotate }) {
  const thumbUrl = `/data/projects/${image.project_id || ''}/images/${image.filename}`
  return (
    <div
      style={{
        position: 'relative',
        background: 'rgba(10, 25, 60, 0.3)',
        border: `1px solid ${selected ? 'var(--neon-blue)' : 'var(--glass-border)'}`,
        borderRadius: 10, overflow: 'hidden', cursor: 'pointer',
        transition: 'all 0.2s ease',
        boxShadow: selected ? '0 0 12px rgba(79,158,255,0.4)' : 'none',
      }}
    >
      {/* Thumbnail */}
      <div
        style={{
          height: 120,
          background: 'linear-gradient(135deg, #1a2035, #0d1117)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          position: 'relative', overflow: 'hidden',
        }}
        onClick={() => onAnnotate(image)}
      >
        <img
          src={thumbUrl}
          alt={image.filename}
          style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', inset: 0 }}
          onError={e => { e.target.style.display = 'none' }}
        />
        <ImageIcon size={36} style={{ color: 'rgba(255,255,255,0.07)', zIndex: 0 }} />
      </div>

      {/* Checkbox */}
      <div
        style={{
          position: 'absolute', top: 6, left: 6,
          width: 18, height: 18,
          background: selected ? 'var(--color-primary)' : 'rgba(0,0,0,0.5)',
          border: `1.5px solid ${selected ? 'var(--color-primary)' : 'rgba(255,255,255,0.3)'}`,
          borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', cursor: 'pointer', zIndex: 2,
        }}
        onClick={e => { e.stopPropagation(); onSelect(image.id) }}
      >
        {selected && <Check size={12} strokeWidth={3} />}
      </div>

      {/* Split badge */}
      <div style={{
        position: 'absolute', top: 6, right: 6,
        background: (SPLIT_COLOR[image.split] || 'var(--neon-blue)') + '22',
        border: `1px solid ${(SPLIT_COLOR[image.split] || 'var(--neon-blue)')}66`,
        borderRadius: 4, padding: '1px 6px',
        fontSize: 9, fontWeight: 700,
        color: SPLIT_COLOR[image.split] || 'var(--neon-blue)',
        textTransform: 'uppercase', letterSpacing: '0.06em', zIndex: 2,
      }}>
        {image.split}
      </div>

      {/* Footer */}
      <div style={{ padding: '6px 8px', borderTop: '1px solid var(--glass-border)' }}>
        <div className="text-xs text-secondary truncate">{image.filename}</div>
        <div className="flex justify-between items-center mt-1">
          <span className="font-mono text-xs" style={{
            color: image.annotation_count > 0 ? 'var(--neon-green)' : 'var(--text-muted)',
          }}>
            {image.annotation_count > 0 ? `${image.annotation_count} ann.` : 'unannotated'}
          </span>
        </div>
      </div>
    </div>
  )
}

export default function Dataset() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [splitFilter, setSplitFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [view, setView] = useState('grid')
  const [showUpload, setShowUpload] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState(null)
  const [bulkSplit, setBulkSplit] = useState('train')
  const importInputRef = useRef()

  const handleImport = async (file) => {
    if (!file) return
    setImporting(true)
    setImportError(null)
    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await api.post(`/projects/${projectId}/import`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      if (res.ok) {
        setShowImport(false)
        refetch()
      } else {
        setImportError(res.error || 'Failed to import dataset')
      }
    } catch (e) {
      setImportError(e.message)
    } finally {
      setImporting(false)
    }
  }

  const filters = {}
  if (splitFilter !== 'all') filters.split = splitFilter
  if (statusFilter === 'annotated')   filters.annotated = '1'
  if (statusFilter === 'unannotated') filters.annotated = '0'
  if (search) filters.search = search

  const { data, isLoading, refetch } = useImages(projectId, filters)
  const patchImage = usePatchImage(projectId)
  const bulkImages = useBulkImages(projectId)
  const deleteImages = useDeleteImages(projectId)

  const images  = data?.images  || []
  const stats   = data?.stats   || {}

  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }
  const selectAll  = () => setSelectedIds(new Set(images.map(i => i.id)))
  const clearSelect = () => setSelectedIds(new Set())

  const handleBulkMove = async () => {
    await bulkImages.mutateAsync({ imageIds: [...selectedIds], split: bulkSplit })
    clearSelect()
  }

  const handleBulkDelete = async () => {
    if (!window.confirm(`Delete ${selectedIds.size} images? This is irreversible.`)) return
    await deleteImages.mutateAsync([...selectedIds])
    clearSelect()
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Dataset</h1>
          <p className="text-secondary text-sm mt-1">
            {isLoading ? 'Loading…' : `${stats.total ?? images.length} images · ${stats.annotated ?? 0} annotated`}
          </p>
        </div>
        <div className="flex gap-3">
          <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={() => navigate(`/projects/${projectId}/annotate`)}>
            <Edit size={16} /> Annotate
          </button>
          <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={() => setShowImport(true)}>
            <FileDown size={16} /> Import
          </button>
          <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={() => setShowUpload(s => !s)}>
            <Upload size={16} /> Upload Images
          </button>
        </div>
      </div>

      {/* Import Modal */}
      {showImport && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
        }}>
          <div className="glass-card" style={{ maxWidth: 500, width: '100%', padding: '40px 32px', position: 'relative' }}>
            <button className="btn-icon" onClick={() => !importing && setShowImport(false)} style={{ position: 'absolute', top: 16, right: 16 }}>
              <X size={18} />
            </button>
            <h2 className="text-xl font-bold mb-2">Import Dataset</h2>
            <p className="text-secondary text-sm mb-6">Upload a ZIP file containing your images and labels (YOLO format supported).</p>

            <div
              onClick={() => !importing && importInputRef.current?.click()}
              style={{
                border: '2px dashed var(--glass-border)',
                borderRadius: 16, padding: '48px 24px', textAlign: 'center',
                cursor: importing ? 'not-allowed' : 'pointer',
                background: 'rgba(255,255,255,0.02)',
                transition: 'all 0.2s'
              }}
            >
              <input 
                ref={importInputRef} 
                type="file" 
                accept=".zip" 
                style={{ display: 'none' }} 
                onChange={e => handleImport(e.target.files[0])}
              />
              {importing ? (
                <div>
                  <div style={{ marginBottom: 16 }}><Loader2 size={40} className="animate-spin text-blue" /></div>
                  <div className="font-semibold mb-2">Processing ZIP...</div>
                  <div className="text-xs text-secondary mb-4">Please wait, this may take a moment for large datasets.</div>
                  <div className="progress-glass" style={{ height: 8 }}>
                    <div className="progress-fill pulse" style={{ width: '100%' }} />
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: 16, opacity: 0.5 }}><Package size={48} /></div>
                  <div className="font-semibold text-lg" style={{ color: 'var(--neon-blue)' }}>Select Dataset ZIP</div>
                  <div className="text-xs text-secondary mt-2">Max 500MB · YOLO (images/ + labels/)</div>
                </>
              )}
            </div>

            {importError && (
              <div className="glass-card mt-4 p-3" style={{ border: '1px solid var(--neon-red)', background: 'rgba(255,79,79,0.05)' }}>
                <div style={{ color: 'var(--neon-red)', fontSize: 13, fontWeight: 600 }}>Error</div>
                <div className="text-xs text-secondary mt-1">{importError}</div>
              </div>
            )}
            
            <div className="mt-8 flex justify-end">
              <button 
                className="btn-glass-primary" 
                onClick={() => setShowImport(false)}
                disabled={importing}
              >Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Upload dropzone */}
      {showUpload && (
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-sm text-secondary">Upload to split:</span>
            {['train', 'val', 'test'].map(s => (
              <button
                key={s}
                onClick={() => setBulkSplit(s)}
                style={{
                  padding: '4px 12px', borderRadius: 6, fontSize: 12, fontWeight: 700,
                  cursor: 'pointer',
                  background: bulkSplit === s ? SPLIT_COLOR[s] + '22' : 'transparent',
                  border: `1px solid ${bulkSplit === s ? SPLIT_COLOR[s] + '88' : 'var(--glass-border)'}`,
                  color: bulkSplit === s ? SPLIT_COLOR[s] : 'var(--text-secondary)',
                }}
              >{s.charAt(0).toUpperCase() + s.slice(1)}</button>
            ))}
          </div>
          <UploadZone projectId={projectId} split={bulkSplit} onDone={() => { refetch(); setShowUpload(false) }} />
        </div>
      )}

      {/* Split stats */}
      <div className="grid mb-6" style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {[
          { label: 'Total', value: stats.total   ?? images.length, color: 'var(--text-primary)' },
          { label: 'Train', value: stats.train    ?? 0,             color: 'var(--neon-blue)' },
          { label: 'Val',   value: stats.val      ?? 0,             color: 'var(--neon-violet)' },
          { label: 'Test',  value: stats.test     ?? 0,             color: 'var(--neon-cyan)' },
        ].map(s => (
          <div key={s.label} className="glass-card p-4">
            <div className="font-mono text-2xl font-bold" style={{ color: s.color }}>
              {isLoading ? '—' : s.value}
            </div>
            <div className="text-muted text-xs mt-1">{s.label} images</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-4" style={{ flexWrap: 'wrap' }}>
        <input
          className="input-glass"
          placeholder="Search filename…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: 200, padding: '7px 12px', fontSize: 13 }}
        />
        <select className="input-glass" value={splitFilter} onChange={e => setSplitFilter(e.target.value)} style={{ width: 120, padding: '7px 12px', fontSize: 13 }}>
          {SPLITS.map(s => <option key={s} value={s}>{s === 'all' ? 'All Splits' : s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
        <select className="input-glass" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 150, padding: '7px 12px', fontSize: 13 }}>
          {STATUSES.map(s => <option key={s} value={s}>{s === 'all' ? 'All Status' : s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
        <button className="btn-icon text-xs" onClick={selectAll} title="Select all" style={{ padding: '7px 10px' }}>☑ All</button>

        <div className="ml-auto flex gap-2">
          <button className={`btn-icon ${view === 'grid' ? 'active' : ''}`} onClick={() => setView('grid')} title="Grid view"><Grid size={18} /></button>
          <button className={`btn-icon ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')} title="List view"><List size={18} /></button>
        </div>
      </div>

      {/* Bulk actions */}
      {selectedIds.size > 0 && (
        <div className="glass-card p-3 mb-4 flex items-center gap-4">
          <span className="text-sm text-secondary">{selectedIds.size} selected</span>
          <div className="flex gap-2 ml-auto items-center">
            <select
              className="input-glass"
              value={bulkSplit}
              onChange={e => setBulkSplit(e.target.value)}
              style={{ width: 130, padding: '5px 10px', fontSize: 12 }}
            >
              <option value="train">Move to Train</option>
              <option value="val">Move to Val</option>
              <option value="test">Move to Test</option>
            </select>
            <button
              className="btn-secondary"
              style={{ padding: '5px 12px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={handleBulkMove}
              disabled={bulkImages.isPending}
            >
              {bulkImages.isPending ? <Loader2 size={12} className="animate-spin" /> : <><Move size={12} /> Move</>}
            </button>
            <button
              className="btn-danger"
              style={{ padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={handleBulkDelete}
              disabled={deleteImages.isPending}
            >
              {deleteImages.isPending ? <Loader2 size={12} className="animate-spin" /> : <><Trash2 size={12} /> Delete</>}
            </button>
            <button className="btn-icon" onClick={clearSelect}><X size={16} /></button>
          </div>
        </div>
      )}

      {/* Loading skeleton */}
      {isLoading && (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} style={{
              height: 168, borderRadius: 10,
              background: 'rgba(79,158,255,0.04)',
              border: '1px solid var(--glass-border)',
              animation: 'pulse 1.5s ease-in-out infinite',
            }} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && images.length === 0 && (
        <div style={{ textAlign: 'center', padding: '80px 0', opacity: 0.5 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🖼</div>
          <div className="text-secondary">No images yet. Upload some to get started.</div>
        </div>
      )}

      {/* Grid */}
      {!isLoading && view === 'grid' && images.length > 0 && (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
          {images.map(img => (
            <ImageCard
              key={img.id}
              image={img}
              selected={selectedIds.has(img.id)}
              onSelect={toggleSelect}
              onAnnotate={() => navigate(`/projects/${projectId}/annotate?image=${img.id}`)}
            />
          ))}
        </div>
      )}

      {/* List view */}
      {!isLoading && view === 'list' && images.length > 0 && (
        <div className="glass-card overflow-hidden">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                {['', 'Name', 'Split', 'Annotations', 'Status', ''].map((h, i) => (
                  <th key={i} style={{
                    padding: '10px 14px', textAlign: 'left',
                    fontSize: 11, fontWeight: 600,
                    color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {images.map(img => (
                <tr
                  key={img.id}
                  style={{ borderBottom: '1px solid rgba(100,160,255,0.06)', cursor: 'pointer', transition: 'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(79,158,255,0.04)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '8px 14px' }}>
                    <div
                      style={{
                        width: 16, height: 16, borderRadius: 3,
                        background: selectedIds.has(img.id) ? 'var(--neon-blue)' : 'transparent',
                        border: `1.5px solid ${selectedIds.has(img.id) ? 'var(--neon-blue)' : 'rgba(255,255,255,0.2)'}`,
                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 9, color: '#000',
                      }}
                      onClick={() => toggleSelect(img.id)}
                    >
                      {selectedIds.has(img.id) ? '✓' : ''}
                    </div>
                  </td>
                  <td style={{ padding: '8px 14px' }}>
                    <span className="text-sm text-secondary font-mono">{img.filename}</span>
                  </td>
                  <td style={{ padding: '8px 14px' }}>
                    <span style={{ color: SPLIT_COLOR[img.split], fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      {img.split}
                    </span>
                  </td>
                  <td style={{ padding: '8px 14px' }}>
                    <span className="font-mono text-sm" style={{ color: img.annotation_count > 0 ? 'var(--neon-green)' : 'var(--text-muted)' }}>
                      {img.annotation_count}
                    </span>
                  </td>
                  <td style={{ padding: '8px 14px' }}>
                    <span className={`badge-neon ${img.annotation_count > 0 ? 'badge-green' : ''}`} style={{ fontSize: 10 }}>
                      {img.annotation_count > 0 ? 'ANNOTATED' : 'PENDING'}
                    </span>
                  </td>
                  <td style={{ padding: '8px 14px' }}>
                    <button
                      className="btn-glass-primary"
                      style={{ padding: '4px 10px', fontSize: 11 }}
                      onClick={() => navigate(`/projects/${projectId}/annotate?image=${img.id}`)}
                    >
                      ✏ Annotate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
