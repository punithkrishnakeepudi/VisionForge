import { useState, useRef, useEffect, useCallback } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import {
  useImages, useAnnotations, useSaveAnnotations,
  useClasses, useCreateClass, usePatchImage,
} from '../hooks/useApi.js'

// ─── Tool definitions ──────────────────────────────────────────────────
const TOOLS = [
  { id: 'select',   key: 'V', icon: '◤', label: 'Select',        cursor: 'default' },
  { id: 'bbox',     key: 'B', icon: '⬜', label: 'Bounding Box',  cursor: 'crosshair' },
  { id: 'polygon',  key: 'P', icon: '⬡', label: 'Polygon',       cursor: 'cell' },
  { id: 'smart',    key: 'S', icon: '✦', label: 'Smart Polygon',  cursor: 'none' },
  { id: 'mask',     key: 'M', icon: '⬤', label: 'Mask / Brush',  cursor: 'cell' },
  { id: 'keypoint', key: 'K', icon: '⊕', label: 'Keypoint',      cursor: 'crosshair' },
  { id: 'pan',      key: ' ', icon: '✥', label: 'Pan',           cursor: 'grab' },
]
const SPLIT_COLORS = { train: 'var(--neon-blue)', val: 'var(--neon-violet)', test: 'var(--neon-cyan)' }
const CLASS_PALETTE = ['#4f9eff','#22d3ee','#a855f7','#4ade80','#fb923c','#f472b6','#facc15','#34d399']

// ─── Toolbar ───────────────────────────────────────────────────────────
function Toolbar({ activeTool, setActiveTool }) {
  return (
    <div style={{
      width: 52, display: 'flex', flexDirection: 'column', alignItems: 'center',
      gap: 4, padding: '12px 6px',
      background: 'rgba(8, 18, 40, 0.65)',
      backdropFilter: 'blur(24px)',
      borderRight: '1px solid var(--glass-border)', zIndex: 5,
    }}>
      {TOOLS.map(tool => (
        <button
          key={tool.id}
          title={`${tool.label} (${tool.key})`}
          onClick={() => setActiveTool(tool.id)}
          style={{
            width: 40, height: 40,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: activeTool === tool.id ? 'rgba(34,211,238,0.15)' : 'transparent',
            border: activeTool === tool.id ? '1px solid rgba(34,211,238,0.5)' : '1px solid transparent',
            borderRadius: 8,
            color: activeTool === tool.id ? 'var(--neon-cyan)' : 'var(--text-secondary)',
            fontSize: 18, cursor: 'pointer',
            boxShadow: activeTool === tool.id ? '0 0 12px rgba(34,211,238,0.4)' : 'none',
            transition: 'all 0.2s ease',
          }}
        >
          {tool.icon}
        </button>
      ))}
      <div style={{ flex: 1 }} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, borderTop: '1px solid var(--glass-border)', paddingTop: 8, width: '100%' }}>
        <button className="btn-icon" title="Zoom in"  style={{ width: 36, height: 30, fontSize: 14 }}>+</button>
        <button className="btn-icon" title="Zoom out" style={{ width: 36, height: 30, fontSize: 14 }}>−</button>
        <button className="btn-icon" title="Fit view" style={{ width: 36, height: 24, fontSize: 10 }}>FIT</button>
      </div>
    </div>
  )
}

