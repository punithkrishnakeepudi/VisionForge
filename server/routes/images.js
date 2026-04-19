import { Router } from 'express'
import multer from 'multer'
import sharp from 'sharp'
import path from 'path'
import fs from 'fs'
import crypto from 'crypto'
import { v4 as uuid } from 'uuid'
import db from '../db/database.js'
import { ok, fail, wrap } from '../utils/response.js'
import { imagesDir, thumbsDir } from '../utils/fs.js'
import { spawn } from 'child_process'
import { logActivity } from '../utils/activity.js'

const router = Router({ mergeParams: true })

// ── Multer storage ────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = imagesDir(req.params.projectId)
    fs.mkdirSync(dir, { recursive: true })
    cb(null, dir)
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    cb(null, `${uuid()}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 * 1024 }, // 2GB
  fileFilter: (req, file, cb) => {
    const allowed = [
      'image/jpeg','image/jpg','image/png','image/webp','image/bmp','image/gif','image/tiff',
      'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'
    ]
    cb(null, allowed.includes(file.mimetype))
  },
})

// ── Hash file for duplicate detection ────────────────────────────────
function hashFile(filePath) {
  const data = fs.readFileSync(filePath)
  return crypto.createHash('sha256').update(data).digest('hex')
}

// ── Generate thumbnail ────────────────────────────────────────────────
async function makeThumbnail(srcPath, thumbPath) {
  await sharp(srcPath)
    .rotate() // auto-orient from EXIF
    .resize(240, 180, { fit: 'cover' })
    .jpeg({ quality: 80 })
    .toFile(thumbPath)
}

// ── GET /api/projects/:projectId/images ──────────────────────────────
router.get('/', wrap((req, res) => {
  const { split, status, search, page = 1, limit = 50 } = req.query
  const projectId = req.params.projectId

  // Verify project exists
  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId)
  if (!project) return fail(res, 'Project not found', 404)

  let where = 'WHERE i.project_id = ?'
  const params = [projectId]

  if (split)  { where += ' AND i.split = ?';   params.push(split) }
  if (status) { where += ' AND i.status = ?';  params.push(status) }
  if (search) { where += ' AND i.original_name LIKE ?'; params.push(`%${search}%`) }

  const total = db.prepare(`SELECT COUNT(*) AS n FROM images i ${where}`).get(...params).n
  const offset = (Number(page) - 1) * Number(limit)

  const images = db.prepare(`
    SELECT i.*,
      COUNT(a.id) AS annotation_count
    FROM images i
    LEFT JOIN annotations a ON a.image_id = i.id
    ${where}
    GROUP BY i.id
    ORDER BY i.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, Number(limit), offset)

  return ok(res, {
    images: images.map(img => ({
      ...img,
      tags: JSON.parse(img.tags || '[]'),
    })),
    pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) },
  })
}))

