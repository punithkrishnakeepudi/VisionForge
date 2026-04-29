# Vision Forge — AI Implementation Plan
> **Stack chosen**: EfficientSAM + YOLOv8 (Ultralytics) + FastAPI  
> **Features**: Magic Wand · Batch Auto-Label · Dataset Health · Active Learning · Local Training  
> **Principle**: Everything runs on your machine. No cloud. No API keys. No cost.

---

## 📁 NEW DIRECTORY STRUCTURE

```
vision-forge/
├── apps/
│   ├── web/                    # Next.js frontend
│   ├── server/                 # Express API (Node.js) ← proxy layer
│   ├── ai_service/             # ← NEW: FastAPI (EfficientSAM + YOLO)
│   │   ├── main.py             # FastAPI app entry
│   │   ├── routers/
│   │   │   ├── sam.py          # EfficientSAM endpoints
│   │   │   ├── train.py        # YOLOv8 training endpoints
│   │   │   ├── infer.py        # Active learning inference
│   │   │   └── health.py       # Dataset analytics
│   │   ├── core/
│   │   │   ├── sam_engine.py   # SAM model wrapper
│   │   │   ├── yolo_engine.py  # YOLO training wrapper
│   │   │   └── analytics.py    # Health check logic
│   │   ├── requirements.txt
│   │   └── Dockerfile
├── data/
│   ├── projects/
│   ├── images/
│   ├── models/                 # ← Trained .pt files live here
│   │   └── efficientSam/       # ← EfficientSAM weights
│   └── versions/
└── docker-compose.yml
```

---

## 🧠 FEATURE 1: EfficientSAM — Magic Wand Tool

### Why EfficientSAM over MobileSAM?
- **2x better mask quality** on complex shapes
- **ONNX export ready** — can run in browser via ONNX Runtime Web in future
- **100MB checkpoint** vs 40MB MobileSAM — acceptable tradeoff for quality
- MIT Licensed — fully open source safe

---

### Step 1: Python AI Service Setup

```bash
# Create service
mkdir apps/ai_service && cd apps/ai_service
python -m venv venv && source venv/bin/activate

# Install dependencies
pip install fastapi uvicorn python-multipart pillow numpy opencv-python torch torchvision
pip install git+https://github.com/yformer/EfficientSAM.git

# Download EfficientSAM weights (~100MB)
python -c "
import torch
from efficient_sam.build_efficient_sam import build_efficient_sam_vits
model = build_efficient_sam_vits()  # auto-downloads weights
torch.save(model.state_dict(), 'efficient_sam_vits.pt')
print('Weights saved.')
"
```

---

### Step 2: `apps/ai_service/requirements.txt`

```text
fastapi==0.111.0
uvicorn[standard]==0.30.1
python-multipart==0.0.9
pillow==10.3.0
numpy==1.26.4
opencv-python-headless==4.9.0.80
torch==2.3.0
torchvision==0.18.0
ultralytics==8.2.0
scikit-learn==1.5.0
imagehash==4.3.1
```

---

### Step 3: `apps/ai_service/core/sam_engine.py`

