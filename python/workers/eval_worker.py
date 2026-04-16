"""
VisionForge Evaluation Worker
Reads JSON from argv[1], evaluates YOLO model, prints JSON result to stdout.

Usage: python3 eval_worker.py '<config_json>'
"""

import sys
import json
from pathlib import Path

config      = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}
run_id      = config.get("runId", "unknown")
weights_path = config.get("weightsPath")

def emit(obj):
    print(json.dumps(obj), flush=True)

try:
    from ultralytics import YOLO
except ImportError:
    emit({"error": "ultralytics not installed"})
    sys.exit(1)

if not weights_path or not Path(weights_path).exists():
    emit({"error": f"Weights not found: {weights_path}"})
    sys.exit(1)

try:
    model   = YOLO(weights_path)
    results = model.val(verbose=False)

    per_class = []
    for i, name in model.names.items():
        if i < len(results.ap_class_index):
            per_class.append({
                "name":      name,
                "ap50":      round(float(results.ap50[i]), 4) if results.ap50 is not None else 0,
                "precision": round(float(results.p[i]),   4) if results.p   is not None else 0,
                "recall":    round(float(results.r[i]),   4) if results.r   is not None else 0,
            })

    output = {
        "map50":     round(float(results.box.map50),  4),
        "map95":     round(float(results.box.map),    4),
        "precision": round(float(results.box.mp),     4),
        "recall":    round(float(results.box.mr),     4),
        "f1":        round(float(2 * results.box.mp * results.box.mr /
                                 max(results.box.mp + results.box.mr, 1e-9)), 4),
        "per_class": per_class,
    }

    # Confusion matrix
    if results.confusion_matrix:
        output["confusion_matrix"] = results.confusion_matrix.matrix.tolist()

    emit(output)

except Exception as e:
    emit({"error": str(e)})
    sys.exit(1)
