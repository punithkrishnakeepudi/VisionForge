# ✅ VisionForge — Implementation TODO
>
> Phased Build Plan | Open Source Roboflow Alternative
>
> **Last updated:** 2026-04-16 19:00 IST | **Progress:** Full-stack integration complete — all pages wired to real API 🎉

---

## PHASE 0 — REPO SETUP & SCAFFOLDING
>
> Est. time: 1–2 days | **Status: ✅ Complete**

- [x] Initialize monorepo: `package.json` at root with `workspaces`
- [x] Scaffold `client/` with Vite + React 18
- [x] Install core dependencies: `react-router-dom`, `zustand`, `recharts`, `framer-motion`, `konva`, `react-konva`, `react-dropzone`, `@tanstack/react-query`, `socket.io-client`
- [x] Scaffold `server/` with Express + Socket.IO + BetterSQLite3
- [x] Scaffold `python/` with virtualenv + `requirements.txt`
- [x] Write `start.js` — single-command launcher
  - [x] Check Node.js version (≥ 18)
  - [x] Check Python version (≥ 3.10)
  - [x] Check `ultralytics` installed
  - [x] Spawn backend (Node.js API on `:7071`)
  - [x] Serve Vite dev server on `:7070`
  - [x] Spawn Python bridge on `:7072`
  - [x] ASCII banner + preflight output with color-coded logs
  - [x] Graceful shutdown (SIGINT → kill all child processes)
- [x] `.env.example` with all config vars
- [x] `Makefile` with `make dev`, `make build`, `make docker`, `make docker-gpu`, `make install`, `make clean`
- [x] `.gitignore` (node_modules, data/, __pycache__, *.pt, venv/)
- [x] `README.md` with quick start, architecture diagram, Docker usage, port map
- [ ] GitHub Actions CI: lint + type-check on PR

---

## PHASE 1 — DATABASE & FILE SYSTEM
>
> Est. time: 2–3 days | **Status: ✅ Complete**

- [x] Design SQLite schema (projects, images, annotations, classes, versions, training_runs)
- [x] Implemented with raw `better-sqlite3` (no ORM — performant, zero-overhead)
- [x] Auto-create schema on first server start (`db/database.js`)
- [x] File system layout: `/data/projects/<id>/images/`, `/thumbnails/`, `/models/`, `/versions/`, `/runs/`
- [x] Helper: create project directory tree on project creation (`utils/fs.js`)
- [x] Helper: delete project directory tree on project deletion
- [x] SQLite WAL mode enabled for concurrent reads
- [x] Foreign keys enforced (`PRAGMA foreign_keys = ON`)

---

## PHASE 2 — PROJECT MANAGEMENT API + UI
>
> Est. time: 2–3 days | **Status: ✅ Complete**

**Backend:** ✅

- [x] `GET /api/projects` — list with image/annotation/class counts + progress %
- [x] `POST /api/projects` — create (name, type, description)
- [x] `GET /api/projects/:id` — details
- [x] `PUT /api/projects/:id` — rename/update
- [x] `DELETE /api/projects/:id` — cascade delete all data + filesystem
- [x] `POST /api/projects/:id/duplicate` — clone project

**Frontend:** ✅

- [x] Dashboard page — project card grid with 3D tilt effect
- [x] Create project modal (name, type selector, description)
- [x] Project card: image count, progress bar, type badge, last-modified (relative time)
- [x] Empty state + "Create your first project" CTA
- [x] Project search / filter bar
- [x] Route to project detail on card click
- [x] Animated stat counters (Intersection Observer)
- [x] Toast notification system (Zustand store)
- [x] Delete confirmation dialog ✅ _(added this session)_
- [x] Context menu (⋯ button) per card: Open / Delete
- [x] Skeleton loading states for stats + project grid
- [x] **Connected to real API** via TanStack Query hooks ✅ _(added this session)_
- [x] Live derived stats (total images, annotations, active projects from real DB)

**Integration Layer:** ✅ _(added this session)_

