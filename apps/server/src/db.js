import Database from 'better-sqlite3';
import path from 'path';
import os from 'os';
import fs from 'fs-extra';

const BASE_DIR = path.join(os.homedir(), '.visionforge');
const DB_PATH = path.join(BASE_DIR, 'visionforge.db');

fs.ensureDirSync(BASE_DIR);

const db = new Database(DB_PATH);

// Initialize Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    type TEXT DEFAULT 'detection',
    createdAt TEXT,
    updatedAt TEXT,
    imageCount INTEGER DEFAULT 0,
    annotationCount INTEGER DEFAULT 0,
    classCount INTEGER DEFAULT 0,
    settings TEXT
  );

  CREATE TABLE IF NOT EXISTS classes (
    id TEXT PRIMARY KEY,
    projectId TEXT,
    name TEXT NOT NULL,
    color TEXT,
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS images (
    id TEXT PRIMARY KEY,
    projectId TEXT,
    name TEXT NOT NULL,
    size INTEGER,
    updatedAt TEXT,
    url TEXT,
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS annotations (
    id TEXT PRIMARY KEY,
    imageId TEXT,
    projectId TEXT,
    classId TEXT,
    x REAL,
    y REAL,
    width REAL,
    height REAL,
    type TEXT DEFAULT 'bbox',
    points TEXT,
    updatedAt TEXT,
    FOREIGN KEY (imageId) REFERENCES images(id) ON DELETE CASCADE,
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (classId) REFERENCES classes(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    projectId TEXT,
    type TEXT,
    status TEXT DEFAULT 'pending',
    progress INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    createdAt TEXT,
    updatedAt TEXT,
    error TEXT,
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS models (
    id TEXT PRIMARY KEY,
    projectId TEXT,
    jobId TEXT,
    name TEXT NOT NULL,
    version TEXT,
    path TEXT,
    metrics TEXT,
    createdAt TEXT,
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (jobId) REFERENCES jobs(id) ON DELETE SET NULL
  );
`);

export default db;

// Migration script from JSON to SQLite
export async function migrateFromJson(projectsDir) {
  if (!await fs.pathExists(projectsDir)) return;

  const projectIds = await fs.readdir(projectsDir);
  const insertProject = db.prepare(`
    INSERT OR IGNORE INTO projects (id, name, description, type, createdAt, updatedAt, imageCount, annotationCount, classCount, settings)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertClass = db.prepare(`
    INSERT OR IGNORE INTO classes (id, projectId, name, color)
    VALUES (?, ?, ?, ?)
  `);

  const insertImage = db.prepare(`
    INSERT OR IGNORE INTO images (id, projectId, name, size, updatedAt, url)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertAnnotation = db.prepare(`
    INSERT OR IGNORE INTO annotations (id, imageId, projectId, classId, x, y, width, height, type, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const id of projectIds) {
    const projectPath = path.join(projectsDir, id);
    const configPath = path.join(projectPath, 'config.json');
    const classesPath = path.join(projectPath, 'metadata', 'classes.json');
    const imagesPath = path.join(projectPath, 'images');
    const annPath = path.join(projectPath, 'annotations', 'vf');

    if (await fs.pathExists(configPath)) {
      const config = await fs.readJson(configPath);
      insertProject.run(
        config.id, 
        config.name, 
        config.description, 
        config.type, 
        config.createdAt, 
        config.updatedAt, 
        config.imageCount, 
        config.annotationCount, 
        config.classCount || 0,
        JSON.stringify(config.settings)
      );

      // Migrate Classes
      if (await fs.pathExists(classesPath)) {
        const classesData = await fs.readJson(classesPath);
        for (const cls of (classesData.classes || [])) {
          insertClass.run(cls.id, id, cls.name, cls.color);
        }
      }

      // Migrate Images and Annotations
      if (await fs.pathExists(imagesPath)) {
        const imageFiles = await fs.readdir(imagesPath);
        for (const file of imageFiles) {
          const stats = await fs.stat(path.join(imagesPath, file));
          const imageId = `${id}-${file}`; // Unique ID for image in DB
          insertImage.run(
            imageId,
            id,
            file,
            stats.size,
            stats.mtime.toISOString(),
            `/api/projects/${id}/images/raw/${file}`
          );

          // Migrate Annotations for this image
          const annFile = path.join(annPath, `${path.parse(file).name}.json`);
          if (await fs.pathExists(annFile)) {
            const annData = await fs.readJson(annFile);
            for (const ann of (annData.annotations || [])) {
              insertAnnotation.run(
                ann.id || `${imageId}-${Math.random().toString(36).substr(2, 9)}`,
                imageId,
                id,
                ann.classId,
                ann.x,
                ann.y,
                ann.width,
                ann.height,
                'bbox',
                annData.updatedAt || config.updatedAt
              );
            }
          }
        }
      }
    }
  }
}
