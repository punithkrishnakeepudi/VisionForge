from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from mobile_sam import sam_model_registry, SamPredictor
import numpy as np
import torch
import cv2
import io
from PIL import Image
import os

app = FastAPI(title="Vision Forge SAM Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model at startup
MODEL_TYPE = "vit_t"
CHECKPOINT = "mobile_sam.pt"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

# Download model if not exists (using a placeholder or assuming it will be there)
# In production, we'd handle this better.
if not os.path.exists(CHECKPOINT):
    print(f"Downloading {CHECKPOINT}...")
    # This is a bit slow, but for a PoC it works.
    import urllib.request
    urllib.request.urlretrieve("https://github.com/ChaoningZhang/MobileSAM/raw/master/weights/mobile_sam.pt", CHECKPOINT)

sam = sam_model_registry[MODEL_TYPE](checkpoint=CHECKPOINT)
sam.to(device=DEVICE)
sam.eval()
predictor = SamPredictor(sam)

print(f"✅ MobileSAM loaded on {DEVICE}")

def mask_to_polygon(mask: np.ndarray) -> list:
    contours, _ = cv2.findContours(
        mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
    )
    if not contours:
        return []
    largest = max(contours, key=cv2.contourArea)
    h, w = mask.shape
    return [[float(pt[0][0]/w), float(pt[0][1]/h)] for pt in largest]

@app.post("/predict/point")
async def predict_from_point(
    image: UploadFile = File(...),
    x: float = Form(...),
    y: float = Form(...),
    label: int = Form(1)
):
    img_bytes = await image.read()
    img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    img_array = np.array(img)
    
    predictor.set_image(img_array)
    
    h, w = img_array.shape[:2]
    point_coords = np.array([[x * w, y * h]])
    point_labels = np.array([label])
    
    masks, scores, _ = predictor.predict(
        point_coords=point_coords,
        point_labels=point_labels,
        multimask_output=True
    )
    
    best_mask = masks[np.argmax(scores)]
    polygon = mask_to_polygon(best_mask)
    
    return {
        "polygon": polygon,
        "score": float(np.max(scores))
    }

@app.post("/predict/box")
async def predict_from_box(
    image: UploadFile = File(...),
    x1: float = Form(...), y1: float = Form(...),
    x2: float = Form(...), y2: float = Form(...)
):
    img_bytes = await image.read()
    img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    img_array = np.array(img)
    
    predictor.set_image(img_array)
    h, w = img_array.shape[:2]
    
    box = np.array([x1*w, y1*h, x2*w, y2*h])
    
    masks, scores, _ = predictor.predict(
        box=box[None, :],
        multimask_output=False
    )
    
    polygon = mask_to_polygon(masks[0])
    return {"polygon": polygon, "score": float(scores[0])}

@app.get("/health")
def health():
    return {"status": "ok", "device": DEVICE, "model": "MobileSAM"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
