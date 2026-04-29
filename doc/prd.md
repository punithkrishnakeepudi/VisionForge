# Vision Forge — System Architecture & Product Requirements Document (PRD)

**Last Updated:** 2026-04-27  
**Version:** 1.0 (MVP Phase)

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Problem Statement & Constraints](#problem-statement--constraints)
3. [Architecture Principles](#architecture-principles)
4. [System Architecture](#system-architecture)
5. [Data Model & Storage](#data-model--storage)
6. [Feature Specifications](#feature-specifications)
7. [Technical Stack](#technical-stack)
8. [Development Phases](#development-phases)
9. [Deployment & Distribution](#deployment--distribution)
10. [Security & Data Privacy](#security--data-privacy)
11. [Performance Requirements](#performance-requirements)
12. [Risks & Mitigation](#risks--mitigation)
13. [Future Roadmap](#future-roadmap)

---

## Executive Summary

**Vision Forge** is an **open-source, 100% local-first computer vision dataset annotation and management platform**. It enables developers to:

- ✅ Annotate datasets entirely on their local machine (no cloud dependency)
- ✅ Export datasets in multiple formats (YOLO, COCO, Pascal VOC)
- ✅ Manage projects with full control over data
- ✅ Extend and customize via a modular plugin system

**Key Differentiator:** No login, no cloud sync, no telemetry, no data lock-in. This is **developer-owned software**.

---

## Problem Statement & Constraints

### Current Pain Points

| Issue | Current Solutions | Vision Forge |
|-------|------------------|-------------|
| Cloud dependency | Roboflow, AWS GroundTruth | **100% local** |
| Data lock-in | Proprietary formats | **Standard formats (YOLO, COCO)** |
| Cost barriers | Subscription models | **Free, open-source** |
| Privacy concerns | Data uploaded to cloud | **Zero external data transfer** |
| Offline workflows | Requires internet | **Works offline** |

### Hard Constraints

1. **No authentication system** — Users manage their own data via filesystem
2. **No cloud services** — All processing local (Electron + Node.js)
3. **No telemetry/tracking** — Zero external requests (except for security patches)
4. **No data sharing infrastructure** — Collaboration happens via Git/filesystem
5. **Single-machine scope** — No networked backends (multi-user deferred to Phase 3)

---

## Architecture Principles

### 1. **Local-First**

- All data lives in `~/.visionforge/` or user-specified directory
- No database initialization required
- Minimal external dependencies

### 2. **Open-Source Default**

- All code under Apache 2.0 license
- Community-driven plugin system
- Transparent algorithms (no black boxes)

### 3. **Modular Design**

- Decoupled annotation engines
- Plugin-ready export pipeline
- Swappable storage backends

### 4. **Developer Experience**

- CLI + GUI (dual interfaces)
- Keyboard-first workflows
- Scriptable dataset operations

### 5. **Performance Over Features**

- 60fps canvas rendering (Konva.js or Fabric.js)
- Lazy-load large datasets
- GPU acceleration optional (WASM for CPU fallback)

---

## System Architecture

### 3-Tier Local Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend Layer                        │
│         (Next.js 15 + React + Tailwind CSS)             │
│  - Annotation Studio (Canvas rendering)                 │
│  - Dataset Management UI                                │
│  - Project Dashboard                                    │
│  - Export & Settings                                    │
└────────────────┬────────────────────────────────────────┘
                 │ (IPC / HTTP localhost:3001)
┌────────────────▼────────────────────────────────────────┐
│                  Backend Layer                           │
│         (Node.js + Express / Fastify)                   │
│  - File I/O & Project Management                        │
│  - Annotation Data Processing                           │
│  - Export Pipeline (YOLO/COCO/VOC)                      │
│  - Asset Management (resizing, thumbnails)              │
│  - Plugin Registry & Loader                             │
└────────────────┬────────────────────────────────────────┘
                 │ (Filesystem API)
┌────────────────▼────────────────────────────────────────┐
│              Local Storage Layer                         │
│  ~/.visionforge/                                         │
│  ├── projects/                                          │
│  ├── plugins/                                           │
│  ├── cache/                                             │
│  └── config.json                                        │
└─────────────────────────────────────────────────────────┘
```

### Component Isolation

```javascript
// Component Interaction Model
Frontend (React) ──IPC/HTTP──> Backend (Node.js)
         ↑                          ↓
         └─────Filesystem (JSON)───┘

// Example: Annotation Save Flow
Canvas → Frontend → Backend → JSON File → Disk
```

---

## Data Model & Storage

### Directory Structure

```
~/.visionforge/
├── projects/                          # All projects
│   ├── {projectId}/
│   │   ├── config.json               # Project metadata
│   │   ├── images/                   # Original images
│   │   │   ├── image_001.jpg
│   │   │   └── image_002.png
│   │   ├── annotations/              # YOLO, COCO, VOC formats
│   │   │   ├── yolo/
│   │   │   │   ├── classes.txt
│   │   │   │   ├── image_001.txt
│   │   │   │   └── data.yaml
│   │   │   ├── coco/
│   │   │   │   └── annotations.json
│   │   │   └── vf/                   # Internal format
│   │   │       ├── image_001.json
│   │   │       └── image_002.json
│   │   ├── metadata/
│   │   │   ├── classes.json
│   │   │   └── splits.json          # Train/val/test splits
│   │   └── exports/                 # Generated exports
│   │       ├── yolo_export_v1.zip
│   │       └── coco_export_v1.zip
│   └── {projectId2}/
├── plugins/                           # User-installed plugins
│   ├── {pluginId}/
│   │   ├── plugin.json
│   │   └── index.js
├── config.json                        # Global settings
└── logs/                              # Application logs
```

### Core Data Schemas

#### Project Config

```json
{
  "id": "uuid-v4",
  "name": "My Detection Dataset",
  "description": "Objects in kitchen scenes",
  "type": "detection",
  "createdAt": "2026-04-27T10:30:00Z",
  "updatedAt": "2026-04-27T12:00:00Z",
  "imageCount": 256,
  "annotationCount": 1240,
  "defaultFormat": "yolo",
  "settings": {
    "imageSize": { "width": 1280, "height": 720 },
    "quality": "original"
  }
}
```

#### Internal Annotation Format (`.vf/image_001.json`)

```json
{
  "imageFile": "image_001.jpg",
  "width": 1280,
  "height": 720,
  "annotations": [
    {
      "id": "uuid",
      "type": "bbox",
      "classId": "cup",
      "x": 100,
      "y": 150,
      "width": 120,
      "height": 180,
      "confidence": 1.0,
      "metadata": {
        "occluded": false,
        "truncated": false
      }
    },
    {
      "id": "uuid",
      "type": "polygon",
      "classId": "table",
      "points": [[0, 0], [100, 50], [150, 100]],
      "metadata": {}
    }
  ],
  "annotatedAt": "2026-04-27T11:00:00Z",
  "annotatedBy": "system"
}
```

#### Classes Config

```json
{
  "classes": [
    {
      "id": "cup",
      "name": "Cup",
      "color": "#FF5733",
      "description": "Coffee cup or mug",
      "keypoints": []
    },
    {
      "id": "table",
      "name": "Table",
      "color": "#33FF57",
      "description": "Table surface"
    }
  ]
}
```

#### Splits Config (Train/Val/Test)

```json
{
  "splits": {
    "train": ["image_001.jpg", "image_002.jpg"],
    "val": ["image_003.jpg"],
    "test": ["image_004.jpg"]
  },
  "ratio": { "train": 0.7, "val": 0.15, "test": 0.15 }
}
```

---

## Feature Specifications

### Phase 1: Foundation (Weeks 1-4)

#### 1.1 Project Management

- **Create Project**: Select type (detection/segmentation/classification)
- **Project List**: View, search, delete projects
- **Project Dashboard**: Overview stats (image count, annotation status)
- **Settings**: Configure project name, type, image dimensions

**Storage:** `~/.visionforge/projects/{projectId}/config.json`

#### 1.2 Image Upload & Management

- **Bulk Upload**: Drag-drop or file picker (JPG, PNG, WebP)
- **Grid View**: Thumbnail display with lazy loading
- **Image Metadata**: Extract EXIF, detect duplicates (MD5 hash)
- **Delete**: Remove images and associated annotations
- **Compression**: Auto-generate thumbnails for grid view

**Storage:** `~/.visionforge/projects/{projectId}/images/`

#### 1.3 Class Management

- **Create/Edit/Delete Classes**: Full CRUD operations
- **Color Assignment**: Per-class color picker
- **Keyboard Shortcuts**: Quick-select classes during annotation

**Storage:** `~/.visionforge/projects/{projectId}/metadata/classes.json`

---

### Phase 2: Annotation Engine (Weeks 5-12)

#### 2.1 Annotation Canvas

- **Bounding Box Tool**: Click-drag to create rectangles
- **Edit/Delete**: Modify or remove annotations
- **Zoom/Pan**: Mouse wheel + arrow keys
- **Keyboard Shortcuts**:
  - `1-9` → Select class
  - `D` → Delete annotation
  - `Z` → Zoom to fit
  - `Space` → Pan mode

**Tech Stack:**

- Canvas API (native) or Konva.js for 2D rendering
- WASM for performance-critical operations (optional)

#### 2.2 Annotation Data Format

- **Internal**: `.vf/image_xxx.json` (proprietary)
- **Export Ready**: Convert to YOLO/COCO on-demand

**Serialization:**

```javascript
// Example: Save annotation
{
  imageFile: "image_001.jpg",
  annotations: [
    { classId: "cup", bbox: [100, 150, 120, 180] }
  ]
}

// Export to YOLO format
cup 0.078 0.208 0.094 0.250  // <class_id> <x_center> <y_center> <width> <height> (normalized)
```

---

### Phase 3: Export Pipeline (Weeks 13-16)

#### 3.1 Export Formats

**YOLO Format:**

```
dataset/
├── images/
│   ├── train/
│   ├── val/
│   └── test/
├── labels/
│   ├── train/
│   ├── val/
│   └── test/
├── data.yaml
└── README.md
```

**COCO Format:**

```json
{
  "info": {...},
  "images": [...],
  "annotations": [...],
  "categories": [...]
}
```

**Pascal VOC Format:**

```xml
<annotation>
  <filename>image_001.jpg</filename>
  <object>
    <name>cup</name>
    <bndbox>...</bndbox>
  </object>
</annotation>
```

#### 3.2 Export Pipeline

1. **Validation**: Check all annotations are valid
2. **Conversion**: Transform `.vf/` → target format
3. **Packaging**: Create ZIP with images + annotations
4. **Metadata**: Generate README, class descriptions

---

### Phase 4: Dataset Tools (Weeks 17-20)

#### 4.1 Train/Val/Test Splitting

- **Automatic Split**: Configurable ratios (70/15/15)
- **Stratified Split**: Ensure class distribution
- **Manual Assignment**: Drag images to splits

#### 4.2 Dataset Statistics

- **Class Distribution**: Bar chart of annotations per class
- **Image Stats**: Resolution histogram, file size stats
- **Annotation Stats**: Avg boxes per image, etc.

---

### Phase 5: Plugin System (Weeks 21+)

#### 5.1 Plugin Architecture

```javascript
// ~/.visionforge/plugins/my-exporter/plugin.json
{
  "id": "my-exporter",
  "name": "Custom YOLO Exporter",
  "version": "1.0.0",
  "type": "exporter",
  "main": "index.js",
  "manifest": {
    "inputs": ["vf"],
    "outputs": ["yolo"]
  }
}

// ~/.visionforge/plugins/my-exporter/index.js
module.exports = {
  async export(project, annotations) {
    // Custom logic
    return { success: true, path: "..." };
  }
};
```

#### 5.2 Plugin Types

- **Exporters**: Custom dataset format exporters
- **Augmenters**: Image augmentation pipelines
- **Validators**: Custom annotation validation
- **Importers**: Import from external formats

---

## Technical Stack

### Frontend

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Framework | Next.js 15 (App Router) | Server-side rendering, file I/O |
| Styling | Tailwind CSS + shadcn/ui | Rapid UI development |
| Canvas | Konva.js or Fabric.js | 60fps rendering, touch support |
| State | TanStack Query + Zustand | Efficient data fetching & caching |
| Animation | Framer Motion | Smooth kinetic interactions |
| Build | Turborepo | Monorepo management |

### Backend

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| Server | Node.js + Fastify/Express | Fast, minimal overhead |
| File I/O | Node.js fs/promises + Zlib | Native filesystem access |
| Image Processing | Sharp | High-performance image resizing |
| Data Format | JSON + YAML | Human-readable, no DB required |
| Plugin System | Node.js require() + ESM | Dynamic module loading |
| Logging | Pino or Winston | Structured logging |

### Desktop (Optional Electron)

| Component | Technology |
|-----------|-----------|
| Shell | Electron 28+ |
| IPC | Electron IPC + HTTP |
| Storage | Node.js fs + path module |

### DevOps

| Tool | Purpose |
|------|---------|
| GitHub Actions | CI/CD (linting, testing, releases) |
| Vitest | Unit & integration tests |
| Playwright | E2E tests |
| Docker | Optional container distribution |

---

## Development Phases

### Phase 1: Foundation (Weeks 1-4)

**Deliverables:**

- Landing page + docs site
- Project creation & management UI
- Image upload & grid view
- Local filesystem setup
- GitHub repository + CI/CD

**Acceptance Criteria:**

- ✅ Create & list projects locally
- ✅ Upload 1000+ images without lag
- ✅ Delete projects cleanly

---

### Phase 2: Core Annotation Engine (Weeks 5-12)

**Deliverables:**

- Annotation canvas (bounding box tool)
- Class management UI
- Keyboard shortcuts
- Undo/redo functionality
- Real-time save to disk

**Acceptance Criteria:**

- ✅ Draw 100+ annotations per image at 60fps
- ✅ Keyboard shortcuts work intuitively
- ✅ Annotations persist after app restart

---

### Phase 3: Export Pipeline (Weeks 13-16)

**Deliverables:**

- YOLO format exporter
- COCO format exporter (stretch goal)
- Export validation
- Package generation (ZIP)

**Acceptance Criteria:**

- ✅ Export 500+ images to YOLO format in <5s
- ✅ Generated YAML is valid
- ✅ Images reference correctly in splits

---

### Phase 4: Dataset Tools (Weeks 17-20)

**Deliverables:**

- Train/val/test split UI
- Dataset statistics dashboard
- Search & filter

**Acceptance Criteria:**

- ✅ Split respects class distribution
- ✅ Statistics update in real-time

---

### Phase 5: Plugin System & CLI (Weeks 21+)

**Deliverables:**

- Plugin loader & registry
- CLI interface (visionforge-cli)
- Community plugin examples

**Acceptance Criteria:**

- ✅ Custom plugin loads without core modifications
- ✅ CLI exports dataset in YOLO format

---

## Deployment & Distribution

### Distribution Channels

#### 1. **NPM Package** (Recommended)

```bash
npm install -g @visionforge/cli
visionforge create-project
visionforge annotate --project my-project
```

#### 2. **Electron App** (Optional)

- **Windows**: `.exe` installer via Electron Forge
- **macOS**: `.dmg` unsigned (users verify via GitHub releases)
- **Linux**: AppImage or `.tar.gz`

#### 3. **Docker** (For Teams)

```dockerfile
FROM node:20-slim
RUN npm install -g @visionforge/cli
ENTRYPOINT ["visionforge"]
```

### Release Process

1. **Versioning**: Semantic versioning (MAJOR.MINOR.PATCH)
2. **GitHub Releases**: Attach binaries + checksums
3. **VirusTotal Scan**: Pre-release security check
4. **Changelog**: Automated via `changesets` package

---

## Security & Data Privacy

### Core Principles

#### 1. **No External Requests**

- ✅ All processing local
- ✅ No telemetry, no crash reporting
- ✅ No update checks (user-initiated only)

**Exception:** GitHub API for latest release check (optional, can be disabled)

#### 2. **File Permissions**

- **Unix Permissions**: `~/.visionforge/` → `0700` (owner read/write/execute only)
- **Windows ACLs**: NTFS encryption optional (user choice)

#### 3. **Sensitive Data Handling**

- No passwords, API keys, or credentials stored
- All project data is JSON (human-readable by design)
- Users own their data completely

#### 4. **Plugin Security**

- ⚠️ **No sandboxing** — plugins run with full Node.js privileges
- **Warning**: Plugin installation requires explicit user confirmation
- **Recommendation**: Only install plugins from trusted sources

#### 5. **Data Integrity**

- **MD5 hashing**: Detect duplicate images
- **Checksum validation**: On export to catch corruption

---

## Performance Requirements

### Frontend Performance

| Metric | Target | Rationale |
|--------|--------|-----------|
| Canvas FPS | 60 fps | Smooth annotation drawing |
| Grid load (1000 imgs) | <2s | Lazy loading + virtualization |
| Zoom response | <50ms | Real-time interactivity |
| Undo/redo | <100ms | Keyboard-driven workflow |

### Backend Performance

| Operation | Target | Rationale |
|-----------|--------|-----------|
| Image upload (100MB) | <10s | SSD write speed |
| Annotation save | <500ms | Async disk I/O |
| Export 500 images | <5s | YOLO format simplicity |
| Plugin load | <1s | Hot reload |

### Memory Usage

- **Frontend**: <500MB (Chrome/Electron)
- **Backend**: <200MB (Node.js)
- **Total**: <700MB for typical project

### Scalability Limits (Single Machine)

| Metric | Limit | Action |
|--------|-------|--------|
| Images per project | 100,000 | Disk space permitting |
| Annotations per image | 10,000 | Canvas performance may degrade |
| Dataset size | 1TB | SSD storage permitting |

---

## Risks & Mitigation

### Risk 1: Canvas Performance Degradation

**Problem:** Drawing 1000+ annotations per image → lag  
**Mitigation:**

- Use spatial indexing (Quadtree) for annotation lookup
- Render only visible annotations (viewport culling)
- Optional GPU acceleration via WebGL (future)

**Owner:** Frontend architect

---

### Risk 2: Filesystem Concurrency Issues

**Problem:** Multiple saves to same file → data loss  
**Mitigation:**

- Implement file locking (node-proper-lockfile)
- Use atomic writes with temp files
- Queue annotation saves (debounce 1s)

**Owner:** Backend lead

---

### Risk 3: Large Dataset Export Timeout

**Problem:** Exporting 100k images → process hangs  
**Mitigation:**

- Stream ZIP generation (don't load all in memory)
- Add progress reporting UI
- Allow batch export (export in chunks)

**Owner:** Export pipeline owner

---

### Risk 4: Plugin Malware

**Problem:** User installs malicious plugin → system compromise  
**Mitigation:**

- Clear warnings at installation
- Plugin code review checklist (GitHub wiki)
- SHA-256 hash verification (future)
- Sandboxing investigation (Phase 5)

**Owner:** Security officer

---

### Risk 5: Data Portability

**Problem:** Users want to switch to other tools  
**Mitigation:**

- **By design:** Always exportable to standard formats (YOLO/COCO)
- No proprietary lock-in
- Public JSON schema documentation

**Owner:** Product owner

---

## Future Roadmap

### Phase 6: Advanced Annotation (Q3 2026)

- [ ] Polygon segmentation
- [ ] Keypoint annotation
- [ ] Instance segmentation
- [ ] Brush tool
- [ ] SmartAnnotate (ML-assisted box proposals)

### Phase 7: Model Integration (Q4 2026)

- [ ] Local YOLOv8 inference
- [ ] Annotation auto-labeling
- [ ] Semi-supervised workflows
- [ ] Weights & Biases integration (optional)

### Phase 8: Collaboration (Q1 2027)

- [ ] Multi-user via network share
- [ ] Annotation conflict resolution
- [ ] Activity log & audit trail
- [ ] Git-based versioning

### Phase 9: Ecosystem (Q2 2027)

- [ ] Plugin marketplace (GitHub discussions)
- [ ] Community templates
- [ ] Integration with Hugging Face Datasets
- [ ] Streamlit dashboard integration

### Phase 10: Desktop + Mobile (Q3 2027)

- [ ] Electron app with auto-updates
- [ ] iOS companion app (preview/review only)
- [ ] WebSocket sync for multi-device

---

## Conclusion

**Vision Forge** reimagines dataset annotation as a **developer-first, offline-first**, **completely transparent** toolchain. By eliminating cloud dependencies, login systems, and proprietary pipelines, we empower the computer vision community with a tool they can own, modify, and extend.

**Core Commitments:**

- 🔓 100% open-source (Apache 2.0)
- 🏠 100% local processing
- 🚫 Zero telemetry
- 📦 Standard formats only
- 🔌 Plugin ecosystem
- 💪 Community-driven

**Success Metrics:**

- 1,000+ GitHub stars by end of 2026
- 100+ GitHub discussions/issues per month
- 50+ community plugins by Q3 2027
- 10,000+ monthly active users (download tracking via release page)

---

## Appendix: File Structure

```
vision-forge/
├── apps/
│   ├── web/                      # Next.js frontend
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── page.tsx      # Landing
│   │   │   │   ├── workspace/    # Projects page
│   │   │   │   ├── annotate/     # Canvas
│   │   │   │   └── export/       # Export UI
│   │   │   └── components/
│   │   └── package.json
│   └── server/                    # Node.js backend
│       ├── src/
│       │   ├── index.ts          # Express server
│       │   ├── api/              # API routes
│       │   ├── services/         # Business logic
│       │   │   ├── projectService.ts
│       │   │   ├── annotationService.ts
│       │   │   └── exportService.ts
│       │   └── plugins/          # Plugin loader
│       └── package.json
├── packages/
│   ├── cli/                       # CLI tool (@visionforge/cli)
│   ├── core/                      # Shared utilities
│   └── types/                     # TypeScript definitions
├── plugins/
│   ├── export-yolo/              # Example YOLO exporter
│   └── export-coco/              # Example COCO exporter
├── docs/
│   ├── architecture.md
│   ├── plugin-dev.md
│   └── user-guide.md
├── .github/
│   └── workflows/
│       ├── test.yml
│       ├── release.yml
│       └── deploy-docs.yml
├── turbo.json                    # Turborepo config
├── package.json                  # Root workspace
└── README.md
```

---

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-04-27 | System Architect | Initial comprehensive PRD |
