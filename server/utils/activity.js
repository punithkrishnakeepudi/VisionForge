import { v4 as uuidv4 } from 'uuid'
import db from '../db/database.js'

/**
 * Log a workspace activity
 * @param {Object} params
 * @param {string} params.type - 'create', 'upload', 'train', 'export', 'delete'
 * @param {string} params.description - Human readable description
 * @param {string} [params.projectId] - Optional project ID
 */
export function logActivity({ type, description, projectId }) {
  try {
    const id = uuidv4()
    const stmt = db.prepare(`
      INSERT INTO activity (id, project_id, type, description)
      VALUES (?, ?, ?, ?)
    `)
    stmt.run(id, projectId || null, type, description)
  } catch (err) {
    console.error('[Activity] Failed to log:', err.message)
  }
}
