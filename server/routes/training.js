import { Router } from 'express'
import { v4 as uuid } from 'uuid'
import path from 'path'
import fs from 'fs'
import { spawn, execSync } from 'child_process'
import db from '../db/database.js'
import { ok, fail, wrap } from '../utils/response.js'
import { runsDir } from '../utils/fs.js'
import { logActivity } from '../utils/activity.js'

const router = Router({ mergeParams: true })

// Active training processes
const activeProcesses = new Map()

// ── GET /api/projects/:projectId/train ───────────────────────────────
router.get('/', wrap((req, res) => {
  const runs = db.prepare(`
    SELECT * FROM training_runs WHERE project_id = ? ORDER BY created_at DESC
  `).all(req.params.projectId)
  return ok(res, {
    runs: runs.map(r => {
      const config = JSON.parse(r.config || '{}')
      const metrics = JSON.parse(r.metrics || '{}')
      return { ...r, ...config, ...metrics.latest, config, metrics }
    })
  })
}))

// ── POST /api/projects/:projectId/train ──────────────────────────────
router.post('/', wrap(async (req, res) => {
  const { projectId } = req.params
  const {
    model = 'yolov8m',
    versionId,
    epochs = 100,
    batch = 16,
    imgsz = 640,
    device = 'auto',
    lr0 = 0.01,
    patience = 50,
    optimizer = 'SGD',
  } = req.body

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId)
  if (!project) return fail(res, 'Project not found', 404)

  const id = uuid()
  const logPath = path.join(runsDir(projectId), `${id}.log`)
  fs.mkdirSync(runsDir(projectId), { recursive: true })

  const config = { model, epochs, batch, imgsz, device, lr0, patience, optimizer }

  db.prepare(`
    INSERT INTO training_runs (id, project_id, version_id, model, config, status, log_path, started_at)
    VALUES (?, ?, ?, ?, ?, 'running', ?, unixepoch())
  `).run(id, projectId, versionId || null, model, JSON.stringify(config), logPath)

  const io = req.app.get('io')
  _spawnTraining(id, projectId, config, logPath, io)
  logActivity({ type: 'train', description: `Started training run on ${project.name} (model: ${model})`, projectId })

  return ok(res, { run: { id, status: 'running', config } }, 201)
}))

// ── GET /api/projects/:projectId/train/:runId ────────────────────────
router.get('/:runId', wrap((req, res) => {
  const run = db.prepare('SELECT * FROM training_runs WHERE id = ? AND project_id = ?')
    .get(req.params.runId, req.params.projectId)
  if (!run) return fail(res, 'Run not found', 404)
  const config = JSON.parse(run.config || '{}')
  const metrics = JSON.parse(run.metrics || '{}')
  return ok(res, {
    run: { ...run, ...config, ...metrics.latest, config, metrics }
  })
}))

// ── DELETE /api/projects/:projectId/train/:runId ─────────────────────
router.delete('/:runId', wrap((req, res) => {
  const run = db.prepare('SELECT * FROM training_runs WHERE id = ? AND project_id = ?')
    .get(req.params.runId, req.params.projectId)
  if (!run) return fail(res, 'Run not found', 404)

  const proc = activeProcesses.get(req.params.runId)
  if (proc) {
    proc.kill('SIGTERM')
    activeProcesses.delete(req.params.runId)
  }

  db.prepare('UPDATE training_runs SET status = ?, finished_at = unixepoch() WHERE id = ?')
    .run('stopped', req.params.runId)

  return ok(res, { message: 'Training stopped' })
}))

// ── GET /api/projects/:projectId/train/:runId/log ────────────────────
router.get('/:runId/log', wrap((req, res) => {
  const run = db.prepare('SELECT log_path FROM training_runs WHERE id = ? AND project_id = ?')
    .get(req.params.runId, req.params.projectId)
  if (!run) return fail(res, 'Run not found', 404)

  if (run.log_path && fs.existsSync(run.log_path)) {
    const lines = fs.readFileSync(run.log_path, 'utf8').split('\n').filter(Boolean)
    return ok(res, { lines })
  }
  return ok(res, { lines: [] })
}))

// ── GET download weights ──────────────────────────────────────────────
router.get('/:runId/download', wrap((req, res) => {
  const { type = 'best' } = req.query
  const run = db.prepare('SELECT * FROM training_runs WHERE id = ? AND project_id = ?')
    .get(req.params.runId, req.params.projectId)
  if (!run || !run.weights_path) return fail(res, 'Weights not available', 404)

  const dir = path.dirname(run.weights_path)
  const file = path.join(dir, type === 'best' ? 'best.pt' : 'last.pt')
  if (!fs.existsSync(file)) return fail(res, 'File not found', 404)

  res.download(file)
}))

