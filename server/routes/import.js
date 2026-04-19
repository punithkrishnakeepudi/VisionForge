import express from 'express'
import multer from 'multer'
import AdmZip from 'adm-zip'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { v4 as uuidv4 } from 'uuid'
import db from '../db/database.js'
import { ok, fail } from '../utils/response.js'
import { imagesDir, thumbsDir } from '../utils/fs.js'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const router = express.Router({ mergeParams: true })

const upload = multer({ 
  dest: 'data/temp_uploads/',
  limits: { fileSize: 500 * 1024 * 1024 } // 500MB
})

// ── Helpers ───────────────────────────────────────────────────────────
const getFilesRecursively = (dir, files = []) => {
  const list = fs.readdirSync(dir)
  for (const f of list) {
    const full = path.join(dir, f)
    if (fs.statSync(full).isDirectory()) getFilesRecursively(full, files)
    else files.push(full)
  }
  return files
}

const findByExtension = (dir, ext) => {
  const files = getFilesRecursively(dir)
  return files.find(f => f.toLowerCase().endsWith(ext))
}

const getOrCreateClass = (projectId, name) => {
  const existing = db.prepare('SELECT id FROM classes WHERE project_id = ? AND name = ?').get(projectId, name)
  if (existing) return existing.id
  const id = uuidv4()
  const color = `hsl(${Math.random() * 360}, 70%, 50%)`
  db.prepare('INSERT INTO classes (id, project_id, name, color) VALUES (?, ?, ?, ?)').run(id, projectId, name, color)
  return id
}

// ─── Format Handlers ──────────────────────────────────────────────────
async function handleCOCO(projectId, extractDir, imgDir, thbDir, jsonPath) {
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
  const catMap = new Map() // category_id -> classId
  for (const cat of data.categories || []) {
    catMap.set(cat.id, getOrCreateClass(projectId, cat.name))
  }

  const findImage = (filename) => {
    const all = getFilesRecursively(extractDir)
    return all.find(f => path.basename(f) === filename)
  }

  let count = 0
  for (const img of data.images || []) {
    const sourcePath = findImage(img.file_name)
    if (!sourcePath) continue

    const imgId = uuidv4()
    const ext = path.extname(img.file_name)
    const targetName = `${imgId}${ext}`
    const targetPath = path.join(imgDir, targetName)

    fs.copyFileSync(sourcePath, targetPath)
    await sharp(targetPath).resize(200, 200, { fit: 'cover' }).toFile(path.join(thbDir, targetName))

    const annotations = (data.annotations || []).filter(a => a.image_id === img.id)
    for (const ann of annotations) {
      const classId = catMap.get(ann.category_id)
      if (!classId) continue

      // COCO bbox: [x, y, w, h] in absolute pixels
      const [ax, ay, aw, ah] = ann.bbox
      db.prepare(`
        INSERT INTO annotations (id, image_id, project_id, class_id, type, data)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(uuidv4(), imgId, projectId, classId, 'bbox', JSON.stringify({
        x: ax / img.width, y: ay / img.height, w: aw / img.width, h: ah / img.height
      }))
    }

    db.prepare(`
      INSERT INTO images (id, project_id, filename, original_name, width, height, file_size, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(imgId, projectId, targetName, img.file_name, img.width, img.height, fs.statSync(targetPath).size, annotations.length > 0 ? 'annotated' : 'unannotated')
    count++
  }
  return count
}

async function handleYOLO(projectId, extractDir, imgDir, thbDir) {
  // Existing logic refactored
  let imagesPath = ''
  const walk = (dir) => {
    const files = fs.readdirSync(dir)
    if (files.includes('images')) { imagesPath = path.join(dir, 'images'); return }
    for (const f of files) {
      const full = path.join(dir, f)
      if (fs.statSync(full).isDirectory()) walk(full)
      if (imagesPath) break
    }
  }
  walk(extractDir)
  if (!imagesPath) imagesPath = extractDir

  const imageFiles = fs.readdirSync(imagesPath).filter(f => ['.jpg', '.jpeg', '.png'].includes(path.extname(f).toLowerCase()))
  
  // Try to find classes.txt
  let classes = []
  const cFile = findByExtension(extractDir, 'classes.txt')
  if (cFile) classes = fs.readFileSync(cFile, 'utf8').split('\n').filter(Boolean).map(c => c.trim())

  const classMap = new Map()
  classes.forEach((c, i) => classMap.set(i, getOrCreateClass(projectId, c)))

  let count = 0
  for (const f of imageFiles) {
    const imgId = uuidv4()
    const ext = path.extname(f)
    const targetName = `${imgId}${ext}`
    const sourcePath = path.join(imagesPath, f)
    const targetPath = path.join(imgDir, targetName)

    fs.copyFileSync(sourcePath, targetPath)
    const meta = await sharp(targetPath).metadata()
    await sharp(targetPath).resize(200, 200, { fit: 'cover' }).toFile(path.join(thbDir, targetName))

    const labelFile = sourcePath.replace('images', 'labels').replace(ext, '.txt')
    let status = 'unannotated'
    if (fs.existsSync(labelFile)) {
      const labels = fs.readFileSync(labelFile, 'utf8').split('\n').filter(Boolean)
      for (const line of labels) {
        const parts = line.split(' ').map(Number)
        if (parts.length < 5) continue
        const [clsIdx, x, y, w, h] = parts
        const classId = classMap.get(clsIdx)
        if (classId) {
          db.prepare(`INSERT INTO annotations (id, image_id, project_id, class_id, type, data) VALUES (?, ?, ?, ?, ?, ?)`).run(uuidv4(), imgId, projectId, classId, 'bbox', JSON.stringify({ x, y, w, h }))
          status = 'annotated'
        }
      }
    }

    db.prepare(`
      INSERT INTO images (id, project_id, filename, original_name, width, height, file_size, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(imgId, projectId, targetName, f, meta.width, meta.height, fs.statSync(targetPath).size, status)
    count++
  }
  return count
}

// ─── Route ────────────────────────────────────────────────────────────
router.post('/', upload.single('file'), async (req, res) => {
  const { projectId } = req.params
  if (!req.file) return fail(res, 'No ZIP file provided', 400)

  const imgDir = imagesDir(projectId)
  const thbDir = thumbsDir(projectId)
  fs.mkdirSync(imgDir, { recursive: true })
  fs.mkdirSync(thbDir, { recursive: true })

  const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '../../data')
  const tempExtractDir = path.join(DATA_DIR, 'temp_extract', uuidv4())
  fs.mkdirSync(tempExtractDir, { recursive: true })

  try {
    const zip = new AdmZip(req.file.path)
    zip.extractAllTo(tempExtractDir, true)

    let importedCount = 0
    const cocoJson = findByExtension(tempExtractDir, '.json')
    
    if (cocoJson) {
      console.log('[Import] Detected COCO format')
      importedCount = await handleCOCO(projectId, tempExtractDir, imgDir, thbDir, cocoJson)
    } else {
      console.log('[Import] Assuming YOLO format')
      importedCount = await handleYOLO(projectId, tempExtractDir, imgDir, thbDir)
    }

    fs.rmSync(tempExtractDir, { recursive: true, force: true })
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path)

    ok(res, { importedCount })
  } catch (err) {
    fs.rmSync(tempExtractDir, { recursive: true, force: true })
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path)
    console.error('[Import] Error:', err)
    fail(res, 'Import failed: ' + err.message, 500)
  }
})

export default router
