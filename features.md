# 🧠 VisionForge — Feature Specification
>
> Open-Source Roboflow Alternative | Local-First | GPU-Powered | Zero Auth

---

## 1. PROJECT MANAGEMENT

| Feature | Description |
|---|---|
| Multi-Project Workspace | Create, rename, delete, and switch between multiple annotation projects |
| Project Types | Object Detection, Image Classification, Instance Segmentation, Semantic Segmentation, Keypoint Detection |
| Project Dashboard | Overview card per project: image count, annotation progress, dataset version, last trained |
| Project Search & Filter | Search projects by name, type, creation date |
| Duplicate Project | Clone a project with or without annotations |

---

## 2. DATA INGESTION & UPLOAD

### Image Upload

- Drag-and-drop bulk upload (JPG, PNG, BMP, WEBP, TIFF)
- Folder upload (recursive directory scan)
- Upload progress bar with per-file status
- Duplicate detection (hash-based, skip or overwrite)
- Auto-orient on ingest (EXIF rotation correction)

### Video Upload

- Upload MP4, MOV, AVI, MKV files
- Frame extraction with configurable sample rate (e.g., every Nth frame or FPS-based)
- Preview extracted frames before confirming
- Smart frame selection (blur detection — skip blurry frames)

### Webcam / Camera Capture

- Live webcam feed in browser
- Capture single frames or burst mode
- Auto-add captured images to active project

### Import from Existing Annotations

| Format | Import | Export |
|---|---|---|
| YOLO v5/v8/v11 TXT | ✅ | ✅ |
| COCO JSON | ✅ | ✅ |
| Pascal VOC XML | ✅ | ✅ |
| LabelMe JSON | ✅ | ✅ |
| CSV | ✅ | ✅ |
| CreateML JSON | ✅ | ✅ |
| TFRecord | ✅ | ✅ |

---

## 3. ANNOTATION TOOLS

### Core Annotation Tools

| Tool | Shortcut | Description |
|---|---|---|
| Select / Move | `V` | Select, resize, reposition annotations |
| Bounding Box | `B` | Click-drag rectangular boxes |
| Polygon | `P` | Multi-point polygon drawing for precise shapes |
| Polyline | `L` | Connected line segments |
| Smart Polygon | `S` | AI-assisted polygon using MobileSAM/FastSAM |
| Brush / Mask | `M` | Pixel-level painting for segmentation masks |
| Point / Keypoint | `K` | Drop single points (keypoint tasks) |
| Pan | `Space` | Pan around the image |
| Zoom | `Scroll` | Zoom in/out |

### Annotation Interaction

- Undo / Redo (Ctrl+Z / Ctrl+Shift+Z)
- Copy / Paste annotations across images
- Resize handles on all corners and edges
- Snap-to-edge when dragging near image boundary
- Lock zoom to a percentage
- Annotation layer ordering (bring to front / send to back)
- Merge masks (combine multiple mask regions)
- Convert polygon ↔ mask ↔ bounding box
- Class editor inline (type to search or create new class)
- Class color assignment (auto or custom per class)

### AI-Assisted Annotation (Label Assist)

- **MobileSAM / FastSAM integration** — hover-to-suggest segmentation mask
- Click inside object → auto-generate polygon/mask
- Click to add region / right-click to subtract region
- **Auto-Label with trained YOLO model** — run any local `.pt` weights to pre-label images
- Confidence threshold slider for auto-label filtering
- Accept / reject / adjust AI suggestions

### Annotation Panel (Sidebar)

- List of all annotations on current image
- Toggle visibility per annotation
- Delete annotation from list
- Class badge with color indicator
- Tag system for images (custom text tags)
- Image attributes (dimensions, dataset split, modified time)
- Annotation history (who changed what and when — by session)

---

## 4. DATASET MANAGEMENT

### Image Library

- Grid view / List view toggle
- Sort by: date uploaded, name, annotation status, dataset split
- Filter by: class present, annotation type, tag, dataset split
- Bulk select → assign class, move to split, delete, export
- Search by filename

### Dataset Splits

- Assign images to Train / Validation / Test splits
- Drag-and-drop between split buckets
- Auto-split by ratio (e.g., 70 / 20 / 10)
- Visual split breakdown chart

### Dataset Versioning

- Create a named version snapshot of any dataset state
- View version history with timestamp and change log
- Roll back to any previous version
- Version diff: see what images/annotations changed

### Dataset Health Check

| Insight | Description |
|---|---|
| Class Balance Chart | Bar chart of annotation count per class |
| Annotation Heatmap | Spatial heatmap of where annotations appear |
| Image Dimension Scatter | Dot plot of all image sizes + aspect ratio distribution |
| Null / Empty Images | Count of images with zero annotations |
| Duplicate Image Detection | Perceptual hash check |
| Small Object Warning | Flag annotations below N px threshold |
| Suggested Improvements | Auto-tips (e.g., "Class X has <10 images") |

### Annotation Status Board (Kanban)

- Columns: Unassigned → Annotating → Review → Done
- Drag images between columns
- Assign images to annotator sessions
- Filter board by status or tag

---

## 5. PREPROCESSING

| Option | Description |
|---|---|
| Auto-Orient | Fix EXIF rotation |
| Resize | Target WxH (stretch / fit / fill) |
| Grayscale | Convert to single-channel |
| Auto-Contrast | Histogram normalization |
| Static Crop | Crop to a defined region |
| Tile | Split large images into NxN tiles with configurable overlap |
| Class Modification | Rename, merge, or remove classes |
| Filter Null | Remove images with no annotations from export |