// ─── Canvas ────────────────────────────────────────────────────────────
function AnnotationCanvas({ activeTool, annotations, setAnnotations, classes, selectedAnn, setSelectedAnn, currentImage, projectId }) {
  const canvasRef = useRef(null)
  const [drawing, setDrawing] = useState(false)
  const [start, setStart] = useState(null)
  const [current, setCurrent] = useState(null)
  const activeClass = classes?.[0]

  const tool = TOOLS.find(t => t.id === activeTool)
  const getClassById = (id) => classes?.find(c => c.id === id) || { color: '#888', name: 'Unknown' }

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const handleMouseDown = (e) => {
    if (activeTool !== 'bbox') return
    setStart(getPos(e)); setDrawing(true); setSelectedAnn(null)
  }
  const handleMouseMove = (e) => {
    if (!drawing || !start) return
    setCurrent(getPos(e))
  }
  const handleMouseUp = (e) => {
    if (!drawing || !start) return
    const end = getPos(e)
    const w = Math.abs(end.x - start.x), h = Math.abs(end.y - start.y)
    if (w > 10 && h > 10) {
      // Normalise to canvas-relative floats (0-1)
      const rect = canvasRef.current.getBoundingClientRect()
      setAnnotations(prev => [...prev, {
        id: 'new_' + Date.now(),
        class_id: activeClass?.id || 1,
        type: 'bbox',
        x: Math.min(start.x, end.x) / rect.width,
        y: Math.min(start.y, end.y) / rect.height,
        w: w / rect.width,
        h: h / rect.height,
        visible: true,
      }])
    }
    setDrawing(false); setStart(null); setCurrent(null)
  }

  const drawingBox = drawing && start && current ? {
    x: Math.min(start.x, current.x),
    y: Math.min(start.y, current.y),
    w: Math.abs(current.x - start.x),
    h: Math.abs(current.y - start.y),
  } : null

  const thumbUrl = currentImage
    ? `/data/projects/${projectId}/images/${currentImage.filename}`
    : null

  return (
    <div
      ref={canvasRef}
      className="canvas-container"
      style={{ cursor: tool?.cursor || 'default', userSelect: 'none', flex: 1 }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {/* Image area */}
      <div style={{
        position: 'absolute', inset: 40,
        background: 'linear-gradient(135deg, #1a2035, #0d1117)',
        borderRadius: 8, border: '1px solid var(--glass-border)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
      }}>
        {thumbUrl && (
          <img
            src={thumbUrl}
            alt={currentImage?.filename}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
            onError={e => { e.target.style.display = 'none' }}
          />
        )}
        <div style={{ fontSize: 120, opacity: 0.05, userSelect: 'none', pointerEvents: 'none' }}>🌆</div>

        {/* Filename watermark */}
        <div style={{ position: 'absolute', bottom: 12, right: 12, fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', opacity: 0.6 }}>
          {currentImage?.filename}
        </div>

        {/* Annotations */}
        {annotations.filter(a => a.visible !== false).map(ann => {
          const cls = getClassById(ann.class_id)
          const isSelected = selectedAnn === ann.id
          const rect = canvasRef.current?.getBoundingClientRect() || { width: 1, height: 1 }
          const px = { x: ann.x * rect.width, y: ann.y * rect.height, w: ann.w * rect.width, h: ann.h * rect.height }
          return (
            <div
              key={ann.id}
              onClick={e => { e.stopPropagation(); setSelectedAnn(ann.id) }}
              style={{
                position: 'absolute',
                left: px.x - 40, top: px.y - 40,
                width: px.w, height: px.h,
                border: `2px ${isSelected ? 'dashed' : 'solid'} ${cls.color}`,
                background: cls.color + '22',
                boxShadow: isSelected ? `0 0 16px ${cls.color}80` : `0 0 8px ${cls.color}40`,
                cursor: 'pointer', borderRadius: 2,
              }}
            >
              <div style={{
                position: 'absolute', top: -20, left: 0,
                background: cls.color, color: '#000',
                fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: '3px 3px 0 0', whiteSpace: 'nowrap',
              }}>
                {cls.name}
              </div>
              {isSelected && ['tl','tr','bl','br'].map(pos => (
                <div key={pos} style={{
                  position: 'absolute', width: 8, height: 8, background: cls.color,
                  border: '1px solid #fff', borderRadius: 2,
                  ...(pos === 'tl' ? { top: -4, left: -4 } : pos === 'tr' ? { top: -4, right: -4 } :
                      pos === 'bl' ? { bottom: -4, left: -4 } : { bottom: -4, right: -4 }),
                  cursor: 'nwse-resize',
                }} />
              ))}
            </div>
          )
        })}

        {/* Drawing preview */}
        {drawingBox && (
          <div style={{
            position: 'absolute',
            left: drawingBox.x - 40, top: drawingBox.y - 40,
            width: drawingBox.w, height: drawingBox.h,
            border: '2px dashed var(--neon-blue)',
            background: 'rgba(79,158,255,0.1)', pointerEvents: 'none',
          }} />
        )}
      </div>
    </div>
  )
}

// ─── Right Panel ───────────────────────────────────────────────────────
function RightPanel({ annotations, setAnnotations, classes, selectedAnn, setSelectedAnn, currentImage, projectId, onAddClass, onSave, saving }) {
  const [newClassName, setNewClassName] = useState('')
  const [addingClass, setAddingClass] = useState(false)

  const getClassById = (id) => classes?.find(c => c.id === id) || { color: '#888', name: 'Unknown' }
  const toggleVisibility = (id) => setAnnotations(prev => prev.map(a => a.id === id ? { ...a, visible: !a.visible } : a))
  const deleteAnnotation = (id) => {
    setAnnotations(prev => prev.filter(a => a.id !== id))
    if (selectedAnn === id) setSelectedAnn(null)
  }

  return (
    <div style={{
      width: 280, display: 'flex', flexDirection: 'column',
      background: 'rgba(8,18,40,0.65)', backdropFilter: 'blur(24px)',
      borderLeft: '1px solid var(--glass-border)', overflow: 'hidden',
    }}>
      {/* Annotations */}
      <div style={{ padding: 16, borderBottom: '1px solid var(--glass-border)' }}>
        <div className="section-title">Annotations ({annotations.length})</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 220, overflowY: 'auto' }}>
          {annotations.map((ann, i) => {
            const cls = getClassById(ann.class_id)
            return (
              <div
                key={ann.id}
                onClick={() => setSelectedAnn(ann.id === selectedAnn ? null : ann.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px',
                  borderRadius: 8, cursor: 'pointer',
                  background: selectedAnn === ann.id ? 'rgba(79,158,255,0.12)' : 'transparent',
                  border: `1px solid ${selectedAnn === ann.id ? 'rgba(79,158,255,0.3)' : 'transparent'}`,
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ width: 10, height: 10, borderRadius: 2, background: cls.color, flexShrink: 0 }} />
                <span className="text-xs text-secondary flex-1 truncate">{cls.name} #{i + 1}</span>
                <button
                  onClick={e => { e.stopPropagation(); toggleVisibility(ann.id) }}
                  className="btn-icon" style={{ width: 20, height: 20, fontSize: 12, opacity: ann.visible !== false ? 1 : 0.4 }}
                  title="Toggle visibility"
                >👁</button>
                <button
                  onClick={e => { e.stopPropagation(); deleteAnnotation(ann.id) }}
                  className="btn-icon" style={{ width: 20, height: 20, fontSize: 12, color: 'var(--neon-red)' }}
                  title="Delete"
                >🗑</button>
              </div>
            )
          })}
          {annotations.length === 0 && (
            <div className="text-muted text-xs" style={{ padding: '8px 0', opacity: 0.6 }}>
              No annotations — draw a bounding box
            </div>
          )}
        </div>
      </div>

      {/* Classes */}
      <div style={{ padding: 16, borderBottom: '1px solid var(--glass-border)', flex: 1, overflowY: 'auto' }}>
        <div className="section-title">Classes</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {(classes || []).map(cls => (
            <div key={cls.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
              <div style={{
                width: 12, height: 12, borderRadius: 3, background: cls.color,
                boxShadow: `0 0 6px ${cls.color}80`, flexShrink: 0,
              }} />
              <span className="text-sm text-secondary flex-1">{cls.name}</span>
            </div>
          ))}

          {addingClass ? (
            <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
              <input
                autoFocus
                className="input-glass"
                placeholder="Class name"
                value={newClassName}
                onChange={e => setNewClassName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && newClassName.trim()) {
                    onAddClass(newClassName.trim())
                    setNewClassName('')
                    setAddingClass(false)
                  }
                  if (e.key === 'Escape') { setAddingClass(false); setNewClassName('') }
                }}
                style={{ flex: 1, padding: '5px 8px', fontSize: 12 }}
              />
              <button
                className="btn-glass-primary"
                onClick={() => { if (newClassName.trim()) { onAddClass(newClassName.trim()); setNewClassName(''); setAddingClass(false) } }}
                style={{ padding: '5px 10px', fontSize: 11 }}
              >✓</button>
            </div>
          ) : (
            <button className="btn-glass-primary" onClick={() => setAddingClass(true)} style={{ marginTop: 4, padding: '6px 12px', fontSize: 12 }}>
              + Add Class
            </button>
          )}
        </div>
      </div>

      {/* Image Info + Save */}
      <div style={{ padding: 16 }}>
        <div className="section-title">Image Info</div>
        {currentImage && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
            <div className="flex justify-between text-xs">
              <span className="text-muted">Split</span>
              <span className="badge-neon" style={{ fontSize: 10 }}>{(currentImage.split || 'train').toUpperCase()}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted">Dimensions</span>
              <span className="font-mono text-secondary">{currentImage.width || '?'}×{currentImage.height || '?'}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted">Status</span>
              <span className={`badge-neon ${annotations.length > 0 ? 'badge-green' : ''}`} style={{ fontSize: 10 }}>
                {annotations.length > 0 ? 'ANNOTATED' : 'PENDING'}
              </span>
            </div>
          </div>
        )}
        <button
          className="btn-solid-primary w-full"
          onClick={onSave}
          disabled={saving}
          style={{ opacity: saving ? 0.6 : 1 }}
        >
          {saving ? '⏳ Saving…' : '💾 Save Annotations'}
        </button>
      </div>
    </div>
  )
}

