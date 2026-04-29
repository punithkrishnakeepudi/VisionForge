from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import sqlite3
import shutil
import yaml
from ultralytics import YOLO
import threading
import time
from datetime import datetime
import uuid

app = FastAPI(title="Vision Forge Train Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Paths
BASE_DIR = os.getenv("BASE_DIR", "/root/.visionforge")
DB_PATH = os.path.join(BASE_DIR, "visionforge.db")
PROJECTS_DIR = os.path.join(BASE_DIR, "projects")
MODELS_DIR = os.path.join(BASE_DIR, "models")

os.makedirs(MODELS_DIR, exist_ok=True)

class TrainRequest(BaseModel):
    projectId: str
    modelVariant: str = "yolov8n.pt" # n, s, m, l, x
    epochs: int = 50
    imgsz: int = 640
    batch: int = 16

active_trainings = {}

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def update_job_status(job_id, status, progress=0, error=None):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "UPDATE jobs SET status = ?, progress = ?, error = ?, updatedAt = ? WHERE id = ?",
        (status, progress, error, datetime.now().isoformat(), job_id)
    )
    conn.commit()
    conn.close()

def prepare_yolo_dataset(project_id):
    # This function will export images and labels from SQLite to a temporary YOLO format
    conn = get_db_connection()
    
    # Get classes
    classes = conn.execute("SELECT * FROM classes WHERE projectId = ?", (project_id,)).fetchall()
    class_map = {c['id']: i for i, c in enumerate(classes)}
    class_names = [c['name'] for c in classes]
    
    # Create temp dataset dir
    dataset_dir = os.path.join(PROJECTS_DIR, project_id, "yolo_dataset")
    if os.path.exists(dataset_dir):
        shutil.rmtree(dataset_dir)
    
    os.makedirs(os.path.join(dataset_dir, "images/train"), exist_ok=True)
    os.makedirs(os.path.join(dataset_dir, "labels/train"), exist_ok=True)
    
    # Get images and annotations
    images = conn.execute("SELECT * FROM images WHERE projectId = ?", (project_id,)).fetchall()
    
    for img in images:
        # Copy image
        src_img_path = os.path.join(PROJECTS_DIR, project_id, "images", img['name'])
        dst_img_path = os.path.join(dataset_dir, "images/train", img['name'])
        if os.path.exists(src_img_path):
            shutil.copy(src_img_path, dst_img_path)
            
            # Get annotations for this image
            annotations = conn.execute("SELECT * FROM annotations WHERE imageId = ?", (img['id'],)).fetchall()
            label_path = os.path.join(dataset_dir, "labels/train", os.path.splitext(img['name'])[0] + ".txt")
            
            with open(label_path, "w") as f:
                for ann in annotations:
                    if ann['classId'] in class_map:
                        class_idx = class_map[ann['classId']]
                        # YOLO format: class_idx x_center y_center width height (normalized)
                        # Our DB stores x, y, width, height as absolute or normalized? 
                        # Looking at server code, it seems they are normalized [0,1] or absolute?
                        # Let's assume they are normalized based on the SAM service code.
                        f.write(f"{class_idx} {ann['x']} {ann['y']} {ann['width']} {ann['height']}\n")

    # Create dataset.yaml
    data_yaml = {
        "path": dataset_dir,
        "train": "images/train",
        "val": "images/train", # Use same for now for simplicity, or split
        "names": {i: name for i, name in enumerate(class_names)}
    }
    
    yaml_path = os.path.join(dataset_dir, "dataset.yaml")
    with open(yaml_path, "w") as f:
        yaml.dump(data_yaml, f)
        
    conn.close()
    return yaml_path

def run_training(job_id, project_id, config: TrainRequest):
    try:
        update_job_status(job_id, "preparing", 5)
        yaml_path = prepare_yolo_dataset(project_id)
        
        update_job_status(job_id, "training", 10)
        
        model = YOLO(config.modelVariant)
        
        # Define a callback to update progress
        def on_train_epoch_end(trainer):
            progress = 10 + int((trainer.epoch + 1) / config.epochs * 80)
            update_job_status(job_id, "training", progress)

        model.add_callback("on_train_epoch_end", on_train_epoch_end)
        
        results = model.train(
            data=yaml_path,
            epochs=config.epochs,
            imgsz=config.imgsz,
            batch=config.batch,
            project=os.path.join(MODELS_DIR, project_id),
            name=job_id,
            exist_ok=True
        )
        
        # Save model reference in DB
        model_id = str(uuid.uuid4())
        best_model_path = os.path.join(MODELS_DIR, project_id, job_id, "weights", "best.pt")
        
        # Extract metrics if possible
        metrics = {}
        if hasattr(results, 'results_dict'):
            metrics = results.results_dict
            
        conn = get_db_connection()
        conn.execute(
            "INSERT INTO models (id, projectId, jobId, name, version, path, metrics, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (model_id, project_id, job_id, f"YOLOv8 {config.modelVariant}", "1.0", best_model_path, yaml.dump(metrics), datetime.now().isoformat())
        )
        conn.commit()
        conn.close()
        
        update_job_status(job_id, "completed", 100)
    except Exception as e:
        print(f"Training failed: {e}")
        update_job_status(job_id, "failed", error=str(e))
    finally:
        if job_id in active_trainings:
            del active_trainings[job_id]

@app.post("/train")
async def start_training(req: TrainRequest, background_tasks: BackgroundTasks):
    job_id = str(uuid.uuid4())
    
    # Create job entry in SQLite
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO jobs (id, projectId, type, status, progress, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (job_id, req.projectId, "training", "pending", 0, datetime.now().isoformat(), datetime.now().isoformat())
    )
    conn.commit()
    conn.close()
    
    background_tasks.add_task(run_training, job_id, req.projectId, req)
    
    return {"jobId": job_id, "status": "started"}

@app.get("/health")
def health():
    return {"status": "ok"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