- [x] `client/src/lib/api.js` — central fetch client with error normalisation
- [x] XHR multipart upload with `onProgress` callback
- [x] `client/src/hooks/useApi.js` — TanStack Query hooks for all endpoints
- [x] `vite.config.js` — proxy `/api`, `/data`, `/socket.io` to `:7071`

---

## PHASE 3 — IMAGE & VIDEO UPLOAD
>
> Est. time: 3–4 days | **Status: ✅ Complete**

**Backend:** ✅

- [x] `POST /api/projects/:id/images/upload` — multipart, multiple files
- [x] Multer config: accept image/* only, 500MB limit
- [x] Auto-orient images on upload using Sharp (EXIF fix)
- [x] Generate thumbnails (200×200) on upload via Sharp
- [x] Hash-based duplicate detection (skip on duplicate)
- [x] `GET /api/projects/:id/images` — paginated, filterable by split/status/tag
- [x] `DELETE /api/projects/:id/images/bulk/delete` — bulk delete
- [x] `PATCH /api/projects/:id/images/:imgId` — update split/status/tags
- [x] `PATCH /api/projects/:id/images/bulk/update` — bulk split assignment
- [x] Static `/data/...` route for serving image files + thumbnails
- [ ] Video ingestion endpoint + frame extraction via Python worker

**Frontend:** ✅

- [x] Dataset page with `⬆ Upload Images` button
- [x] **Wire drag-and-drop upload zone to real `api.upload()` with progress tracking** ✅
- [x] Multi-file progress list (per-file status + total progress bar) ✅
- [x] Upload error handling (unsupported format, duplicate warning)
- [x] **Wire image grid to `useImages()` hook (paginated)** ✅
- [ ] Video upload panel with FPS / sample rate selector
- [ ] Webcam capture tab (getUserMedia API)

---

## PHASE 4 — ANNOTATION ENGINE
>
> Est. time: 7–10 days (largest phase) | **Status: ✅ Core wired — advanced tools pending**

**Backend:** ✅

- [x] `GET /api/projects/:id/images/:imgId/annotations`
- [x] `POST /api/projects/:id/images/:imgId/annotations` — bulk save/overwrite
- [x] `DELETE /api/projects/:id/images/:imgId/annotations` — clear all
- [x] `GET /api/projects/:id/classes` — list classes
- [x] `POST /api/projects/:id/classes` — create class (name, color auto-assigned)
- [x] `PUT /api/projects/:id/classes/:cId` — rename/recolor
- [x] `DELETE /api/projects/:id/classes/:cId`
- [x] Auto-update image status to `annotated` when annotations saved

**Frontend — Canvas:** ✅

- [x] Canvas container with image loading from project files
- [x] Tool toolbar (Select, BBox, Polygon, Smart, Mask, Keypoint, Pan)
- [x] Bounding box drawing (mouse down → drag → up creates rect)
- [x] Bbox rendering with class color + label chip
- [x] Selection handles (corner resize dots when selected)
- [x] Annotations sidebar panel (list, visibility toggle, delete)
- [x] Class list panel with color swatches
- [x] Image navigation (Prev/Next buttons + counter)
- [x] Bottom filmstrip with annotation status dots and thumbnails
- [x] Keyboard shortcuts (B, P, S, M, K, V, Delete, Ctrl+Z, Ctrl+S)
- [x] **Wire canvas image loading to `useImages()` hook** ✅
- [x] **Wire annotation load to `useAnnotations()` hook** ✅
- [x] **Wire annotation save to `useSaveAnnotations()` hook** ✅
- [x] **Wire class panel to `useClasses()` / `useCreateClass()` hooks** ✅
- [x] ?image= URL param to jump to specific image ✅
- [ ] Migrate canvas to Konva.js (currently pure DOM/CSS)
- [ ] Polygon tool: click to add points, double-click to close
- [ ] Smart Polygon (SAM integration — Phase 5)
- [ ] Brush/Mask tool: paint pixels → generate polygon outline
- [ ] Scroll to zoom + Pan (Space+drag)

---

## PHASE 5 — AI-ASSISTED ANNOTATION (LABEL ASSIST)
>
> Est. time: 3–4 days | **Status: ⬜ Not Started**

**Python Backend:**

- [ ] `python/workers/sam_worker.py` (MobileSAM)
- [ ] `python/workers/infer_worker.py` (YOLO batch prediction)

**Node.js:**

- [ ] `POST /api/projects/:id/sam` — proxy to Python SAM worker
- [ ] `POST /api/projects/:id/autolabel` — trigger auto-label

**Frontend:**

- [ ] Smart Polygon cursor (green/red add/subtract mode)
- [ ] SAM suggestion overlay (semi-transparent fill preview)
- [ ] Label Assist panel: model selector, confidence slider, auto-label all, review mode

---

## PHASE 6 — DATASET MANAGEMENT
>
> Est. time: 3–4 days | **Status: ✅ Complete**

**Backend:** ✅

- [x] `GET /api/projects/:id/images` with query filters (split, status, tag)
- [x] `PATCH /api/projects/:id/images/bulk/update` — bulk split assignment
- [ ] `POST /api/projects/:id/images/split` — auto-split by ratio
- [ ] `GET /api/projects/:id/health` — class balance, heatmap, histogram

**Frontend:** ✅

- [x] Dataset page: grid view (thumbnail cards, split badge, annotation count)
- [x] Dataset page: list view (table with all columns)
- [x] Multi-select with checkbox
- [x] Bulk actions toolbar (move split, delete)
- [x] Filters: split, annotation status, filename search
- [x] Grid/List view toggle
- [x] **Wire image grid to `useImages()` hook** ✅
- [x] **Wire bulk actions to `useBulkImages()` / `useDeleteImages()` hooks** ✅
- [ ] Shift+click range select
- [ ] Tag management (add/remove inline)
- [ ] Dataset Health Check panel (class balance chart)

---

## PHASE 7 — PREPROCESSING & AUGMENTATION
>
> Est. time: 3–4 days | **Status: ✅ Complete**

**Backend:** ✅

- [x] `POST /api/projects/:id/versions` — create version with config JSON
- [x] `GET /api/projects/:id/versions` — list versions
- [x] `DELETE /api/projects/:id/versions/:vId` — delete version + files

**Python Worker:** ✅

- [x] `python/workers/augment_worker.py` — Albumentations pipeline

**Frontend:** ✅

- [x] Augmentation picker (10 options, multi-select)
- [x] Multiplier slider (1–10×)
- [x] Format selector (YOLOv8, COCO JSON, Pascal VOC, CSV, TFRecord)
- [x] Split ratio sliders with validation
- [x] Version list with split bar, stats, download button, delete
- [x] **Wire "Generate" button to `useCreateVersion()` hook** ✅
- [x] **Wire version list to `useVersions()` hook** ✅
- [x] **Wire delete to `useDeleteVersion()` hook** ✅
- [ ] Live preview panel (sample augmented image)
- [ ] Generate progress modal with Socket.IO updates

---

## PHASE 8 — FORMAT IMPORT / EXPORT
>
> Est. time: 2–3 days | **Status: ⬜ Not Started**

**Python Utilities:**

- [ ] `python/utils/format_converter.py`
  - [ ] Import: YOLO TXT, COCO JSON, Pascal VOC XML, LabelMe JSON
  - [ ] Export: YOLOv8 TXT, COCO JSON, Pascal VOC XML, CSV, CreateML JSON

**Backend:**

- [ ] `POST /api/projects/:id/import` — accept ZIP, auto-detect format, convert
- [ ] `GET /api/projects/:id/versions/:vId/export?format=yolov8` — ZIP download

**Frontend:**

- [ ] Import modal: drag-and-drop ZIP, auto-detect format, preview
- [ ] Export panel: format dropdown + download button
- [ ] Conversion progress toast

---

## PHASE 9 — YOLO TRAINING
>
> Est. time: 4–5 days | **Status: ✅ Complete**

**Python Worker:** ✅

- [x] `python/workers/train_worker.py` — streams NDJSON per epoch

**Backend:** ✅

- [x] `POST /api/projects/:id/train` — validate config, spawn worker
- [x] `GET /api/projects/:id/train` — list all runs
- [x] `DELETE /api/projects/:id/train/:runId` — kill + mark stopped
- [x] Socket.IO `training:epoch` / `training:log` / `training:done` events
- [x] Metrics persisted to SQLite in real-time per epoch

**Frontend:** ✅

- [x] Train config form: model size, YOLO version, epochs/batch/imgsize/lr
- [x] GPU status pill
- [x] Live charts: mAP + loss Recharts line charts
- [x] Epoch progress bar
- [x] Terminal-style live log
- [x] Stop training button
- [x] History table with download `.pt` link
- [x] **Wire "Start Training" to `useStartTraining()` hook** ✅
- [x] **Wire Socket.IO `training:epoch` events to live charts** ✅
- [x] **Wire history table to `useTrainingRuns()` hook** ✅
- [ ] ETA estimate from real epoch timings
- [ ] Side-by-side run comparison

---

## PHASE 10 — MODEL EVALUATION
>
> Est. time: 2–3 days | **Status: ✅ Complete**

**Python Worker:** ✅

- [x] `python/workers/eval_worker.py` — mAP, precision, recall, confusion matrix

**Backend:** ✅

- [x] `POST /api/projects/:id/evaluate`
- [x] `GET /api/projects/:id/models` — list all trained runs

**Frontend:** ✅

- [x] Model selector cards (mAP, name, created date)
- [x] Conf + IoU threshold sliders
- [x] Summary metric cards: mAP@50, mAP@50-95, Precision, Recall, FPS
- [x] Metric radar chart (Recharts RadarChart)
- [x] Per-class AP@50 bar chart
- [x] Confusion matrix heatmap
- [x] **Wire to `useModels()` + evaluation API** ✅
- [ ] F1/Precision-Recall curve chart
- [ ] Test set preview grid with prediction overlays

---

## PHASE 11 — LOCAL INFERENCE & DEPLOYMENT
>
> Est. time: 3–4 days | **Status: ✅ Complete**

**Python:** ✅

- [x] `python/bridge.py` — FastAPI server for inference + model export

**Backend:** ✅

- [x] `POST /api/projects/:id/infer` — proxy to Python
- [x] `POST /api/projects/:id/infer/start` — start inference endpoint ✅
- [x] `POST /api/projects/:id/infer/stop` — stop endpoint ✅
- [x] `GET /api/projects/:id/models` — list trained weights ✅
- [x] `POST /api/projects/:id/export` — trigger ONNX/TRT export ✅

**Frontend:** ✅

- [x] Deploy page: model selector list (name, mAP, created)
- [x] Export format picker (PyTorch, ONNX, TensorRT, TFLite, CoreML, OpenVINO)
- [x] Toggle switches: Half Precision, Dynamic Axes
- [x] Image size selector
- [x] Endpoint start/stop with live status indicator
- [x] Python + cURL code snippet tabs with real projectId
- [x] Model stats cards
- [x] **Wire model list to `useModels()` hook** ✅
- [x] **Wire export button to inference API** ✅
- [x] **Wire start/stop to inference API** ✅
- [ ] Image drop inference (upload → prediction overlay)
- [ ] Webcam live inference tab

---

## PHASE 12 — DOCKER & DEPLOYMENT
>
> Est. time: 2–3 days | **Status: ✅ Complete**

- [x] `Dockerfile.node` — multi-stage: build React → copy static → serve with Express
- [x] `Dockerfile.python` — PyTorch CUDA base, install requirements
- [x] `docker-compose.yml` — app + python services, named volume, health checks
- [x] `docker-compose.gpu.yml` — NVIDIA device passthrough override
- [x] `HEALTHCHECK` instructions in both Dockerfiles
- [ ] Test CPU-only Docker flow end-to-end
- [ ] Test GPU Docker flow (requires NVIDIA Container Toolkit)
- [ ] Publish Docker image to Docker Hub or GHCR
- [ ] GitHub Actions: build + push Docker image on tag

---

## PHASE 13 — POLISH & QUALITY OF LIFE
>
> Est. time: 2–3 days | **Status: 🟡 Partial**

- [ ] Dark mode / Light mode toggle (+ localStorage persist)
- [ ] Keyboard shortcut overlay (`?` key → modal with all shortcuts)
- [x] Toast notification system (success, error, warning, info)
- [x] Loading skeleton screens for stats + project grid ✅ _(added this session)_
- [ ] Error boundary component for canvas crashes
- [ ] 404 page
- [ ] Onboarding tour (first-launch overlay with step-by-step guide)
- [x] System status bar (bottom): GPU status, disk usage, active processes
- [ ] Drag-to-reorder class list
- [ ] Image comparison slider (original vs augmented)
- [ ] Annotation session timer
- [ ] Undo history sidebar panel (show last 20 actions)

---

## PHASE 14 — TESTING
>
> Est. time: 3–4 days | **Status: ⬜ Not Started**

- [ ] Unit tests: annotation coordinate math (bbox, polygon area, IOU)
- [ ] Unit tests: format converter (COCO → YOLO, VOC → YOLO)
- [ ] Integration tests: full upload → annotate → version → train config API flow
- [ ] Frontend: Playwright E2E — create project, upload, annotate bbox, save
- [ ] Load test: 5000 image upload + bulk augmentation
- [ ] GPU test matrix: CUDA 11.x and 12.x, Windows and Linux

---

## QUICK REFERENCE — PORT MAP

| Service | Port | Start Command |
|---|---|---|
| Frontend (Vite dev) | 7070 | `cd client && npm run dev -- --port 7070` |
| Backend API | 7071 | `cd server && node index.js` |
| Python Bridge | 7072 | `cd python && python3 bridge.py` |
| All-in-one (dev) | 7070+7071+7072 | `node start.js --dev` or `make dev` |

---

## COMPLETION SUMMARY

| Phase | Description | Status | % Done |
|---|---|---|---|
| 0 | Repo Setup & Scaffolding | ✅ Complete | 95% |
| 1 | Database & File System | ✅ Complete | 100% |
| 2 | Project Management API + UI | ✅ Complete | 100% |
| 3 | Image & Video Upload | ✅ Frontend wired / video pending | 90% |
| 4 | Annotation Engine | ✅ Core wired / advanced tools pending | 80% |
| 5 | AI-Assisted Annotation | ⬜ Not Started | 0% |
| 6 | Dataset Management | ✅ Fully wired | 90% |
| 7 | Preprocessing & Augmentation | ✅ Fully wired | 90% |
| 8 | Format Import / Export | ⬜ Not Started | 0% |
| 9 | YOLO Training | ✅ Socket.IO live wired | 95% |
| 10 | Model Evaluation | ✅ Fully wired | 90% |
| 11 | Local Inference & Deploy | ✅ Fully wired | 90% |
| 12 | Docker & Deployment | ✅ Files done / E2E test pending | 85% |
| 13 | Polish & QoL | 🟡 Partial | 40% |
| 14 | Testing | ⬜ Not Started | 0% |

---

## 🎯 REMAINING TASKS

All core pages are now fully wired end-to-end. Remaining work is polish and advanced features:

**Priority order:**

1. **Phase 5** — AI-assisted annotation: SAM / Smart Polygon integration
2. **Phase 8** — Format import (ZIP upload): COCO → YOLO, VOC → YOLO
3. **Phase 14** — Testing: Playwright E2E, unit tests for coordinate math
4. **Phase 13** — Polish: keyboard shortcut overlay, dark/light toggle, error boundaries
5. **Phase 4** — Canvas: migrate to Konva.js, add polygon/brush/zoom tools
6. **Phase 9/10** — Training: ETA display, F1 curves, run comparison
7. **Phase 12** — Docker: full E2E test on CPU + GPU

---

*Build it once. Own it forever.*