```python
"""
EfficientSAM Engine — loads once, serves forever.
Wraps EfficientSAM with a clean predict API.
"""

import torch
import numpy as np
import cv2
from PIL import Image
import io
import base64
from typing import Optional
from efficient_sam.build_efficient_sam import build_efficient_sam_vits

class SAMEngine:
    def __init__(self, checkpoint_path: str = "efficient_sam_vits.pt"):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"[SAM] Loading EfficientSAM on {self.device}...")
        
        self.model = build_efficient_sam_vits()
        state = torch.load(checkpoint_path, map_location=self.device)
        self.model.load_state_dict(state)
        self.model.to(self.device)
        self.model.eval()
        
        self._cached_image_id: Optional[str] = None
        self._cached_embedding = None
        
        print(f"[SAM] ✅ Ready.")

    def predict_from_point(
        self,
        image_bytes: bytes,
        image_id: str,
        x_norm: float,    # normalized [0.0, 1.0]
        y_norm: float,
        foreground: bool = True
    ) -> dict:
        img_array = self._decode_image(image_bytes)
        h, w = img_array.shape[:2]
        
        # Point in pixel coords
        px = x_norm * w
        py = y_norm * h

        with torch.no_grad():
            img_tensor = self._to_tensor(img_array)
            points = torch.tensor([[[[px, py]]]], dtype=torch.float32).to(self.device)
            labels = torch.tensor([[[1 if foreground else 0]]], dtype=torch.int32).to(self.device)
            
            predicted_logits, predicted_iou = self.model(
                img_tensor, points, labels
            )
        
        # Pick best mask from the 3 candidates
        mask = torch.ge(predicted_logits[0, 0, :, :, :], 0).cpu().numpy()
        iou_scores = predicted_iou[0, 0, :].cpu().numpy()
        best_idx = np.argmax(iou_scores)
        best_mask = mask[best_idx]
        
        polygon = self._mask_to_polygon(best_mask, w, h)
        overlay = self._mask_to_base64(best_mask)

        return {
            "polygon": polygon,
            "iou_score": float(iou_scores[best_idx]),
            "mask_overlay": overlay,
            "image_size": {"width": w, "height": h}
        }

    def predict_from_box(
        self,
        image_bytes: bytes,
        x1_norm: float, y1_norm: float,
        x2_norm: float, y2_norm: float
    ) -> dict:
        img_array = self._decode_image(image_bytes)
        h, w = img_array.shape[:2]

        x1, y1, x2, y2 = x1_norm*w, y1_norm*h, x2_norm*w, y2_norm*h
        
        with torch.no_grad():
            img_tensor = self._to_tensor(img_array)
            # Box as 2 corner points with labels [2,3] = box corners in EfficientSAM
            points = torch.tensor([[[[x1, y1], [x2, y2]]]], dtype=torch.float32).to(self.device)
            labels = torch.tensor([[[2, 3]]], dtype=torch.int32).to(self.device)

            predicted_logits, predicted_iou = self.model(
                img_tensor, points, labels
            )

        mask = torch.ge(predicted_logits[0, 0, 0, :, :], 0).cpu().numpy()
        iou_scores = predicted_iou[0, 0, :].cpu().numpy()
        
        polygon = self._mask_to_polygon(mask, w, h)
        overlay = self._mask_to_base64(mask)

        return {
            "polygon": polygon,
            "iou_score": float(np.max(iou_scores)),
            "mask_overlay": overlay,
            "image_size": {"width": w, "height": h}
        }

    # ── Helpers ──────────────────────────────────────────────────────────────

    def _decode_image(self, image_bytes: bytes) -> np.ndarray:
        return np.array(Image.open(io.BytesIO(image_bytes)).convert("RGB"))

    def _to_tensor(self, img: np.ndarray) -> torch.Tensor:
        img_t = torch.tensor(img).permute(2, 0, 1).float() / 255.0
        return img_t.unsqueeze(0).to(self.device)

    def _mask_to_polygon(self, mask: np.ndarray, w: int, h: int) -> list:
        """Binary mask → normalized polygon vertices (simplified)."""
        contours, _ = cv2.findContours(
            mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )
        if not contours:
            return []
        largest = max(contours, key=cv2.contourArea)
        # Simplify polygon — reduce vertex count for storage
        epsilon = 0.005 * cv2.arcLength(largest, True)
        simplified = cv2.approxPolyDP(largest, epsilon, True)
        return [[float(pt[0][0] / w), float(pt[0][1] / h)] for pt in simplified]

    def _mask_to_base64(self, mask: np.ndarray) -> str:
        """RGBA mask with 40% opacity green overlay."""
        rgba = np.zeros((*mask.shape, 4), dtype=np.uint8)
        rgba[mask] = [34, 197, 94, 100]  # green, 40% alpha
        img = Image.fromarray(rgba, mode="RGBA")
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return base64.b64encode(buf.getvalue()).decode()


# ── Singleton — loaded once when service starts ───────────────────────────────
_engine: Optional[SAMEngine] = None

def get_sam_engine() -> SAMEngine:
    global _engine
    if _engine is None:
        _engine = SAMEngine()
    return _engine
```

---

### Step 4: `apps/ai_service/routers/sam.py`

```python
from fastapi import APIRouter, File, UploadFile, Depends, Form
from core.sam_engine import get_sam_engine, SAMEngine

router = APIRouter(prefix="/sam", tags=["SAM Auto-Annotation"])

@router.post("/point")
async def predict_point(
    image: UploadFile = File(...),
    image_id: str = Form(...),
    x: float = Form(...),       # normalized [0, 1]
    y: float = Form(...),       # normalized [0, 1]
    foreground: bool = Form(True),
    engine: SAMEngine = Depends(get_sam_engine)
):
    """
    Magic Wand — single click → auto-segment.
    Called on every canvas click in SAM mode.
    """
    image_bytes = await image.read()
    return engine.predict_from_point(image_bytes, image_id, x, y, foreground)


@router.post("/box")
async def predict_box(
    image: UploadFile = File(...),
    x1: float = Form(...), y1: float = Form(...),
    x2: float = Form(...), y2: float = Form(...),
    engine: SAMEngine = Depends(get_sam_engine)
):
    """
    Box-guided segmentation — draw rough bbox → tight polygon.
    Better accuracy than single point for complex objects.
    """
    image_bytes = await image.read()
    return engine.predict_from_box(image_bytes, x1, y1, x2, y2)


@router.get("/status")
def sam_status(engine: SAMEngine = Depends(get_sam_engine)):
    import torch
    return {
        "model": "EfficientSAM-ViT-S",
        "device": engine.device,
        "cuda_available": torch.cuda.is_available(),
        "ready": True
    }
```

---

### Step 5: Magic Wand — Frontend Canvas Hook (`apps/web/hooks/useSAM.ts`)

