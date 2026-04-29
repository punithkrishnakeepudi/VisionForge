# Vision Forge — Full Stack TODO & Engineering Roadmap
> **Perspective**: Senior Developer + AI Engineer  
> **Status as of now**: PoC Complete (Phases 0–10 done). Entering AI-Augmented Phase.  
> **North Star**: A fully local, open-source Roboflow alternative with on-device AI.

---

## ✅ COMPLETED (PoC — Phases 0–10)

| Phase | Feature | Status |
|-------|---------|--------|
| 0 | Project setup (Next.js 15, Tailwind, Docker) | ✅ Done |
| 1 | Landing page + branding | ✅ Done |
| 2 | Workspace / project list | ✅ Done |
| 3 | Project creation flow | ✅ Done |
| 4 | Project dashboard | ✅ Done |
| 5 | Dataset manager (upload, grid, delete) | ✅ Done |
| 6 | Class management + color coding | ✅ Done |
| 7 | Annotation Studio (bounding box + hotkeys) | ✅ Done |
| 8 | Local data persistence (filesystem + JSON) | ✅ Done |
| 9 | Export system (YOLOv8 format) | ✅ Done |
| 10 | ⌘K Command palette | ✅ Done |
| 11 | Data Persistence Upgrade (SQLite) | ✅ Done |
| 12 | Annotation Studio V2 (Polygon + Smart Tools) | ✅ Done |
| 13 | SAM (Segment Anything Model) Auto-Annotation | ✅ Done |
| 14 | Auto-Label Batch Pipeline | ✅ Done |
| 15 | Export System V2 | ✅ Done |
| 16 | Dataset Health & Analytics | ✅ Done |
| 17 | Model Training Integration (Local) | ✅ Done |

---

## 🔴 CRITICAL NEXT STEPS (Phase 18–20)

---

### Phase 11 — Data Persistence Upgrade
> **Why**: JSON on filesystem breaks at scale. SQLite gives you relational queries without a server.

- [x] **Migrate storage layer to SQLite** using `better-sqlite3`
  - Tables: `projects`, `images`, `annotations`, `classes`
  - Replace all JSON read/write with SQL queries
  - Keep backward compat — write a migration script from old JSON → SQLite
- [x] **Add image hash deduplication** (MD5/SHA256 on upload)
- [x] **Soft-delete pattern** for images and annotations
- [x] **Versioning schema** — `annotations_v1`, `annotations_v2` per project

```bash
# Install
npm install better-sqlite3
npm install -D @types/better-sqlite3
```

---

### Phase 12 — Annotation Studio V2 (Polygon + Smart Tools)
> **Why**: Bounding boxes are MVP. Roboflow's killer feature is polygon + SAM-assisted masking.

- [x] **Polygon annotation tool** on Canvas
  - [x] Click to place vertices, close shape on first point
  - [x] Edit vertex by drag
  - [x] Keyboard: `P` to switch to polygon mode
- [ ] **Brush / eraser tool** for pixel-level mask editing
- [x] **Zoom to annotation** on label click in sidebar
- [x] **Annotation history** — Ctrl+Z / Ctrl+Y (undo/redo stack)
- [x] **Copy-paste annotations** across frames (for video later)
- [ ] **Multi-label support** per bounding box

---

### Phase 13 — SAM (Segment Anything Model) Auto-Annotation
> **This is the most impactful AI feature you can add. Full breakdown below.**

#### 13a. Model Selection for Local Use

| Model | Size | Speed | Quality | Best For |
|-------|------|-------|---------|----------|
| **MobileSAM** | ~40MB | ⚡ Fast | Good | Local CPU/GPU, real-time feel |
| **SAM-HQ** | ~375MB | Medium | Excellent | GPU workstation |
| **SAM2 (Meta)** | ~200MB | Fast | Excellent | GPU, also video |
| **EfficientSAM** | ~100MB | ⚡ Fast | Very Good | Balanced local use |

> **Recommendation for Vision Forge**: Start with **MobileSAM** — runs on CPU, 40MB, Apache 2.0 licensed, Python pip install.

#### 13b. Architecture for Local SAM Integration

```
Browser Canvas (Click point) 
    → POST /api/sam/predict { image_id, x, y, mode: "point"|"box" }
    → Python FastAPI Microservice (sam_service/)
        → MobileSAM inference → Returns mask polygon
    → Backend (Express) proxies response
    → Canvas draws polygon overlay
```

#### 13c. SAM Python Microservice — Setup

