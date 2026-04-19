"""
VisionForge Python Bridge — FastAPI inference server
Runs on port 7072 (process.env.PYTHON_BRIDGE_PORT)

Endpoints:
  POST /infer   — run YOLO inference on a base64 image
  POST /export  — export model to ONNX / TFLite / etc.
  GET  /health  — liveness check
"""

import os
import sys
import base64
import io
import json
import time
import traceback
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from workers.sam_worker import SAMWorker

# ── Optional ultralytics import ──────────────────────────────────────
try:
    from ultralytics import YOLO
    ULTRALYTICS_AVAILABLE = True
except ImportError:
    ULTRALYTICS_AVAILABLE = False
    print("[Bridge] ultralytics not installed — inference unavailable", file=sys.stderr)

try:
    from PIL import Image
    import numpy as np
    PIL_AVAILABLE = True
except ImportError:
    PIL_AVAILABLE = False

# ── Loaded models cache ──────────────────────────────────────────────
_loaded_models: dict[str, "YOLO"] = {}

# ── Lifespan ─────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("[Bridge] Python inference server starting...")
    yield
    print("[Bridge] Shutting down.")

app = FastAPI(title="VisionForge Python Bridge", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Models ────────────────────────────────────────────────────────────
class InferRequest(BaseModel):
    image_base64: str
    model_id: str | None = None
    conf: float = 0.25
    iou: float = 0.45

class ExportRequest(BaseModel):
    run_id: str
    weights_path: str
    format: str = "onnx"
    half: bool = False
    dynamic: bool = False
    imgsz: int = 640

class SamRequest(BaseModel):
    image_path: str
    points: list[list[float]]
    labels: list[int]

# ── Health ────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {
        "ok": True,
        "ultralytics": ULTRALYTICS_AVAILABLE,
        "pil": PIL_AVAILABLE,
        "loaded_models": list(_loaded_models.keys()),
    }

# ── Inference ─────────────────────────────────────────────────────────
@app.post("/infer")
def infer(req: InferRequest):
    if not ULTRALYTICS_AVAILABLE:
        raise HTTPException(503, "ultralytics not installed")
    if not PIL_AVAILABLE:
        raise HTTPException(503, "Pillow not installed")

    # Decode image
    try:
        img_data = base64.b64decode(req.image_base64.split(",")[-1])
        img = Image.open(io.BytesIO(img_data)).convert("RGB")
    except Exception as e:
        raise HTTPException(400, f"Invalid image: {e}")

    # Load model
    model_key = req.model_id or "yolov8n"
    if model_key not in _loaded_models:
        try:
            _loaded_models[model_key] = YOLO(model_key)
        except Exception as e:
            raise HTTPException(500, f"Could not load model '{model_key}': {e}")

    model = _loaded_models[model_key]

    # Run inference
    t0 = time.time()
    results = model(img, conf=req.conf, iou=req.iou, verbose=False)[0]
    latency_ms = round((time.time() - t0) * 1000, 1)

    predictions = []
    if results.boxes:
        for box in results.boxes:
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            w, h = img.size
            predictions.append({
                "x": (x1 + x2) / 2 / w,
                "y": (y1 + y2) / 2 / h,
                "width": (x2 - x1) / w,
                "height": (y2 - y1) / h,
                "x1": x1, "y1": y1, "x2": x2, "y2": y2,
                "confidence": round(float(box.conf[0]), 4),
                "class_id": int(box.cls[0]),
                "class_name": model.names.get(int(box.cls[0]), str(int(box.cls[0]))),
            })

    return {
        "predictions": predictions,
        "latency_ms": latency_ms,
        "image_width": img.width,
        "image_height": img.height,
    }

# ── Export ────────────────────────────────────────────────────────────
    return {"ok": True, "export_path": str(export_path), "format": req.format}

# ── SAM ──────────────────────────────────────────────────────────────
_sam_worker = None

@app.post("/sam")
def sam_segment(req: SamRequest):
    global _sam_worker
    if not ULTRALYTICS_AVAILABLE:
        raise HTTPException(503, "ultralytics not installed")
    
    if _sam_worker is None:
        try:
            _sam_worker = SAMWorker()
        except Exception as e:
            raise HTTPException(500, f"Failed to load SAM: {e}")

    result = _sam_worker.segment(req.image_path, req.points, req.labels)
    if "error" in result:
        raise HTTPException(400, result["error"])
    
    return result


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PYTHON_BRIDGE_PORT", 7072))
    uvicorn.run(app, host="0.0.0.0", port=port, log_level="info")
