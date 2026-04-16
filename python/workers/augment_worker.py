"""
VisionForge Augmentation Worker
Reads config JSON from stdin, applies Albumentations pipeline to project images,
emits NDJSON progress to stdout.
"""

import sys
import json
import os
import shutil
from pathlib import Path
from multiprocessing import Pool, cpu_count

try:
    import albumentations as A
    from albumentations.pytorch import ToTensorV2
    HAS_ALBUMENTATIONS = True
except ImportError:
    HAS_ALBUMENTATIONS = False

try:
    import cv2
    HAS_CV2 = True
except ImportError:
    HAS_CV2 = False

def emit(obj: dict):
    print(json.dumps(obj), flush=True)

def build_pipeline(config: dict) -> list:
    """Convert config toggles into Albumentations transforms."""
    transforms = []
    aug = config.get("augmentations", [])

    if "flip_horizontal" in aug:
        transforms.append(A.HorizontalFlip(p=0.5))
    if "flip_vertical" in aug:
        transforms.append(A.VerticalFlip(p=0.3))
    if "rotation" in aug:
        transforms.append(A.Rotate(limit=15, p=0.5))
    if "brightness_contrast" in aug:
        transforms.append(A.RandomBrightnessContrast(p=0.5))
    if "hue_saturation" in aug:
        transforms.append(A.HueSaturationValue(p=0.4))
    if "blur" in aug:
        transforms.append(A.OneOf([A.Blur(blur_limit=3), A.GaussianBlur()], p=0.3))
    if "noise" in aug:
        transforms.append(A.GaussNoise(p=0.3))
    if "cutout" in aug:
        transforms.append(A.CoarseDropout(max_holes=8, max_height=32, max_width=32, p=0.3))
    if "mosaic" in aug:
        # Simple crop/scale as mosaic proxy
        transforms.append(A.RandomResizedCrop(height=640, width=640, scale=(0.5, 1.0), p=0.4))
    if "grayscale" in aug:
        transforms.append(A.ToGray(p=0.2))

    return transforms


def process_image(args):
    img_path, out_dir, pipeline, copy_idx = args
    try:
        if not HAS_CV2:
            # Fallback: just copy
            out_name = f"{Path(img_path).stem}_aug{copy_idx}{Path(img_path).suffix}"
            shutil.copy2(img_path, Path(out_dir) / out_name)
            return True

        img = cv2.imread(str(img_path))
        if img is None:
            return False

        img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        transform = A.Compose(pipeline)
        result = transform(image=img_rgb)
        out = cv2.cvtColor(result["image"], cv2.COLOR_RGB2BGR)

        out_name = f"{Path(img_path).stem}_aug{copy_idx}{Path(img_path).suffix}"
        cv2.imwrite(str(Path(out_dir) / out_name), out)
        return True
    except Exception as e:
        return False


def main():
    raw = sys.stdin.readline()
    try:
        payload = json.loads(raw)
    except Exception:
        emit({"type": "error", "message": "Invalid JSON config"})
        sys.exit(1)

    version_id  = payload.get("versionId")
    project_id  = payload.get("projectId")
    v_dir       = Path(payload.get("vDir", ""))
    config      = payload.get("config", {})
    split_ratio = payload.get("splitRatio", {"train": 70, "val": 20, "test": 10})
    multiplier  = max(1, int(config.get("multiplier", 1)))

    DATA_DIR    = os.environ.get("DATA_DIR", str(Path(__file__).parent.parent.parent / "data"))
    src_dir     = Path(DATA_DIR) / "projects" / project_id / "images"

    if not src_dir.exists():
        emit({"type": "error", "message": f"Images directory not found: {src_dir}"})
        sys.exit(1)

    out_dir = v_dir / "images"
    out_dir.mkdir(parents=True, exist_ok=True)

    image_files = list(src_dir.glob("*.jpg")) + list(src_dir.glob("*.jpeg")) + \
                  list(src_dir.glob("*.png")) + list(src_dir.glob("*.webp"))

    if not image_files:
        emit({"type": "done", "total": 0, "versionId": version_id})
        return

    pipeline = build_pipeline(config) if HAS_ALBUMENTATIONS else []
    total_tasks = len(image_files) * multiplier
    done = 0

    # Copy originals first
    for img in image_files:
        shutil.copy2(img, out_dir / img.name)
        done += 1
        emit({"type": "progress", "pct": int(done / total_tasks * 100), "done": done, "total": total_tasks})

    # Generate augmented copies
    if multiplier > 1 and pipeline:
        tasks = [
            (str(img), str(out_dir), pipeline, i)
            for img in image_files
            for i in range(1, multiplier)
        ]
        workers = max(1, cpu_count() - 1)
        with Pool(workers) as pool:
            for result in pool.imap_unordered(process_image, tasks):
                done += 1
                emit({"type": "progress", "pct": int(done / total_tasks * 100), "done": done, "total": total_tasks})

    emit({"type": "done", "total": done, "versionId": version_id})


if __name__ == "__main__":
    main()
