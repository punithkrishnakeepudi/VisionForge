import { Router } from 'express'
import { v4 as uuid } from 'uuid'
import db from '../db/database.js'
import { ok, fail, wrap } from '../utils/response.js'
import { ensureProjectDirs, removeProjectDirs } from '../utils/fs.js'
import { logActivity } from '../utils/activity.js'

const router = Router()

// ── List all projects ────────────────────────────────────────────────
router.get('/', wrap((req, res) => {
  const projects = db.prepare(`
    SELECT
      p.*,
      COUNT(DISTINCT i.id)  AS image_count,
      COUNT(DISTINCT a.id)  AS annotation_count,
      COUNT(DISTINCT c.id)  AS class_count,
      SUM(CASE WHEN i.status = 'annotated' THEN 1 ELSE 0 END) AS annotated_count,
      (SELECT json_group_array(filename) FROM (
         SELECT filename FROM images WHERE project_id = p.id ORDER BY created_at DESC LIMIT 4
      )) as thumbnails
    FROM projects p
    LEFT JOIN images i ON i.project_id = p.id
    LEFT JOIN annotations a ON a.project_id = p.id
    LEFT JOIN classes c ON c.project_id = p.id
    GROUP BY p.id
    ORDER BY p.updated_at DESC
  `).all()

  return ok(res, {
    projects: projects.map(p => ({
      ...p,
      thumbnails: JSON.parse(p.thumbnails || '[]'),
      progress: p.image_count > 0
        ? Math.round((p.annotated_count / p.image_count) * 100)
        : 0,
    }))
  })
}))

// ── Create project ───────────────────────────────────────────────────
router.post('/', wrap((req, res) => {
  const { name, type = 'Object Detection', description = '' } = req.body
  if (!name?.trim()) return fail(res, 'Project name is required')

  const id = uuid()
  db.prepare(`
    INSERT INTO projects (id, name, type, description) VALUES (?, ?, ?, ?)
  `).run(id, name.trim(), type, description)

  ensureProjectDirs(id)
  logActivity({ type: 'create', description: `Created new project: ${name}`, projectId: id })

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id)
  return ok(res, { project }, 201)
}))

// ── Get project ──────────────────────────────────────────────────────
router.get('/:id', wrap((req, res) => {
  const project = db.prepare(`
    SELECT p.*,
      COUNT(DISTINCT i.id)  AS image_count,
      COUNT(DISTINCT a.id)  AS annotation_count,
      COUNT(DISTINCT c.id)  AS class_count,
      SUM(CASE WHEN i.status = 'annotated' THEN 1 ELSE 0 END) AS annotated_count,
      SUM(CASE WHEN i.split = 'train' THEN 1 ELSE 0 END) AS train_count,
      SUM(CASE WHEN i.split = 'val'   THEN 1 ELSE 0 END) AS val_count,
      SUM(CASE WHEN i.split = 'test'  THEN 1 ELSE 0 END) AS test_count
    FROM projects p
    LEFT JOIN images i ON i.project_id = p.id
    LEFT JOIN annotations a ON a.project_id = p.id
    LEFT JOIN classes c ON c.project_id = p.id
    WHERE p.id = ?
    GROUP BY p.id
  `).get(req.params.id)

  if (!project) return fail(res, 'Project not found', 404)

  project.progress = project.image_count > 0
    ? Math.round((project.annotated_count / project.image_count) * 100)
    : 0

  return ok(res, { project })
}))

// ── Update project ───────────────────────────────────────────────────
router.put('/:id', wrap((req, res) => {
  const { name, type, description } = req.body
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id)
  if (!project) return fail(res, 'Project not found', 404)

  db.prepare(`
    UPDATE projects SET
      name = COALESCE(?, name),
      type = COALESCE(?, type),
      description = COALESCE(?, description),
      updated_at = unixepoch()
    WHERE id = ?
  `).run(name ?? null, type ?? null, description ?? null, req.params.id)

  return ok(res, { project: db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) })
}))

// ── Delete project ───────────────────────────────────────────────────
router.delete('/:id', wrap((req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id)
  if (!project) return fail(res, 'Project not found', 404)

  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id)
  removeProjectDirs(req.params.id)
  logActivity({ type: 'delete', description: `Deleted project: ${project.name}` })

  return ok(res, { message: 'Project deleted' })
}))

// ── Duplicate project (metadata only) ───────────────────────────────
router.post('/:id/duplicate', wrap((req, res) => {
  const src = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id)
  if (!src) return fail(res, 'Project not found', 404)

  const newId = uuid()
  db.prepare(`
    INSERT INTO projects (id, name, type, description)
    VALUES (?, ?, ?, ?)
  `).run(newId, `${src.name} (Copy)`, src.type, src.description)

  // Copy classes
  const classes = db.prepare('SELECT * FROM classes WHERE project_id = ?').all(src.id)
  const insertClass = db.prepare('INSERT INTO classes (id, project_id, name, color, idx) VALUES (?, ?, ?, ?, ?)')
  for (const c of classes) {
    insertClass.run(uuid(), newId, c.name, c.color, c.idx)
  }

  ensureProjectDirs(newId)
  return ok(res, { project: db.prepare('SELECT * FROM projects WHERE id = ?').get(newId) }, 201)
}))

export default router
