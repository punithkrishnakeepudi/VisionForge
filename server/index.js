import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import morgan from 'morgan'
import { createServer } from 'http'
import { Server as SocketIO } from 'socket.io'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

import { initDb } from './db/database.js'
import { errorHandler } from './utils/response.js'

import projectsRouter    from './routes/projects.js'
import imagesRouter      from './routes/images.js'
import classesRouter     from './routes/classes.js'
import annotationsRouter from './routes/annotations.js'
import versionsRouter    from './routes/versions.js'
import trainingRouter    from './routes/training.js'
import evaluationRouter  from './routes/evaluation.js'
import inferenceRouter   from './routes/inference.js'
import importRouter      from './routes/import.js'
import samRouter         from './routes/sam.js'
import workspaceRouter   from './routes/workspace.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT     = parseInt(process.env.PORT || '7071')
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '../data')

// ── Init DB ──────────────────────────────────────────────────────────
initDb()

// ── App setup ────────────────────────────────────────────────────────
const app    = express()
const server = createServer(app)
const io     = new SocketIO(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
})

app.set('io', io)

// ── Middleware ───────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(cors({ origin: '*' }))
app.use(compression())
app.use(morgan('dev'))
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))

// ── Serve project data files (images/thumbs) ─────────────────────────
app.use('/data', express.static(DATA_DIR, {
  maxAge: '1d',
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.jpg') || filePath.endsWith('.png') || filePath.endsWith('.jpeg')) {
      res.setHeader('Cache-Control', 'public, max-age=86400')
    }
  }
}))

// ── API Routes ───────────────────────────────────────────────────────
app.use('/api/workspace', workspaceRouter)
app.use('/api/projects',  projectsRouter)

// Nested under projects
app.use('/api/projects/:projectId/images',       imagesRouter)
app.use('/api/projects/:projectId/classes',      classesRouter)
app.use('/api/projects/:projectId/versions',     versionsRouter)
app.use('/api/projects/:projectId/train',        trainingRouter)
app.use('/api/projects/:projectId/evaluate',     evaluationRouter)
app.use('/api/projects/:projectId/infer',        inferenceRouter)
app.use('/api/projects/:projectId/models',       inferenceRouter)
app.use('/api/projects/:projectId/export',       inferenceRouter)
app.use('/api/projects/:projectId/import',       importRouter)
app.use('/api/projects/:projectId/sam',          samRouter)

// Annotations nested under images
app.use('/api/projects/:projectId/images/:imageId/annotations', annotationsRouter)

// ── Health check ─────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  const disk = fs.existsSync(DATA_DIR) ? fs.statfsSync(DATA_DIR) : null
  res.json({
    ok: true,
    version: '0.1.0',
    uptime: process.uptime(),
    disk: disk ? {
      total: disk.blocks * disk.bsize,
      free:  disk.bfree  * disk.bsize,
      used:  (disk.blocks - disk.bfree) * disk.bsize,
    } : null,
  })
})

// ── 404 handler ──────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ ok: false, error: `Route not found: ${req.method} ${req.path}` })
})

// ── Error handler ────────────────────────────────────────────────────
app.use(errorHandler)

// ── Socket.IO ────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log('[WS] Client connected:', socket.id)

  socket.on('join', (room) => {
    socket.join(room)
    console.log(`[WS] ${socket.id} joined room: ${room}`)
  })

  socket.on('leave', (room) => {
    socket.leave(room)
  })

  socket.on('disconnect', () => {
    console.log('[WS] Client disconnected:', socket.id)
  })
})

// ── Start ─────────────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`\n🚀 VisionForge API server running at http://localhost:${PORT}`)
  console.log(`   Data directory: ${DATA_DIR}`)
  console.log(`   Environment:    ${process.env.NODE_ENV || 'development'}\n`)
})

export default app