// ─── Filmstrip ─────────────────────────────────────────────────────────
function Filmstrip({ images, currentIdx, setCurrentIdx, projectId }) {
  return (
    <div style={{
      height: 80, display: 'flex', alignItems: 'center',
      padding: '0 12px', gap: 8,
      background: 'rgba(4,8,20,0.8)', backdropFilter: 'blur(24px)',
      borderTop: '1px solid var(--glass-border)', overflowX: 'auto', flexShrink: 0,
    }}>
      {images.map((img, i) => (
        <div
          key={img.id}
          onClick={() => setCurrentIdx(i)}
          style={{
            width: 56, height: 56, flexShrink: 0, borderRadius: 6,
            background: 'rgba(20,30,50,0.8)',
            border: `2px solid ${i === currentIdx ? 'var(--neon-blue)' : 'var(--glass-border)'}`,
            boxShadow: i === currentIdx ? '0 0 12px rgba(79,158,255,0.5)' : 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', fontSize: 24, position: 'relative',
            transition: 'all 0.2s ease', overflow: 'hidden',
          }}
          title={img.filename}
        >
          <img
            src={`/data/projects/${projectId}/images/${img.filename}`}
            alt={img.filename}
            style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', inset: 0 }}
            onError={e => { e.target.style.display = 'none' }}
          />
          <span style={{ zIndex: 0, opacity: 0.3 }}>🌆</span>
          {img.annotation_count > 0 && (
            <div style={{
              position: 'absolute', bottom: 2, right: 2,
              width: 8, height: 8, borderRadius: '50%',
              background: 'var(--neon-green)', boxShadow: '0 0 4px var(--neon-green)', zIndex: 2,
            }} />
          )}
        </div>
      ))}
    </div>
  )
}

