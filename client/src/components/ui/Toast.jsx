import { useToast } from '../../store/toastStore.js'

const ICONS = {
  success: '✓',
  error: '✕',
  warning: '⚠',
  info: 'ℹ',
}

export default function Toast({ id, message, type = 'info' }) {
  const { removeToast } = useToast()
  return (
    <div className={`toast ${type}`}>
      <span style={{
        color: type === 'success' ? 'var(--neon-green)'
             : type === 'error'   ? 'var(--neon-red)'
             : type === 'warning' ? 'var(--neon-orange)'
             : 'var(--neon-blue)',
        fontSize: 16, flexShrink: 0
      }}>
        {ICONS[type]}
      </span>
      <span className="flex-1">{message}</span>
      <button
        onClick={() => removeToast(id)}
        className="btn-icon"
        style={{ width: 24, height: 24, marginLeft: 8 }}
      >✕</button>
    </div>
  )
}
