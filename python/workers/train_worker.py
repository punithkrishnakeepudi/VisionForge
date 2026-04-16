"""
VisionForge Training Worker
Reads a JSON config from argv[1], trains YOLO, emits NDJSON progress to stdout.

Usage: python3 train_worker.py '<config_json>' <run_id> <project_id>
"""

import sys
import json
import time
import signal
import os
from pathlib import Path

config   = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}
run_id   = sys.argv[2] if len(sys.argv) > 2 else "unknown"
proj_id  = sys.argv[3] if len(sys.argv) > 3 else "unknown"

def emit(obj: dict):
    print(json.dumps(obj), flush=True)

def graceful_exit(signum, frame):
    emit({"type": "stopped", "run_id": run_id})
    sys.exit(0)

signal.signal(signal.SIGTERM, graceful_exit)

try:
    from ultralytics import YOLO
    import yaml
except ImportError:
    emit({"type": "error", "message": "ultralytics not installed. Run: pip install ultralytics"})
    sys.exit(1)

model_name = config.get("model", "yolov8n")
epochs     = int(config.get("epochs", 100))
batch      = int(config.get("batch", 16))
imgsz      = int(config.get("imgsz", 640))
device     = config.get("device", "auto")
lr0        = float(config.get("lr0", 0.01))
patience   = int(config.get("patience", 50))
optimizer  = config.get("optimizer", "SGD")

DATA_DIR = os.environ.get("DATA_DIR", str(Path(__file__).parent.parent.parent / "data"))
project_dir = Path(DATA_DIR) / "projects" / proj_id
run_dir     = project_dir / "runs" / run_id
run_dir.mkdir(parents=True, exist_ok=True)

# ── Build data.yaml ──────────────────────────────────────────────────
images_dir = project_dir / "images"
data_yaml  = run_dir / "data.yaml"

yaml_content = {
    "path":  str(project_dir),
    "train": str(images_dir),
    "val":   str(images_dir),
    "nc":    1,
    "names": ["object"],
}

with open(data_yaml, "w") as f:
    yaml.dump(yaml_content, f)

# ── Train ─────────────────────────────────────────────────────────────
emit({"type": "log", "message": f"[VisionForge] Starting training: {model_name} for {epochs} epochs"})

try:
    model = YOLO(f"{model_name}.pt")

    class ProgressCallback:
        def on_train_epoch_end(self, trainer):
            e = trainer.epoch + 1
            metrics = trainer.metrics or {}
            emit({
                "type":     "epoch",
                "epoch":    e,
                "epochs":   epochs,
                "map50":    round(float(metrics.get("metrics/mAP50(B)", 0)), 4),
                "map95":    round(float(metrics.get("metrics/mAP50-95(B)", 0)), 4),
                "box_loss": round(float(metrics.get("train/box_loss", 0)), 4),
                "cls_loss": round(float(metrics.get("train/cls_loss", 0)), 4),
                "dfl_loss": round(float(metrics.get("train/dfl_loss", 0)), 4),
            })

        def on_train_end(self, trainer):
            best = str(trainer.best)
            emit({"type": "done", "weights": best, "run_id": run_id})

    cb = ProgressCallback()
    model.add_callback("on_train_epoch_end", cb.on_train_epoch_end)
    model.add_callback("on_train_end", cb.on_train_end)

    model.train(
        data=str(data_yaml),
        epochs=epochs,
        batch=batch,
        imgsz=imgsz,
        device=device if device != "auto" else None,
        lr0=lr0,
        patience=patience,
        optimizer=optimizer,
        project=str(run_dir),
        name="weights",
        exist_ok=True,
        verbose=False,
    )

except Exception as e:
    emit({"type": "error", "message": str(e)})
    sys.exit(1)