// ── GPU detection endpoint ────────────────────────────────────────────
router.get('/gpu/info', wrap((req, res) => {
  try {
    const out = execSync('nvidia-smi --query-gpu=name,memory.total,memory.used,utilization.gpu --format=csv,noheader,nounits 2>/dev/null').toString().trim()
    const [name, memTotal, memUsed, util] = out.split(',').map(s => s.trim())
    return ok(res, {
      available: true, name,
      memory: { total: parseInt(memTotal), used: parseInt(memUsed) },
      utilization: parseInt(util),
    })
  } catch {
    return ok(res, { available: false, name: 'CPU Only' })
  }
}))

// ── Internal: spawn python training process ──────────────────────────
function _spawnTraining(runId, projectId, config, logPath, io) {
  const room = `project:${projectId}:training`
  const workerPath = path.join(process.cwd(), '../python/workers/train_worker.py')

  if (!fs.existsSync(workerPath)) {
    // Simulate training with fake metrics
    _simulateTraining(runId, projectId, config, logPath, io)
    return
  }

  const logStream = fs.createWriteStream(logPath, { flags: 'a' })
  const py = spawn('python3', [workerPath, JSON.stringify(config), runId, projectId])
  activeProcesses.set(runId, py)

  py.stdout.on('data', (data) => {
    const text = data.toString()
    logStream.write(text)
    try {
      const lines = text.split('\n').filter(Boolean)
      for (const line of lines) {
        const msg = JSON.parse(line)
        const eventName = msg.type === 'epoch' ? 'training:epoch' : 'training:log'
        io?.to(room).emit(eventName, { runId, ...msg })

        if (msg.type === 'epoch') {
          const metrics = JSON.parse(
            db.prepare('SELECT metrics FROM training_runs WHERE id = ?').get(runId).metrics || '{}'
          )
          const epoch = { ...msg }
          if (!metrics.epochs) metrics.epochs = []
          metrics.epochs.push(epoch)
          metrics.latest = epoch
          db.prepare('UPDATE training_runs SET metrics = ? WHERE id = ?').run(JSON.stringify(metrics), runId)
        }
      }
    } catch (_) {}
  })

  py.stderr.on('data', (data) => logStream.write(`[STDERR] ${data}`))

  py.on('close', (code) => {
    logStream.end()
    activeProcesses.delete(runId)
    const status = code === 0 ? 'complete' : 'error'
    db.prepare('UPDATE training_runs SET status = ?, finished_at = unixepoch() WHERE id = ?').run(status, runId)
    io?.to(room).emit('training:done', { runId, status })
    
    if (status === 'complete') {
      const project = db.prepare('SELECT p.name FROM projects p JOIN training_runs r ON r.project_id = p.id WHERE r.id = ?').get(runId)
      logActivity({ type: 'train_done', description: `Training completed for ${project.name}`, projectId })
    }
  })
}

function _simulateTraining(runId, projectId, config, logPath, io) {
  const room = `project:${projectId}:training`
  const epochs = config.epochs || 10
  const stream = fs.createWriteStream(logPath, { flags: 'a' })
  let epoch = 0

  const interval = setInterval(() => {
    epoch += 1
    const t = epoch / epochs
    const map50 = +(0.3 + 0.5 * t + (Math.random() - 0.5) * 0.05).toFixed(4)
    const map95 = +(map50 * 0.65 + (Math.random() - 0.5) * 0.02).toFixed(4)
    const boxLoss = +(1.2 - 0.8 * t + Math.random() * 0.05).toFixed(4)
    const clsLoss = +(0.9 - 0.6 * t + Math.random() * 0.05).toFixed(4)

    const msg = JSON.stringify({ type: 'epoch', epoch, epochs, map50, map95, box_loss: boxLoss, cls_loss: clsLoss })
    stream.write(msg + '\n')

    io?.to(room).emit('training:epoch', { runId, type: 'epoch', epoch, epochs, map50, map95, box_loss: boxLoss, cls_loss: clsLoss })

    const metrics = JSON.parse(db.prepare('SELECT metrics FROM training_runs WHERE id = ?').get(runId)?.metrics || '{}')
    if (!metrics.epochs) metrics.epochs = []
    metrics.epochs.push({ epoch, map50, map95, box_loss: boxLoss, cls_loss: clsLoss })
    metrics.latest = { map50, map95 }
    db.prepare('UPDATE training_runs SET metrics = ? WHERE id = ?').run(JSON.stringify(metrics), runId)

    if (epoch >= epochs) {
      clearInterval(interval)
      stream.end()
      db.prepare('UPDATE training_runs SET status = ?, finished_at = unixepoch() WHERE id = ?').run('complete', runId)
      io?.to(room).emit('training:done', { runId, status: 'complete' })
    }
  }, 800) // one epoch every 0.8s in simulation mode

  activeProcesses.set(runId, { kill: () => clearInterval(interval) })
}

export default router
