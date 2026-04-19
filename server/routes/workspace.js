import express from 'express'
import db from '../db/database.js'

const router = express.Router()

// GET /api/workspace/stats
router.get('/stats', (req, res) => {
  try {
    const stats = {
      projects: db.prepare('SELECT COUNT(*) as count FROM projects').get().count,
      images: db.prepare('SELECT COUNT(*) as count FROM images').get().count,
      annotated: db.prepare("SELECT COUNT(*) as count FROM images WHERE status = 'annotated'").get().count,
      models: db.prepare("SELECT COUNT(*) as count FROM training_runs WHERE status = 'done'").get().count,
    }
    
    // For trends, we just provide placeholders for now as agreed
    const trends = {
      projects: { value: 0, direction: 'up' },
      images: { value: 2, direction: 'up' },
      annotated: { value: 1, direction: 'up' },
      models: { value: 0, direction: 'none' },
    }

    res.json({ ok: true, stats, trends })
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

// GET /api/workspace/activity
router.get('/activity', (req, res) => {
  try {
    const limit = req.query.limit || 20
    const logs = db.prepare(`
      SELECT a.*, p.name as project_name 
      FROM activity a
      LEFT JOIN projects p ON a.project_id = p.id
      ORDER BY a.timestamp DESC
      LIMIT ?
    `).all(limit)
    
    res.json({ ok: true, activity: logs })
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

export default router
