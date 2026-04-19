import Database from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '../../data')

// Ensure data dir exists
fs.mkdirSync(DATA_DIR, { recursive: true })

const DB_PATH = path.join(DATA_DIR, 'visionforge.db')
const db = new Database(DB_PATH)

// Performance settings
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')
db.pragma('synchronous = NORMAL')
db.pragma('cache_size = -32000') // 32MB cache

export function initDb() {
  db.exec(`
    -- Projects
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'Object Detection',
      description TEXT DEFAULT '',
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    -- Image classes per project
    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#4f9eff',
      idx INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    -- Images
    CREATE TABLE IF NOT EXISTS images (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      width INTEGER DEFAULT 0,
      height INTEGER DEFAULT 0,
      file_size INTEGER DEFAULT 0,
      split TEXT NOT NULL DEFAULT 'train',
      status TEXT NOT NULL DEFAULT 'unannotated',
      tags TEXT DEFAULT '[]',
      hash TEXT,
      batch_name TEXT,
      thumb_path TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    -- Annotations
    CREATE TABLE IF NOT EXISTS annotations (
      id TEXT PRIMARY KEY,
      image_id TEXT NOT NULL REFERENCES images(id) ON DELETE CASCADE,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      class_id TEXT REFERENCES classes(id) ON DELETE SET NULL,
      type TEXT NOT NULL DEFAULT 'bbox',
      data TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    -- Dataset versions
    CREATE TABLE IF NOT EXISTS versions (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      version_num INTEGER NOT NULL DEFAULT 1,
      tag TEXT NOT NULL,
      config TEXT NOT NULL DEFAULT '{}',
      format TEXT NOT NULL DEFAULT 'yolov8',
      status TEXT NOT NULL DEFAULT 'pending',
      image_count INTEGER DEFAULT 0,
      augmented_count INTEGER DEFAULT 0,
      dir_path TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    -- Training runs
    CREATE TABLE IF NOT EXISTS training_runs (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      version_id TEXT REFERENCES versions(id),
      model TEXT NOT NULL DEFAULT 'yolov8m',
      config TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'pending',
      pid INTEGER,
      metrics TEXT DEFAULT '{}',
      log_path TEXT,
      weights_path TEXT,
      started_at INTEGER,
      finished_at INTEGER,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    -- Activity Log
    CREATE TABLE IF NOT EXISTS activity (
      id TEXT PRIMARY KEY,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      description TEXT NOT NULL,
      timestamp INTEGER NOT NULL DEFAULT (unixepoch())
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_images_project ON images(project_id);
    CREATE INDEX IF NOT EXISTS idx_images_split   ON images(split);
    CREATE INDEX IF NOT EXISTS idx_annotations_image   ON annotations(image_id);
    CREATE INDEX IF NOT EXISTS idx_annotations_project ON annotations(project_id);
    CREATE INDEX IF NOT EXISTS idx_classes_project ON classes(project_id);
    CREATE INDEX IF NOT EXISTS idx_versions_project ON versions(project_id);
    CREATE INDEX IF NOT EXISTS idx_runs_project ON training_runs(project_id);
    CREATE INDEX IF NOT EXISTS idx_activity_timestamp ON activity(timestamp);
    CREATE INDEX IF NOT EXISTS idx_images_hash ON images(hash);
  `)
  console.log('[DB] SQLite initialized at', DB_PATH)
  return db
}

export default db
