import { Router } from 'express'
import axios from 'axios'
import db from '../db/database.js'
import { ok, fail, wrap } from '../utils/response.js'

const router = Router({ mergeParams: true })
const PYTHON_PORT = process.env.PYTHON_BRIDGE_PORT || 7072

// ── POST /api/projects/:projectId/infer ──────────────────────────────
router.post('/', wrap(async (req, res) => {
  const { projectId } = req.params
  const { image_base64, model_id, conf = 0.25, iou = 0.45 } = req.body

  try {
    const response = await axios.post(`http://localhost:${PYTHON_PORT}/infer`, {
      image_base64, model_id, conf, iou,
    }, { timeout: 15000 })
    return ok(res, { predictions: response.data.predictions || [] })
  } catch (err) {
    // If python bridge not available, return empty predictions
    return ok(res, { predictions: [], error: 'Inference worker not available' })
  }
}))

// ── GET /api/projects/:projectId/models ──────────────────────────────
router.get('/', wrap((req, res) => {
  const runs = db.prepare(`
    SELECT id, model, epochs, status, metrics, created_at, weights_path, finished_at
    FROM training_runs
    WHERE project_id = ? AND status IN ('done', 'complete')
    ORDER BY finished_at DESC
  `).all(req.params.projectId)

  return ok(res, {
    models: runs.map(r => {
      const metrics = JSON.parse(r.metrics || '{}')
      return {
        id:           r.id,
        name:         r.model,
        model:        r.model,
        epochs:       r.epochs,
        map50:        metrics.latest?.map50    || metrics.map50    || 0,
        map50_95:     metrics.latest?.map50_95 || metrics.map50_95 || 0,
        created_at:   r.finished_at || r.created_at,
        weights_path: r.weights_path,
        status:       r.status,
      }
    })
  })
}))

// ── POST /api/projects/:projectId/infer/start ─────────────────────────
router.post('/start', wrap(async (req, res) => {
  const { run_id } = req.body
  try {
    await axios.post(`http://localhost:${PYTHON_PORT}/infer/start`, { run_id }, { timeout: 10000 })
  } catch (_) { /* bridge offline – ignore */ }
  return ok(res, { started: true, run_id })
}))

// ── POST /api/projects/:projectId/infer/stop ──────────────────────────
router.post('/stop', wrap(async (req, res) => {
  try {
    await axios.post(`http://localhost:${PYTHON_PORT}/infer/stop`, {}, { timeout: 5000 })
  } catch (_) { /* bridge offline – ignore */ }
  return ok(res, { stopped: true })
}))

// ── POST /api/projects/:projectId/export (also /api/projects/:id/models/export) ──
router.post('/export', wrap(async (req, res) => {
  const { run_id, runId, format = 'onnx', half = false, dynamic = false, imgsz = 640 } = req.body
  const targetRunId = run_id || runId

  try {
    const response = await axios.post(`http://localhost:${PYTHON_PORT}/export`, {
      run_id: targetRunId, format, half, dynamic, imgsz,
    }, { timeout: 120_000 })
    return ok(res, response.data)
  } catch (err) {
    return fail(res, 'Export worker not available — ensure Python bridge is running', 503)
  }
}))

export default router
