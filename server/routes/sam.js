import { Router } from 'express'
import axios from 'axios'
import path from 'path'
import db from '../db/database.js'
import { ok, fail, wrap } from '../utils/response.js'
import { imagesDir } from '../utils/fs.js'

const router = Router({ mergeParams: true })
const PYTHON_BRIDGE_URL = process.env.PYTHON_BRIDGE_PORT 
  ? `http://localhost:${process.env.PYTHON_BRIDGE_PORT}` 
  : 'http://localhost:7072'

router.post('/', wrap(async (req, res) => {
  const { projectId } = req.params
  const { imageId, points, labels } = req.body

  if (!imageId || !points || !labels) {
    return fail(res, 'imageId, points, and labels are required', 400)
  }

  // Get image filename from DB
  const image = db.prepare('SELECT * FROM images WHERE id = ? AND project_id = ?').get(imageId, projectId)
  if (!image) return fail(res, 'Image not found', 404)

  const imagePath = path.resolve(path.join(imagesDir(projectId), image.filename))

  try {
    const response = await axios.post(`${PYTHON_BRIDGE_URL}/sam`, {
      image_path: imagePath,
      points,
      labels
    })

    return ok(res, response.data)
  } catch (err) {
    console.error('[SAM Proxy] Error:', err.response?.data || err.message)
    return fail(res, 'SAM model error: ' + (err.response?.data?.detail || err.message), 500)
  }
}))

export default router
