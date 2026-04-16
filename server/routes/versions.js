import { Router } from 'express'
import { v4 as uuid } from 'uuid'
import path from 'path'
import fs from 'fs'
import { spawn } from 'child_process'
import db from '../db/database.js'
import { ok, fail, wrap } from '../utils/response.js'
import { versionsDir } from '../utils/fs.js'

const router = Router({ mergeParams: true })

// ── GET /api/projects/:projectId/versions ────────────────────────────
router.get('/', wrap((req, res) => {
  const { projectId } = req.params
  const versions = db.prepare(`
    SELECT * FROM versions WHERE project_id = ? ORDER BY version_num DESC
  `).all(projectId)

  return ok(res, {
    versions: versions.map(v => ({
      ...v,
      config: JSON.parse(v.config),
    }))
  })
}))

// ── POST /api/projects/:projectId/versions ────────────────────────────
router.post('/', wrap(async (req, res) => {
  const { projectId } = req.params
  const { tag, config = {}, format = 'yolov8', split = { train: 70, val: 20, test: 10 } } = req.body

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId)
  if (!project) return fail(res, 'Project not found', 404)

  const maxVer = db.prepare('SELECT COALESCE(MAX(version_num), 0) AS m FROM versions WHERE project_id = ?').get(projectId).m
  const id = uuid()
  const versionNum = maxVer + 1
  const vDir = path.join(versionsDir(projectId), id)
  fs.mkdirSync(vDir, { recursive: true })

  const imageCount = db.prepare('SELECT COUNT(*) AS n FROM images WHERE project_id = ?').get(projectId).n

  db.prepare(`
    INSERT INTO versions (id, project_id, version_num, tag, config, format, status, image_count, dir_path)
    VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)
  `).run(id, projectId, versionNum, tag || `v${versionNum}`, JSON.stringify(config), format, imageCount, vDir)

  // Kick off Python augmentation worker asynchronously
  const io = req.app.get('io')
  _runAugmentation(id, projectId, vDir, config, split, io)

  return ok(res, {
    version: {
      ...db.prepare('SELECT * FROM versions WHERE id = ?').get(id),
      config,
    }
  }, 201)
}))

// ── GET /api/projects/:projectId/versions/:vId ────────────────────────
router.get('/:vId', wrap((req, res) => {
  const version = db.prepare('SELECT * FROM versions WHERE id = ? AND project_id = ?').get(req.params.vId, req.params.projectId)
  if (!version) return fail(res, 'Version not found', 404)
  return ok(res, { version: { ...version, config: JSON.parse(version.config) } })
}))

// ── DELETE /api/projects/:projectId/versions/:vId ────────────────────
router.delete('/:vId', wrap((req, res) => {
  const version = db.prepare('SELECT * FROM versions WHERE id = ? AND project_id = ?').get(req.params.vId, req.params.projectId)
  if (!version) return fail(res, 'Version not found', 404)

  if (version.dir_path && fs.existsSync(version.dir_path)) {
    fs.rmSync(version.dir_path, { recursive: true, force: true })
  }
  db.prepare('DELETE FROM versions WHERE id = ?').run(req.params.vId)
  return ok(res, { message: 'Version deleted' })
}))

// ── Internal: run python augmentation worker ──────────────────────────
function _runAugmentation(versionId, projectId, vDir, config, splitRatio, io) {
  const payload = JSON.stringify({ versionId, projectId, vDir, config, splitRatio })

  // Check if python worker exists
  const workerPath = path.join(process.cwd(), '../python/workers/augment_worker.py')
  if (!fs.existsSync(workerPath)) {
    // Mark as complete with simulated data
    setTimeout(() => {
      db.prepare('UPDATE versions SET status = ?, augmented_count = ? WHERE id = ?')
        .run('complete', 0, versionId)
      io?.to(`project:${projectId}`).emit('version:complete', { versionId })
    }, 500)
    return
  }

  const py = spawn('python3', [workerPath], { env: { ...process.env } })
  py.stdin.write(payload + '\n')
  py.stdin.end()

  py.stdout.on('data', (data) => {
    try {
      const lines = data.toString().split('\n').filter(Boolean)
      for (const line of lines) {
        const msg = JSON.parse(line)
        io?.to(`project:${projectId}`).emit('version:progress', { versionId, ...msg })
        if (msg.type === 'done') {
          db.prepare('UPDATE versions SET status = ?, augmented_count = ? WHERE id = ?')
            .run('complete', msg.total || 0, versionId)
        }
      }
    } catch (_) {}
  })

  py.on('error', () => {
    db.prepare('UPDATE versions SET status = ? WHERE id = ?').run('error', versionId)
  })
}

export default router
