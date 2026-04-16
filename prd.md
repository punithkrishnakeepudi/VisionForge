# 📐 VisionForge — Full-Stack Product Requirements Document
> Software Architect Edition | Open Source | Local-First | GPU-Aware

---

## 1. EXECUTIVE SUMMARY

**VisionForge** is a fully open-source, locally-hosted computer vision data platform designed to replace Roboflow for individual developers, researchers, and small teams. It runs entirely on the user's machine — no cloud account, no API key, no internet dependency. Launched with a single Node.js command, it provides a browser-based UI for annotation, dataset management, augmentation, YOLO model training (local GPU or Docker), real-time inference, and model export.

**Core Design Principles:**
1. **Zero-Auth Local First** — no tokens, no keys, no sign-up
2. **GPU-Aware Multi-Process** — never block the UI; training/augmentation run in isolated Python worker processes
3. **Single-Command Launch** — `node start.js` boots the full stack
4. **Docker-Native** — full `docker-compose` support with GPU profile
5. **Open Standard Formats** — all data in YOLO, COCO, VOC — no proprietary lock-in

---

## 2. SYSTEM ARCHITECTURE OVERVIEW

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser Client                           │
│               React 18 + Vite + TailwindCSS                     │
│         (Port 7070 — served by Express static or Vite dev)      │
└───────────────────────┬─────────────────────────────────────────┘
                        │ HTTP REST + WebSocket