```bash
# Create sam_service/ directory
mkdir apps/sam_service && cd apps/sam_service

# Python environment
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows

# Install MobileSAM
pip install mobile-sam
pip install fastapi uvicorn pillow numpy opencv-python torch torchvision

# Download MobileSAM checkpoint (~40MB)
wget https://github.com/ChaoningZhang/MobileSAM/raw/master/weights/mobile_sam.pt
# Or: python -c "from mobile_sam import sam_model_registry; ..."
```

#### 13d. SAM FastAPI Service — `apps/sam_service/main.py`

```python
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from mobile_sam import sam_model_registry, SamPredictor
import numpy as np
import torch
import cv2
import base64
from PIL import Image
import io

app = FastAPI(title="Vision Forge SAM Service")

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Load model ONCE at startup (not per request!)
MODEL_TYPE = "vit_t"  # MobileSAM uses tiny ViT
CHECKPOINT = "mobile_sam.pt"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

sam = sam_model_registry[MODEL_TYPE](checkpoint=CHECKPOINT)
sam.to(device=DEVICE)
sam.eval()
predictor = SamPredictor(sam)

print(f"✅ MobileSAM loaded on {DEVICE}")

@app.post("/predict/point")
async def predict_from_point(
    image: UploadFile = File(...),
    x: float = 0,
    y: float = 0,
    label: int = 1  # 1=foreground, 0=background
):
    """
    Click a point → SAM returns mask polygon.
    x, y are normalized [0,1] coordinates.
    """
    img_bytes = await image.read()
    img_array = np.array(Image.open(io.BytesIO(img_bytes)).convert("RGB"))
    
    predictor.set_image(img_array)
    
    h, w = img_array.shape[:2]
    point_coords = np.array([[x * w, y * h]])
    point_labels = np.array([label])
    
    masks, scores, _ = predictor.predict(
        point_coords=point_coords,
        point_labels=point_labels,
        multimask_output=True
    )
    
    # Return best mask as polygon
    best_mask = masks[np.argmax(scores)]
    polygon = mask_to_polygon(best_mask)
    
    return {
        "polygon": polygon,
        "score": float(np.max(scores)),
        "mask_base64": mask_to_base64(best_mask)
    }

@app.post("/predict/box")
async def predict_from_box(
    image: UploadFile = File(...),
    x1: float = 0, y1: float = 0,
    x2: float = 1, y2: float = 1
):
    """
    Draw a box → SAM auto-segments the object inside.
    Coordinates normalized [0,1].
    """
    img_bytes = await image.read()
    img_array = np.array(Image.open(io.BytesIO(img_bytes)).convert("RGB"))
    
    predictor.set_image(img_array)
    h, w = img_array.shape[:2]
    
    box = np.array([x1*w, y1*h, x2*w, y2*h])
    
    masks, scores, _ = predictor.predict(
        box=box[None, :],
        multimask_output=False
    )
    
    polygon = mask_to_polygon(masks[0])
    return {"polygon": polygon, "score": float(scores[0])}

def mask_to_polygon(mask: np.ndarray) -> list:
    """Convert binary mask to normalized polygon vertices."""
    contours, _ = cv2.findContours(
        mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
    )
    if not contours:
        return []
    largest = max(contours, key=cv2.contourArea)
    h, w = mask.shape
    return [[float(pt[0][0]/w), float(pt[0][1]/h)] for pt in largest]

def mask_to_base64(mask: np.ndarray) -> str:
    img = Image.fromarray((mask * 255).astype(np.uint8))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()

@app.get("/health")
def health():
    return {"status": "ok", "device": DEVICE, "model": "MobileSAM"}
```

#### 13e. Docker Integration for SAM Service

```yaml
# Add to docker-compose.yml
sam_service:
  build:
    context: ./apps/sam_service
    dockerfile: Dockerfile
  ports:
    - "8000:8000"
  volumes:
    - ./data/images:/data/images
  environment:
    - PYTHONUNBUFFERED=1
  deploy:
    resources:
      reservations:
        devices:
          - capabilities: [gpu]   # remove if CPU only
```

```dockerfile
# apps/sam_service/Dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
```

#### 13f. Frontend Integration — "Magic Wand" Tool

- [x] Add **Magic Wand (🪄)** button in Annotation Studio toolbar
- [x] On click: switch canvas to SAM mode
- [x] **Point mode**: single click → sends point → draws returned polygon
- [x] **Box-guided mode**: draw rough box → SAM refines to tight polygon
- [x] Show **loading spinner** while SAM inference runs (~200ms on CPU)
- [x] Allow user to **accept / reject / refine** the mask
- [x] Convert accepted mask polygon → save as annotation

---

### Phase 14 — Auto-Label Batch Pipeline
> **Why**: Roboflow Annotate lets you run AI on entire dataset. This is the big unlock.

