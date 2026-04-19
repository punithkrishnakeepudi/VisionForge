import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { 
  Zap, 
  Cpu, 
  Smartphone, 
  Apple, 
  Box, 
  Flame, 
  Play, 
  Square as SquareIcon, 
  Download, 
  ChevronRight,
  Code,
  Terminal,
  Activity
} from 'lucide-react'
import { useModels } from '../hooks/useApi.js'
import api from '../lib/api.js'

const EXPORT_FORMATS = [
  { id: 'pytorch',   label: 'PyTorch',         icon: Flame,       ext: '.pt',      desc: 'Best for further training' },
  { id: 'onnx',      label: 'ONNX',            icon: Cpu,         ext: '.onnx',   desc: 'Universal deployment' },
  { id: 'tensorrt',  label: 'TensorRT',        icon: Zap,         ext: '.engine',  desc: 'NVIDIA GPU inference' },
  { id: 'tflite',    label: 'TensorFlow Lite', icon: Smartphone,  ext: '.tflite',  desc: 'Mobile / Edge' },
  { id: 'coreml',    label: 'CoreML',          icon: Apple,       ext: '.mlmodel', desc: 'Apple Silicon' },
  { id: 'openvino',  label: 'OpenVINO',        icon: Box,         ext: '.xml',     desc: 'Intel inference' },
]

const API_CODE = (format, projectId) => `import requests

API_BASE = "http://localhost:7071"

# Load image
with open("image.jpg", "rb") as f:
    files = {"file": f}
    resp = requests.post(f"{API_BASE}/api/projects/${projectId}/infer", files=files)

print(resp.json())
# → {"detections": [{"class": "Car", "confidence": 0.94, "bbox": [...]}]}`

const CURL_CODE = (projectId) => `curl -X POST http://localhost:7071/api/projects/${projectId}/infer \\
  -F "file=@image.jpg" \\
  | python -m json.tool`

