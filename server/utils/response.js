// Standard JSON response helpers
export const ok   = (res, data = {}, status = 200) => res.status(status).json({ ok: true, ...data })
export const fail = (res, message, status = 400)   => res.status(status).json({ ok: false, error: message })

// Async route wrapper — catches thrown errors automatically
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

// Global error handler middleware (register last)
export function errorHandler(err, req, res, _next) {
  console.error('[API ERROR]', err)
  const status  = err.status || err.statusCode || 500
  const message = err.message || 'Internal server error'
  res.status(status).json({ ok: false, error: message })
}