```typescript
import { useState, useCallback } from "react";

interface SAMResult {
  polygon: [number, number][];   // normalized vertices
  iou_score: number;
  mask_overlay: string;          // base64 PNG
  image_size: { width: number; height: number };
}

interface SAMState {
  isActive: boolean;
  isLoading: boolean;
  pendingPolygon: [number, number][] | null;
  pendingOverlay: string | null;
  score: number | null;
}

export function useSAM(imageId: string) {
  const [state, setState] = useState<SAMState>({
    isActive: false,
    isLoading: false,
    pendingPolygon: null,
    pendingOverlay: null,
    score: null,
  });

  /**
   * Called when user clicks on canvas in SAM mode.
   * xNorm, yNorm: click position normalized to image [0,1]
   */
  const predictFromPoint = useCallback(
    async (
      imageFile: File,
      xNorm: number,
      yNorm: number,
      foreground = true
    ) => {
      setState((s) => ({ ...s, isLoading: true, pendingPolygon: null }));

      const formData = new FormData();
      formData.append("image", imageFile);
      formData.append("image_id", imageId);
      formData.append("x", String(xNorm));
      formData.append("y", String(yNorm));
      formData.append("foreground", String(foreground));

      try {
        const res = await fetch("/api/ai/sam/point", {
          method: "POST",
          body: formData,
        });
        const data: SAMResult = await res.json();
        setState((s) => ({
          ...s,
          isLoading: false,
          pendingPolygon: data.polygon,
          pendingOverlay: data.mask_overlay,
          score: data.iou_score,
        }));
      } catch (err) {
        console.error("[SAM] Prediction failed:", err);
        setState((s) => ({ ...s, isLoading: false }));
      }
    },
    [imageId]
  );

  /**
   * Called when user draws a rough bbox in SAM mode.
   */
  const predictFromBox = useCallback(
    async (
      imageFile: File,
      x1: number, y1: number,
      x2: number, y2: number
    ) => {
      setState((s) => ({ ...s, isLoading: true }));

      const formData = new FormData();
      formData.append("image", imageFile);
      formData.append("x1", String(x1));
      formData.append("y1", String(y1));
      formData.append("x2", String(x2));
      formData.append("y2", String(y2));

      try {
        const res = await fetch("/api/ai/sam/box", {
          method: "POST",
          body: formData,
        });
        const data: SAMResult = await res.json();
        setState((s) => ({
          ...s,
          isLoading: false,
          pendingPolygon: data.polygon,
          pendingOverlay: data.mask_overlay,
          score: data.iou_score,
        }));
      } catch (err) {
        setState((s) => ({ ...s, isLoading: false }));
      }
    },
    []
  );

  const activate = () => setState((s) => ({ ...s, isActive: true }));
  const deactivate = () =>
    setState({
      isActive: false,
      isLoading: false,
      pendingPolygon: null,
      pendingOverlay: null,
      score: null,
    });

  /** Accept pending mask → converts to annotation */
  const accept = () => {
    const polygon = state.pendingPolygon;
    setState((s) => ({ ...s, pendingPolygon: null, pendingOverlay: null }));
    return polygon; // caller saves it as annotation
  };

  const reject = () =>
    setState((s) => ({ ...s, pendingPolygon: null, pendingOverlay: null }));

  return { state, predictFromPoint, predictFromBox, activate, deactivate, accept, reject };
}
```

---

### Step 6: Canvas Integration (`AnnotationStudio.tsx` — key additions)

```typescript
// In your existing AnnotationStudio component, add:

const sam = useSAM(currentImage.id);

// Toolbar button — keyboard shortcut: W
const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === "w" || e.key === "W") {
    sam.state.isActive ? sam.deactivate() : sam.activate();
  }
  if (e.key === "Enter" && sam.state.pendingPolygon) {
    const polygon = sam.accept();
    saveAnnotation({ type: "polygon", vertices: polygon, classId: selectedClass });
  }
  if (e.key === "Escape") sam.reject();
};

// Canvas click handler — when SAM mode is active
const handleCanvasClick = async (e: React.MouseEvent<HTMLCanvasElement>) => {
  if (!sam.state.isActive) return; // normal annotation mode

  const rect = canvasRef.current!.getBoundingClientRect();
  const xNorm = (e.clientX - rect.left) / rect.width;
  const yNorm = (e.clientY - rect.top) / rect.height;

  // Fetch the current image file (cached via ref or state)
  await sam.predictFromPoint(currentImageFile, xNorm, yNorm, !e.altKey);
  // Alt+Click = mark as background point
};

// Draw pending SAM overlay on canvas
useEffect(() => {
  if (!sam.state.pendingOverlay || !canvasRef.current) return;
  const canvas = canvasRef.current;
  const ctx = canvas.getContext("2d")!;
  const img = new Image();
  img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.src = `data:image/png;base64,${sam.state.pendingOverlay}`;
}, [sam.state.pendingOverlay]);

// Toolbar UI
<button
  onClick={() => sam.state.isActive ? sam.deactivate() : sam.activate()}
  className={`toolbar-btn ${sam.state.isActive ? "ring-2 ring-purple-500" : ""}`}
  title="Magic Wand — EfficientSAM (W)"
>
  🪄
  {sam.state.isLoading && <span className="loading-spinner" />}
</button>

{/* Accept/Reject bar — shown when SAM returns a mask */}
{sam.state.pendingPolygon && (
  <div className="sam-confirm-bar">
    <span>IoU: {(sam.state.score! * 100).toFixed(0)}%</span>
    <button onClick={() => saveAnnotation({ polygon: sam.accept() })}>
      ✓ Accept (Enter)
    </button>
    <button onClick={sam.reject}>✗ Reject (Esc)</button>
  </div>
)}
```

---

## 🏭 FEATURE 2: Batch Auto-Label Pipeline

### Architecture

```
UI: "Auto-Label Project" button
  → POST /api/ai/batch/start { project_id, class_hints[] }
  → Express → FastAPI /batch/start
  → FastAPI spawns background task (asyncio)
      → For each unannotated image:
          1. Load image
          2. Detect objects (grid sampling or YOLO pre-trained)  
          3. Run EfficientSAM on each detection
          4. Save polygon annotation with source: "efficientSAM-auto"
      → SSE stream: progress updates back to UI
  → UI shows progress bar
  → Review queue appears when done
```