export default function Deploy() {
  const { projectId } = useParams()
  const [selectedModelId, setSelectedModelId] = useState(null)
  const [selectedFormat, setSelectedFormat]   = useState('pytorch')
  const [halfPrecision, setHalfPrecision]     = useState(true)
  const [dynamic, setDynamic]                 = useState(false)
  const [imgSize, setImgSize]                 = useState(640)
  const [tab, setTab]                         = useState('python')
  const [endpoint, setEndpoint]               = useState('stopped')
  const [exporting, setExporting]             = useState(false)
  const [exportError, setExportError]         = useState(null)

  const { data: models, isLoading: modelsLoading } = useModels(projectId)
  const modelList = models || []
  const selectedModel = modelList.find(m => m.id === selectedModelId) || modelList[0] || null

  const handleStartEndpoint = async () => {
    if (!selectedModel) return
    try {
      await api.post(`/projects/${projectId}/infer/start`, { run_id: selectedModel.id })
      setEndpoint('started')
    } catch (e) {
      console.error('Start endpoint failed', e.message)
    }
  }

  const handleStopEndpoint = async () => {
    try {
      await api.post(`/projects/${projectId}/infer/stop`, {})
      setEndpoint('stopped')
    } catch (e) {
      console.error('Stop endpoint failed', e.message)
    }
  }

  const handleExport = async () => {
    if (!selectedModel) return
    setExporting(true)
    setExportError(null)
    try {
      const res = await api.post(`/projects/${projectId}/export`, {
        run_id: selectedModel.id,
        format: selectedFormat,
        half:   halfPrecision,
        dynamic,
        imgsz:  imgSize,
      })
      // Auto-download
      if (res.download_url) window.location.href = res.download_url
    } catch (e) {
      setExportError(e.message)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Deploy</h1>
          <p className="text-secondary text-sm mt-1">Export and serve your trained model</p>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: '7px 16px', borderRadius: 8,
          background: endpoint === 'started' ? 'rgba(74,222,128,0.08)' : 'rgba(239,68,68,0.08)',
          border: `1px solid ${endpoint === 'started' ? 'rgba(74,222,128,0.3)' : 'rgba(239,68,68,0.3)'}`,
        }}>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: endpoint === 'started' ? 'var(--neon-green)' : 'var(--neon-red)',
            boxShadow: endpoint === 'started' ? '0 0 8px var(--neon-green)' : '0 0 8px var(--neon-red)',
          }} />
          <span className="text-sm font-semibold" style={{ color: endpoint === 'started' ? 'var(--neon-green)' : 'var(--neon-red)' }}>
            Endpoint {endpoint === 'started' ? 'Running' : 'Stopped'}
          </span>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Left */}
        <div className="flex flex-col gap-4">
          {/* Model picker */}
          <div className="glass-card p-5">
            <h3 className="font-semibold mb-3">Select Model</h3>
            {modelsLoading && <div className="text-muted text-sm">Loading models…</div>}
            {!modelsLoading && modelList.length === 0 && (
              <div className="text-muted text-sm" style={{ opacity: 0.5 }}>No trained models available.</div>
            )}
            <div className="flex flex-col gap-3">
              {modelList.map(m => (
                <div
                  key={m.id}
                  onClick={() => setSelectedModelId(m.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
                    borderRadius: 8,
                    background: (selectedModel?.id === m.id) ? 'rgba(79,158,255,0.1)' : 'transparent',
                    border: `1px solid ${(selectedModel?.id === m.id) ? 'rgba(79,158,255,0.4)' : 'var(--glass-border)'}`,
                    cursor: 'pointer', transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{
                    width: 8, height: 8, borderRadius: '50%',
                    background: m.status === 'done' ? 'var(--neon-green)' : 'var(--text-muted)',
                    flexShrink: 0,
                  }} />
                  <div className="flex-1">
                    <div className="text-sm font-semibold" style={{ color: (selectedModel?.id === m.id) ? 'var(--neon-blue)' : 'var(--text-primary)' }}>
                      {m.name || m.model || `Run #${m.id}`}
                    </div>
                    <div className="text-xs text-muted">
                      mAP@50: {m.map50 != null ? Number(m.map50).toFixed(3) : '—'} · {m.created_at ? new Date(m.created_at).toLocaleDateString() : ''}
                    </div>
                  </div>
                  {m.status === 'done' && (
                    <span className="badge-neon badge-green" style={{ fontSize: 10 }}>READY</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Export format */}
          <div className="glass-card p-5">
            <h3 className="font-semibold mb-3">Export Format</h3>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {EXPORT_FORMATS.map(f => (
                <button
                  key={f.id}
                  onClick={() => setSelectedFormat(f.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
                    borderRadius: 12,
                    background: selectedFormat === f.id ? 'rgba(139, 92, 246, 0.12)' : 'transparent',
                    border: `1px solid ${selectedFormat === f.id ? 'rgba(139, 92, 246, 0.4)' : 'var(--glass-border)'}`,
                    cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s ease',
                  }}
                >
                  <f.icon size={20} className={selectedFormat === f.id ? 'text-violet' : 'text-muted'} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="text-xs font-bold" style={{ color: selectedFormat === f.id ? 'var(--neon-violet)' : 'var(--text-primary)' }}>{f.label}</div>
                    <div className="text-xs text-muted truncate">{f.desc}</div>
                  </div>
                </button>
              ))}
            </div>

            {/* Options */}
            <div className="flex flex-col gap-3 mt-4 pt-4" style={{ borderTop: '1px solid var(--glass-border)' }}>
              {[
                { label: 'Half Precision (FP16)', desc: '2× faster inference, minimal accuracy loss', value: halfPrecision, toggle: () => setHalfPrecision(p => !p) },
                { label: 'Dynamic Axes',          desc: 'Variable input sizes (ONNX only)',           value: dynamic,       toggle: () => setDynamic(d => !d) },
              ].map(opt => (
                <label key={opt.label} className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-sm">{opt.label}</div>
                    <div className="text-xs text-muted">{opt.desc}</div>
                  </div>
                  <div
                    onClick={opt.toggle}
                    style={{
                      width: 40, height: 22, borderRadius: 11,
                      background: opt.value ? 'var(--neon-blue)' : 'rgba(255,255,255,0.1)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      position: 'relative', cursor: 'pointer',
                      transition: 'background 0.3s ease',
                      boxShadow: opt.value ? '0 0 10px rgba(79,158,255,0.5)' : 'none',
                    }}
                  >
                    <div style={{
                      position: 'absolute', top: 2, width: 16, height: 16, borderRadius: '50%',
                      background: '#fff', transition: 'left 0.3s ease', left: opt.value ? 20 : 2,
                    }} />
                  </div>
                </label>
              ))}

              <div className="form-group">
                <label className="form-label">Image Size</label>
                <select className="input-glass" value={imgSize} onChange={e => setImgSize(+e.target.value)}>
                  {[320, 416, 512, 640, 768, 1024, 1280].map(s => <option key={s} value={s}>{s}px</option>)}
                </select>
              </div>
            </div>

            {exportError && (
              <div style={{ color: 'var(--neon-red)', fontSize: 12, marginTop: 8 }}>⚠ {exportError}</div>
            )}

            <button
              className="btn-primary w-full mt-4"
              onClick={handleExport}
              disabled={exporting || !selectedModel}
              style={{ opacity: (exporting || !selectedModel) ? 0.6 : 1, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}
            >
              {exporting ? <><Loader2 size={16} className="animate-spin" /> Exporting…</> : <><Download size={16} /> Export Model</>}
            </button>
          </div>
        </div>

        {/* Right */}
        <div className="flex flex-col gap-4">
          {/* Endpoint control */}
          <div className="glass-card p-5">
            <h3 className="font-semibold mb-3">Local Inference Endpoint</h3>
            <div style={{
              background: 'rgba(4,8,20,0.6)', border: '1px solid var(--glass-border)',
              borderRadius: 8, padding: '10px 14px', fontFamily: 'var(--font-mono)',
              fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12,
            }}>
              POST http://localhost:7071/api/projects/{projectId}/infer
            </div>
            <div className="flex gap-3">
              <button
                className="btn-primary flex-1"
                onClick={handleStartEndpoint}
                disabled={endpoint === 'started' || !selectedModel}
                style={{ opacity: (endpoint === 'started' || !selectedModel) ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}
              >
                <Play size={14} fill="currentColor" /> Start Endpoint
              </button>
              <button
                className="btn-danger flex-1"
                onClick={handleStopEndpoint}
                disabled={endpoint === 'stopped'}
                style={{ opacity: endpoint === 'stopped' ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}
              >
                <SquareIcon size={14} fill="currentColor" /> Stop
              </button>
            </div>
          </div>

          {/* Code snippets */}
          <div className="glass-card overflow-hidden flex-1">
            <div className="flex gap-0" style={{ borderBottom: '1px solid var(--glass-border)' }}>
              {[['python', 'Python', Code], ['curl', 'cURL', Terminal]].map(([id, label, Icon]) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  style={{
                    flex: 1, padding: '10px 16px',
                    background: tab === id ? 'rgba(79,158,255,0.08)' : 'transparent',
                    borderRight: '1px solid var(--glass-border)',
                    color: tab === id ? 'var(--neon-blue)' : 'var(--text-secondary)',
                    fontWeight: 600, fontSize: 13, cursor: 'pointer', transition: 'all 0.15s ease',
                    display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center'
                  }}
                >
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>
            <pre style={{
              margin: 0, padding: 16, background: '#030608',
              fontFamily: 'var(--font-mono)', fontSize: 12,
              color: 'rgba(160,185,220,0.9)', overflowX: 'auto', lineHeight: 1.8, minHeight: 180,
            }}>
              {tab === 'python' ? API_CODE(selectedFormat, projectId) : CURL_CODE(projectId)}
            </pre>
          </div>

          {/* Benchmark */}
          {selectedModel && (
            <div className="glass-card p-5">
              <h3 className="font-semibold mb-3">Model Stats</h3>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                {[
                  { label: 'mAP@50',  value: selectedModel.map50 != null ? Number(selectedModel.map50).toFixed(3) : '—', color: 'var(--neon-blue)' },
                  { label: 'Epochs',  value: selectedModel.epochs || '—',  color: 'var(--neon-violet)' },
                  { label: 'Model',   value: selectedModel.model  || '—',  color: 'var(--neon-cyan)' },
                ].map(b => (
                  <div key={b.label} style={{
                    background: 'rgba(10,25,60,0.4)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: 8, padding: '10px', textAlign: 'center',
                  }}>
                    <div className="font-mono font-bold text-lg" style={{ color: b.color }}>{b.value}</div>
                    <div className="text-xs text-muted">{b.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