┌───────────────────────▼─────────────────────────────────────────┐
│                     Node.js API Gateway                         │
│              Express.js + Socket.IO  (Port 7071)                │
│  ┌────────────┐ ┌─────────────┐ ┌──────────────┐ ┌──────────┐  │
│  │  Projects  │ │  Datasets   │ │  Annotations │ │  Models  │  │
│  │   Router   │ │   Router    │ │    Router    │ │  Router  │  │
│  └────────────┘ └─────────────┘ └──────────────┘ └──────────┘  │
│                        │                                        │
│              ┌──────────▼──────────┐                            │
│              │   Python Bridge     │  (child_process / ZMQ)    │
│              └──────────┬──────────┘                            │
└─────────────────────────┼───────────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────────┐
│               Python Multiprocessing Layer                       │
│                                                                 │
│  ┌─────────────────┐  ┌─────────────────┐  ┌────────────────┐  │
│  │  Training Worker│  │  Augmentation   │  │ Inference      │  │
│  │  (ultralytics)  │  │  Worker Pool    │  │ Worker         │  │
│  │  CUDA / CPU     │  │  (albumentations│  │ (ONNX/PyTorch) │  │
│  │  Process #1     │  │  ) N processes  │  │ Process #3     │  │
│  └────────┬────────┘  └────────┬────────┘  └───────┬────────┘  │
│           │ stdout/stderr      │ pipe               │ pipe      │
│           └──────────── IPC Bus (ZMQ / Queue) ──────┘           │
└─────────────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────────┐
│                     Data Layer                                  │
│  ┌───────────────┐   ┌────────────────────────────────────────┐ │
│  │  SQLite (dev) │   │     File System Store                  │ │
│  │  PostgreSQL   │   │  /data/projects/<id>/images/           │ │
│  │  (docker prod)│   │  /data/projects/<id>/annotations/      │ │
│  └───────────────┘   │  /data/projects/<id>/models/           │ │
│                      │  /data/projects/<id>/versions/         │ │
│                      └────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. TECH STACK

### 3.1 Frontend

| Technology | Version | Role |
|---|---|---|
| **React** | 18.x | Component UI framework |
| **Vite** | 5.x | Dev server + production bundler |
| **TailwindCSS** | 3.x | Utility-first styling |
| **Konva.js** | 9.x | Canvas-based annotation rendering |
| **React-Konva** | latest | React wrapper for Konva |
| **Zustand** | 4.x | Lightweight global state management |
| **React Router** | 6.x | Client-side routing |
| **Socket.IO Client** | 4.x | Real-time WebSocket connection |
| **Recharts** | 2.x | Training metric charts (mAP, loss) |
| **React Dropzone** | latest | Drag-and-drop file upload |
| **React Query** | 5.x | API data fetching + caching |
| **Framer Motion** | 11.x | Animations (glassmorphism transitions) |

**Why Konva?** — Konva is a 2D canvas library that supports complex hit detection, layer management, and pixel-perfect rendering essential for annotation tools. It handles thousands of shapes without performance degradation.

### 3.2 Backend — Node.js API Gateway

| Technology | Version | Role |
|---|---|---|
| **Node.js** | 20 LTS | Runtime |
| **Express.js** | 4.x | REST API framework |
| **Socket.IO** | 4.x | WebSocket for real-time log streaming |
| **Multer** | latest | Multipart file upload handling |
| **Sharp** | latest | Server-side image processing (resize, orient, thumbnail) |
| **BetterSQLite3** | 9.x | SQLite driver (synchronous, high perf) |
| **Sequelize** | 6.x | ORM (supports SQLite + PostgreSQL) |
| **Archiver** | latest | ZIP export of datasets |
| **ZMQ** (optional) | 5.x | High-perf IPC to Python processes |
| **child_process** | built-in | Spawn Python workers |
| **dotenv** | latest | Environment configuration |
| **cors** | latest | CORS headers |
| **helmet** | latest | Security headers |

### 3.3 Python Multiprocessing Layer

| Technology | Version | Role |
|---|---|---|
| **Python** | 3.10+ | Runtime |
| **Ultralytics** | 8.x | YOLOv8 / YOLOv11 training + inference |
| **PyTorch** | 2.x (CUDA) | Deep learning backend |
| **Albumentations** | latest | High-performance augmentation pipeline |
| **MobileSAM / FastSAM** | latest | Lightweight AI-assisted annotation |
| **OpenCV (cv2)** | 4.x | Image I/O, frame extraction from video |
| **Pillow** | 10.x | Image format conversion |
| **multiprocessing** | built-in | Parallel worker pool |
| **onnxruntime-gpu** | latest | GPU-accelerated ONNX inference |
| **FastAPI** | 0.x | Internal Python HTTP bridge (optional) |
| **uvicorn** | latest | ASGI server for FastAPI |

### 3.4 Database

| Database | Use Case |
|---|---|
| **SQLite** (default dev) | Zero-config, file-based, perfect for single user |
| **PostgreSQL** (Docker prod) | Multi-container, scalable, used in Docker Compose |

**Schema Overview:**
```sql
projects        (id, name, type, created_at, updated_at)
images          (id, project_id, filename, path, split, width, height, status, tags)
annotations     (id, image_id, class_id, tool_type, coordinates, created_at)
classes         (id, project_id, name, color)
dataset_versions(id, project_id, name, config_json, created_at)
training_runs   (id, project_id, version_id, config_json, status, metrics_json, created_at)
models          (id, project_id, run_id, path, format, created_at)
```

### 3.5 AI / ML Models

| Model | Purpose | Size | Runs On |
|---|---|---|---|
| **MobileSAM** | Smart polygon / mask suggestion | ~40MB | CPU or GPU |
| **FastSAM** | Faster alternative to SAM | ~23MB | CPU or GPU |
| **YOLOv8n/s/m/l/x** | Object detection training | varies | GPU (CUDA) / CPU |
| **YOLOv11** | Latest YOLO architecture | varies | GPU (CUDA) / CPU |
| Custom `.pt` | User-uploaded model for Label Assist | varies | GPU / CPU |

### 3.6 DevOps & Infrastructure

| Technology | Role |
|---|---|
| **Docker** | Container runtime |
| **Docker Compose** | Multi-service orchestration |
| **NVIDIA Container Toolkit** | GPU passthrough to Docker containers |
| **GitHub Actions** | CI: lint, test, build Docker image |
| **Makefile** | Dev convenience commands |

---

## 4. MULTIPROCESSING ARCHITECTURE (DETAILED)

### Why Multiprocessing?

Training a YOLO model or generating 50x augmentations is CPU/GPU-bound and can run for minutes to hours. Running this in the Node.js event loop would freeze the entire API. The solution is a **dedicated Python worker architecture** where heavy tasks run in isolated OS processes.

### Architecture

```
Node.js Express API
    │
    ├── POST /api/train/start
    │       │
    │       └─► spawn PythonWorkerProcess("train_worker.py", args)
    │               │
    │               ├── reads stdout line-by-line (JSON events)
    │               │      {"type":"epoch","data":{"epoch":1,"mAP":0.72}}
    │               │
    │               └── Socket.IO → broadcast to browser client
    │
    ├── POST /api/augment/run
    │       │
    │       └─► Python multiprocessing.Pool(N workers)
    │               Each worker processes a batch of images
    │               Progress piped back via stdout JSON
    │
    └── POST /api/infer
            │
            └─► Persistent Python inference server (FastAPI/uvicorn)
                    Loaded model stays hot in memory
                    Accepts image → returns JSON predictions
```

### Worker Process Contract

Every Python worker communicates via **newline-delimited JSON (NDJSON)** on stdout:

```json
{"type": "progress", "pct": 45, "message": "Epoch 15/100"}
{"type": "metric", "epoch": 15, "mAP50": 0.712, "loss": 0.341}
{"type": "done", "weights_path": "/data/projects/1/models/best.pt"}
{"type": "error", "message": "CUDA out of memory"}
```

Node.js reads lines via `readline` interface and emits to Socket.IO room:
```javascript
const rl = readline.createInterface({ input: worker.stdout });
rl.on('line', (line) => {
  const event = JSON.parse(line);
  io.to(`project:${projectId}`).emit('training:update', event);
});
```

### Process Pool Configuration

```python
# augmentation_worker.py
from multiprocessing import Pool
import os

NUM_WORKERS = min(os.cpu_count() - 1, 8)  # never starve the system

def augment_image_batch(args):
    image_path, transforms, output_dir, n_copies = args
    # ... augmentation logic using albumentations
    return {"processed": image_path, "generated": n_copies}

with Pool(NUM_WORKERS) as pool:
    results = pool.map(augment_image_batch, task_list)
```

**System Safeguards:**
- Max 1 training process per project at a time
- Augmentation pool capped at `max(1, CPU_count - 1)` workers
- Memory-mapped file access for large image batches
- Graceful kill: `SIGTERM` → save checkpoint → exit

---

## 5. GPU DETECTION & MANAGEMENT

```javascript
// startup.js — GPU check on server boot
const { execSync } = require('child_process');

function detectGPU() {
  try {
    const out = execSync('python3 -c "import torch; print(torch.cuda.is_available(), torch.cuda.get_device_name(0))"')
      .toString().trim().split(' ');
    return { available: out[0] === 'True', name: out.slice(1).join(' ') };
  } catch {
    return { available: false, name: 'None' };
  }
}

const gpu = detectGPU();
console.log(`GPU: ${gpu.available ? gpu.name : 'Not available — using CPU'}`);
// Broadcast GPU status via /api/system/status endpoint
```

The GPU status is shown in the UI status bar at all times. Training config auto-selects `device: 0` (GPU) or `device: cpu` based on detection.

---

## 6. API DESIGN

**Base URL:** `http://localhost:7071/api`

### Projects
```
GET    /projects                    → list all projects
POST   /projects                    → create project
GET    /projects/:id                → get project details
PUT    /projects/:id                → update project
DELETE /projects/:id                → delete project + all data
```

### Images
```
POST   /projects/:id/images/upload  → multipart upload (images or video)
GET    /projects/:id/images         → paginated list (filter/sort)
DELETE /projects/:id/images/:imgId  → delete image
PATCH  /projects/:id/images/:imgId  → update split/status/tags
```

### Annotations
```
GET    /projects/:id/images/:imgId/annotations   → get all annotations
POST   /projects/:id/images/:imgId/annotations   → save annotation
PUT    /projects/:id/images/:imgId/annotations   → bulk update
DELETE /projects/:id/images/:imgId/annotations/:annId
```

### Classes
```
GET    /projects/:id/classes        → list classes
POST   /projects/:id/classes        → create class
PUT    /projects/:id/classes/:cId   → rename/recolor
DELETE /projects/:id/classes/:cId   → delete class
```

### Dataset Versions
```
POST   /projects/:id/versions       → create version (with preprocessing/aug config)
GET    /projects/:id/versions       → list versions
GET    /projects/:id/versions/:vId/export?format=yolov8  → download ZIP
```

### Training
```
POST   /projects/:id/train          → start training run (config body)
GET    /projects/:id/train/:runId   → get run status + metrics
DELETE /projects/:id/train/:runId   → kill training process
GET    /projects/:id/train/:runId/download → download weights
```

### Inference
```
POST   /projects/:id/infer          → infer on uploaded image (multipart)
GET    /projects/:id/models         → list available model weights
```

### System
```
GET    /system/status               → GPU info, disk usage, version
GET    /system/health               → liveness probe
```

**WebSocket Events (Socket.IO):**
```
training:update    { type, epoch, mAP50, loss, pct, message }
training:done      { weights_path, metrics }
training:error     { message }
augment:progress   { pct, done, total }
infer:result       { predictions: [...] }
```

---

## 7. DOCKER ARCHITECTURE

### File Structure
```
visionforge/
├── docker-compose.yml
├── docker-compose.gpu.yml       ← GPU override
├── Dockerfile.node              ← Frontend + API
├── Dockerfile.python            ← ML worker
├── .env.example
└── data/                        ← mounted volume for persistence
```

### docker-compose.yml
```yaml
version: '3.9'

services:
  frontend:
    build:
      context: .
      dockerfile: Dockerfile.node
    ports:
      - "7070:7070"
      - "7071:7071"
    volumes:
      - ./data:/app/data
    depends_on:
      - db
    environment:
      - DATABASE_URL=postgresql://vf:vf@db:5432/visionforge
      - PYTHON_BRIDGE_URL=http://python:8000

  python:
    build:
      context: .
      dockerfile: Dockerfile.python
    volumes:
      - ./data:/app/data
    environment:
      - CUDA_VISIBLE_DEVICES=0

  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: vf
      POSTGRES_PASSWORD: vf
      POSTGRES_DB: visionforge
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
```

### docker-compose.gpu.yml (GPU Override)
```yaml
services:
  python:
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: all
              capabilities: [gpu]
```

**Launch commands:**
```bash
# Standard CPU run
docker-compose up

# GPU-accelerated run
docker-compose -f docker-compose.yml -f docker-compose.gpu.yml up

# Local dev (no Docker)
node start.js
```

---

## 8. SINGLE-COMMAND STARTUP (`start.js`)

```javascript
// start.js — The single entry point
const { spawn } = require('child_process');
const path = require('path');

async function checkPython() {
  // Verify Python 3.10+ and ultralytics are installed
}

async function startBackend() {
  return spawn('node', ['server/index.js'], { stdio: 'inherit' });
}

async function startFrontend() {
  // In production: served as static files by Express on port 7070
  // In dev: spawn Vite dev server
  const isDev = process.env.NODE_ENV === 'development';
  if (isDev) {
    return spawn('npx', ['vite', '--port', '7070'], { cwd: 'client', stdio: 'inherit' });
  }
}

async function startPythonBridge() {
  return spawn('python3', ['python/bridge.py'], { stdio: ['pipe', 'pipe', 'inherit'] });
}

(async () => {
  console.log('🚀 Starting VisionForge...');
  await checkPython();
  await startPythonBridge();
  await startBackend();
  await startFrontend();
  console.log('✅ VisionForge running at http://localhost:7070');
})();
```

---

## 9. DIRECTORY STRUCTURE

```
visionforge/
├── start.js                     ← Single launch command
├── package.json
├── .env.example
├── docker-compose.yml
├── docker-compose.gpu.yml
├── Dockerfile.node
├── Dockerfile.python
│
├── client/                      ← React + Vite Frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Annotate.jsx
│   │   │   ├── Dataset.jsx
│   │   │   ├── Versions.jsx
│   │   │   ├── Train.jsx
│   │   │   ├── Evaluate.jsx
│   │   │   └── Deploy.jsx
│   │   ├── components/
│   │   │   ├── annotation/
│   │   │   │   ├── Canvas.jsx
│   │   │   │   ├── Toolbar.jsx
│   │   │   │   ├── ClassPanel.jsx
│   │   │   │   └── LabelAssist.jsx
│   │   │   ├── dataset/
│   │   │   │   ├── ImageGrid.jsx
│   │   │   │   ├── KanbanBoard.jsx
│   │   │   │   └── HealthCheck.jsx
│   │   │   ├── training/
│   │   │   │   ├── TrainConfig.jsx
│   │   │   │   ├── MetricsChart.jsx
│   │   │   │   └── TrainingLog.jsx
│   │   │   └── ui/
│   │   │       ├── GlassCard.jsx
│   │   │       ├── StatusBar.jsx
│   │   │       └── Toast.jsx
│   │   ├── store/               ← Zustand stores
│   │   ├── hooks/
│   │   └── utils/
│   └── vite.config.js
│
├── server/                      ← Node.js Express API
│   ├── index.js
│   ├── routes/
│   │   ├── projects.js
│   │   ├── images.js
│   │   ├── annotations.js
│   │   ├── training.js
│   │   ├── versions.js
│   │   └── system.js
│   ├── db/
│   │   ├── schema.js
│   │   └── migrations/
│   ├── workers/
│   │   └── processManager.js
│   └── middleware/
│
├── python/                      ← Python ML Layer
│   ├── bridge.py                ← FastAPI/uvicorn internal server
│   ├── workers/
│   │   ├── train_worker.py
│   │   ├── augment_worker.py
│   │   ├── infer_worker.py
│   │   └── sam_worker.py
│   ├── utils/
│   │   ├── format_converter.py
│   │   ├── video_extractor.py
│   │   └── gpu_detect.py
│   └── requirements.txt
│
└── data/                        ← Runtime data (gitignored)
    └── projects/
```

---

## 10. PORTS & NETWORK

| Service | Port | Protocol | Notes |
|---|---|---|---|
| Frontend (UI) | **7070** | HTTP | Served by Express static or Vite |
| Backend API | **7071** | HTTP + WS | Express + Socket.IO |
| Python Bridge | **7072** | HTTP | Internal only (FastAPI/uvicorn) |
| PostgreSQL | 5432 | TCP | Docker only |

**Port 7070/7071 chosen because:**
- Not used by macOS system services (no AirPlay, no Bonjour conflict)
- Not used by common Windows services
- Not used by common Linux daemons
- Not in the 3000–5000 dev-tool range (avoids conflicts with React, Next.js, etc.)
- Not 8080 (Tomcat, Jenkins) or 8000 (Django common default)

---

## 11. SECURITY MODEL

Since VisionForge is a local tool with **no authentication**:
- All endpoints are open on `localhost` only — bind to `127.0.0.1` by default
- `helmet.js` applied for standard HTTP security headers
- File upload limited to image/video MIME types only
- Path traversal protection on all file reads
- Docker deployment binds to `0.0.0.0` but is documented as LAN-only

---

## 12. OPEN SOURCE & LICENSING

- **License:** MIT (VisionForge code)
- **Dependencies:**
  - Ultralytics YOLOv8: AGPL-3.0 (non-commercial) / Enterprise for commercial
  - MobileSAM: Apache 2.0
  - FastSAM: AGPL-3.0
  - Albumentations: MIT
  - All frontend deps: MIT/ISC compatible

---

*Designed by a software architect who believes your GPU should work for you, not some cloud vendor.*