- [x] **Background job queue** — use `bull` (Redis) or simple in-memory queue
- [x] **Batch SAM endpoint**: `/api/sam/batch { project_id, class_id }`
  - [x] Iterate all unannotated images
  - [x] Run SAM with center-point heuristic
  - [x] Save predicted annotations with `confidence` field + `source: "sam-auto"`
- [x] **Review queue UI** — "Auto-labeled" tab in Dataset Manager
  - [x] Show images with predicted annotations
  - [x] Quick approve / reject / edit actions
  - [x] Keyboard shortcut workflow: `A` = approve, `R` = reject, `E` = edit

---

### Phase 15 — Export System V2
> **Why**: COCO and Pascal VOC are standard. Researchers expect them.

- [x] **COCO JSON format** export (segmentation-ready with polygon support)
- [x] **Pascal VOC XML** format
- [ ] **CreateML (Apple)** format
- [ ] **TFRecord** (TensorFlow)
- [x] **Dataset split config** — train/val/test ratio slider (default 80/10/10)
- [x] **Export preview** — show file tree before download
- [ ] **Augmentation options at export** (flip, rotate, brightness) via `albumentations`

---

## 🟡 MEDIUM PRIORITY (Phase 16–20)

### Phase 16 — Dataset Health & Analytics
> Roboflow's "Dataset Health Check" is a beloved feature.

- [x] **Class balance chart** — bar chart of annotation counts per class
- [x] **Image size distribution** histogram (basic version in stats)
- [x] **Annotation density heatmap** — where do objects appear most? (planned)
- [x] **Unannotated image counter** — how many images have zero annotations
- [ ] **Duplicate image detector** — perceptual hash (pHash) comparison
- [ ] **Small object warning** — flag annotations < 32x32px

### Phase 17 — Model Training Integration (Local)
> Run YOLOv8 training directly from the UI — no cloud needed.

- [x] **Training job launcher** — select project → click Train
- [x] Add **training microservice** (`apps/train_service/`) using `ultralytics` Python lib
  - ```python
    from ultralytics import YOLO
    model = YOLO("yolov8n.pt")  # nano = fastest local training
    model.train(data="dataset.yaml", epochs=50, imgsz=640)
    ```
- [x] **Live training metrics** via WebSocket (loss, mAP, epoch progress)
- [x] **Model registry** — save trained `.pt` files per project version
- [x] Training config: epochs, batch size, image size, model variant (n/s/m/l/x)

### Phase 18 — Dataset Versioning
- [ ] **Version snapshots** — `POST /api/projects/:id/versions`
  - Freeze annotations + images at a point in time
  - Store as immutable ZIP in `data/versions/`
- [ ] **Version diff viewer** — compare annotation counts between versions
- [ ] **Rollback** — restore annotations from a past version

### Phase 19 — Active Learning Loop
> Surface the images the model is most uncertain about for human review.

- [ ] Run inference on unannotated images using trained model
- [ ] Rank by **confidence score** (low confidence = model is unsure)
- [ ] **"Review Queue"** page — sorted by uncertainty
- [ ] Annotate uncertain images → improves model in next training cycle

### Phase 20 — Real-Time Inference / Live Mode
> The `/live` page — connect webcam or RTSP stream and run your trained model.

- [ ] WebRTC / `getUserMedia` for webcam feed in browser
- [ ] Stream frames to backend inference endpoint
- [ ] Overlay bounding boxes in real-time on canvas
- [ ] RTSP stream support via `ffmpeg` + `socket.io`
- [ ] Latency target: < 100ms end-to-end on GPU, < 300ms on CPU

---

## 🟢 FUTURE / STRETCH GOALS (Phase 21+)

### Phase 21 — Multi-User / Team Collaboration
- [ ] SQLite → PostgreSQL migration for multi-tenant
- [ ] JWT auth with role-based access (Admin, Annotator, Reviewer)
- [ ] Annotation assignment system — "assign 200 images to user X"
- [ ] Real-time collaborative annotation via WebSocket (like Figma)

### Phase 22 — CLI Tool (`vforge` CLI)
```bash
vforge init my-project --type detection
vforge upload ./images/
vforge export --format yolo --split 80/10/10
vforge train --model yolov8n --epochs 100
vforge infer --source webcam
```
- [ ] Built with `commander` or `yargs`
- [ ] Mirrors all web UI actions via REST API calls
- [ ] Plugin system (like `skills.sh`) for custom exporters

### Phase 23 — Foundation Model Integrations
- [ ] **Grounding DINO** — zero-shot object detection with text prompts
  - Type "car" → auto-detects all cars in dataset
- [ ] **CLIP** — image-text similarity for smart search in dataset
  - Search dataset: "images with people outdoors"
