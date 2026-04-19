import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { 
  Plus, 
  RotateCw, 
  Sun, 
  MoveHorizontal, 
  MoveVertical, 
  Grid, 
  Circle, 
  Droplets, 
  Crop, 
  Copy, 
  LayoutGrid, 
  Download, 
  Trash2, 
  X, 
  Package, 
  Loader2,
  AlertTriangle,
  Zap
} from 'lucide-react'
import { useVersions, useCreateVersion, useDeleteVersion } from '../hooks/useApi.js'

const AUG_OPTIONS = [
  { id: 'flip',       label: 'Horizontal Flip',  icon: MoveHorizontal },
  { id: 'vflip',      label: 'Vertical Flip',    icon: MoveVertical },
  { id: 'rotate',     label: 'Rotation ±30°',    icon: RotateCw },
  { id: 'brightness', label: 'Brightness',       icon: Sun },
  { id: 'blur',       label: 'Gaussian Blur',    icon: Circle },
  { id: 'noise',      label: 'Salt & Pepper',    icon: Grid },
  { id: 'hue',        label: 'Hue Shift',        icon: Droplets },
  { id: 'crop',       label: 'Random Crop',      icon: Crop },
  { id: 'cutmix',     label: 'CutMix',           icon: Copy },
  { id: 'mosaic',     label: 'Mosaic (4×)',       icon: LayoutGrid },
]

const FORMAT_OPTIONS = [
  { id: 'yolov8',    label: 'YOLOv8',      ext: '.yaml' },
  { id: 'coco',      label: 'COCO JSON',   ext: '.json' },
  { id: 'voc',       label: 'Pascal VOC',  ext: '.xml' },
  { id: 'csv',       label: 'CSV',         ext: '.csv' },
  { id: 'tfrecord',  label: 'TFRecord',    ext: '.tfrecord' },
]

const STATUS_COLOR = {
  ready:      'badge-green',
  generating: '',
  error:      '',
}

