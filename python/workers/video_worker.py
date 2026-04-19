import cv2
import os
import sys
import json
import uuid
from pathlib import Path

def extract_frames(video_path, output_dir, mode='every_n_frames', value=30):
    if not os.path.exists(video_path):
        print(json.dumps({"error": f"Video file not found: {video_path}"}))
        return

    os.makedirs(output_dir, exist_ok=True)
    
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(json.dumps({"error": "Could not open video file"}))
        return

    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    # Calculate which frames to extract
    extract_indices = []
    if mode == 'every_n_frames':
        extract_indices = range(0, total_frames, int(value))
    elif mode == 'every_n_seconds':
        step = int(fps * float(value))
        extract_indices = range(0, total_frames, step)
    elif mode == 'all':
        extract_indices = range(total_frames)
    
    print(json.dumps({"type": "info", "total_frames": total_frames, "fps": fps, "extracting": len(extract_indices)}))
    sys.stdout.flush()

    extracted_count = 0
    for i, frame_idx in enumerate(extract_indices):
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
        ret, frame = cap.read()
        if not ret:
            break
            
        filename = f"{uuid.uuid4()}.jpg"
        target_path = os.path.join(output_dir, filename)
        cv2.imwrite(target_path, frame)
        
        extracted_count += 1
        if extracted_count % 10 == 0 or extracted_count == len(extract_indices):
            print(json.dumps({
                "type": "progress", 
                "current": extracted_count, 
                "total": len(extract_indices),
                "filename": filename,
                "frame_idx": frame_idx
            }))
            sys.stdout.flush()

    cap.release()
    print(json.dumps({"type": "done", "extracted": extracted_count}))

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python video_worker.py <video_path> <output_dir> [mode] [value]")
        sys.exit(1)
        
    video_path = sys.argv[1]
    output_dir = sys.argv[2]
    mode = sys.argv[3] if len(sys.argv) > 3 else 'every_n_frames'
    value = sys.argv[4] if len(sys.argv) > 4 else 30
    
    try:
        extract_frames(video_path, output_dir, mode, value)
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
