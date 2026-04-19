import os
import numpy as np
from ultralytics import SAM
from pathlib import Path

class SAMWorker:
    def __init__(self, model_variant='mobile_sam.pt'):
        print(f"[SAM] Loading {model_variant}...")
        self.model = SAM(model_variant)
        print("[SAM] Model loaded.")

    def segment(self, image_path, points, labels):
        """
        image_path: Absolute path to image
        points: List of [x, y] coordinates in pixels
        labels: List of 1 (pos) or 0 (neg)
        """
        if not os.path.exists(image_path):
            return {"error": f"Image not found: {image_path}"}

        try:
            results = self.model.predict(
                image_path,
                points=points,
                labels=labels,
                device='cpu', # Default to CPU for stability, change to 'cuda' if GPU available
                verbose=False
            )

            if not results or len(results) == 0 or results[0].masks is None:
                return {"error": "No mask generated"}

            # Get the first mask's polygons
            polygons = results[0].masks.xy
            if len(polygons) == 0:
                return {"error": "No polygons found in mask"}

            # Pick the most significant polygon (largest)
            main_poly = sorted(polygons, key=lambda x: len(x), reverse=True)[0]
            
            # main_poly is already in pixels? Yes, .xy returns pixels.
            # We want to return normalized coordinates for our frontend consistency?
            # Actually, the bridge can handle normalization.
            
            return {
                "polygon": main_poly.tolist(), # List of [x, y]
                "mask_count": len(polygons)
            }

        except Exception as e:
            print(f"[SAM] Error: {e}")
            return {"error": str(e)}

if __name__ == "__main__":
    # Test
    worker = SAMWorker()
    # print(worker.segment("path/to/img.jpg", [[100, 100]], [1]))
