import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useTrainingRuns, useStartTraining, useStopTraining } from '../hooks/useApi.js'
import { io } from 'socket.io-client'

const MODEL_SIZES = [
  { id: 'n', label: 'Nano',   params: '3.2M' },
  { id: 's', label: 'Small',  params: '11.2M' },
  { id: 'm', label: 'Medium', params: '25.9M' },
  { id: 'l', label: 'Large',  params: '43.7M' },
  { id: 'x', label: 'XLarge', params: '68.2M' },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'rgba(10,25,60,0.9)', backdropFilter: 'blur(24px)',
      border: '1px solid var(--glass-border)', borderRadius: 8, padding: '8px 12px',
    }}>
      <p style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 4 }}>Epoch {label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color, fontSize: 12, fontFamily: 'var(--font-mono)' }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(3) : p.value}
        </p>
      ))}
    </div>
  )
}

export default function Train() {
  const { projectId } = useParams()
  const [modelSize, setModelSize] = useState('m')
  const [yoloVersion, setYoloVersion] = useState('v8')
  const [epochs, setEpochs] = useState(100)
  const [batchSize, setBatchSize] = useState(16)
  const [imgSize, setImgSize] = useState(640)
  const [learningRate, setLearningRate] = useState(0.01)
  const [tab, setTab] = useState('config')
  const [activeRunId, setActiveRunId] = useState(null)

  // Live metrics accumulator
  const [liveMetrics, setLiveMetrics] = useState([])
  const [logLines, setLogLines] = useState([])
  const [currentEpoch, setCurrentEpoch] = useState(0)
  const [runEpochs, setRunEpochs] = useState(100)
  const logRef = useRef(null)

  const { data: runs, isLoading: runsLoading } = useTrainingRuns(projectId)
  const startTraining = useStartTraining(projectId)
  const stopTraining  = useStopTraining(projectId)

  const activeRun = runs?.find(r => r.status === 'running') || null

  // Socket.IO — attach when active run exists
  useEffect(() => {
    if (!activeRun) return
    const socket = io('/', { path: '/socket.io' })

    socket.on('training:epoch', (data) => {
      if (String(data.runId) !== String(activeRun.id)) return
      setCurrentEpoch(data.epoch)
      setRunEpochs(data.total_epochs || epochs)
      setLiveMetrics(prev => [...prev, {
        epoch:    data.epoch,
        mAP50:    data.mAP50   || 0,
        mAP50_95: data.mAP50_95 || 0,
        box_loss: data.box_loss || 0,
        cls_loss: data.cls_loss || 0,
      }])
      setLogLines(prev => [...prev.slice(-200), {
        text: `Epoch ${data.epoch}/${data.total_epochs}: box_loss=${(data.box_loss||0).toFixed(3)}, cls_loss=${(data.cls_loss||0).toFixed(3)}, mAP50=${(data.mAP50||0).toFixed(3)}`,
        type: 'success',
      }])
    })
    socket.on('training:log', (data) => {
      if (String(data.runId) !== String(activeRun.id)) return
      setLogLines(prev => [...prev.slice(-200), { text: data.message, type: data.level === 'error' ? 'error' : 'info' }])
    })
    socket.on('training:done', (data) => {
      if (String(data.runId) !== String(activeRun.id)) return
      setLogLines(prev => [...prev, { text: '✓ Training complete.', type: 'success' }])
    })

    return () => socket.disconnect()
  }, [activeRun?.id])

  // Auto-scroll log
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [logLines])

  // Switch to live tab when training starts
  useEffect(() => {
    if (activeRun) setTab('live')
  }, [!!activeRun])

  const handleStart = async () => {
    const run = await startTraining.mutateAsync({
      model: `yolo${yoloVersion}${modelSize}`,
      epochs, batch_size: batchSize, imgsz: imgSize, lr0: learningRate,
    })
    setActiveRunId(run?.id)
    setLiveMetrics([])
    setLogLines([{ text: `Starting YOLO${yoloVersion.toUpperCase()}${modelSize.toUpperCase()} training — ${epochs} epochs`, type: 'info' }])
    setCurrentEpoch(0)
    setRunEpochs(epochs)
    setTab('live')
  }
  const handleStop = async () => {
    if (!activeRun) return
    await stopTraining.mutateAsync(activeRun.id)
    setLogLines(prev => [...prev, { text: '■ Training stopped by user.', type: 'warning' }])
  }

  const progress = runEpochs > 0 ? (currentEpoch / runEpochs) * 100 : 0

  // GPU pill: try to read from first active run, else show CPU
  const gpuLabel = activeRun?.device || 'CPU'

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Training</h1>
          <p className="text-secondary text-sm mt-1">Train YOLO models on your annotated dataset</p>
        </div>
        <div className="gpu-pill">
          <div className={`gpu-dot ${activeRun ? 'glow-pulse-green' : ''}`} />
          {gpuLabel}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {[['config', 'Config'], ['live', 'Live Training'], ['history', 'History']].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              padding: '7px 18px', borderRadius: 8,
              background: tab === id ? 'rgba(79,158,255,0.15)' : 'transparent',
              border: `1px solid ${tab === id ? 'rgba(79,158,255,0.4)' : 'var(--glass-border)'}`,
              color: tab === id ? 'var(--neon-blue)' : 'var(--text-secondary)',
              cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.2s ease',
            }}
          >
            {label}
            {id === 'live' && activeRun && (
              <span style={{ marginLeft: 6, width: 7, height: 7, borderRadius: '50%', background: 'var(--neon-green)', display: 'inline-block', boxShadow: '0 0 6px var(--neon-green)', verticalAlign: 'middle' }} />
            )}
          </button>
        ))}
      </div>

      {/* ── Config ── */}
      {tab === 'config' && (
        <div className="grid" style={{ gridTemplateColumns: '420px 1fr', gap: 20 }}>
          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold mb-4">New Training Run</h3>

            {/* Model Size */}
            <div className="form-group mb-4">
              <label className="form-label">Model Size</label>
              <div className="flex gap-2 mt-1">
                {MODEL_SIZES.map(m => (
                  <button
                    key={m.id}
                    onClick={() => setModelSize(m.id)}
                    style={{
                      flex: 1, padding: '6px 4px', borderRadius: 8, cursor: 'pointer',
                      background: modelSize === m.id ? 'rgba(79,158,255,0.15)' : 'transparent',
                      border: `1px solid ${modelSize === m.id ? 'rgba(79,158,255,0.5)' : 'var(--glass-border)'}`,
                      color: modelSize === m.id ? 'var(--neon-blue)' : 'var(--text-secondary)',
                      fontSize: 11, fontWeight: 700,
                      boxShadow: modelSize === m.id ? '0 0 8px rgba(79,158,255,0.3)' : 'none',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div>{m.id.toUpperCase()}</div>
                    <div style={{ fontSize: 9, opacity: 0.7, fontFamily: 'var(--font-mono)' }}>{m.params}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* YOLO Version */}
            <div className="form-group mb-4">
              <label className="form-label">YOLO Version</label>
              <div className="flex gap-2 mt-1">
                {['v8', 'v11'].map(v => (
                  <button
                    key={v}
                    onClick={() => setYoloVersion(v)}
                    style={{
                      flex: 1, padding: '8px', borderRadius: 8, cursor: 'pointer',
                      background: yoloVersion === v ? 'rgba(168,85,247,0.15)' : 'transparent',
                      border: `1px solid ${yoloVersion === v ? 'rgba(168,85,247,0.5)' : 'var(--glass-border)'}`,
                      color: yoloVersion === v ? 'var(--neon-violet)' : 'var(--text-secondary)',
                      fontWeight: 700, fontSize: 13, transition: 'all 0.2s ease',
                    }}
                  >YOLO {v}</button>
                ))}
              </div>
            </div>

            {/* Hyperparams */}
            <div className="grid mb-4" style={{ gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Epochs</label>
                <input type="number" className="input-glass" value={epochs} onChange={e => setEpochs(+e.target.value)} min={1} max={1000} />
              </div>
              <div className="form-group">
                <label className="form-label">Batch Size</label>
                <input type="number" className="input-glass" value={batchSize} onChange={e => setBatchSize(+e.target.value)} min={1} max={128} />
              </div>
              <div className="form-group">
                <label className="form-label">Image Size</label>
                <select className="input-glass" value={imgSize} onChange={e => setImgSize(+e.target.value)}>
                  {[320, 416, 512, 640, 768, 1024, 1280].map(s => <option key={s} value={s}>{s}px</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Learning Rate</label>
                <input type="number" className="input-glass" value={learningRate} step={0.001} min={0.0001} max={1}
                  onChange={e => setLearningRate(+e.target.value)} />
              </div>
            </div>

            <button
              className="btn-solid-primary w-full"
              onClick={handleStart}
              disabled={startTraining.isPending || !!activeRun}
              style={{ opacity: (startTraining.isPending || !!activeRun) ? 0.6 : 1 }}
            >
              {startTraining.isPending ? '⏳ Starting…' : activeRun ? '⚡ Run in Progress…' : '⚡ Start Training'}
            </button>
          </div>

          <div className="flex flex-col gap-4">
            <div className="glass-card p-6">
              <h4 className="text-base font-semibold mb-3">Model Summary</h4>
              <div className="flex flex-col gap-3">
                {[
                  { label: 'Architecture', value: `YOLO${yoloVersion.toUpperCase()}${modelSize.toUpperCase()}`, color: 'var(--neon-blue)' },
                  { label: 'Params',       value: MODEL_SIZES.find(m => m.id === modelSize)?.params || '—', color: 'var(--neon-cyan)' },
                  { label: 'Total Epochs', value: epochs, color: 'var(--text-primary)' },
                  { label: 'Image Size',   value: `${imgSize}px`, color: 'var(--neon-violet)' },
                ].map(r => (
                  <div key={r.label} className="flex justify-between">
                    <span className="text-secondary text-sm">{r.label}</span>
                    <span className="font-mono font-semibold" style={{ color: r.color }}>{r.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Live ── */}
      {tab === 'live' && (
        <div>
          <div style={{ marginBottom: 20 }}>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-secondary">
                {activeRun ? `Epoch ${currentEpoch}/${runEpochs}` : 'No active run'}
              </span>
              <div className="flex items-center gap-3">
                <span className="font-mono" style={{ color: 'var(--neon-blue)' }}>
                  {Math.round(progress)}%
                </span>
                {activeRun && (
                  <button className="btn-danger" onClick={handleStop} disabled={stopTraining.isPending}>
                    {stopTraining.isPending ? '…' : '■ Stop'}
                  </button>
                )}
              </div>
            </div>
            <div className="progress-glass" style={{ height: 8 }}>
              <div className="progress-fill" style={{ width: `${progress}%`, boxShadow: '0 0 16px rgba(79,158,255,0.8)' }} />
            </div>
          </div>

          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
            <div className="glass-card p-5">
              <div className="text-sm font-semibold mb-3" style={{ color: 'var(--neon-cyan)' }}>mAP Metrics</div>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={liveMetrics}>
                  <CartesianGrid stroke="rgba(79,158,255,0.05)" />
                  <XAxis dataKey="epoch" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                  <YAxis domain={[0, 1]} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="mAP50"    stroke="var(--neon-blue)"   strokeWidth={2}   dot={false} name="mAP@50" />
                  <Line type="monotone" dataKey="mAP50_95" stroke="var(--neon-violet)" strokeWidth={1.5} dot={false} name="mAP@50-95" strokeDasharray="4 2" />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="glass-card p-5">
              <div className="text-sm font-semibold mb-3" style={{ color: 'var(--neon-red)' }}>Loss Curves</div>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={liveMetrics}>
                  <CartesianGrid stroke="rgba(79,158,255,0.05)" />
                  <XAxis dataKey="epoch" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="box_loss" stroke="var(--neon-red)"    strokeWidth={2}   dot={false} name="Box Loss" />
                  <Line type="monotone" dataKey="cls_loss" stroke="var(--neon-orange)" strokeWidth={1.5} dot={false} name="Cls Loss" strokeDasharray="4 2" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Terminal */}
          <div className="glass-card overflow-hidden">
            <div className="flex justify-between items-center p-3" style={{ borderBottom: '1px solid var(--glass-border)' }}>
              <span className="text-xs font-semibold text-muted uppercase tracking-wide">Training Log</span>
              <div className="flex gap-2">
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--neon-red)' }} />
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--neon-orange)' }} />
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--neon-green)' }} />
              </div>
            </div>
            <div ref={logRef} style={{
              background: '#030608', padding: 16, height: 200, overflowY: 'auto',
              fontFamily: 'var(--font-mono)', fontSize: 12, lineHeight: 1.8,
            }}>
              {logLines.length === 0 && (
                <div style={{ color: 'var(--text-muted)', opacity: 0.4 }}>
                  Start a training run to see live output…
                </div>
              )}
              {logLines.map((line, i) => (
                <div key={i} style={{
                  color: line.type === 'success' ? 'var(--neon-green)'
                       : line.type === 'warning' ? 'var(--neon-orange)'
                       : line.type === 'error'   ? 'var(--neon-red)'
                       : 'rgba(160,185,220,0.7)',
                  marginBottom: 2,
                }}>
                  <span style={{ color: 'var(--text-muted)', marginRight: 8 }}>›</span>
                  {line.text}
                </div>
              ))}
              {activeRun && (
                <div style={{ color: 'rgba(79,158,255,0.7)' }}>
                  <span style={{ color: 'var(--text-muted)', marginRight: 8 }}>›</span>
                  <span style={{ animation: 'blink 1s infinite' }}>_</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── History ── */}
      {tab === 'history' && (
        <div className="glass-card overflow-hidden">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                {['Run', 'Model', 'Epochs', 'mAP@50', 'Status', ''].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {runsLoading && (
                <tr><td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading…</td></tr>
              )}
              {!runsLoading && (!runs || runs.length === 0) && (
                <tr><td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>No training runs yet.</td></tr>
              )}
              {(runs || []).map(run => (
                <tr key={run.id} style={{ borderBottom: '1px solid rgba(100,160,255,0.06)' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <span className="text-sm text-secondary">#{run.id}</span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span className="font-mono text-sm">{run.model || '—'}</span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span className="font-mono text-sm">{run.epochs || '—'}</span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span className="font-mono text-sm" style={{ color: 'var(--neon-blue)' }}>
                      {run.map50 != null ? Number(run.map50).toFixed(3) : '—'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span className={`badge-neon ${run.status === 'done' ? 'badge-green' : run.status === 'running' ? '' : ''}`} style={{ fontSize: 10 }}>
                      {(run.status || 'pending').toUpperCase()}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    {run.status === 'done' && (
                      <a
                        href={`/data/projects/${projectId}/runs/${run.id}/weights/best.pt`}
                        className="btn-glass-primary"
                        style={{ padding: '5px 12px', fontSize: 11, textDecoration: 'none', display: 'inline-block' }}
                        download
                      >
                        ⬇ best.pt
                      </a>
                    )}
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
