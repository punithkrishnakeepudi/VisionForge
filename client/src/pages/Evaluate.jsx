import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
} from 'recharts'
import { useModels } from '../hooks/useApi.js'
import api from '../lib/api.js'
import { 
  Activity, 
  Zap, 
  Loader2, 
  AlertTriangle, 
  Network, 
  BarChart2, 
  Info,
  Play
} from 'lucide-react'

const CONF_MATRIX_PLACEHOLDER = [
  [93, 2,  1,  4],
  [3,  88, 5,  4],
  [1,  4,  90, 5],
  [2,  3,  4,  91],
]
const CLASS_NAMES_PLACEHOLDER = ['Car', 'Person', 'Sign', 'Bike']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'rgba(10,25,60,0.9)', backdropFilter: 'blur(24px)',
      border: '1px solid var(--glass-border)', borderRadius: 8, padding: '8px 12px',
    }}>
      <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.fill || 'var(--neon-blue)', fontSize: 12, fontFamily: 'var(--font-mono)' }}>
          AP: {Number(p.value).toFixed(3)}
        </p>
      ))}
    </div>
  )
}

export default function Evaluate() {
  const { projectId } = useParams()
  const [confThreshold, setConfThreshold] = useState(0.25)
  const [iouThreshold,  setIouThreshold]  = useState(0.45)
  const [running, setRunning] = useState(false)
  const [evalResult, setEvalResult] = useState(null)
  const [error, setError] = useState(null)

  const { data: models, isLoading: modelsLoading } = useModels(projectId)
  const [selectedModelId, setSelectedModelId] = useState(null)

  const modelList = models || []
  const selectedModel = modelList.find(m => m.id === selectedModelId) || modelList[0] || null

  const radarData = selectedModel ? [
    { metric: 'mAP@50',    value: (evalResult?.map50    ?? selectedModel.map50    ?? 0) * 100 },
    { metric: 'mAP@50-95', value: (evalResult?.map95    ?? selectedModel.map95    ?? 0) * 100 },
    { metric: 'Precision', value: (evalResult?.precision ?? 0) * 100 },
    { metric: 'Recall',    value: (evalResult?.recall    ?? 0) * 100 },
    { metric: 'FPS',       value: Math.min(100, (evalResult?.fps ?? 0) / 3.5) },
  ] : []

  const classAP = evalResult?.per_class
    ? evalResult.per_class.map(c => ({ class: c.name, ap: c.ap50 }))
    : []

  const handleEvaluate = async () => {
    if (!selectedModel) return
    setRunning(true)
    setEvalResult(null)
    setError(null)
    try {
      const result = await api.post(`/projects/${projectId}/evaluate`, {
        run_id:    selectedModel.id,
        conf:      confThreshold,
        iou:       iouThreshold,
      })
      setEvalResult(result)
    } catch (e) {
      setError(e.message)
    } finally {
      setRunning(false)
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Evaluate</h1>
          <p className="text-secondary text-sm mt-1">Analyze model performance on the test set</p>
        </div>
        <button
          className="btn-primary"
          onClick={handleEvaluate}
          disabled={running || !selectedModel}
          style={{ opacity: (running || !selectedModel) ? 0.6 : 1, display: 'flex', alignItems: 'center', gap: 8 }}
        >
          {running ? <><Loader2 size={16} className="animate-spin" /> Running…</> : <><Play size={16} fill="currentColor" /> Run Evaluation</>}
        </button>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertTriangle size={16} className="text-red" />
          <span style={{ color: 'var(--neon-red)', fontSize: 13 }}>{error}</span>
        </div>
      )}

      {/* Model selector */}
      {modelsLoading ? (
        <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)' }}>Loading models…</div>
      ) : modelList.length === 0 ? (
        <div className="glass-card p-8 mb-6 text-center" style={{ opacity: 0.6 }}>
          <div style={{ marginBottom: 12 }}><Network size={48} className="mx-auto text-muted" /></div>
          <div className="text-secondary">No trained models yet. Complete a training run first.</div>
        </div>
      ) : (
        <div className="flex gap-3 mb-6">
          {modelList.map(m => (
            <button
              key={m.id}
              onClick={() => { setSelectedModelId(m.id); setEvalResult(null) }}
              style={{
                flex: 1, padding: '12px 16px',
                background: (selectedModel?.id === m.id) ? 'rgba(79,158,255,0.12)' : 'rgba(10,25,60,0.3)',
                border: `1px solid ${(selectedModel?.id === m.id) ? 'rgba(79,158,255,0.5)' : 'var(--glass-border)'}`,
                borderRadius: 10, cursor: 'pointer', textAlign: 'left',
                boxShadow: (selectedModel?.id === m.id) ? '0 0 16px rgba(79,158,255,0.2)' : 'none',
                transition: 'all 0.2s ease',
              }}
            >
              <div className="text-sm font-semibold" style={{ color: (selectedModel?.id === m.id) ? 'var(--neon-blue)' : 'var(--text-primary)', marginBottom: 4 }}>
                {m.name || m.model || `Run #${m.id}`}
              </div>
              <div className="font-mono text-xs text-muted">
                mAP@50: {m.map50 != null ? Number(m.map50).toFixed(3) : '—'}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Thresholds */}
      <div className="glass-card p-5 mb-6 flex gap-8 items-center flex-wrap">
        <div className="flex items-center gap-4">
          <label className="form-label whitespace-nowrap">Conf Threshold</label>
          <input type="range" min={0} max={1} step={0.01} value={confThreshold} onChange={e => setConfThreshold(+e.target.value)} style={{ width: 140, accentColor: 'var(--neon-blue)', cursor: 'pointer' }} />
          <span className="font-mono text-sm" style={{ color: 'var(--neon-blue)', width: 36 }}>{confThreshold.toFixed(2)}</span>
        </div>
        <div className="flex items-center gap-4">
          <label className="form-label whitespace-nowrap">IoU Threshold</label>
          <input type="range" min={0} max={1} step={0.01} value={iouThreshold} onChange={e => setIouThreshold(+e.target.value)} style={{ width: 140, accentColor: 'var(--neon-violet)', cursor: 'pointer' }} />
          <span className="font-mono text-sm" style={{ color: 'var(--neon-violet)', width: 36 }}>{iouThreshold.toFixed(2)}</span>
        </div>
      </div>

      {/* Summary cards */}
      {selectedModel && (
        <div className="grid mb-6" style={{ gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
          {[
            { label: 'mAP@50',    value: (evalResult?.map50    ?? selectedModel?.map50    ?? 0).toFixed ? Number(evalResult?.map50    ?? selectedModel?.map50    ?? 0).toFixed(3) : '—', color: 'var(--neon-blue)' },
            { label: 'mAP@50-95', value: (evalResult?.map95    ?? selectedModel?.map95    ?? 0).toFixed ? Number(evalResult?.map95    ?? selectedModel?.map95    ?? 0).toFixed(3) : '—', color: 'var(--neon-violet)' },
            { label: 'Precision', value: evalResult ? Number(evalResult.precision ?? 0).toFixed(3) : '—', color: 'var(--neon-cyan)' },
            { label: 'Recall',    value: evalResult ? Number(evalResult.recall    ?? 0).toFixed(3) : '—', color: 'var(--neon-green)' },
            { label: 'FPS',       value: evalResult ? Math.round(evalResult.fps ?? 0) : '—',               color: 'var(--neon-orange)' },
          ].map(m => (
            <div key={m.label} className="glass-card p-4">
              <div className="font-mono text-2xl font-bold" style={{ color: m.color }}>{m.value}</div>
              <div className="text-muted text-xs mt-1">{m.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Charts */}
      {selectedModel && radarData.length > 0 && (
        <div className="grid mb-6" style={{ gridTemplateColumns: '300px 1fr', gap: 20 }}>
          <div className="glass-card p-4">
            <div className="text-sm font-semibold mb-3 text-center" style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Metric Radar</div>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData} outerRadius="75%">
                <PolarGrid stroke="rgba(79,158,255,0.15)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                <Radar name="Model" dataKey="value" stroke="var(--neon-blue)" fill="var(--neon-blue)" fillOpacity={0.15} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-card p-4">
            <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Per-Class AP@50</div>
            {classAP.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={classAP} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(79,158,255,0.05)" horizontal={true} vertical={false} />
                  <XAxis dataKey="class" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <YAxis domain={[0, 1]} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="ap" radius={[4, 4, 0, 0]}>
                    {classAP.map((_, i) => <Cell key={i} fill={`hsl(${200 + i * 20}, 80%, 60%)`} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)', opacity: 0.5 }}>
                Run evaluation to see per-class AP scores
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confusion Matrix */}
      {evalResult?.confusion_matrix ? (
        <div className="glass-card p-5">
          <div className="text-sm font-semibold mb-4" style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Confusion Matrix (normalized)
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'separate', borderSpacing: 4 }}>
              <thead>
                <tr>
                  <th style={{ width: 80 }} />
                  {(evalResult.class_names || []).map(c => (
                    <th key={c} style={{ padding: '4px 8px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', fontWeight: 600 }}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {evalResult.confusion_matrix.map((row, i) => {
                  const total = row.reduce((a, b) => a + b, 0)
                  return (
                    <tr key={i}>
                      <td style={{ padding: '4px 8px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'right', fontWeight: 600 }}>
                        {(evalResult.class_names || [])[i]}
                      </td>
                      {row.map((val, j) => {
                        const norm = total ? val / total : 0
                        const isDiag = i === j
                        return (
                          <td key={j} style={{
                            width: 72, height: 56,
                            background: isDiag
                              ? `rgba(79,158,255,${0.1 + norm * 0.8})`
                              : `rgba(239,68,68,${val > 0 ? 0.05 + norm * 0.5 : 0})`,
                            border: '1px solid rgba(79,158,255,0.1)',
                            borderRadius: 6, textAlign: 'center', verticalAlign: 'middle',
                          }}>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 15, fontWeight: 700, color: isDiag ? 'var(--neon-blue)' : val > 3 ? 'var(--neon-red)' : 'var(--text-secondary)' }}>
                              {val}
                            </div>
                            <div style={{ fontSize: 9, color: 'var(--text-muted)' }}>{(norm * 100).toFixed(0)}%</div>
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : !evalResult && selectedModel && (
        <div className="glass-card p-12 text-center" style={{ opacity: 0.5 }}>
          <div style={{ marginBottom: 16 }}><BarChart2 size={48} className="mx-auto text-muted" /></div>
          <div className="text-secondary text-sm">Click "Run Evaluation" to generate confusion matrix and per-class metrics.</div>
        </div>
      )}
    </div>
  )
}