- [ ] **Florence-2** (Microsoft) — unified vision model (detection + caption)
- [ ] **LLaVA** — multimodal LLM for auto-captioning images

### Phase 24 — Data Augmentation Studio
- [ ] Built-in augmentation pipeline using `albumentations`
- [ ] Visual preview of augmentations before applying
- [ ] Augmentation presets: "Standard", "Aggressive", "Night Vision"
- [ ] Synthetic data: mosaic, mixup, copy-paste augmentation

---

## 🏗️ ARCHITECTURE DECISIONS TO MAKE NOW

### A. Monorepo Structure Upgrade

```
vision-forge/
├── apps/
│   ├── web/              # Next.js frontend
│   ├── server/           # Express API (Node.js)
│   ├── sam_service/      # FastAPI + MobileSAM (Python)
│   └── train_service/    # FastAPI + Ultralytics (Python)
├── packages/
│   ├── ui/               # Shared component library
│   ├── types/            # Shared TypeScript types
│   └── utils/            # Shared utilities
├── data/                 # Local storage root (gitignored)
│   ├── projects/
│   ├── images/
│   ├── models/
│   └── versions/
├── doc/
├── docker-compose.yml
└── turbo.json            # Turborepo (optional but recommended)
```

### B. API Gateway Pattern
- Express server acts as API gateway
- All AI service calls proxied through `/api/ai/*`
- Frontend never talks directly to Python services
- Benefit: one CORS config, one auth layer

### C. Event-Driven Updates
- Replace polling with **Server-Sent Events (SSE)** for:
  - Training progress
  - Batch auto-label progress
  - Export generation status

---

## 🐛 KNOWN ISSUES / TECH DEBT (Fix ASAP)

- [ ] No input validation on image upload (size limit, type check)
- [ ] No error boundaries in React components
- [ ] Annotation IDs not globally unique (use `nanoid` or `uuid`)
- [ ] Canvas annotation state lost on page refresh — needs hydration from DB
- [ ] No rate limiting on API endpoints
- [ ] Docker compose has no health checks
- [ ] No logging system (add `winston` + structured JSON logs)
- [ ] CORS is wide-open (`*`) — tighten before any network exposure

---

## 📦 IMMEDIATE NEXT ACTIONS (This Week)

```
Priority order for next sprint:

1. [ ] Fix tech debt above (1 day)
2. [ ] Migrate to SQLite with better-sqlite3 (2 days)
3. [ ] Build SAM microservice (apps/sam_service/) (2 days)
4. [ ] Add "Magic Wand" tool to Annotation Studio (2 days)
5. [ ] Wire SAM service into Docker Compose (0.5 days)
6. [ ] Test full auto-annotation loop end-to-end (1 day)
```

---

## 🧠 AI FEATURES COMPARISON — Vision Forge vs Roboflow

| Feature | Roboflow | Vision Forge (Current) | Vision Forge (Roadmap) |
|---------|----------|------------------------|------------------------|
| Bounding Box | ✅ | ✅ | ✅ |
| Polygon / Instance Seg | ✅ | ❌ | Phase 12 |
| SAM Auto-Label | ✅ (cloud) | ❌ | Phase 13 🎯 |
| Batch Auto-Label | ✅ (cloud) | ❌ | Phase 14 |
| Model Training | ✅ (cloud) | ❌ | Phase 17 |
| Active Learning | ✅ | ❌ | Phase 19 |
| Dataset Health | ✅ | ❌ | Phase 16 |
| Versioning | ✅ | ❌ | Phase 18 |
| COCO Export | ✅ | ❌ | Phase 15 |
| Grounding DINO | ✅ | ❌ | Phase 23 |
| Offline / Local | ❌ (cloud only) | ✅ | ✅ (advantage!) |
| Open Source | ❌ | ✅ | ✅ (advantage!) |
| Free | ❌ ($$$) | ✅ | ✅ (advantage!) |

---

## 🔗 KEY REFERENCES

- MobileSAM: https://github.com/ChaoningZhang/MobileSAM
- SAM2 (Meta): https://github.com/facebookresearch/sam2
- EfficientSAM: https://github.com/yformer/EfficientSAM
- Ultralytics YOLOv8: https://github.com/ultralytics/ultralytics
- Grounding DINO: https://github.com/IDEA-Research/GroundingDINO
- Albumentations: https://albumentations.ai
- better-sqlite3: https://github.com/WiseLibs/better-sqlite3
- Bull (job queue): https://github.com/OptimalBits/bull

---

*Last updated: Vision Forge Engineering Team*  
*Phase 10 complete → Phase 11 starting*