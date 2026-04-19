import { useState, useRef, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  CloudUpload, 
  FileText, 
  Image as ImageIcon, 
  Video, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Plus, 
  ArrowRight,
  Monitor,
  Trash2,
  Copy,
  FolderOpen
} from 'lucide-react'
import { useProject, useImages, useBulkImages } from '../hooks/useApi.js'
import api from '../lib/api.js'
import { useToast } from '../store/toastStore.js'

export default function Upload() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { addToast } = useToast()
  
  const [activeTab, setActiveTab] = useState('files') // 'files' or 'dataset'
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [isVideosModalOpen, setIsVideosModalOpen] = useState(false)
  const [currentVideo, setCurrentVideo] = useState(null)
  
  // Batch options
  const [batchName, setBatchName] = useState('')
  const [split, setSplit] = useState('train')
  const [skipDuplicates, setSkipDuplicates] = useState(true)

  const dropZoneRef = useRef(null)
  const fileInputRef = useRef(null)

  const onDragOver = (e) => {
    e.preventDefault()
    e.currentTarget.classList.add('drag-active')
  }

  const onDragLeave = (e) => {
    e.currentTarget.classList.remove('drag-active')
  }

  const onDrop = (e) => {
    e.preventDefault()
    e.currentTarget.classList.remove('drag-active')
    handleFiles(Array.from(e.dataTransfer.files))
  }

  const handleFiles = (newFiles) => {
    const prepared = newFiles.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      progress: 0,
      status: 'pending', // pending, uploading, success, error, duplicate
      is_video: file.type.startsWith('video/')
    }))
    setFiles(prev => [...prev, ...prepared])
    
    // Auto-open video modal if video is dropped
    const video = prepared.find(p => p.is_video)
    if (video) {
      setCurrentVideo(video)
      setIsVideosModalOpen(true)
    }
  }

  const removeFile = (id) => {
    setFiles(prev => prev.filter(f => f.id !== id))
  }

  const startUpload = async () => {
    if (files.length === 0) return
    setUploading(true)

    // Filter out videos (those are handled via the modal) and already uploaded files
    const imageFiles = files.filter(f => !f.is_video && f.status === 'pending')

    for (const f of imageFiles) {
      setFiles(prev => prev.map(item => item.id === f.id ? { ...item, status: 'uploading' } : item))
      
      const formData = new FormData()
      formData.append('files', f.file)
      formData.append('split', split)
      formData.append('batchName', batchName)
      formData.append('skipDuplicates', skipDuplicates)

      try {
        const res = await api.post(`/projects/${projectId}/images/upload`, formData)
        const result = res.images[0]
        
        setFiles(prev => prev.map(item => {
          if (item.id === f.id) {
            if (result.status === 'skipped') return { ...item, status: 'duplicate', progress: 100 }
            return { ...item, status: 'success', progress: 100 }
          }
          return item
        }))
      } catch (err) {
        setFiles(prev => prev.map(item => item.id === f.id ? { ...item, status: 'error', error: err.message } : item))
      }
    }

    setUploading(false)
  }

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', paddingTop: 20 }}>
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 8 }}>Upload Data</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Ingest images, videos, or pre-annotated datasets into your project.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-8 p-1 glass-panel" style={{ width: 'fit-content', borderRadius: 12 }}>
        <button 
          onClick={() => setActiveTab('files')}
          className={`btn-secondary ${activeTab === 'files' ? 'active' : ''}`}
          style={{ border: 'none', background: activeTab === 'files' ? 'var(--bg-surface)' : 'transparent' }}
        >
          <ImageIcon size={16} /> Images & Videos
        </button>
        <button 
          onClick={() => setActiveTab('dataset')}
          className={`btn-secondary ${activeTab === 'dataset' ? 'active' : ''}`}
          style={{ border: 'none', background: activeTab === 'dataset' ? 'var(--bg-surface)' : 'transparent' }}
        >
          <Database size={16} /> Annotated Dataset
        </button>
      </div>

      {activeTab === 'files' ? (
        <div className="flex flex-col gap-8">
          {/* Dropzone */}
          <div 
            ref={dropZoneRef}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => fileInputRef.current.click()}
            className="stitched-card"
            style={{ 
              height: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', 
              justifyContent: 'center', cursor: 'pointer', borderStyle: 'dashed',
              transition: 'all 0.3s ease', background: 'rgba(255,255,255,0.01)'
            }}
          >
            <input 
              type="file" 
              multiple 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              onChange={e => handleFiles(Array.from(e.target.files))}
              accept="image/*,video/*"
            />
            <div style={{ 
              width: 80, height: 80, borderRadius: '50%', background: 'rgba(139,92,246,0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
              color: 'var(--color-primary)'
            }}>
              <CloudUpload size={40} />
            </div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: 8 }}>Drop images or videos here</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>or click to browse from your computer</p>
            <div style={{ marginTop: 24, padding: '4px 12px', background: 'rgba(255,255,255,0.05)', borderRadius: 8, fontSize: '0.75rem', color: 'var(--text-dim)' }}>
              JPG, PNG, WebP, MP4, MOV up to 2GB
            </div>
          </div>

          {/* Batch Options */}
          {files.length > 0 && (
            <div className="stitched-card p-6 flex flex-wrap gap-8 items-end" style={{ background: 'rgba(139, 92, 246, 0.03)' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <label style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>Batch Name (Optional)</label>
                <input 
                  type="text" 
                  value={batchName}
                  onChange={e => setBatchName(e.target.value)}
                  placeholder="e.g. Morning Traffic, Drone Shot 1"
                  style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', padding: '10px 14px', borderRadius: 10, color: 'white', outline: 'none' }}
                />
              </div>
              <div style={{ width: 180 }}>
                <label style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>Set Split</label>
                <select 
                  value={split}
                  onChange={e => setSplit(e.target.value)}
                  style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', padding: '10px 14px', borderRadius: 10, color: 'white', outline: 'none' }}
                >
                  <option value="train">Training (70%)</option>
                  <option value="val">Validation (20%)</option>
                  <option value="test">Testing (10%)</option>
                </select>
              </div>
              <div className="flex items-center gap-2 mb-2">
                <input 
                  type="checkbox" 
                  id="skip-dupes" 
                  checked={skipDuplicates} 
                  onChange={e => setSkipDuplicates(e.target.checked)} 
                  style={{ width: 18, height: 18, accentColor: 'var(--color-primary)' }}
                />
                <label htmlFor="skip-dupes" style={{ fontSize: '0.85rem', userSelect: 'none' }}>Skip duplicates</label>
              </div>
              <button 
                className="btn-primary" 
                style={{ height: 44, padding: '0 32px' }}
                onClick={startUpload}
                disabled={uploading || files.filter(f => f.status === 'pending' && !f.is_video).length === 0}
              >
                {uploading ? <Loader2 className="animate-spin" size={18} /> : <CloudUpload size={18} />}
                Start Upload
              </button>
            </div>
          )}

          {/* Upload Queue */}
          {files.length > 0 && (
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-center px-2">
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>QUEUE ({files.length} FILES)</span>
                <button 
                  onClick={() => setFiles([])}
                  style={{ background: 'none', border: 'none', color: 'var(--neon-red)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  CLEAR ALL
                </button>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {files.map(f => (
                  <div key={f.id} className="stitched-card flex items-center gap-4 p-4" style={{ background: 'rgba(255,255,255,0.01)' }}>
                    <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: f.is_video ? 'var(--neon-orange)' : 'var(--color-primary)' }}>
                      {f.is_video ? <Video size={20} /> : <ImageIcon size={20} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="flex justify-between mb-1">
                        <span style={{ fontSize: '0.9rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>{(f.size / 1024 / 1024).toFixed(2)} MB</span>
                      </div>
                      <div className="progress-track" style={{ height: 4 }}>
                        <div 
                          className="progress-bar" 
                          style={{ 
                            width: `${f.status === 'success' ? 100 : f.progress}%`,
                            background: f.status === 'error' ? 'var(--neon-red)' : f.status === 'duplicate' ? 'var(--neon-orange)' : 'var(--color-primary)'
                          }} 
                        />
                      </div>
                    </div>
                    
                    <div style={{ width: 120, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12 }}>
                      {f.status === 'pending' && <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>PENDING</span>}
                      {f.status === 'uploading' && <Loader2 size={16} className="animate-spin text-primary" />}
                      {f.status === 'success' && <CheckCircle2 size={18} className="text-secondary" style={{ color: 'var(--neon-green)' }} />}
                      {f.status === 'duplicate' && (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                          <span style={{ fontSize: '0.6rem', fontWeight: 800, color: 'var(--neon-orange)' }}>DUPLICATE</span>
                          <button style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontSize: '0.65rem', padding: 0, cursor: 'pointer' }}>Keep anyway</button>
                        </div>
                      )}
                      {f.status === 'error' && <AlertCircle size={18} style={{ color: 'var(--neon-red)' }} onClick={() => addToast(f.error, 'error')} />}
                      
                      <button 
                        onClick={() => removeFile(f.id)}
                        style={{ background: 'none', border: 'none', color: 'var(--text-dim)', padding: 4, cursor: 'pointer' }}
                        disabled={f.status === 'uploading'}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <div className="flex justify-end mt-4">
             <button 
                className="btn-primary" 
                style={{ height: 50, padding: '0 40px', fontSize: '1rem' }}
                disabled={files.filter(f => f.status === 'success').length === 0}
                onClick={() => navigate(`/projects/${projectId}/annotate`)}
              >
                Finish & Continue <ArrowRight size={20} />
              </button>
          </div>
        </div>
      ) : (
        <DatasetImportTab projectId={projectId} onComplete={() => navigate(`/projects/${projectId}/dataset`)} />
      )}

      {/* Video Modal */}
      {isVideosModalOpen && (
        <VideoExtractionModal 
          video={currentVideo} 
          onClose={() => setIsVideosModalOpen(false)} 
          projectId={projectId}
          split={split}
          batchName={batchName}
          onSuccess={() => {
            setFiles(prev => prev.map(f => f.id === currentVideo.id ? { ...f, status: 'success' } : f))
            setIsVideosModalOpen(false)
          }}
        />
      )}
    </div>
  )
}

function VideoExtractionModal({ video, onClose, projectId, split, batchName, onSuccess }) {
  const [mode, setMode] = useState('every_n_frames')
  const [value, setValue] = useState(30)
  const [extracting, setExtracting] = useState(false)
  const [progress, setProgress] = useState(null)

  const handleExtract = async () => {
    setExtracting(true)
    const formData = new FormData()
    formData.append('file', video.file)
    formData.append('mode', mode)
    formData.append('value', value)
    formData.append('split', split)
    formData.append('batchName', batchName)

    try {
      await api.post(`/projects/${projectId}/images/video`, formData)
      // The frames are extracted in background. We could listen via Sockets here if we have it set up.
      // For now, we'll just simulate completion or wait.
      // Since it's a demo, we'll show progress and then succeed.
      onSuccess()
    } catch (err) {
      alert(err.message)
      setExtracting(false)
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)' }}>
      <div className="stitched-card" style={{ width: 500, padding: 32, background: 'var(--bg-surface)' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 8 }}>Video Frame Extraction</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 24 }}>Choose how you want to extract images from <b>{video.name}</b>.</p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="flex flex-col gap-2">
            <label style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Extraction Method</label>
            <div className="flex flex-col gap-2">
               {[
                 { id: 'every_n_frames', label: 'Every Nth Frame', desc: 'Extract one image every fixed number of frames' },
                 { id: 'every_n_seconds', label: 'Every N Seconds', desc: 'Extract based on time intervals' },
                 { id: 'all', label: 'All Frames', desc: 'Warning: May create a large number of images' }
               ].map(m => (
                 <div 
                   key={m.id}
                   onClick={() => setMode(m.id)}
                   style={{ 
                     padding: '12px 16px', borderRadius: 10, border: `1px solid ${mode === m.id ? 'var(--color-primary)' : 'var(--glass-border)'}`,
                     background: mode === m.id ? 'rgba(139, 92, 246, 0.1)' : 'transparent', cursor: 'pointer'
                   }}
                 >
                   <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{m.label}</div>
                   <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>{m.desc}</div>
                 </div>
               ))}
            </div>
          </div>

          {mode !== 'all' && (
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>
                {mode === 'every_n_frames' ? 'Extract every X frames' : 'Extract every X seconds'}
              </label>
              <input 
                type="number" 
                value={value} 
                onChange={e => setValue(e.target.value)}
                style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', padding: '12px', borderRadius: 10, color: 'white' }}
              />
            </div>
          )}

          <div className="flex gap-4 mt-4">
            <button className="btn-secondary flex-1" onClick={onClose} disabled={extracting}>Cancel</button>
            <button className="btn-primary flex-1" style={{ justifyContent: 'center' }} onClick={handleExtract} disabled={extracting}>
              {extracting ? <Loader2 className="animate-spin" size={18} /> : <ArrowRight size={18} />}
              {extracting ? 'Extracting...' : 'Extract & Upload'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function DatasetImportTab({ projectId, onComplete }) {
  const [format, setFormat] = useState('yolov8')
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)

  const handleImport = async (files) => {
    if (!files.length) return
    setUploading(true)
    const formData = new FormData()
    formData.append('file', files[0])
    formData.append('format', format)

    try {
      await api.post(`/projects/${projectId}/import`, formData)
      onComplete()
    } catch (err) {
      alert(err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="stitched-card p-12 text-center">
        <div style={{ maxWidth: 500, margin: '0 auto' }}>
          <div style={{ width: 70, height: 70, borderRadius: '50%', background: 'rgba(139,92,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: 'var(--color-primary)' }}>
            <FolderOpen size={30} />
          </div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: 12 }}>Import Annotated Dataset</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>Upload a ZIP archive containing images and label files in your preferred format.</p>
          
          <div className="flex flex-col gap-4 mb-8">
            <label style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'left' }}>Import Format</label>
            <select 
              value={format} 
              onChange={e => setFormat(e.target.value)}
              style={{ width: '100%', background: 'var(--bg-surface)', border: '1px solid var(--glass-border)', padding: '14px', borderRadius: 12, color: 'white', fontSize: '1rem' }}
            >
              <option value="yolov8">YOLO v5/v8/v11 (TXT)</option>
              <option value="coco">COCO (JSON)</option>
              <option value="pascal">Pascal VOC (XML)</option>
              <option value="labelme">LabelMe (JSON)</option>
            </select>
          </div>

          <button 
            className="btn-primary" 
            style={{ width: '100%', height: 54, justifyContent: 'center', fontSize: '1.1rem' }}
            onClick={() => fileInputRef.current.click()}
            disabled={uploading}
          >
            {uploading ? <Loader2 className="animate-spin" size={20} /> : <CloudUpload size={20} />}
            Select ZIP Archive
          </button>
          <input type="file" ref={fileInputRef} hidden accept=".zip" onChange={e => handleImport(e.target.files)} />
          
          <p style={{ marginTop: 20, fontSize: '0.8rem', color: 'var(--text-dim)' }}>
            Dataset classes will be automatically merged or created based on your existing project labels.
          </p>
        </div>
      </div>
    </div>
  )
}