// ─── Annotate Page ─────────────────────────────────────────────────────
export default function Annotate() {
  const { projectId } = useParams()
  const [searchParams] = useSearchParams()
  const initialImageId = searchParams.get('image')

  const [activeTool, setActiveTool] = useState('bbox')
  const [annotations, setAnnotations] = useState([])
  const [selectedAnn, setSelectedAnn] = useState(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [savedAt, setSavedAt] = useState(null)

  // Load images list
  const { data: imagesData } = useImages(projectId)
  const images = imagesData?.images || []

  // Jump to initial image from URL param
  useEffect(() => {
    if (initialImageId && images.length > 0) {
      const idx = images.findIndex(i => String(i.id) === initialImageId)
      if (idx >= 0) setCurrentIdx(idx)
    }
  }, [initialImageId, images.length])

  const currentImage = images[currentIdx] || null

  // Load annotations for current image
  const { data: annData } = useAnnotations(projectId, currentImage?.id)
  const saveAnnotations = useSaveAnnotations(projectId, currentImage?.id)

  // Load classes
  const { data: classesData } = useClasses(projectId)
  const classes = classesData || []
  const createClass = useCreateClass(projectId)

  // Sync DB annotations -> local state when image changes
  useEffect(() => {
    setAnnotations(
      (annData || []).map(a => ({ ...a, visible: true, class_id: a.class_id }))
    )
    setSelectedAnn(null)
  }, [annData, currentImage?.id])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      const tool = TOOLS.find(t => t.key.toLowerCase() === e.key.toLowerCase())
      if (tool) setActiveTool(tool.id)
      if (e.ctrlKey && e.key === 'z') setAnnotations(prev => prev.slice(0, -1))
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedAnn) {
        setAnnotations(prev => prev.filter(a => a.id !== selectedAnn))
        setSelectedAnn(null)
      }
      if (e.ctrlKey && e.key === 's') { e.preventDefault(); handleSave() }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [selectedAnn])

  const handleSave = async () => {
    if (!currentImage) return
    await saveAnnotations.mutateAsync(annotations.map(a => ({
      id: String(a.id).startsWith('new_') ? undefined : a.id,
      class_id: a.class_id,
      type: a.type || 'bbox',
      x: a.x, y: a.y, w: a.w, h: a.h,
    })))
    setSavedAt(new Date())
  }

  const handleAddClass = async (name) => {
    const color = CLASS_PALETTE[classes.length % CLASS_PALETTE.length]
    await createClass.mutateAsync({ name, color })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - var(--header-height) - var(--statusbar-height) - 56px)', margin: '0 -24px' }}>
      {/* Top bar */}
      <div style={{
        height: 48, display: 'flex', alignItems: 'center', padding: '0 12px', gap: 12,
        background: 'rgba(6,12,24,0.9)', backdropFilter: 'blur(24px)',
        borderBottom: '1px solid var(--glass-border)', flexShrink: 0,
      }}>
        <button className="btn-icon" title="Undo (Ctrl+Z)" style={{ fontSize: 14 }} onClick={() => setAnnotations(prev => prev.slice(0, -1))}>↩</button>
        <div className="divider" style={{ width: 1, height: 24, margin: '0 4px' }} />

        <button className="btn-glass-primary" style={{ padding: '4px 10px', fontSize: 12 }}>FIT</button>
        <span className="font-mono text-muted text-xs">100%</span>
        <div className="divider" style={{ width: 1, height: 24, margin: '0 4px' }} />

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          {savedAt && (
            <span className="text-muted text-xs font-mono flex items-center gap-1">
              <span style={{ color: 'var(--neon-green)', fontSize: 8 }}>●</span>
              Saved {savedAt.toLocaleTimeString()}
            </span>
          )}
          <button
            className="btn-glass-primary"
            style={{ borderColor: 'rgba(168,85,247,0.4)', color: 'var(--neon-violet)', padding: '4px 12px', fontSize: 12 }}
          >
            ✦ AI Assist
          </button>
          <button
            className="btn-icon"
            onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))}
            title="Previous image" disabled={currentIdx === 0}
          >←</button>
          <span className="text-muted text-xs font-mono">{currentIdx + 1}/{images.length || '?'}</span>
          <button
            className="btn-icon"
            onClick={() => setCurrentIdx(Math.min((images.length || 1) - 1, currentIdx + 1))}
            title="Next image" disabled={currentIdx >= images.length - 1}
          >→</button>
        </div>
      </div>

      {/* Canvas area */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Toolbar activeTool={activeTool} setActiveTool={setActiveTool} />
        <AnnotationCanvas
          activeTool={activeTool}
          annotations={annotations}
          setAnnotations={setAnnotations}
          classes={classes}
          selectedAnn={selectedAnn}
          setSelectedAnn={setSelectedAnn}
          currentImage={currentImage}
          projectId={projectId}
        />
        <RightPanel
          annotations={annotations}
          setAnnotations={setAnnotations}
          classes={classes}
          selectedAnn={selectedAnn}
          setSelectedAnn={setSelectedAnn}
          currentImage={currentImage}
          projectId={projectId}
          onAddClass={handleAddClass}
          onSave={handleSave}
          saving={saveAnnotations.isPending}
        />
      </div>

      {/* Filmstrip */}
      <Filmstrip images={images} currentIdx={currentIdx} setCurrentIdx={setCurrentIdx} projectId={projectId} />
    </div>
  )
}
