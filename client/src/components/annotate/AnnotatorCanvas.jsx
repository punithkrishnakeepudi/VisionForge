import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { Stage, Layer, Image as KonvaImage, Rect, Circle, Line, Group, Text, Transformer } from 'react-konva'
import useImage from 'use-image'
import { 
  MousePointer2, 
  Square, 
  Pentagon, 
  Sparkles, 
  Pencil, 
  Target, 
  Hand, 
  Undo2, 
  ZoomIn, 
  ZoomOut, 
  Maximize, 
  Save, 
  Eye, 
  EyeOff, 
  Trash2, 
  Plus, 
  ChevronLeft, 
  ChevronRight,
  Info
} from 'lucide-react'
import {
  useImages, useAnnotations, useSaveAnnotations,
  useClasses, useCreateClass, usePatchImage, useSam,
} from '../../hooks/useApi.js'
import ErrorBoundary from '../ui/ErrorBoundary'

// ─── Tool definitions ──────────────────────────────────────────────────
const TOOLS = [
  { id: 'select',   key: 'V', icon: MousePointer2, label: 'Select',        cursor: 'default' },
  { id: 'bbox',     key: 'B', icon: Square,         label: 'Bounding Box',  cursor: 'crosshair' },
  { id: 'polygon',  key: 'P', icon: Pentagon,       label: 'Polygon',       cursor: 'cell' },
  { id: 'smart',    key: 'S', icon: Sparkles,       label: 'Smart Polygon',  cursor: 'none' },
  { id: 'mask',     key: 'M', icon: Pencil,         label: 'Mask / Brush',  cursor: 'cell' },
  { id: 'keypoint', key: 'K', icon: Target,         label: 'Keypoint',      cursor: 'crosshair' },
  { id: 'pan',      key: ' ', icon: Hand,           label: 'Pan',           cursor: 'grab' },
]
const SPLIT_COLORS = { train: 'var(--neon-blue)', val: 'var(--neon-violet)', test: 'var(--neon-cyan)' }
const CLASS_PALETTE = ['#4f9eff','#22d3ee','#a855f7','#4ade80','#fb923c','#f472b6','#facc15','#34d399']

function ShortcutLegend({ onClose }) {
  const shortcuts = [
    { key: 'V', desc: 'Select / Transform tool' },
    { key: 'B', desc: 'Bounding Box tool' },
    { key: 'P', desc: 'Polygon tool (N points)' },
    { key: 'S', desc: 'Smart Polygon (AI SAM)' },
    { key: 'M', desc: 'Mask / Brush tool' },
    { key: 'K', desc: 'Keypoint tool' },
    { key: 'SPACE', desc: 'Pan tool (Drag)' },
    { key: 'SCROLL', desc: 'Zoom In/Out' },
    { key: 'CTRL+Z', desc: 'Undo last annotation' },
    { key: 'CTRL+S', desc: 'Save annotations' },
    { key: 'DEL', desc: 'Delete selected annotation' },
    { key: 'DBL-CLICK', desc: 'Finish Polygon' },
    { key: '?', desc: 'Toggle this help' },
  ]

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)'
    }} onClick={onClose}>
      <div style={{
        width: 380, background: 'rgba(15,25,45,0.95)', border: '1px solid var(--neon-blue)',
        borderRadius: 16, padding: 24, boxShadow: '0 0 32px rgba(0,0,0,0.5)',
        position: 'relative'
      }} onClick={e => e.stopPropagation()}>
        <h2 style={{ fontSize: 20, marginBottom: 16, color: 'var(--neon-blue)' }}>Keyboard Shortcuts</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px 16px' }}>
          {shortcuts.map(s => (
            <div key={s.key} style={{ display: 'contents' }}>
              <div style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontFamily: 'var(--font-mono)', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)', width: 'fit-content' }}>{s.key}</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{s.desc}</div>
            </div>
          ))}
        </div>
        <button className="btn-solid-primary" onClick={onClose} style={{ marginTop: 24, width: '100%' }}>Close</button>
      </div>
    </div>
  )
}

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
      {TOOLS.map(tool => {
        const Icon = tool.icon
        return (
          <button
            key={tool.id}
            title={`${tool.label} (${tool.key})`}
            onClick={() => setActiveTool(tool.id)}
            style={{
              width: 40, height: 40,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: activeTool === tool.id ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
              border: activeTool === tool.id ? '1px solid rgba(139, 92, 246, 0.5)' : '1px solid transparent',
              borderRadius: 8,
              color: activeTool === tool.id ? 'var(--color-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              boxShadow: activeTool === tool.id ? '0 0 12px rgba(139, 92, 246, 0.4)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            <Icon size={20} strokeWidth={activeTool === tool.id ? 2.5 : 2} />
          </button>
        )
      })}
      <div style={{ flex: 1 }} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, borderTop: '1px solid var(--glass-border)', paddingTop: 8, width: '100%' }}>
        <button className="btn-icon" title="Zoom in"  style={{ width: 36, height: 30 }}><ZoomIn size={16} /></button>
        <button className="btn-icon" title="Zoom out" style={{ width: 36, height: 30 }}><ZoomOut size={16} /></button>
        <button className="btn-icon" title="Fit view" style={{ width: 36, height: 24 }}><Maximize size={14} /></button>
      </div>
    </div>
  )
}

