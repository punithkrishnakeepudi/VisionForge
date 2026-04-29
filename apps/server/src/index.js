import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';
import { v4 as uuidv4 } from 'uuid';
import { spawn } from 'child_process';
import multer from 'multer';
import { sanitizeId } from './utils.js';

import db, { migrateFromJson } from './db.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Base storage directory
const BASE_DIR = path.join(os.homedir(), '.visionforge');
const PROJECTS_DIR = path.join(BASE_DIR, 'projects');

// Run migration at startup
migrateFromJson(PROJECTS_DIR).then(() => {
  console.log('✅ SQLite migration complete');
}).catch(err => {
  console.error('❌ Migration failed', err);
});

// Ensure directories exist
fs.ensureDirSync(PROJECTS_DIR);

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const projectId = sanitizeId(req.params.id);
    const projectPath = path.join(PROJECTS_DIR, projectId, 'images');
    fs.ensureDirSync(projectPath);
    cb(null, projectPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG and WebP are allowed.'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Restricted CORS for security
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(bodyParser.json());

// Serve static images from projects directory
app.use('/api/projects/:id/images/raw', (req, res, next) => {
  const projectId = sanitizeId(req.params.id);
  const imagesPath = path.join(PROJECTS_DIR, projectId, 'images');
  express.static(imagesPath)(req, res, next);
});

// Helper function to run git commands safely using spawn
async function runGit(projectPath, args) {
  return new Promise((resolve, reject) => {
    const git = spawn('git', args, { cwd: projectPath });
    let stdout = '';
    let stderr = '';

    git.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    git.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    git.on('close', (code) => {
      if (code === 0) {
        resolve(stdout);
      } else {
        console.error(`Git command failed: git ${args.join(' ')}`, stderr);
        reject(new Error(stderr || `Git exited with code ${code}`));
      }
    });
  });
}

// --- API ROUTES ---

// 1. Project Management

// Create Project
app.post('/api/projects', async (req, res) => {
  try {
    const { name, description, type } = req.body;
    const projectId = uuidv4();
    const projectPath = path.join(PROJECTS_DIR, projectId);
    
    const now = new Date().toISOString();
    const projectConfig = {
      id: projectId,
      name,
      description,
      type: type || 'detection',
      createdAt: now,
      updatedAt: now,
      imageCount: 0,
      annotationCount: 0,
      classCount: 0,
      settings: JSON.stringify({
        imageSize: { width: 1280, height: 720 },
        quality: 'original'
      })
    };

    // DB Insert
    db.prepare(`
      INSERT INTO projects (id, name, description, type, createdAt, updatedAt, imageCount, annotationCount, classCount, settings)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      projectConfig.id,
      projectConfig.name,
      projectConfig.description,
      projectConfig.type,
      projectConfig.createdAt,
      projectConfig.updatedAt,
      projectConfig.imageCount,
      projectConfig.annotationCount,
      projectConfig.classCount,
      projectConfig.settings
    );

    await fs.ensureDir(path.join(projectPath, 'images'));
    
    // Legacy support: write config.json so git/exporters don't break yet
    await fs.writeJson(path.join(projectPath, 'config.json'), { ...projectConfig, settings: JSON.parse(projectConfig.settings) }, { spaces: 2 });

    // Initialize Git (optional)
    try {
      await new Promise((resolve, reject) => {
        const gitInit = spawn('git', ['init'], { cwd: projectPath });
        gitInit.on('close', (code) => code === 0 ? resolve() : reject(new Error('git init failed')));
      });
      await runGit(projectPath, ['config', 'user.email', 'visionforge@local.host']);
      await runGit(projectPath, ['config', 'user.name', 'Vision Forge']);
      await runGit(projectPath, ['add', '.']);
      await runGit(projectPath, ['commit', '-m', 'Initial project structure']);
    } catch (gitError) {
      console.warn('Failed to initialize git repository, but project was created.', gitError);
    }

    res.status(201).json({ ...projectConfig, settings: JSON.parse(projectConfig.settings) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Image Management
import crypto from 'crypto';

function getImageHash(filePath) {
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

// Upload Images
app.post('/api/projects/:id/images', upload.array('images'), async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const projectPath = path.join(PROJECTS_DIR, projectId);
    const now = new Date().toISOString();

    const insertImage = db.prepare(`
      INSERT INTO images (id, projectId, name, size, updatedAt, url)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const file of req.files) {
      const imageId = uuidv4();
      insertImage.run(
        imageId,
        projectId,
        file.filename,
        file.size,
        now,
        `/api/projects/${projectId}/images/raw/${file.filename}`
      );
    }

    // Update project image count and updatedAt
    db.prepare(`
      UPDATE projects 
      SET imageCount = imageCount + ?, updatedAt = ? 
      WHERE id = ?
    `).run(req.files.length, now, projectId);

    // Git Commit (optional, images are on disk)
    try {
      await runGit(projectPath, ['add', 'images/']);
      await runGit(projectPath, ['commit', '-m', `Upload ${req.files.length} images`]);
    } catch (gitError) {
      console.warn('Git commit failed', gitError);
    }

    res.json({ 
      success: true, 
      files: req.files.map(f => ({ name: f.filename, size: f.size })) 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// List Images
app.get('/api/projects/:id/images', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const images = db.prepare('SELECT * FROM images WHERE projectId = ? ORDER BY updatedAt DESC').all(projectId);
    res.json(images);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete Image
app.delete('/api/projects/:id/images/:imageName', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const imageName = path.basename(req.params.imageName);
    const projectPath = path.join(PROJECTS_DIR, projectId);
    const imagePath = path.join(projectPath, 'images', imageName);

    // Get image ID and check if it has annotations
    const image = db.prepare('SELECT id FROM images WHERE projectId = ? AND name = ?').get(projectId, imageName);
    
    if (image) {
      // Delete from DB (cascades to annotations in our schema if configured, but let's be explicit if needed)
      db.prepare('DELETE FROM images WHERE id = ?').run(image.id);
      
      // Update project counts
      db.prepare(`
        UPDATE projects 
        SET imageCount = MAX(0, imageCount - 1),
            updatedAt = ?
        WHERE id = ?
      `).run(new Date().toISOString(), projectId);

      // Physical delete
      if (await fs.pathExists(imagePath)) {
        await fs.remove(imagePath);
      }

      // Git Commit
      try {
        await runGit(projectPath, ['add', '.']);
        await runGit(projectPath, ['commit', '-m', `Delete image ${imageName}`]);
      } catch (gitError) {
        console.warn('Git commit failed', gitError);
      }

      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Image not found in database' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Class Management

// List Classes
app.get('/api/projects/:id/classes', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const classes = db.prepare('SELECT * FROM classes WHERE projectId = ?').all(projectId);
    res.json(classes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create Class
app.post('/api/projects/:id/classes', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const { name, color } = req.body;
    const newClass = {
      id: uuidv4(),
      projectId,
      name,
      color: color || `#${Math.floor(Math.random()*16777215).toString(16)}`,
    };

    db.prepare('INSERT INTO classes (id, projectId, name, color) VALUES (?, ?, ?, ?)').run(
      newClass.id, newClass.projectId, newClass.name, newClass.color
    );

    // Update project classCount
    db.prepare('UPDATE projects SET classCount = (SELECT COUNT(*) FROM classes WHERE projectId = ?) WHERE id = ?').run(projectId, projectId);

    // Git Commit
    const projectPath = path.join(PROJECTS_DIR, projectId);
    try {
      // Still update config.json for legacy/exporter
      const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
      await fs.writeJson(path.join(projectPath, 'config.json'), { ...project, settings: JSON.parse(project.settings) }, { spaces: 2 });
      
      const classes = db.prepare('SELECT * FROM classes WHERE projectId = ?').all(projectId);
      await fs.ensureDir(path.join(projectPath, 'metadata'));
      await fs.writeJson(path.join(projectPath, 'metadata', 'classes.json'), { classes }, { spaces: 2 });

      await runGit(projectPath, ['add', 'metadata/classes.json', 'config.json']);
      await runGit(projectPath, ['commit', '-m', `Add class: ${name}`]);
    } catch (gitError) {
      console.warn('Git commit failed', gitError);
    }

    res.status(201).json(newClass);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update Class
app.put('/api/projects/:id/classes/:classId', async (req, res) => {
  try {
    const { classId } = req.params;
    const { name, color } = req.body;
    
    db.prepare('UPDATE classes SET name = ?, color = ? WHERE id = ?').run(name, color, classId);

    const updatedClass = db.prepare('SELECT * FROM classes WHERE id = ?').get(classId);
    
    // Git Commit
    const projectId = sanitizeId(req.params.id);
    const projectPath = path.join(PROJECTS_DIR, projectId);
    try {
      const classes = db.prepare('SELECT * FROM classes WHERE projectId = ?').all(projectId);
      await fs.writeJson(path.join(projectPath, 'metadata', 'classes.json'), { classes }, { spaces: 2 });
      await runGit(projectPath, ['add', 'metadata/classes.json']);
      await runGit(projectPath, ['commit', '-m', `Update class: ${name}`]);
    } catch (gitError) {
      console.warn('Git commit failed', gitError);
    }

    res.json(updatedClass);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete Class
app.delete('/api/projects/:id/classes/:classId', async (req, res) => {
  try {
    const { classId } = req.params;
    const projectId = sanitizeId(req.params.id);
    
    db.prepare('DELETE FROM classes WHERE id = ?').run(classId);
    
    // Update project classCount
    db.prepare('UPDATE projects SET classCount = (SELECT COUNT(*) FROM classes WHERE projectId = ?) WHERE id = ?').run(projectId, projectId);

    // Git Commit
    const projectPath = path.join(PROJECTS_DIR, projectId);
    try {
      const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
      await fs.writeJson(path.join(projectPath, 'config.json'), { ...project, settings: JSON.parse(project.settings) }, { spaces: 2 });
      
      const classes = db.prepare('SELECT * FROM classes WHERE projectId = ?').all(projectId);
      await fs.writeJson(path.join(projectPath, 'metadata', 'classes.json'), { classes }, { spaces: 2 });

      await runGit(projectPath, ['add', '.']);
      await runGit(projectPath, ['commit', '-m', `Delete class: ${classId}`]);
    } catch (gitError) {
      console.warn('Git commit failed', gitError);
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Annotation Management

// Save Annotation
app.post('/api/projects/:id/annotations', async (req, res) => {
  try {
    const { imageFile, annotations } = req.body;
    const projectId = sanitizeId(req.params.id);
    const now = new Date().toISOString();

    // Get image ID
    const image = db.prepare('SELECT id FROM images WHERE projectId = ? AND name = ?').get(projectId, imageFile);
    if (!image) return res.status(404).json({ error: 'Image not found' });

    // Transactional save: delete old, insert new
    const deleteOld = db.prepare('DELETE FROM annotations WHERE imageId = ?');
    const insertNew = db.prepare(`
      INSERT INTO annotations (id, imageId, projectId, classId, x, y, width, height, type, points, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const performSave = db.transaction((anns) => {
      deleteOld.run(image.id);
      for (const ann of anns) {
        insertNew.run(
          uuidv4(),
          image.id,
          projectId,
          ann.classId,
          ann.x,
          ann.y,
          ann.width,
          ann.height,
          ann.type || 'bbox',
          ann.points ? JSON.stringify(ann.points) : null,
          now
        );
      }
      
      // Update annotation count for project
      db.prepare(`
        UPDATE projects 
        SET annotationCount = (
          SELECT COUNT(DISTINCT imageId) FROM annotations WHERE projectId = ?
        ),
        updatedAt = ?
        WHERE id = ?
      `).run(projectId, now, projectId);
    });

    performSave(annotations);

    // Git Commit (optional legacy)
    const projectPath = path.join(PROJECTS_DIR, projectId);
    try {
      const safeImageName = path.basename(imageFile);
      const annotationFile = path.join(projectPath, 'annotations', 'vf', `${path.parse(safeImageName).name}.json`);
      await fs.ensureDir(path.join(projectPath, 'annotations', 'vf'));
      await fs.writeJson(annotationFile, { imageFile: safeImageName, annotations, updatedAt: now }, { spaces: 2 });
      
      await runGit(projectPath, ['add', '.']);
      await runGit(projectPath, ['commit', '-m', `Update annotations for ${safeImageName}`]);
    } catch (gitError) {
      console.warn('Git commit failed', gitError);
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Revert to Previous Version
app.post('/api/projects/:id/revert', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const projectPath = path.join(PROJECTS_DIR, projectId);
    try {
      await runGit(projectPath, ['reset', '--hard', 'HEAD~1']);
      // After git revert, we might need to sync DB back if we were strict. 
      // But for now, this is a legacy feature.
      res.json({ success: true, message: 'Reverted to previous version (Git only)' });
    } catch (gitError) {
      res.status(400).json({ error: 'No previous version found or revert failed' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// List Projects
app.get('/api/projects', async (req, res) => {
  try {
    const projects = db.prepare('SELECT * FROM projects ORDER BY updatedAt DESC').all();
    res.json(projects.map(p => ({
      ...p,
      settings: p.settings ? JSON.parse(p.settings) : {},
      completionProgress: p.imageCount > 0 ? Math.round((p.annotationCount / p.imageCount) * 100) : 0
    })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Project Details
app.get('/api/projects/:id', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    
    if (project) {
      res.json({
        ...project,
        settings: project.settings ? JSON.parse(project.settings) : {},
        completionProgress: project.imageCount > 0 ? Math.round((project.annotationCount / project.imageCount) * 100) : 0
      });
    } else {
      res.status(404).json({ error: 'Project not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update Project
app.put('/api/projects/:id', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const { name, description } = req.body;
    const now = new Date().toISOString();

    db.prepare('UPDATE projects SET name = ?, description = ?, updatedAt = ? WHERE id = ?').run(
      name, description, now, projectId
    );

    const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    
    // Legacy support
    const projectPath = path.join(PROJECTS_DIR, projectId);
    try {
      await fs.writeJson(path.join(projectPath, 'config.json'), { ...updated, settings: JSON.parse(updated.settings) }, { spaces: 2 });
      await runGit(projectPath, ['add', 'config.json']);
      await runGit(projectPath, ['commit', '-m', 'Update project configuration']);
    } catch (gitError) {
      console.warn('Git commit failed', gitError);
    }

    res.json({ ...updated, settings: JSON.parse(updated.settings) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete Project
app.delete('/api/projects/:id', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const projectPath = path.join(PROJECTS_DIR, projectId);

    db.prepare('DELETE FROM projects WHERE id = ?').run(projectId);

    if (await fs.pathExists(projectPath)) {
      await fs.remove(projectPath);
    }
    res.json({ success: true, message: 'Project deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

import archiver from 'archiver';

// Helper for dataset splitting
function splitDataset(files, trainRatio = 0.8) {
  const shuffled = [...files].sort(() => 0.5 - Math.random());
  const splitIndex = Math.floor(shuffled.length * trainRatio);
  return {
    train: shuffled.slice(0, splitIndex),
    val: shuffled.slice(splitIndex)
  };
}

// 5. Export Management

// Export YOLO
app.post('/api/projects/:id/export/yolo', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const { trainRatio = 0.8 } = req.body;
    
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    const classes = db.prepare('SELECT * FROM classes WHERE projectId = ?').all(projectId);
    const images = db.prepare('SELECT * FROM images WHERE projectId = ?').all(projectId);

    // Create temp export directory
    const exportId = uuidv4();
    const exportTempPath = path.join(os.tmpdir(), `vf-export-${exportId}`);
    await fs.ensureDir(exportTempPath);

    const datasetPath = path.join(exportTempPath, project.name.replace(/\s+/g, '_'));
    
    const splits = splitDataset(images, trainRatio);
    const classMap = {};
    classes.forEach((c, index) => { classMap[c.id] = index; });

    for (const splitName of ['train', 'val']) {
      await fs.ensureDir(path.join(datasetPath, 'images', splitName));
      await fs.ensureDir(path.join(datasetPath, 'labels', splitName));

      for (const img of splits[splitName]) {
        // Copy image
        const srcPath = path.join(PROJECTS_DIR, projectId, 'images', img.name);
        await fs.copy(srcPath, path.join(datasetPath, 'images', splitName, img.name));

        // Get annotations
        const annotations = db.prepare('SELECT * FROM annotations WHERE imageId = ?').all(img.id);
        const yoloContent = annotations.map(ann => {
          const classIdx = classMap[ann.classId];
          if (classIdx === undefined) return '';
          const x_center = ann.x + ann.width / 2;
          const y_center = ann.y + ann.height / 2;
          return `${classIdx} ${x_center.toFixed(6)} ${y_center.toFixed(6)} ${ann.width.toFixed(6)} ${ann.height.toFixed(6)}`;
        }).filter(l => l !== '').join('\n');

        await fs.writeFile(
          path.join(datasetPath, 'labels', splitName, `${path.parse(img.name).name}.txt`),
          yoloContent
        );
      }
    }

    // Generate data.yaml
    const yamlContent = `
train: ./images/train
val: ./images/val

nc: ${classes.length}
names: [${classes.map(c => `'${c.name}'`).join(', ')}]
    `.trim();
    await fs.writeFile(path.join(datasetPath, 'data.yaml'), yamlContent);

    // Create ZIP
    const zipFileName = `${project.name.replace(/\s+/g, '_')}_YOLO.zip`;
    res.attachment(zipFileName);
    const archive = archiver('zip', { zlib: { level: 9 } });
    archive.pipe(res);
    archive.directory(datasetPath, false);
    archive.on('end', () => { fs.remove(exportTempPath).catch(console.error); });
    await archive.finalize();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

import sharp from 'sharp';

// Export COCO
app.post('/api/projects/:id/export/coco', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const { trainRatio = 0.8 } = req.body;
    
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    const classes = db.prepare('SELECT * FROM classes WHERE projectId = ?').all(projectId);
    const images = db.prepare('SELECT * FROM images WHERE projectId = ?').all(projectId);

    const exportId = uuidv4();
    const exportTempPath = path.join(os.tmpdir(), `vf-coco-${exportId}`);
    await fs.ensureDir(exportTempPath);

    const datasetPath = path.join(exportTempPath, project.name.replace(/\s+/g, '_'));
    const splits = splitDataset(images, trainRatio);

    const categories = classes.map((c, index) => ({
      id: index + 1,
      name: c.name,
      supercategory: "none"
    }));

    for (const splitName of ['train', 'val']) {
      await fs.ensureDir(path.join(datasetPath, splitName));
      
      const cocoData = {
        images: [],
        annotations: [],
        categories: categories
      };

      let annId = 1;
      for (const [imgIdx, img] of splits[splitName].entries()) {
        const srcPath = path.join(PROJECTS_DIR, projectId, 'images', img.name);
        const metadata = await sharp(srcPath).metadata();
        const width = metadata.width || 1280;
        const height = metadata.height || 720;

        await fs.copy(srcPath, path.join(datasetPath, splitName, img.name));

        cocoData.images.push({
          id: imgIdx + 1,
          file_name: img.name,
          width: width,
          height: height
        });

        const annotations = db.prepare('SELECT * FROM annotations WHERE imageId = ?').all(img.id);
        for (const ann of annotations) {
          const catIdx = classes.findIndex(c => c.id === ann.classId);
          if (catIdx === -1) continue;

          const x = ann.x * width;
          const y = ann.y * height;
          const w = ann.width * width;
          const h = ann.height * height;

          let segmentation = [];
          if (ann.type === 'polygon' && ann.points) {
            const pts = JSON.parse(ann.points);
            segmentation = [pts.flat().map((p, i) => i % 2 === 0 ? p * width : p * height)];
          } else {
            segmentation = [[x, y, x + w, y, x + w, y + h, x, y + h]];
          }

          cocoData.annotations.push({
            id: annId++,
            image_id: imgIdx + 1,
            category_id: catIdx + 1,
            bbox: [x, y, w, h],
            area: w * h,
            segmentation: segmentation,
            iscrowd: 0
          });
        }
      }

      await fs.writeJson(path.join(datasetPath, `instances_${splitName}.json`), cocoData, { spaces: 2 });
    }

    res.attachment(`${project.name.replace(/\s+/g, '_')}_COCO.zip`);
    const archive = archiver('zip', { zlib: { level: 9 } });
    archive.pipe(res);
    archive.directory(datasetPath, false);
    archive.on('end', () => { fs.remove(exportTempPath).catch(console.error); });
    await archive.finalize();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export Pascal VOC
app.post('/api/projects/:id/export/voc', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const { trainRatio = 0.8 } = req.body;
    
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    const classes = db.prepare('SELECT * FROM classes WHERE projectId = ?').all(projectId);
    const images = db.prepare('SELECT * FROM images WHERE projectId = ?').all(projectId);

    const exportId = uuidv4();
    const exportTempPath = path.join(os.tmpdir(), `vf-voc-${exportId}`);
    await fs.ensureDir(exportTempPath);

    const datasetPath = path.join(exportTempPath, project.name.replace(/\s+/g, '_'));
    const splits = splitDataset(images, trainRatio);

    for (const splitName of ['train', 'val']) {
      const splitPath = path.join(datasetPath, splitName);
      await fs.ensureDir(path.join(splitPath, 'Annotations'));
      await fs.ensureDir(path.join(splitPath, 'JPEGImages'));

      for (const img of splits[splitName]) {
        const srcPath = path.join(PROJECTS_DIR, projectId, 'images', img.name);
        const metadata = await sharp(srcPath).metadata();
        const width = metadata.width || 1280;
        const height = metadata.height || 720;

        await fs.copy(srcPath, path.join(splitPath, 'JPEGImages', img.name));

        const annotations = db.prepare('SELECT * FROM annotations WHERE imageId = ?').all(img.id);
        
        let objectsXml = annotations.map(ann => {
          const cls = classes.find(c => c.id === ann.classId);
          if (!cls) return '';
          
          const xmin = Math.round(ann.x * width);
          const ymin = Math.round(ann.y * height);
          const xmax = Math.round((ann.x + ann.width) * width);
          const ymax = Math.round((ann.y + ann.height) * height);

          return `
  <object>
    <name>${cls.name}</name>
    <pose>Unspecified</pose>
    <truncated>0</truncated>
    <difficult>0</difficult>
    <bndbox>
      <xmin>${xmin}</xmin>
      <ymin>${ymin}</ymin>
      <xmax>${xmax}</xmax>
      <ymax>${ymax}</ymax>
    </bndbox>
  </object>`;
        }).join('');

        const vocXml = `
<annotation>
  <folder>${splitName}</folder>
  <filename>${img.name}</filename>
  <path>${img.name}</path>
  <source>
    <database>VisionForge</database>
  </source>
  <size>
    <width>${width}</width>
    <height>${height}</height>
    <depth>3</depth>
  </size>
  <segmented>0</segmented>${objectsXml}
</annotation>`.trim();

        await fs.writeFile(
          path.join(splitPath, 'Annotations', `${path.parse(img.name).name}.xml`),
          vocXml
        );
      }
    }

    res.attachment(`${project.name.replace(/\s+/g, '_')}_VOC.zip`);
    const archive = archiver('zip', { zlib: { level: 9 } });
    archive.pipe(res);
    archive.directory(datasetPath, false);
    archive.on('end', () => { fs.remove(exportTempPath).catch(console.error); });
    await archive.finalize();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. AI / SAM Proxy
import FormData from 'form-data';
import fetch from 'node-fetch'; // Standard fetch or node-fetch

const SAM_SERVICE_URL = process.env.SAM_SERVICE_URL || 'http://localhost:8000';

app.post('/api/ai/sam/point', upload.single('image'), async (req, res) => {
  try {
    const { x, y, label } = req.body;
    
    const formData = new FormData();
    formData.append('image', req.file.buffer || fs.readFileSync(req.file.path), req.file.filename || 'image.jpg');
    formData.append('x', x);
    formData.append('y', y);
    formData.append('label', label || 1);

    const response = await fetch(`${SAM_SERVICE_URL}/predict/point`, {
      method: 'POST',
      body: formData,
      headers: formData.getHeaders()
    });

    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/ai/sam/box', upload.single('image'), async (req, res) => {
  try {
    const { x1, y1, x2, y2 } = req.body;
    
    const formData = new FormData();
    formData.append('image', req.file.buffer || fs.readFileSync(req.file.path), req.file.filename || 'image.jpg');
    formData.append('x1', x1);
    formData.append('y1', y1);
    formData.append('x2', x2);
    formData.append('y2', y2);

    const response = await fetch(`${SAM_SERVICE_URL}/predict/box`, {
      method: 'POST',
      body: formData,
      headers: formData.getHeaders()
    });

    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 7. Batch AI Processing

app.post('/api/projects/:id/ai/batch-sam', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const { classId } = req.body;
    
    if (!classId) return res.status(400).json({ error: 'classId is required' });

    // Get unannotated images
    const unannotatedImages = db.prepare(`
      SELECT * FROM images 
      WHERE projectId = ? AND id NOT IN (SELECT DISTINCT imageId FROM annotations WHERE projectId = ?)
    `).all(projectId, projectId);

    if (unannotatedImages.length === 0) {
      return res.json({ message: 'No unannotated images found' });
    }

    const jobId = uuidv4();
    const now = new Date().toISOString();
    
    db.prepare(`
      INSERT INTO jobs (id, projectId, type, status, total, createdAt, updatedAt)
      VALUES (?, ?, 'batch-sam', 'processing', ?, ?, ?)
    `).run(jobId, projectId, unannotatedImages.length, now, now);

    // Run background task
    (async () => {
      let progress = 0;
      for (const img of unannotatedImages) {
        try {
          const imgPath = path.join(PROJECTS_DIR, projectId, 'images', img.name);
          const buffer = await fs.readFile(imgPath);
          
          const formData = new FormData();
          formData.append('image', buffer, img.name);
          formData.append('x', 0.5); // Center heuristic
          formData.append('y', 0.5);
          formData.append('label', 1);

          const samRes = await fetch(`${SAM_SERVICE_URL}/predict/point`, {
            method: 'POST',
            body: formData,
            headers: formData.getHeaders()
          });

          if (samRes.ok) {
            const data = await samRes.json();
            if (data.polygon && data.polygon.length > 0) {
              const xs = data.polygon.map(p => p[0]);
              const ys = data.polygon.map(p => p[1]);
              const minX = Math.min(...xs);
              const minY = Math.min(...ys);
              const maxX = Math.max(...xs);
              const maxY = Math.max(...ys);

              db.prepare(`
                INSERT INTO annotations (id, imageId, projectId, classId, x, y, width, height, type, points, updatedAt)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'polygon', ?, ?)
              `).run(uuidv4(), img.id, projectId, classId, minX, minY, maxX-minX, maxY-minY, JSON.stringify(data.polygon), new Date().toISOString());
            }
          }
        } catch (err) {
          console.error(`Batch SAM failed for image ${img.id}:`, err);
        }

        progress++;
        db.prepare('UPDATE jobs SET progress = ?, updatedAt = ? WHERE id = ?').run(progress, new Date().toISOString(), jobId);
      }
      db.prepare('UPDATE jobs SET status = ?, updatedAt = ? WHERE id = ?').run('completed', new Date().toISOString(), jobId);
      
      // Final count sync
      db.prepare(`
        UPDATE projects 
        SET annotationCount = (SELECT COUNT(DISTINCT imageId) FROM annotations WHERE projectId = ?),
            updatedAt = ?
        WHERE id = ?
      `).run(projectId, new Date().toISOString(), projectId);

    })().catch(err => {
      db.prepare('UPDATE jobs SET status = "error", error = ?, updatedAt = ? WHERE id = ?').run(err.message, new Date().toISOString(), jobId);
    });

    res.json({ jobId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/projects/:id/jobs', (req, res) => {
  const projectId = sanitizeId(req.params.id);
  const jobs = db.prepare('SELECT * FROM jobs WHERE projectId = ? ORDER BY createdAt DESC LIMIT 10').all(projectId);
  res.json(jobs);
});

const TRAIN_SERVICE_URL = process.env.TRAIN_SERVICE_URL || 'http://localhost:8001';

app.post('/api/projects/:id/train', async (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    const { modelVariant, epochs, imgsz, batch } = req.body;

    const response = await fetch(`${TRAIN_SERVICE_URL}/train`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, modelVariant, epochs, imgsz, batch })
    });

    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/projects/:id/jobs/stream', (req, res) => {
  const projectId = sanitizeId(req.params.id);
  
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendUpdate = () => {
    const jobs = db.prepare('SELECT * FROM jobs WHERE projectId = ? ORDER BY createdAt DESC LIMIT 5').all(projectId);
    res.write(`data: ${JSON.stringify(jobs)}\n\n`);
  };

  sendUpdate();
  const interval = setInterval(sendUpdate, 2000);

  req.on('close', () => {
    clearInterval(interval);
    res.end();
  });
});

app.get('/api/projects/:id/models', (req, res) => {
  const projectId = sanitizeId(req.params.id);
  const models = db.prepare('SELECT * FROM models WHERE projectId = ? ORDER BY createdAt DESC').all(projectId);
  res.json(models.map(m => ({
    ...m,
    metrics: m.metrics ? JSON.parse(m.metrics) : {}
  })));
});

// 8. Dataset Statistics
app.get('/api/projects/:id/stats', (req, res) => {
  try {
    const projectId = sanitizeId(req.params.id);
    
    // Class distribution
    const classStats = db.prepare(`
      SELECT c.id, c.name, c.color, COUNT(a.id) as count
      FROM classes c
      LEFT JOIN annotations a ON c.id = a.classId
      WHERE c.projectId = ?
      GROUP BY c.id
    `).all(projectId);

    // Image stats
    const totalImages = db.prepare('SELECT COUNT(*) as count FROM images WHERE projectId = ?').get(projectId).count;
    const annotatedImages = db.prepare('SELECT COUNT(DISTINCT imageId) as count FROM annotations WHERE projectId = ?').get(projectId).count;
    const totalAnnotations = db.prepare('SELECT COUNT(*) as count FROM annotations WHERE projectId = ?').get(projectId).count;

    res.json({
      classDistribution: classStats,
      images: {
        total: totalImages,
        annotated: annotatedImages,
        unannotated: totalImages - annotatedImages
      },
      annotations: {
        total: totalAnnotations,
        avgPerImage: annotatedImages > 0 ? (totalAnnotations / annotatedImages).toFixed(2) : 0
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Vision Forge Backend running on http://localhost:${PORT}`);
});
