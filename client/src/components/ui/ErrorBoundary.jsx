import React from 'react'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary] Caught error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: 40, textAlign: 'center', background: 'rgba(255, 0, 0, 0.05)',
          border: '1px solid var(--neon-red)', borderRadius: 12, margin: 20
        }}>
          <h2 style={{ color: 'var(--neon-red)', marginBottom: 12 }}>Something went wrong.</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 20 }}>
            {this.state.error?.message || 'An unexpected error occurred in the canvas renderer.'}
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="btn-solid-primary"
            style={{ padding: '8px 24px' }}
          >
            Reload Page
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