---

### `apps/ai_service/routers/batch.py`

```python
import asyncio
import os
import json
from pathlib import Path
from fastapi import APIRouter, BackgroundTasks
from fastapi.responses import StreamingResponse
from core.sam_engine import get_sam_engine
import cv2
import numpy as np

router = APIRouter(prefix="/batch", tags=["Batch Auto-Label"])

# In-memory job tracker (use Redis in production)
jobs: dict[str, dict] = {}

@router.post("/start")
async def start_batch(
    background_tasks: BackgroundTasks,
    project_id: str,
    images_dir: str,      # path on server filesystem
    annotations_dir: str,
    confidence_threshold: float = 0.7
):
    job_id = f"job_{project_id}_{int(asyncio.get_event_loop().time())}"
    jobs[job_id] = {"status": "queued", "progress": 0, "total": 0, "results": []}
    
    background_tasks.add_task(
        run_batch_labeling,
        job_id, images_dir, annotations_dir, confidence_threshold
    )
    return {"job_id": job_id}


@router.get("/progress/{job_id}")
async def stream_progress(job_id: str):
    """Server-Sent Events stream — frontend listens to this."""
    async def event_stream():
        while True:
            job = jobs.get(job_id, {})
            data = json.dumps(job)
            yield f"data: {data}\n\n"
            
            if job.get("status") in ("done", "error"):
                break
            await asyncio.sleep(0.5)
    
    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}
    )


async def run_batch_labeling(
    job_id: str,
    images_dir: str,
    annotations_dir: str,
    confidence_threshold: float
):
    engine = get_sam_engine()
    image_paths = list(Path(images_dir).glob("*.{jpg,jpeg,png,webp}"))
    
    jobs[job_id]["total"] = len(image_paths)
    jobs[job_id]["status"] = "running"
    
    for i, img_path in enumerate(image_paths):
        try:
            img_bytes = img_path.read_bytes()
            img_array = cv2.imdecode(np.frombuffer(img_bytes, np.uint8), cv2.IMREAD_COLOR)
            h, w = img_array.shape[:2]

            # Strategy: grid sampling — try 9 points across the image
            # In Phase 19, replace this with YOLO inference for smarter points
            grid_points = [
                (0.25, 0.25), (0.5, 0.25), (0.75, 0.25),
                (0.25, 0.5),  (0.5, 0.5),  (0.75, 0.5),
                (0.25, 0.75), (0.5, 0.75), (0.75, 0.75),
            ]
            
            annotations = []
            seen_areas = []  # avoid duplicate masks
            
            for x_norm, y_norm in grid_points:
                result = engine.predict_from_point(img_bytes, str(img_path), x_norm, y_norm)
                
                if result["iou_score"] < confidence_threshold:
                    continue
                
                polygon = result["polygon"]
                if not polygon or len(polygon) < 4:
                    continue
                
                # Deduplicate: skip if centroid is close to existing annotation
                cx = sum(p[0] for p in polygon) / len(polygon)
                cy = sum(p[1] for p in polygon) / len(polygon)
                if any(abs(cx - sx) < 0.1 and abs(cy - sy) < 0.1 for sx, sy in seen_areas):
                    continue
                
                seen_areas.append((cx, cy))
                annotations.append({
                    "id": f"auto_{i}_{len(annotations)}",
                    "type": "polygon",
                    "vertices": polygon,
                    "class_id": None,           # human assigns class in review
                    "confidence": result["iou_score"],
                    "source": "efficientSAM-auto",
                    "status": "pending_review"  # ← key field for review queue
                })
            
            # Save to annotations dir
            ann_file = Path(annotations_dir) / f"{img_path.stem}.json"
            with open(ann_file, "w") as f:
                json.dump({"image": str(img_path), "annotations": annotations}, f)
            
            jobs[job_id]["progress"] = i + 1
            jobs[job_id]["results"].append({
                "image": img_path.name,
                "annotation_count": len(annotations)
            })

        except Exception as e:
            jobs[job_id]["results"].append({"image": img_path.name, "error": str(e)})
    
    jobs[job_id]["status"] = "done"
```

---

### Frontend: Batch Auto-Label UI (`BatchLabelPanel.tsx`)

```typescript
"use client";
import { useState, useEffect, useRef } from "react";

export function BatchLabelPanel({ projectId }: { projectId: string }) {
  const [jobId, setJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0, status: "idle" });
  const eventSourceRef = useRef<EventSource | null>(null);

  const startBatch = async () => {
    const res = await fetch("/api/ai/batch/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: projectId }),
    });
    const { job_id } = await res.json();
    setJobId(job_id);
    
    // Subscribe to SSE progress
    const es = new EventSource(`/api/ai/batch/progress/${job_id}`);
    eventSourceRef.current = es;
    
    es.onmessage = (e) => {
      const job = JSON.parse(e.data);
      setProgress({ done: job.progress, total: job.total, status: job.status });
      if (job.status === "done") es.close();
    };
  };

  const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6 space-y-4">
      <h3 className="text-lg font-semibold text-white">⚡ Batch Auto-Label</h3>
      <p className="text-sm text-white/60">
        EfficientSAM will segment objects across your entire dataset.
        You review and assign classes afterward.
      </p>

      {progress.status === "idle" && (
        <button
          onClick={startBatch}
          className="w-full py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-medium"
        >
          Start Auto-Labeling
        </button>
      )}

      {progress.status === "running" && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-white/70">
            <span>Processing images...</span>
            <span>{progress.done} / {progress.total}</span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-2">
            <div
              className="bg-purple-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-xs text-white/40">
            ~{Math.ceil((progress.total - progress.done) * 0.3)}s remaining
          </p>
        </div>
      )}

      {progress.status === "done" && (
        <div className="text-green-400 font-medium">
          ✅ {progress.total} images processed → Go to Review Queue
        </div>
      )}
    </div>
  );
}
```