// ─── Drawing Utils ───────────────────────────────────────────────────
const getRelativePointerPosition = (node) => {
  const transform = node.getAbsoluteTransform().copy().invert()
  return transform.point(node.getStage().getPointerPosition())
}

// ─── Canvas ────────────────────────────────────────────────────────────
function AnnotationCanvas({
  activeTool, annotations, setAnnotations, classes,
  selectedAnn, setSelectedAnn, currentImage, projectId
}) {
  const stageRef = useRef(null)
  const layerRef = useRef(null)
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 })
  const [scale, setScale] = useState(1)
  const [position, setPosition] = useState({ x: 0, y: 0 })

  // Drawing state
  const [isDrawing, setIsDrawing] = useState(false)
  const [newPoints, setNewPoints] = useState([]) // For polygons
  const [startPoint, setStartPoint] = useState(null) // For BBox
  const [tempPoint, setTempPoint] = useState(null)

  const activeClass = classes?.[0]
  const getClassById = (id) => classes?.find(c => c.id === id) || { color: '#888', name: 'Unknown' }

  // Load image
  const imgUrl = currentImage
    ? `/data/projects/${projectId}/images/${currentImage.filename}`
    : null
  const [image] = useImage(imgUrl)

  // Update stage size on mount/resize
  useEffect(() => {
    const updateSize = () => {
      const container = stageRef.current?.container()
      if (container) {
        setStageSize({ width: container.offsetWidth, height: container.offsetHeight })
      }
    }
    window.addEventListener('resize', updateSize)
    updateSize()
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  // Fit image to screen
  useEffect(() => {
    if (image && stageSize.width) {
      const scale = Math.min(
        (stageSize.width - 80) / image.width,
        (stageSize.height - 80) / image.height
      )
      setScale(scale)
      setPosition({
        x: (stageSize.width - image.width * scale) / 2,
        y: (stageSize.height - image.height * scale) / 2
      })
    }
  }, [image, stageSize.width, stageSize.height])

  // Zoom handler
  const handleWheel = (e) => {
    e.evt.preventDefault()
    const stage = stageRef.current
    const oldScale = stage.scaleX()
    const mousePointTo = getRelativePointerPosition(stage)

    const newScale = e.evt.deltaY < 0 ? oldScale * 1.1 : oldScale / 1.1
    setScale(newScale)

    const newPos = {
      x: stage.getPointerPosition().x - mousePointTo.x * newScale,
      y: stage.getPointerPosition().y - mousePointTo.y * newScale,
    }
    setPosition(newPos)
  }

  const handleMouseDown = (e) => {
    const stage = stageRef.current
    const pos = getRelativePointerPosition(stage)

    if (activeTool === 'pan') return

    if (activeTool === 'bbox') {
      setIsDrawing(true)
      setStartPoint(pos)
      setTempPoint(pos)
      setSelectedAnn(null)
    } else if (activeTool === 'polygon') {
      setIsDrawing(true)
      const points = [...newPoints, pos.x, pos.y]
      setNewPoints(points)
    }
    if (activeTool === 'smart') {
      setIsDrawing(true)
      handleSmartTool(pos)
    }
  }

  const sam = useSam(projectId)

  const handleSmartTool = async (pos) => {
    if (!currentImage) return
    try {
      // SAM expects pixel coordinates
      const result = await sam.mutateAsync({
        imageId: currentImage.id,
        points: [[pos.x, pos.y]],
        labels: [1]
      })

      if (result && result.polygon) {
        // SAM returns list of [x, y] in pixels
        const normalisedPoints = result.polygon.flat().map((p, i) => p / (i % 2 === 0 ? image.width : image.height))
        
        setAnnotations(prev => [...prev, {
          id: 'new_' + Date.now(),
          class_id: activeClass?.id || 1,
          type: 'polygon',
          points: normalisedPoints,
          visible: true
        }])
      }
    } catch (err) {
      console.error('[SAM] Error:', err)
      alert('SAM model error: ' + err.message)
    } finally {
      setIsDrawing(false)
    }
  }

  const handleMouseMove = (e) => {
    const stage = stageRef.current
    const pos = getRelativePointerPosition(stage)
    setTempPoint(pos)

    if (!isDrawing) return

    if (activeTool === 'bbox') {
      setTempPoint(pos)
    }
  }

  const handleMouseUp = (e) => {
    if (activeTool === 'bbox' && isDrawing) {
      const stage = stageRef.current
      const pos = getRelativePointerPosition(stage)

      const x = Math.min(startPoint.x, pos.x)
      const y = Math.min(startPoint.y, pos.y)
      const w = Math.abs(pos.x - startPoint.x)
      const h = Math.abs(pos.y - startPoint.y)

      if (w > 5 && h > 5) {
        setAnnotations(prev => [...prev, {
          id: 'new_' + Date.now(),
          class_id: activeClass?.id || 1,
          type: 'bbox',
          x: x / image.width,
          y: y / image.height,
          w: w / image.width,
          h: h / image.height,
          visible: true
        }])
      }
      setIsDrawing(false)
      setStartPoint(null)
    }
  }

  const handleDoubleClick = () => {
    if (activeTool === 'polygon' && newPoints.length >= 6) {
      // Normalise points
      const normalisedPoints = []
      for (let i = 0; i < newPoints.length; i += 2) {
        normalisedPoints.push(newPoints[i] / image.width)
        normalisedPoints.push(newPoints[i+1] / image.height)
      }

      setAnnotations(prev => [...prev, {
        id: 'new_' + Date.now(),
        class_id: activeClass?.id || 1,
        type: 'polygon',
        points: normalisedPoints,
        visible: true
      }])
      setIsDrawing(false)
      setNewPoints([])
    }
  }

  const trRef = useRef(null)

  useEffect(() => {
    if (selectedAnn && trRef.current) {
      const selectedNode = stageRef.current.findOne('#' + selectedAnn)
      if (selectedNode) {
        trRef.current.nodes([selectedNode])
        trRef.current.getLayer().batchDraw()
      }
    } else if (trRef.current) {
      trRef.current.nodes([])
    }
  }, [selectedAnn, annotations])

  const handleTransformEnd = (e) => {
    const node = e.target
    const id = node.id()
    const ann = annotations.find(a => a.id === id)
    if (!ann) return

    if (ann.type === 'bbox') {
      const scaleX = node.scaleX()
      const scaleY = node.scaleY()
      node.scaleX(1)
      node.scaleY(1)

      setAnnotations(prev => prev.map(a => a.id === id ? {
        ...a,
        x: node.x() / image.width,
        y: node.y() / image.height,
        w: (node.width() * scaleX) / image.width,
        h: (node.height() * scaleY) / image.height,
      } : a))
    } else if (ann.type === 'polygon') {
      // For polygons, we should ideally update the points array
      // But for simple transform, we keep it as is or update scale.
      // Better: Convert the transformed bounding box back to points.
      // For now, let's just update the position if it was moved.
      setAnnotations(prev => prev.map(a => a.id === id ? {
        ...a,
        points: a.points.map((p, i) => (p * (i % 2 === 0 ? image.width : image.height) + (i % 2 === 0 ? node.x() : node.y())) / (i % 2 === 0 ? image.width : image.height))
      } : a))
      // Simplified: Just handle position move for now.
    }
  }

  const handleDragEnd = (e) => {
    const id = e.target.id()
    const node = e.target
    if (activeTool !== 'select') return

    setAnnotations(prev => prev.map(a => a.id === id ? {
      ...a,
      x: node.x() / image.width,
      y: node.y() / image.height,
    } : a))
  }

  return (
    <div className="canvas-container" style={{ flex: 1, position: 'relative' }}>
      <Stage
        width={stageSize.width}
        height={stageSize.height}
        ref={stageRef}
        scaleX={scale}
        scaleY={scale}
        x={position.x}
        y={position.y}
        draggable={activeTool === 'pan'}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onDblClick={handleDoubleClick}
        onClick={(e) => {
          if (e.target === e.target.getStage()) {
            setSelectedAnn(null)
          }
        }}
      >
        <Layer ref={layerRef}>
          {image && (
            <KonvaImage image={image} />
          )}

          {/* Existing Annotations */}
          {annotations.filter(a => a.visible !== false).map((ann) => {
            const cls = getClassById(ann.class_id)
            const isSelected = selectedAnn === ann.id

            if (ann.type === 'bbox' || (!ann.type && ann.w)) {
              return (
                <Group key={ann.id}>
                  <Rect
                    id={ann.id}
                    x={ann.x * image?.width}
                    y={ann.y * image?.height}
                    width={ann.w * image?.width}
                    height={ann.h * image?.height}
                    stroke={cls.color}
                    strokeWidth={2 / scale}
                    fill={cls.color + '22'}
                    draggable={activeTool === 'select'}
                    onClick={() => setSelectedAnn(ann.id)}
                    onDragEnd={handleDragEnd}
                    onTransformEnd={handleTransformEnd}
                  />
                  <Text
                    text={cls.name}
                    x={ann.x * image?.width}
                    y={ann.y * image?.height - 18 / scale}
                    fill="#fff"
                    fontSize={12 / scale}
                    padding={2 / scale}
                    background={cls.color}
                    pointerEvents="none"
                  />
                </Group>
              )
            } else if (ann.type === 'polygon') {
              const pts = ann.points.map((p, i) => p * (i % 2 === 0 ? image?.width : image?.height))
              return (
                <Line
                  id={ann.id}
                  key={ann.id}
                  points={pts}
                  stroke={cls.color}
                  strokeWidth={2 / scale}
                  fill={cls.color + '22'}
                  closed
                  draggable={activeTool === 'select'}
                  onClick={() => setSelectedAnn(ann.id)}
                  onDragEnd={(e) => {
                    const node = e.target
                    const dx = node.x()
                    const dy = node.y()
                    node.x(0)
                    node.y(0)
                    setAnnotations(prev => prev.map(a => a.id === ann.id ? {
                      ...a,
                      points: a.points.map((p, i) => p + (i % 2 === 0 ? dx / image.width : dy / image.height))
                    } : a))
                  }}
                />
              )
            }
            return null
          })}

          {selectedAnn && activeTool === 'select' && (
            <Transformer
              ref={trRef}
              rotateEnabled={false}
              boundBoxFunc={(oldBox, newBox) => {
                if (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5) {
                  return oldBox
                }
                return newBox
              }}
              anchorSize={8 / scale}
              borderDash={[5 / scale, 5 / scale]}
            />
          )}

          {/* Drawing Previews */}
          {activeTool === 'bbox' && isDrawing && startPoint && tempPoint && (
            <Rect
              x={Math.min(startPoint.x, tempPoint.x)}
              y={Math.min(startPoint.y, tempPoint.y)}
              width={Math.abs(tempPoint.x - startPoint.x)}
              height={Math.abs(tempPoint.y - startPoint.y)}
              stroke="var(--neon-blue)"
              strokeWidth={1 / scale}
              dash={[5 / scale, 5 / scale]}
            />
          )}

          {activeTool === 'polygon' && isDrawing && (
            <Group>
              <Line
                points={[...newPoints, tempPoint?.x, tempPoint?.y]}
                stroke="var(--neon-blue)"
                strokeWidth={1 / scale}
                dash={[5 / scale, 5 / scale]}
              />
              {newPoints.map((p, i) => i % 2 === 0 && (
                <Circle
                  key={i}
                  x={p}
                  y={newPoints[i+1]}
                  radius={4 / scale}
                  fill="var(--neon-blue)"
                />
              ))}
            </Group>
          )}

          {/* Crosshair */}
          {!['pan', 'select'].includes(activeTool) && tempPoint && (
            <Group>
              <Line points={[tempPoint.x, 0, tempPoint.x, image?.height]} stroke="rgba(255,255,255,0.2)" strokeWidth={0.5 / scale} />
              <Line points={[0, tempPoint.y, image?.width, tempPoint.y]} stroke="rgba(255,255,255,0.2)" strokeWidth={0.5 / scale} />
            </Group>
          )}
        </Layer>
      </Stage>

      {/* Toolbox Overlay (Optional) */}
      <div style={{
        position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)',
        display: 'flex', gap: 12, background: 'rgba(0,0,0,0.5)', padding: '4px 12px', borderRadius: 20,
        pointerEvents: 'none', color: '#fff', fontSize: 10, backdropFilter: 'blur(4px)'
      }}>
        <span>{Math.round(scale * 100)}%</span>
        <span>{activeTool.toUpperCase()} MODE</span>
        {activeTool === 'polygon' && <span>DBL-CLICK TO CLOSE</span>}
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
                  className="btn-icon" style={{ width: 24, height: 24, opacity: ann.visible !== false ? 1 : 0.4 }}
                  title="Toggle visibility"
                >
                  {ann.visible !== false ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
                <button
                  onClick={e => { e.stopPropagation(); deleteAnnotation(ann.id) }}
                  className="btn-icon" style={{ width: 24, height: 24, color: 'var(--neon-red)' }}
                  title="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )
          })}
          {annotations.length === 0 && (
            <div className="flex flex-col items-center gap-2 text-muted text-xs" style={{ padding: '24px 0', opacity: 0.6 }}>
              <Info size={24} strokeWidth={1.5} />
              <span>No annotations yet</span>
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
            <button className="btn-secondary" onClick={() => setAddingClass(true)} style={{ marginTop: 4, padding: '6px 12px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
              <Plus size={14} /> Add Class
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
          className="btn-primary w-full"
          onClick={handleSave}
          disabled={saving}
          style={{ opacity: saving ? 0.6 : 1, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}
        >
          {saving ? '⏳ Saving…' : <><Save size={16} /> Save Annotations</>}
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

// ─── Annotator Canvas View ──────────────────────────────────────────────
export default function AnnotatorCanvasView({ projectId, currentImageId, onExit, reviewMode }) {
  const [activeTool, setActiveTool] = useState('bbox')
  const [annotations, setAnnotations] = useState([])
  const [selectedAnn, setSelectedAnn] = useState(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [savedAt, setSavedAt] = useState(null)
  const [showHelp, setShowHelp] = useState(false)

  // Load images list
  const { data: imagesData } = useImages(projectId)
  const images = imagesData?.images || []

  // Jump to initial image
  useEffect(() => {
    if (currentImageId && images.length > 0) {
      const idx = images.findIndex(i => String(i.id) === currentImageId)
      if (idx >= 0) setCurrentIdx(idx)
    }
  }, [currentImageId, images.length])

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
      (annData || []).map(a => ({
        ...a,
        ...(typeof a.data === 'string' ? JSON.parse(a.data) : a.data),
        visible: true,
      }))
    )
    setSelectedAnn(null)
  }, [annData, currentImage?.id])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      const tool = TOOLS.find(t => t.key.toLowerCase() === e.key.toLowerCase())
      if (tool) setActiveTool(tool.id)
      if (e.key === '?') setShowHelp(prev => !prev)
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
      data: a.type === 'polygon' ? { points: a.points } : { x: a.x, y: a.y, w: a.w, h: a.h },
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
        <button className="btn-icon" title="Go back" style={{ fontSize: 14 }} onClick={onExit}><ChevronLeft size={16} /></button>
        <div className="divider" style={{ width: 1, height: 24, margin: '0 4px' }} />
        <button className="btn-icon" title="Undo (Ctrl+Z)" style={{ fontSize: 14 }} onClick={() => setAnnotations(prev => prev.slice(0, -1))}><Undo2 size={16} /></button>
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
          <button className="btn-icon" onClick={() => setShowHelp(true)} title="Help (?)">❓</button>
        </div>
      </div>

      {showHelp && <ShortcutLegend onClose={() => setShowHelp(false)} />}

      {/* Canvas area */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Toolbar activeTool={activeTool} setActiveTool={setActiveTool} />
        <ErrorBoundary>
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
        </ErrorBoundary>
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
