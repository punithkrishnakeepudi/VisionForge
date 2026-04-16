import { Router } from 'express'
import { v4 as uuid } from 'uuid'
import db from '../db/database.js'
import { ok, fail, wrap } from '../utils/response.js'

const router = Router({ mergeParams: true })

// ── GET /api/projects/:projectId/images/:imageId/annotations ─────────
router.get('/', wrap((req, res) => {
  const { imageId, projectId } = req.params
  const image = db.prepare('SELECT * FROM images WHERE id = ? AND project_id = ?').get(imageId, projectId)
  if (!image) return fail(res, 'Image not found', 404)

  const annotations = db.prepare(`
    SELECT a.*, c.name AS class_name, c.color AS class_color
    FROM annotations a
    LEFT JOIN classes c ON c.id = a.class_id
    WHERE a.image_id = ?
    ORDER BY a.created_at ASC
  `).all(imageId)

  return ok(res, {
    annotations: annotations.map(a => ({
      ...a,
      data: JSON.parse(a.data),
    }))
  })
}))

// ── POST /api/projects/:projectId/images/:imageId/annotations ────────
// Replaces all annotations for an image (bulk save)
router.post('/', wrap((req, res) => {
  const { imageId, projectId } = req.params
  const { annotations = [] } = req.body

  const image = db.prepare('SELECT * FROM images WHERE id = ? AND project_id = ?').get(imageId, projectId)
  if (!image) return fail(res, 'Image not found', 404)

  const save = db.transaction((anns) => {
    // Delete existing
    db.prepare('DELETE FROM annotations WHERE image_id = ?').run(imageId)

    // Insert new
    const insert = db.prepare(`
      INSERT INTO annotations (id, image_id, project_id, class_id, type, data)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    for (const ann of anns) {
      insert.run(
        ann.id || uuid(),
        imageId,
        projectId,
        ann.class_id || null,
        ann.type || 'bbox',
        JSON.stringify(ann.data || {}),
      )
    }

    // Update image status
    const newStatus = anns.length > 0 ? 'annotated' : 'unannotated'
    db.prepare('UPDATE images SET status = ?, updated_at = unixepoch() WHERE id = ?').run(newStatus, imageId)
    db.prepare('UPDATE projects SET updated_at = unixepoch() WHERE id = ?').run(projectId)
  })
  save(annotations)

  const saved = db.prepare(`
    SELECT a.*, c.name AS class_name, c.color AS class_color
    FROM annotations a
    LEFT JOIN classes c ON c.id = a.class_id
    WHERE a.image_id = ?
  `).all(imageId)

  return ok(res, {
    saved: saved.length,
    annotations: saved.map(a => ({ ...a, data: JSON.parse(a.data) })),
  })
}))

// ── DELETE /api/projects/:projectId/images/:imageId/annotations/:annId
router.delete('/:annId', wrap((req, res) => {
  const { annId, imageId } = req.params
  const ann = db.prepare('SELECT * FROM annotations WHERE id = ? AND image_id = ?').get(annId, imageId)
  if (!ann) return fail(res, 'Annotation not found', 404)

  db.prepare('DELETE FROM annotations WHERE id = ?').run(annId)

  // If no more annotations → revert image status
  const remaining = db.prepare('SELECT COUNT(*) AS n FROM annotations WHERE image_id = ?').get(imageId).n
  if (remaining === 0) {
    db.prepare('UPDATE images SET status = ? WHERE id = ?').run('unannotated', imageId)
  }

  return ok(res, { message: 'Annotation deleted' })
}))

export default router