---

## 📊 FEATURE 3: Dataset Health Check

### `apps/ai_service/core/analytics.py`

```python
"""
Dataset health analytics — runs entirely locally.
No external calls. Pure numpy/opencv/imagehash.
"""

import os
import json
import numpy as np
import cv2
import imagehash
from PIL import Image
from pathlib import Path
from collections import defaultdict
from typing import Any

def compute_dataset_health(images_dir: str, annotations_dir: str) -> dict:
    image_paths = list(Path(images_dir).glob("*.[jp][pn][ge]*"))
    
    results = {
        "total_images": len(image_paths),
        "annotated_count": 0,
        "unannotated_count": 0,
        "class_distribution": {},
        "annotation_density_heatmap": [],
        "image_size_stats": {},
        "small_object_warnings": [],
        "duplicate_groups": [],
        "health_score": 100,
        "warnings": [],
    }
    
    sizes = []
    all_annotations = []
    class_counts = defaultdict(int)
    hashes = {}
    duplicate_groups = defaultdict(list)
    
    for img_path in image_paths:
        ann_path = Path(annotations_dir) / f"{img_path.stem}.json"
        
        # Check annotation status
        if ann_path.exists():
            with open(ann_path) as f:
                ann_data = json.load(f)
            annotations = ann_data.get("annotations", [])
            
            if annotations:
                results["annotated_count"] += 1
                for ann in annotations:
                    class_id = ann.get("class_id", "unknown")
                    class_counts[str(class_id)] += 1
                    all_annotations.append(ann)
                    
                    # Small object check
                    if ann.get("type") == "bbox":
                        bw = ann.get("width", 1)
                        bh = ann.get("height", 1)
                        if bw < 0.05 and bh < 0.05:  # < 5% of image
                            results["small_object_warnings"].append({
                                "image": img_path.name,
                                "annotation_id": ann.get("id"),
                                "size_pct": round(bw * bh * 100, 3)
                            })
            else:
                results["unannotated_count"] += 1
        else:
            results["unannotated_count"] += 1
        
        # Image size stats
        try:
            img = cv2.imread(str(img_path))
            if img is not None:
                h, w = img.shape[:2]
                sizes.append({"width": w, "height": h, "mp": (w * h) / 1_000_000})
        except Exception:
            pass
        
        # Perceptual hash for duplicate detection
        try:
            pil_img = Image.open(img_path).convert("L").resize((32, 32))
            phash = str(imagehash.phash(pil_img))
            if phash in hashes:
                duplicate_groups[phash].append(img_path.name)
                duplicate_groups[phash].append(hashes[phash])
            else:
                hashes[phash] = img_path.name
        except Exception:
            pass
    
    # Compile results
    results["class_distribution"] = dict(class_counts)
    results["duplicate_groups"] = [
        list(set(group)) for group in duplicate_groups.values()
    ]
    
    if sizes:
        widths = [s["width"] for s in sizes]
        heights = [s["height"] for s in sizes]
        results["image_size_stats"] = {
            "mean_width": int(np.mean(widths)),
            "mean_height": int(np.mean(heights)),
            "min_width": int(np.min(widths)),
            "max_width": int(np.max(widths)),
            "size_variance": "mixed" if np.std(widths) > 100 else "uniform"
        }
    
    # Annotation density heatmap — 10x10 grid
    grid = np.zeros((10, 10), dtype=int)
    for ann in all_annotations:
        if ann.get("type") == "bbox":
            cx = ann.get("x", 0) + ann.get("width", 0) / 2
            cy = ann.get("y", 0) + ann.get("height", 0) / 2
        elif ann.get("vertices"):
            pts = ann["vertices"]
            cx = sum(p[0] for p in pts) / len(pts)
            cy = sum(p[1] for p in pts) / len(pts)
        else:
            continue
        
        gx = min(int(cx * 10), 9)
        gy = min(int(cy * 10), 9)
        grid[gy][gx] += 1
    
    results["annotation_density_heatmap"] = grid.tolist()

    # Health score deductions
    score = 100
    unannotated_pct = results["unannotated_count"] / max(results["total_images"], 1)
    if unannotated_pct > 0.3:
        score -= 20
        results["warnings"].append(f"{int(unannotated_pct*100)}% images have no annotations")
    
    if results["duplicate_groups"]:
        score -= 10
        results["warnings"].append(f"{len(results['duplicate_groups'])} duplicate image groups found")
    
    if results["small_object_warnings"]:
        score -= 5
        results["warnings"].append(f"{len(results['small_object_warnings'])} annotations are very small (<5% image area)")
    
    if class_counts:
        counts = list(class_counts.values())
        imbalance_ratio = max(counts) / max(min(counts), 1)
        if imbalance_ratio > 10:
            score -= 15
            results["warnings"].append(f"Severe class imbalance: {imbalance_ratio:.0f}x ratio")
    
    results["health_score"] = max(score, 0)
    return results
```

