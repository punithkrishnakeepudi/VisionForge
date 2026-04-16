import { Router } from 'express'
import { v4 as uuid } from 'uuid'
import db from '../db/database.js'
import { ok, fail, wrap } from '../utils/response.js'

const router = Router({ mergeParams: true })

// Color palette for auto-assigning class colors
const COLORS = [
  '#4f9eff','#ff6b6b','#f9ca24','#6bcb77','#c77dff',
  '#ffb347','#00b4d8','#ff87ab','#a0c4ff','#ffd166',
  '#06d6a0','#ef476f','#118ab2','#8338ec','#fb5607',
]

function nextColor(projectId) {
  const count = db.prepare('SELECT COUNT(*) AS n FROM classes WHERE project_id = ?').get(projectId).n
  return COLORS[count % COLORS.length]
}

// ── GET /api/projects/:projectId/classes ─────────────────────────────
router.get('/', wrap((req, res) => {
  const { projectId } = req.params
  const classes = db.prepare(`
    SELECT c.*,
      COUNT(a.id) AS annotation_count
    FROM classes c
    LEFT JOIN annotations a ON a.class_id = c.id
    WHERE c.project_id = ?
    GROUP BY c.id
    ORDER BY c.idx ASC, c.created_at ASC
  `).all(projectId)
  return ok(res, { classes })
}))

// ── POST /api/projects/:projectId/classes ────────────────────────────
router.post('/', wrap((req, res) => {
  const { projectId } = req.params
  const { name, color } = req.body
  if (!name?.trim()) return fail(res, 'Class name required')

  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId)
  if (!project) return fail(res, 'Project not found', 404)

  const maxIdx = db.prepare('SELECT COALESCE(MAX(idx), -1) AS m FROM classes WHERE project_id = ?').get(projectId).m
  const id = uuid()
  db.prepare(`
    INSERT INTO classes (id, project_id, name, color, idx) VALUES (?, ?, ?, ?, ?)
  `).run(id, projectId, name.trim(), color || nextColor(projectId), maxIdx + 1)

  return ok(res, { class: db.prepare('SELECT * FROM classes WHERE id = ?').get(id) }, 201)
}))

// ── PUT /api/projects/:projectId/classes/:classId ────────────────────
router.put('/:classId', wrap((req, res) => {
  const { classId, projectId } = req.params
  const cls = db.prepare('SELECT * FROM classes WHERE id = ? AND project_id = ?').get(classId, projectId)
  if (!cls) return fail(res, 'Class not found', 404)

  const { name, color, idx } = req.body
  db.prepare(`
    UPDATE classes SET
      name  = COALESCE(?, name),
      color = COALESCE(?, color),
      idx   = COALESCE(?, idx)
    WHERE id = ?
  `).run(name ?? null, color ?? null, idx ?? null, classId)

  return ok(res, { class: db.prepare('SELECT * FROM classes WHERE id = ?').get(classId) })
}))

// ── DELETE /api/projects/:projectId/classes/:classId ─────────────────
router.delete('/:classId', wrap((req, res) => {
  const { classId, projectId } = req.params
  const cls = db.prepare('SELECT * FROM classes WHERE id = ? AND project_id = ?').get(classId, projectId)
  if (!cls) return fail(res, 'Class not found', 404)

  db.prepare('DELETE FROM classes WHERE id = ?').run(classId)
  return ok(res, { message: 'Class deleted' })
}))

export default router