---

## 6. DATA AUGMENTATION

| Augmentation | Options |
|---|---|
| Random Flip | Horizontal, Vertical, Both |
| Rotation | ±N degrees |
| Crop | Zoom %, random or center |
| Shear | X and Y axis |
| Brightness | ± range |
| Exposure / Contrast | ± range |
| Blur | Gaussian blur radius |
| Noise | Salt-and-pepper, Gaussian |
| Cutout | N random rectangular patches |
| Mosaic | 4-image mosaic composition |
| HSV Shift | Hue/Saturation/Value jitter |
| Grayscale Mix | Random grayscale conversion |

- Configure up to **10 augmented copies** per source image
- Preview augmented samples before generating
- Apply augmentations to Train split only (default) or all splits
- Export augmented dataset as a new dataset version

---

## 7. MODEL TRAINING

### Local GPU Training

- **YOLOv8 / YOLOv11 training via Ultralytics** triggered from the UI
- Select model size: nano, small, medium, large, extra-large
- Configurable: epochs, batch size, image size, learning rate
- GPU auto-detection (CUDA) with fallback to CPU
- Real-time training log streaming in the browser (via WebSocket)
- Live metrics chart: mAP, precision, recall, loss curves — updating per epoch
- Early stopping toggle
- Resume training from checkpoint

### Training Modes

| Mode | Description |
|---|---|
| Local GPU | Direct `ultralytics` train call, GPU via CUDA |
| CPU Fallback | Automatic if no CUDA GPU detected |
| Docker GPU Container | Isolated GPU training in roboflow-compatible container |
| Colab Export | Generate a ready-to-run `.ipynb` notebook with dataset path pre-filled |

### Training History

- List of all past training runs per project
- Metrics snapshot per run (mAP50, mAP50-95, precision, recall)
- Download `best.pt` and `last.pt` weights
- Compare two runs side-by-side on metric chart

---

## 8. MODEL EVALUATION

| Metric | Description |
|---|---|
| mAP@50 | Mean Average Precision at 50% IoU |
| mAP@50-95 | COCO-style mean over IoU thresholds |
| Precision | True positive rate for predictions |
| Recall | Coverage of ground truth labels |
| Confusion Matrix | Per-class heatmap |
| F1 Curve | Precision-Recall tradeoff |
| Per-Class Metrics | Breakdown of AP per class |

- Run evaluation on Test set with one click
- Visual predictions overlay on test images
- Confidence threshold scrubber with live prediction refresh
- Export evaluation report as PDF / JSON

---

## 9. LOCAL INFERENCE & DEPLOYMENT

### In-Browser Inference

- Upload an image → run inference → view bounding boxes overlaid
- Webcam live inference in the browser tab
- Video file inference with frame-by-frame review
- Confidence threshold slider
- Class filter (show/hide specific classes)

### REST API (Local)

- Auto-generated local REST endpoint for any trained model
- `POST /infer` — accepts base64 or multipart image
- JSON response with bounding boxes, classes, confidence scores
- SDK code snippets: Python, JavaScript, cURL
- Swagger / OpenAPI docs auto-generated

### Export Weights

| Format | Description |
|---|---|
| PyTorch `.pt` | Default Ultralytics weights |
| ONNX | Cross-platform inference |
| TensorRT | NVIDIA GPU-optimized |
| CoreML | Apple devices |
| TFLite | Mobile / edge |
| OpenVINO | Intel edge devices |

---

## 10. ANALYTICS & REPORTING

- Per-project annotation velocity chart (images annotated per day)
- Class frequency trend over time
- Dataset growth chart (images added over time)
- Training run comparison table
- Export analytics as CSV or PNG charts

---

## 11. SYSTEM & INFRASTRUCTURE

- **Single-command startup**: `node start.js` — launches both frontend and backend
- **GPU auto-detection**: CUDA availability check on startup, shown in UI status bar
- **Multiprocessing**: Python `multiprocessing` pool for augmentation and training — no UI blocking
- **WebSocket**: Real-time training log and metric streaming
- **SQLite** (default) or **PostgreSQL** for metadata/annotations
- **File system storage** for images and model weights (configurable path)
- **Docker Compose** support: `docker-compose up` for full stack
- **Docker GPU profile**: `docker-compose --profile gpu up` for NVIDIA GPU training
- No cloud dependency. 100% offline capable.
- Port: **`7070`** (frontend) + **`7071`** (backend API)

---

## 12. IMPORT FROM ROBOFLOW UNIVERSE (Optional)

- Search Roboflow Universe public datasets via their public API (no auth required for public datasets)
- Preview dataset stats before importing
- Download and auto-import into local project
- Format auto-conversion on import

---

## 13. USER EXPERIENCE FEATURES

- Dark mode / Light mode toggle
- Keyboard shortcut cheat sheet overlay (`?` key)
- Undo history panel
- Toast notifications for all async actions
- Drag-to-reorder class list
- Zoom to annotation (double-click annotation in sidebar)
- Image comparison slider (original vs augmented)
- Fullscreen annotation mode
- Auto-save annotation every 30 seconds

---

*VisionForge — Built for the community. Runs on your machine. No account needed.*