### Health Dashboard UI (key component)

```typescript
// HealthDashboard.tsx — renders the analytics returned from above

interface HealthData {
  health_score: number;
  total_images: number;
  annotated_count: number;
  class_distribution: Record<string, number>;
  annotation_density_heatmap: number[][];
  warnings: string[];
  duplicate_groups: string[][];
  small_object_warnings: { image: string; size_pct: number }[];
}

export function HealthDashboard({ projectId }: { projectId: string }) {
  const [data, setData] = useState<HealthData | null>(null);

  useEffect(() => {
    fetch(`/api/ai/health/${projectId}`).then(r => r.json()).then(setData);
  }, [projectId]);

  if (!data) return <div className="animate-pulse">Computing health...</div>;

  const scoreColor =
    data.health_score >= 80 ? "text-green-400" :
    data.health_score >= 50 ? "text-yellow-400" : "text-red-400";

  return (
    <div className="grid grid-cols-2 gap-4">
      {/* Health Score */}
      <div className="col-span-2 rounded-xl bg-white/5 p-6 text-center">
        <p className="text-white/60 text-sm">Dataset Health Score</p>
        <p className={`text-6xl font-bold mt-2 ${scoreColor}`}>
          {data.health_score}
        </p>
        {data.warnings.map((w, i) => (
          <p key={i} className="text-yellow-400 text-sm mt-1">⚠ {w}</p>
        ))}
      </div>

      {/* Class Distribution Bar Chart */}
      <div className="rounded-xl bg-white/5 p-4">
        <h4 className="text-white font-medium mb-3">Class Balance</h4>
        {Object.entries(data.class_distribution).map(([cls, count]) => {
          const max = Math.max(...Object.values(data.class_distribution));
          return (
            <div key={cls} className="flex items-center gap-2 mb-2">
              <span className="text-xs text-white/60 w-16 truncate">{cls}</span>
              <div className="flex-1 bg-white/10 rounded h-3">
                <div
                  className="bg-purple-500 h-3 rounded"
                  style={{ width: `${(count / max) * 100}%` }}
                />
              </div>
              <span className="text-xs text-white/60 w-8 text-right">{count}</span>
            </div>
          );
        })}
      </div>

      {/* Annotation Density Heatmap */}
      <div className="rounded-xl bg-white/5 p-4">
        <h4 className="text-white font-medium mb-3">Object Density Map</h4>
        <div className="grid gap-0.5" style={{ gridTemplateColumns: "repeat(10, 1fr)" }}>
          {data.annotation_density_heatmap.flat().map((val, i) => {
            const max = Math.max(...data.annotation_density_heatmap.flat());
            const intensity = max > 0 ? val / max : 0;
            return (
              <div
                key={i}
                className="aspect-square rounded-sm"
                style={{ backgroundColor: `rgba(139, 92, 246, ${intensity})` }}
                title={`${val} annotations`}
              />
            );
          })}
        </div>
        <p className="text-xs text-white/40 mt-2">Where objects appear most</p>
      </div>
    </div>
  );
}
```

---

## 🔁 FEATURE 4: Active Learning Loop

### Concept
> **The smarter annotation strategy**: After first training, run inference on unannotated images. The images the model is *least confident* about teach it the most. Surface those first.

### `apps/ai_service/routers/infer.py`

```python
"""
Active Learning — rank unannotated images by model uncertainty.
Low confidence = model doesn't know → human should annotate this next.
"""

from fastapi import APIRouter
from pathlib import Path
from ultralytics import YOLO
import json
import numpy as np

router = APIRouter(prefix="/active-learning", tags=["Active Learning"])

@router.post("/rank")
async def rank_by_uncertainty(
    model_path: str,        # path to trained .pt file
    images_dir: str,
    annotations_dir: str,
    top_k: int = 20         # return top 20 most uncertain
):
    model = YOLO(model_path)
    image_paths = list(Path(images_dir).glob("*.[jp][pn][ge]*"))
    
    # Only rank UNANNOTATED images
    unannotated = []
    for img_path in image_paths:
        ann_path = Path(annotations_dir) / f"{img_path.stem}.json"
        if not ann_path.exists():
            unannotated.append(img_path)
    
    if not unannotated:
        return {"message": "All images annotated!", "ranking": []}
    
    scores = []
    
    for img_path in unannotated:
        results = model(str(img_path), verbose=False)
        r = results[0]
        
        if len(r.boxes) == 0:
            # Model detected nothing → very uncertain about this image
            uncertainty = 1.0
        else:
            confidences = r.boxes.conf.cpu().numpy()
            # Uncertainty = 1 - mean confidence
            # Low confidence detections = model is confused
            uncertainty = float(1.0 - np.mean(confidences))
        
        scores.append({
            "image": img_path.name,
            "image_path": str(img_path),
            "uncertainty_score": round(uncertainty, 4),
            "detections_count": len(r.boxes),
        })
    
    # Sort by uncertainty descending — most uncertain first
    scores.sort(key=lambda x: x["uncertainty_score"], reverse=True)
    
    return {
        "total_unannotated": len(unannotated),
        "ranking": scores[:top_k],
        "strategy": "least_confidence",
        "model": model_path
    }
```