// ── POST /api/projects/:projectId/images/upload ──────────────────────
router.post('/upload', upload.array('files', 500), wrap(async (req, res) => {
  const { projectId } = req.params
  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId)
  if (!project) return fail(res, 'Project not found', 404)

  const split = req.body.split || 'train'
  const results = []

  const insertImage = db.prepare(`
    INSERT INTO images (id, project_id, filename, original_name, width, height, file_size, split, thumb_path, hash, batch_name)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  // Process all files in parallel
  await Promise.all((req.files || []).map(async (file) => {
    try {
      const thumbDir = thumbsDir(projectId)
      fs.mkdirSync(thumbDir, { recursive: true })
      const thumbName = `thumb_${file.filename}.jpg`
      const thumbPath = path.join(thumbDir, thumbName)

      // Get image metadata + generate thumbnail
      const meta = await sharp(file.path).rotate().metadata()
      await makeThumbnail(file.path, thumbPath)

      // Calculate hash
      const hash = hashFile(file.path)
      const existing = db.prepare('SELECT id FROM images WHERE project_id = ? AND hash = ?').get(projectId, hash)
      
      if (existing && req.body.skipDuplicates === 'true') {
        fs.unlinkSync(file.path)
        results.push({ original_name: file.originalname, status: 'skipped', duplicate_of: existing.id })
        return
      }

      const id = uuid()
      insertImage.run(
        id, projectId,
        file.filename,
        file.originalname,
        meta.width || 0,
        meta.height || 0,
        file.size,
        split,
        thumbPath,
        hash,
        req.body.batchName || null
      )

      results.push({
        id,
        filename: file.filename,
        original_name: file.originalname,
        width: meta.width,
        height: meta.height,
        file_size: file.size,
        split,
        status: 'unannotated',
      })
    } catch (err) {
      console.error('[Upload] Error processing', file.originalname, err.message)
      // still include it with error flag
      results.push({ original_name: file.originalname, error: err.message })
    }
  }))

  // Update project updated_at
  db.prepare('UPDATE projects SET updated_at = unixepoch() WHERE id = ?').run(projectId)

  return ok(res, { uploaded: results.length, images: results }, 201)
}))

// ── PATCH /api/projects/:projectId/images/:imgId ─────────────────────
router.patch('/:imgId', wrap((req, res) => {
  const { imgId, projectId } = req.params
  const image = db.prepare('SELECT * FROM images WHERE id = ? AND project_id = ?').get(imgId, projectId)
  if (!image) return fail(res, 'Image not found', 404)

  const { split, status, tags } = req.body
  db.prepare(`
    UPDATE images SET
      split  = COALESCE(?, split),
      status = COALESCE(?, status),
      tags   = COALESCE(?, tags),
      updated_at = unixepoch()
    WHERE id = ?
  `).run(
    split  ?? null,
    status ?? null,
    tags != null ? JSON.stringify(tags) : null,
    imgId,
  )

  return ok(res, { image: db.prepare('SELECT * FROM images WHERE id = ?').get(imgId) })
}))

// ── PATCH /api/projects/:projectId/images/bulk ───────────────────────
router.patch('/bulk/update', wrap((req, res) => {
  const { projectId } = req.params
  const { imageIds, split, status, tags } = req.body
  if (!Array.isArray(imageIds) || imageIds.length === 0) return fail(res, 'imageIds required')

  const stmt = db.prepare(`
    UPDATE images SET
      split  = COALESCE(?, split),
      status = COALESCE(?, status),
      tags   = COALESCE(?, tags),
      updated_at = unixepoch()
    WHERE id = ? AND project_id = ?
  `)
  const update = db.transaction((ids) => {
    for (const id of ids) {
      stmt.run(
        split  ?? null,
        status ?? null,
        tags != null ? JSON.stringify(tags) : null,
        id, projectId,
      )
    }
  })
  update(imageIds)
  return ok(res, { updated: imageIds.length })
}))

// ── DELETE /api/projects/:projectId/images/:imgId ────────────────────
router.delete('/:imgId', wrap((req, res) => {
  const { imgId, projectId } = req.params
  const image = db.prepare('SELECT * FROM images WHERE id = ? AND project_id = ?').get(imgId, projectId)
  if (!image) return fail(res, 'Image not found', 404)

  // Remove files
  const imgPath = path.join(imagesDir(projectId), image.filename)
  if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath)
  if (image.thumb_path && fs.existsSync(image.thumb_path)) fs.unlinkSync(image.thumb_path)

  db.prepare('DELETE FROM images WHERE id = ?').run(imgId)
  return ok(res, { message: 'Image deleted' })
}))

// ── DELETE /api/projects/:projectId/images/bulk/delete ───────────────
router.delete('/bulk/delete', wrap((req, res) => {
  const { projectId } = req.params
  const { imageIds } = req.body
  if (!Array.isArray(imageIds) || imageIds.length === 0) return fail(res, 'imageIds required')

  const del = db.transaction((ids) => {
    for (const id of ids) {
      const img = db.prepare('SELECT * FROM images WHERE id = ? AND project_id = ?').get(id, projectId)
      if (!img) continue
      const imgPath = path.join(imagesDir(projectId), img.filename)
      if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath)
      if (img.thumb_path && fs.existsSync(img.thumb_path)) fs.unlinkSync(img.thumb_path)
      db.prepare('DELETE FROM images WHERE id = ?').run(id)
    }
  })
  del(imageIds)
  return ok(res, { deleted: imageIds.length })
}))

// ── POST /api/projects/:projectId/images/split ───────────────────────
router.post('/split', wrap((req, res) => {
  const { projectId } = req.params
  const { train = 70, val = 20, test = 10 } = req.body

  const images = db.prepare('SELECT id FROM images WHERE project_id = ? ORDER BY RANDOM()').all(projectId)
  const total = images.length
  const trainEnd = Math.round(total * train / 100)
  const valEnd   = trainEnd + Math.round(total * val / 100)

  const updateSplit = db.prepare('UPDATE images SET split = ? WHERE id = ?')
  const doSplit = db.transaction((imgs) => {
    imgs.forEach((img, i) => {
      const split = i < trainEnd ? 'train' : i < valEnd ? 'val' : 'test'
      updateSplit.run(split, img.id)
    })
  })
  doSplit(images)

  return ok(res, {
    total,
    train: trainEnd,
    val:   valEnd - trainEnd,
    test:  total - valEnd,
  })
}))

// ── POST /api/projects/:projectId/images/video ──────────────────────
router.post('/video', upload.single('file'), wrap(async (req, res) => {
  const { projectId } = req.params
  const { mode = 'every_n_frames', value = 30, split = 'train', batchName } = req.body
  
  if (!req.file) return fail(res, 'No video file provided', 400)
  
  const videoPath = req.file.path
  const outputDir = imagesDir(projectId)
  const thumbDir = thumbsDir(projectId)
  fs.mkdirSync(thumbDir, { recursive: true })
  
  const workerPath = path.join(process.cwd(), '../python/workers/video_worker.py')
  const py = spawn('python3', [workerPath, videoPath, outputDir, mode, value])
  
  const io = req.app.get('io')
  const room = `project:${projectId}:upload`

  let extractedCount = 0

  py.stdout.on('data', async (data) => {
    try {
      const msg = JSON.parse(data.toString())
      if (msg.type === 'progress') {
        extractedCount++
        // Generate thumb for extracted frame
        const srcPath = path.join(outputDir, msg.filename)
        const thumbName = `thumb_${msg.filename}.jpg`
        const thumbPath = path.join(thumbDir, thumbName)
        await makeThumbnail(srcPath, thumbPath)
        
        // Add to DB
        const id = uuid()
        const meta = await sharp(srcPath).metadata()
        const hash = hashFile(srcPath)
        
        db.prepare(`
          INSERT INTO images (id, project_id, filename, original_name, width, height, file_size, split, thumb_path, hash, batch_name)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, projectId, msg.filename, `${req.file.originalname}_frame_${msg.frame_idx}`, 
               meta.width, meta.height, fs.statSync(srcPath).size, split, thumbPath, hash, batchName || null)
        
        io?.to(room).emit('upload:item', { id, filename: msg.filename, status: 'uploaded' })
      }
      io?.to(room).emit('upload:progress', msg)
    } catch (e) {}
  })

  py.on('close', (code) => {
    // Cleanup temporary video file
    if (fs.existsSync(videoPath)) fs.unlinkSync(videoPath)
    logActivity({ type: 'upload', description: `Extracted ${extractedCount} frames from ${req.file.originalname}`, projectId })
  })

  return ok(res, { message: 'Extraction started', filename: req.file.originalname })
}))

export default router