export default function Versions() {
  const { projectId } = useParams()
  const [selectedAugs, setSelectedAugs] = useState(new Set(['flip', 'rotate', 'brightness']))
  const [format, setFormat]         = useState('yolov8')
  const [splitTrain, setSplitTrain] = useState(70)
  const [splitVal,   setSplitVal]   = useState(20)
  const [splitTest,  setSplitTest]  = useState(10)
  const [multiplier, setMultiplier] = useState(3)
  const [showCreate, setShowCreate] = useState(false)

  const { data: versions, isLoading } = useVersions(projectId)
  const createVersion = useCreateVersion(projectId)
  const deleteVersion = useDeleteVersion(projectId)

  const toggleAug = (id) => {
    setSelectedAugs(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleCreate = async () => {
    await createVersion.mutateAsync({
      format,
      augmentations: [...selectedAugs],
      multiplier,
      split_train: splitTrain,
      split_val:   splitVal,
      split_test:  splitTest,
    })
    setShowCreate(false)
  }

  const handleDelete = async (vId) => {
    if (!window.confirm('Delete this version? This is irreversible.')) return
    await deleteVersion.mutateAsync(vId)
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Dataset Versions</h1>
          <p className="text-secondary text-sm mt-1">Generate augmented, versioned exports for training</p>
        </div>
        <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Generate Version
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="glass-card p-6 mb-6">
          <div className="flex justify-between mb-4">
            <h3 className="text-lg font-semibold">New Version</h3>
            <button className="btn-icon" onClick={() => setShowCreate(false)}><X size={18} /></button>
          </div>

          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            {/* Augmentations */}
            <div>
              <label className="form-label mb-3">Augmentations</label>
              <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {AUG_OPTIONS.map(aug => {
                  const Icon = aug.icon
                  return (
                    <button
                      key={aug.id}
                      onClick={() => toggleAug(aug.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
                        borderRadius: 10,
                        background: selectedAugs.has(aug.id) ? 'rgba(139, 92, 246, 0.1)' : 'transparent',
                        border: `1px solid ${selectedAugs.has(aug.id) ? 'rgba(139, 92, 246, 0.3)' : 'var(--glass-border)'}`,
                        color: selectedAugs.has(aug.id) ? 'var(--color-primary)' : 'var(--text-secondary)',
                        cursor: 'pointer', fontSize: 13, fontWeight: 500, transition: 'all 0.2s ease',
                      }}
                    >
                      <Icon size={16} />
                      <span style={{ flex: 1, textAlign: 'left' }}>{aug.label}</span>
                    </button>
                  )
                })}
              </div>

              <div className="form-group mt-4">
                <label className="form-label">Augmentation Multiplier: {multiplier}×</label>
                <input
                  type="range" min={1} max={10} value={multiplier}
                  onChange={e => setMultiplier(+e.target.value)}
                  className="w-full"
                  style={{ accentColor: 'var(--neon-blue)', marginTop: 6, cursor: 'pointer' }}
                />
                <div className="flex justify-between text-xs text-muted mt-1">
                  <span>1×</span>
                  <span className="font-mono" style={{ color: 'var(--neon-blue)' }}>→ ~{multiplier}× images</span>
                  <span>10×</span>
                </div>
              </div>
            </div>

            {/* Format + Split */}
            <div>
              <div className="form-group mb-4">
                <label className="form-label">Export Format</label>
                <div className="flex flex-col gap-2 mt-2">
                  {FORMAT_OPTIONS.map(f => (
                    <button
                      key={f.id}
                      onClick={() => setFormat(f.id)}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '8px 12px', borderRadius: 8,
                        background: format === f.id ? 'rgba(168,85,247,0.12)' : 'transparent',
                        border: `1px solid ${format === f.id ? 'rgba(168,85,247,0.4)' : 'var(--glass-border)'}`,
                        color: format === f.id ? 'var(--neon-violet)' : 'var(--text-secondary)',
                        cursor: 'pointer', fontSize: 13, transition: 'all 0.2s ease',
                      }}
                    >
                      <span>{f.label}</span>
                      <span className="font-mono text-xs opacity-60">{f.ext}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Split Ratio</label>
                <div className="flex flex-col gap-2 mt-2">
                  {[
                    { label: 'Train', value: splitTrain, setValue: setSplitTrain, color: 'var(--neon-blue)' },
                    { label: 'Val',   value: splitVal,   setValue: setSplitVal,   color: 'var(--neon-violet)' },
                    { label: 'Test',  value: splitTest,  setValue: setSplitTest,  color: 'var(--neon-cyan)' },
                  ].map(s => (
                    <div key={s.label} className="flex items-center gap-3">
                      <span className="text-xs text-muted" style={{ width: 32 }}>{s.label}</span>
                      <input
                        type="range" min={0} max={100} value={s.value}
                        onChange={e => s.setValue(+e.target.value)}
                        style={{ flex: 1, accentColor: s.color, cursor: 'pointer' }}
                      />
                      <span className="font-mono text-xs" style={{ color: s.color, width: 32, textAlign: 'right' }}>
                        {s.value}%
                      </span>
                    </div>
                  ))}
                  {(splitTrain + splitVal + splitTest) !== 100 && (
                    <div className="text-xs flex items-center gap-2" style={{ color: 'var(--neon-red)', marginTop: 8 }}>
                      <AlertTriangle size={14} /> Split total must equal 100% (currently {splitTrain + splitVal + splitTest}%)
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button className="btn-glass-primary flex-1" onClick={() => setShowCreate(false)}>Cancel</button>
            <button
              className="btn-primary flex-1"
              style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}
              onClick={handleCreate}
              disabled={createVersion.isPending || (splitTrain + splitVal + splitTest) !== 100}
            >
              {createVersion.isPending ? <><Loader2 size={16} className="animate-spin" /> Generating…</> : <><Zap size={16} /> Generate Version</>}
            </button>
          </div>
        </div>
      )}

      {/* Versions list */}
      {isLoading && (
        <div className="flex flex-col gap-4">
          {[1,2].map(i => (
            <div key={i} style={{ height: 120, borderRadius: 12, background: 'rgba(79,158,255,0.04)', border: '1px solid var(--glass-border)', animation: 'pulse 1.5s ease-in-out infinite' }} />
          ))}
        </div>
      )}

      {!isLoading && (!versions || versions.length === 0) && (
        <div style={{ textAlign: 'center', padding: '100px 0', opacity: 0.5 }}>
          <div style={{ marginBottom: 16 }}><Package size={64} className="mx-auto text-muted" /></div>
          <div className="text-secondary text-lg">No versions yet. Generate your first export.</div>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {(versions || []).map(v => {
          const splitStr = `${v.split_train ?? 70}/${v.split_val ?? 20}/${v.split_test ?? 10}`
          const augs = Array.isArray(v.augmentations)
            ? v.augmentations
            : (typeof v.augmentations === 'string' ? JSON.parse(v.augmentations) : [])
          return (
            <div key={v.id} className="glass-card p-5">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-mono text-xl font-bold" style={{ color: 'var(--neon-blue)' }}>v{v.version_num || v.id}</span>
                    <span className={`badge-neon ${STATUS_COLOR[v.status] || ''}`} style={{ fontSize: 10 }}>
                      {(v.status || 'ready').toUpperCase()}
                    </span>
                  </div>
                  <div className="text-muted text-xs">{v.created_at ? new Date(v.created_at).toLocaleString() : '—'}</div>
                </div>
                  <div className="flex gap-2">
                    <a
                      href={`/api/projects/${projectId}/versions/${v.id}/download`}
                      className="btn-secondary"
                      style={{ padding: '8px 16px', fontSize: 13, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8 }}
                      download
                    >
                      <Download size={14} /> Download
                    </a>
                    <button className="btn-icon" title="Delete version" onClick={() => handleDelete(v.id)} style={{ color: 'var(--neon-red)' }}>
                      <Trash2 size={16} />
                    </button>
                  </div>
              </div>

              {/* Split bar */}
              <div className="my-3">
                <div className="progress-glass" style={{ height: 6 }}>
                  <div className="progress-fill" style={{ width: (v.split_train ?? 70) + '%', background: 'var(--neon-blue)' }} />
                </div>
                <div className="flex justify-between text-xs text-muted mt-1">
                  <span>Train {v.split_train ?? 70}%</span>
                  <span>Val {v.split_val ?? 20}%</span>
                  <span>Test {v.split_test ?? 10}%</span>
                </div>
              </div>

              <div className="flex gap-6">
                <div>
                  <div className="font-mono text-sm font-semibold" style={{ color: 'var(--neon-cyan)' }}>
                    {v.image_count?.toLocaleString() ?? '—'}
                  </div>
                  <div className="text-xs text-muted">source images</div>
                </div>
                <div>
                  <div className="font-mono text-sm font-semibold" style={{ color: 'var(--neon-violet)' }}>
                    {v.format || 'YOLOv8'}
                  </div>
                  <div className="text-xs text-muted">format</div>
                </div>
                <div>
                  <div className="font-mono text-sm font-semibold">{v.multiplier ?? 1}×</div>
                  <div className="text-xs text-muted">augmentation</div>
                </div>
                <div style={{ marginLeft: 'auto' }}>
                  <div className="flex flex-wrap gap-1">
                    {augs.slice(0, 5).map(a => (
                      <span key={a} style={{
                        fontSize: 10, padding: '2px 6px',
                        background: 'rgba(79,158,255,0.1)',
                        border: '1px solid rgba(79,158,255,0.2)',
                        borderRadius: 4, color: 'var(--text-secondary)',
                      }}>{a}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