### Frontend: Active Learning Review Queue

```typescript
// ActiveLearningQueue.tsx

export function ActiveLearningQueue({ projectId }: { projectId: string }) {
  const [queue, setQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchQueue = async () => {
    setLoading(true);
    const res = await fetch(`/api/ai/active-learning/rank?project_id=${projectId}&top_k=20`);
    const data = await res.json();
    setQueue(data.ranking || []);
    setLoading(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-white font-semibold">🎯 Active Learning Queue</h3>
        <button onClick={fetchQueue} className="text-xs text-purple-400 hover:text-purple-300">
          Refresh
        </button>
      </div>
      <p className="text-white/50 text-xs">
        Images ranked by how confused your model is. Annotate these first for maximum accuracy gain.
      </p>
      
      {loading && <div className="text-white/40 text-sm">Ranking images...</div>}

      {queue.map((item, i) => (
        <div
          key={item.image}
          className="flex items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer"
          onClick={() => router.push(`/annotate?image=${item.image}`)}
        >
          <span className="text-white/40 text-xs w-5">#{i + 1}</span>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm truncate">{item.image}</p>
            <p className="text-white/40 text-xs">{item.detections_count} detections</p>
          </div>
          {/* Uncertainty bar */}
          <div className="flex items-center gap-1.5">
            <div className="w-16 bg-white/10 rounded-full h-1.5">
              <div
                className="h-1.5 rounded-full bg-red-400"
                style={{ width: `${item.uncertainty_score * 100}%` }}
              />
            </div>
            <span className="text-xs text-red-400">
              {(item.uncertainty_score * 100).toFixed(0)}%
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
```

---

## 🏋️ FEATURE 5: YOLOv8 Local Training from UI

### `apps/ai_service/routers/train.py`

```python
import asyncio
import json
import shutil
from pathlib import Path
from fastapi import APIRouter, BackgroundTasks
from fastapi.responses import StreamingResponse
from ultralytics import YOLO

router = APIRouter(prefix="/train", tags=["Model Training"])

training_jobs: dict[str, dict] = {}

@router.post("/start")
async def start_training(
    background_tasks: BackgroundTasks,
    project_id: str,
    dataset_yaml: str,          # path to exported dataset.yaml
    model_size: str = "n",      # n, s, m, l, x
    epochs: int = 50,
    batch_size: int = 16,
    image_size: int = 640,
    output_dir: str = "data/models/"
):
    job_id = f"train_{project_id}"
    training_jobs[job_id] = {
        "status": "starting",
        "epoch": 0,
        "total_epochs": epochs,
        "metrics": {},
        "model_path": None
    }
    
    background_tasks.add_task(
        run_training,
        job_id, dataset_yaml, model_size, epochs, batch_size, image_size, output_dir, project_id
    )
    return {"job_id": job_id}


@router.get("/progress/{job_id}")
async def stream_training_progress(job_id: str):
    async def event_stream():
        while True:
            job = training_jobs.get(job_id, {})
            yield f"data: {json.dumps(job)}\n\n"
            if job.get("status") in ("done", "error"):
                break
            await asyncio.sleep(2)
    
    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache"}
    )


async def run_training(
    job_id, dataset_yaml, model_size, epochs,
    batch_size, image_size, output_dir, project_id
):
    try:
        model = YOLO(f"yolov8{model_size}.pt")
        
        training_jobs[job_id]["status"] = "training"
        
        # Custom callback to update progress
        def on_train_epoch_end(trainer):
            training_jobs[job_id]["epoch"] = trainer.epoch + 1
            training_jobs[job_id]["metrics"] = {
                "box_loss": round(float(trainer.loss_items[0]), 4) if trainer.loss_items is not None else None,
                "cls_loss": round(float(trainer.loss_items[1]), 4) if trainer.loss_items is not None else None,
                "mAP50": round(float(trainer.metrics.get("metrics/mAP50(B)", 0)), 4),
            }
        
        model.add_callback("on_train_epoch_end", on_train_epoch_end)
        
        results = model.train(
            data=dataset_yaml,
            epochs=epochs,
            batch=batch_size,
            imgsz=image_size,
            project=f"{output_dir}/{project_id}",
            name="run",
            exist_ok=True,
            verbose=False
        )
        
        # Save best model
        best_pt = Path(f"{output_dir}/{project_id}/run/weights/best.pt")
        training_jobs[job_id]["status"] = "done"
        training_jobs[job_id]["model_path"] = str(best_pt)
        training_jobs[job_id]["final_mAP"] = round(results.results_dict.get("metrics/mAP50(B)", 0), 4)
        
    except Exception as e:
        training_jobs[job_id]["status"] = "error"
        training_jobs[job_id]["error"] = str(e)
```

### Training UI (`TrainingPanel.tsx`) — Live Metrics

