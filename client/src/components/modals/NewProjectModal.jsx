import { useState } from 'react'
import { X, Hexagon, Target, Tag } from 'lucide-react'

export default function NewProjectModal({ onClose, onCreate }) {
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [taskType, setTaskType] = useState('Object Detection')

  const TASKS = [
    { name: 'Object Detection', icon: Hexagon, desc: 'Find and label multiple objects with bounding boxes.' },
    { name: 'Instance Segmentation', icon: Target, desc: 'Label pixel-perfect shapes for individual objects.' },
    { name: 'Classification', icon: Tag, desc: 'Categorize entire images into specific labels.' },
  ]

  return (
    <div style={{ 
      position: 'fixed', inset: 0, zIndex: 1000, 
      display: 'flex', alignItems: 'center', justifyContent: 'center', 
      background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)' 
    }}>
      <div className="stitched-card" style={{ width: 600, padding: 32, background: 'var(--bg-surface)' }}>
        <div className="flex justify-between items-center mb-8">
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Create New Project</h2>
          <button className="btn-card-action" onClick={onClose}><X size={20} /></button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>Project Name</label>
            <input 
              type="text" 
              placeholder="e.g. Traffic Monitor, Cell Segmentation"
              value={name}
              onChange={e => setName(e.target.value)}
              style={{ 
                width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', 
                padding: '12px 16px', borderRadius: 10, color: 'white', fontSize: '1rem', outline: 'none'
              }}
              autoFocus
            />
          </div>

          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 12, display: 'block' }}>Task Type</label>
            <div className="flex flex-col gap-3">
              {TASKS.map(t => (
                <div 
                  key={t.name}
                  onClick={() => setTaskType(t.name)}
                  style={{ 
                    padding: '16px', borderRadius: 12, border: `1px solid ${taskType === t.name ? 'var(--color-primary)' : 'var(--glass-border)'}`,
                    background: taskType === t.name ? 'rgba(139, 92, 246, 0.1)' : 'transparent',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 16,
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ 
                    width: 44, height: 44, borderRadius: 10, background: taskType === t.name ? 'var(--color-primary)' : 'rgba(255,255,255,0.03)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: taskType === t.name ? 'white' : 'var(--text-muted)'
                  }}>
                    <t.icon size={24} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: taskType === t.name ? 'white' : 'var(--text-primary)' }}>{t.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>{t.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-4 mt-4">
            <button className="btn-secondary flex-1" onClick={onClose} style={{ height: 48 }}>Cancel</button>
            <button 
              className="btn-primary flex-1" 
              style={{ height: 48, justifyContent: 'center' }} 
              disabled={!name.trim()}
              onClick={() => onCreate({ name, type: taskType, description: desc })}
            >
              Create Project
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
