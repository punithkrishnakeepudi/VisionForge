import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '../../data')

export function projectDir(projectId)  { return path.join(DATA_DIR, 'projects', projectId) }
export function imagesDir(projectId)   { return path.join(projectDir(projectId), 'images') }
export function thumbsDir(projectId)   { return path.join(projectDir(projectId), 'thumbs') }
export function modelsDir(projectId)   { return path.join(projectDir(projectId), 'models') }
export function versionsDir(projectId) { return path.join(projectDir(projectId), 'versions') }
export function runsDir(projectId)     { return path.join(projectDir(projectId), 'runs') }

export function ensureProjectDirs(projectId) {
  for (const d of [
    imagesDir(projectId),
    thumbsDir(projectId),
    modelsDir(projectId),
    versionsDir(projectId),
    runsDir(projectId),
  ]) {
    fs.mkdirSync(d, { recursive: true })
  }
}

export function removeProjectDirs(projectId) {
  const dir = projectDir(projectId)
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

export function dataUrl(relPath) {
  // Convert a disk path to an API-servable URL
  return `/data/${relPath}`
}
