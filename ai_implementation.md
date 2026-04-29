# AI Implementation Strategy - Vision Forge

## Overview
This document outlines the strategy for integrating AI-assisted labeling into Vision Forge, specifically focusing on the Segment Anything Model (SAM) for automated mask generation and bounding box refinement.

## Phase 1: Local SAM Microservice (MobileSAM)
To maintain the "fully local" promise, we will deploy a lightweight Python microservice using **MobileSAM**.

### Technical Stack
- **Engine:** FastAPI (Python)
- **Model:** MobileSAM (optimized for CPU/Edge)
- **Inference:** PyTorch / OpenCV
- **Communication:** REST API (proxied via Node.js backend)

### Architecture
1. **Frontend:** User clicks a point or draws a box using the "Magic Wand" tool.
2. **Backend (Node.js):** Forwards the request and image data to the SAM microservice.
3. **SAM Service (Python):** 
    - Loads `mobile_sam.pt` (cached in memory).
    - Runs inference on the provided coordinates.
    - Returns a normalized polygon (array of [x, y] coordinates).
4. **Frontend:** Renders the polygon on the canvas, allowing the user to accept or refine.

## Phase 2: Magic Wand Tool (Annotation Studio)
The "Magic Wand" tool will be added to the toolbar in `apps/web`.

### Interaction Model
- **Point Mode:** A single click on an object triggers SAM to segment the entire object.
- **Box Mode:** Drawing a rough bounding box triggers SAM to refine it into a tight polygon.
- **Hybrid:** Use SAM to generate a polygon, then convert it to a bounding box for YOLO compatibility.

## Phase 3: Auto-Labeling Batch Pipeline
Once the SAM microservice is stable, we will implement a background job queue to auto-annotate entire datasets.

1. **Heuristic Center-Point:** For each image, run SAM on multiple grid points.
2. **Filtering:** Use confidence scores and area thresholds to keep valid segments.
3. **Human-in-the-loop:** Predicted labels are marked for "Review" in the dashboard.

## Phase 4: Model Training (Local YOLO)
Integrated training microservice using the `ultralytics` library to train YOLOv8 models directly on the user's hardware.