```typescript
export function TrainingPanel({ projectId }: { projectId: string }) {
  const [config, setConfig] = useState({ epochs: 50, batch: 16, imgsz: 640, model: "n" });
  const [job, setJob] = useState<any>(null);

  const startTraining = async () => {
    // First export the dataset in YOLO format
    await fetch(`/api/projects/${projectId}/export?format=yolo`, { method: "POST" });
    
    const res = await fetch("/api/ai/train/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: projectId, ...config, model_size: config.model }),
    });
    const { job_id } = await res.json();
    
    // SSE for live updates
    const es = new EventSource(`/api/ai/train/progress/${job_id}`);
    es.onmessage = (e) => {
      const data = JSON.parse(e.data);
      setJob(data);
      if (data.status === "done") es.close();
    };
  };

  const pct = job ? Math.round((job.epoch / config.epochs) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Config Controls */}
      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1">
          <span className="text-xs text-white/60">Model Size</span>
          <select
            value={config.model}
            onChange={(e) => setConfig(c => ({ ...c, model: e.target.value }))}
            className="w-full bg-white/10 rounded px-2 py-1.5 text-white text-sm"
          >
            <option value="n">YOLOv8n — Fastest (CPU friendly)</option>
            <option value="s">YOLOv8s — Balanced</option>
            <option value="m">YOLOv8m — Accurate (needs GPU)</option>
            <option value="l">YOLOv8l — High accuracy</option>
          </select>
        </label>
        
        <label className="space-y-1">
          <span className="text-xs text-white/60">Epochs: {config.epochs}</span>
          <input
            type="range" min="10" max="300" value={config.epochs}
            onChange={(e) => setConfig(c => ({ ...c, epochs: +e.target.value }))}
            className="w-full"
          />
        </label>
      </div>

      <button
        onClick={startTraining}
        disabled={job?.status === "training"}
        className="w-full py-2 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-medium"
      >
        {job?.status === "training" ? "Training..." : "🚀 Start Training"}
      </button>

      {/* Live metrics */}
      {job && (
        <div className="space-y-3">
          <div className="flex justify-between text-sm text-white/70">
            <span>Epoch {job.epoch} / {config.epochs}</span>
            <span>{pct}%</span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-2">
            <div className="bg-purple-500 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
          </div>
          
          {job.metrics && (
            <div className="grid grid-cols-3 gap-2 text-center">
              <Metric label="Box Loss" value={job.metrics.box_loss} color="red" />
              <Metric label="Cls Loss" value={job.metrics.cls_loss} color="yellow" />
              <Metric label="mAP50" value={job.metrics.mAP50} color="green" />
            </div>
          )}
          
          {job.status === "done" && (
            <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
              <p className="text-green-400 font-medium">✅ Training complete</p>
              <p className="text-white/60 text-sm">Final mAP50: {job.final_mAP}</p>
              <a href={`/api/models/${projectId}/download`} className="text-purple-400 text-sm underline">
                Download model (.pt)
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const Metric = ({ label, value, color }: any) => (
  <div className={`rounded-lg bg-${color}-500/10 p-2`}>
    <p className={`text-${color}-400 text-lg font-mono`}>{value ?? "—"}</p>
    <p className="text-white/40 text-xs">{label}</p>
  </div>
);
```

---

## 🐳 DOCKER COMPOSE — FINAL SETUP

```yaml
# docker-compose.yml

version: "3.9"

services:
  web:
    build: ./apps/web
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://server:3001
    depends_on:
      - server

  server:
    build: ./apps/server
    ports:
      - "3001:3001"
    volumes:
      - ./data:/app/data
    environment:
      - AI_SERVICE_URL=http://ai_service:8000
    depends_on:
      - ai_service
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      interval: 30s

  ai_service:
    build: ./apps/ai_service
    ports:
      - "8000:8000"
    volumes:
      - ./data:/data              # shared data volume
    environment:
      - PYTHONUNBUFFERED=1
    deploy:
      resources:
        limits:
          memory: 4G              # EfficientSAM needs ~1.5GB, training needs ~4GB
        reservations:
          devices:
            - driver: nvidia
              count: all
              capabilities: [gpu]  # Remove this block if CPU-only
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      start_period: 60s            # Give model time to load
```

---

## 🗓️ SPRINT PLAN — 4 WEEKS

### Week 1: EfficientSAM Magic Wand
- [ ] Day 1-2: Set up `ai_service/` FastAPI, EfficientSAM loaded, `/sam/point` endpoint working
- [ ] Day 3-4: Magic Wand toolbar button + canvas integration in Annotation Studio
- [ ] Day 5: Accept/Reject UI, polygon saved as annotation, Docker wired up

### Week 2: Batch Auto-Label + Health Check
- [ ] Day 1-2: `/batch/start` + SSE progress stream
- [ ] Day 3: Review queue UI for pending_review annotations
- [ ] Day 4-5: Dataset health analytics endpoint + Health Dashboard UI

### Week 3: YOLOv8 Training
- [ ] Day 1: `/train/start` endpoint, SSE progress, metrics callback
- [ ] Day 2-3: Training Panel UI with live loss/mAP graphs
- [ ] Day 4: Model registry (save + list trained models)
- [ ] Day 5: Download trained model button

### Week 4: Active Learning
- [ ] Day 1-2: Inference on unannotated images + uncertainty ranking
- [ ] Day 3: Active Learning queue UI
- [ ] Day 4: Hook active learning into post-training flow (auto-triggers after training)
- [ ] Day 5: End-to-end test: annotate → train → active learn → annotate → train (cycle)

---

*This doc supersedes TODO.md for AI feature implementation details.*  
*Reference this for exact file paths, code, and sprint ordering.*