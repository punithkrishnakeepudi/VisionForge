"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
  ChevronLeft, 
  ChevronRight, 
  ZoomIn, 
  ZoomOut, 
  Maximize, 
  MousePointer2, 
  Square, 
  Trash2, 
  Save,
  Settings,
  X,
  Wand2,
  Undo,
  Redo,
  Pentagon
} from "lucide-react";

interface ProjectClass {
  id: string;
  name: string;
  color: string;
}

interface Annotation {
  id: string;
  classId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type?: 'bbox' | 'polygon';
  points?: [number, number][];
}

interface DatasetImage {
  name: string;
  url: string;
}

export default function AnnotatePage() {
  const { id } = useParams();
  const router = useRouter();
  
  // State
  const [images, setImages] = useState<DatasetImage[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [classes, setClasses] = useState<ProjectClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [history, setHistory] = useState<Annotation[][]>([]);
  const [redoStack, setRedoStack] = useState<Annotation[][]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tool, setTool] = useState<'bbox' | 'polygon' | 'sam'>('bbox');
  const [isPredicting, setIsPredicting] = useState(false);

  // Canvas State
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDrawing, setIsDrawing] = useState(false);
  const [polyPoints, setPolyPoints] = useState<[number, number][]>([]);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [currentPos, setCurrentPos] = useState({ x: 0, y: 0 });
  const [selectedAnnId, setSelectedAnnId] = useState<string | null>(null);
  const [draggingVertex, setDraggingVertex] = useState<{ annId: string, index: number } | null>(null);

  const [clipboard, setClipboard] = useState<Annotation | null>(null);

  const imageRef = useRef<HTMLImageElement | null>(null);

  // Fetch Data
  const fetchData = useCallback(async () => {
    try {
      const [imagesRes, classesRes] = await Promise.all([
        fetch(`http://localhost:3001/api/projects/${id}/images`),
        fetch(`http://localhost:3001/api/projects/${id}/classes`)
      ]);
      
      if (imagesRes.ok && classesRes.ok) {
        const imagesData = await imagesRes.json();
        const classesData = await classesRes.json();
        setImages(imagesData);
        setClasses(classesData);
        if (classesData.length > 0) setSelectedClassId(classesData[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchAnnotations = useCallback(async (imageName: string) => {
    try {
      const res = await fetch(`http://localhost:3001/api/projects/${id}/annotations/${imageName}`);
      if (res.ok) {
        const data = await res.json();
        const loadedAnns = data.annotations || [];
        setAnnotations(loadedAnns);
        setHistory([loadedAnns]);
        setRedoStack([]);
      }
    } catch (error) {
      console.error("Failed to fetch annotations:", error);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (images.length > 0) {
      fetchAnnotations(images[currentImageIndex].name);
      
      // Load image object
      const img = new Image();
      img.src = `http://localhost:3001${images[currentImageIndex].url}`;
      img.onload = () => {
        imageRef.current = img;
        fitToScreen(img);
        drawCanvas();
      };
    }
  }, [images, currentImageIndex, fetchAnnotations]);

  // Canvas Logic
  const fitToScreen = (img: HTMLImageElement) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const container = canvas.parentElement;
    if (!container) return;

    const padding = 40;
    const availableWidth = container.clientWidth - padding;
    const availableHeight = container.clientHeight - padding;

    const scaleW = availableWidth / img.width;
    const scaleH = availableHeight / img.height;
    const newScale = Math.min(scaleW, scaleH, 1);

    setScale(newScale);
    setOffset({
      x: (container.clientWidth - img.width * newScale) / 2,
      y: (container.clientHeight - img.height * newScale) / 2
    });
  };

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear and Resize
    canvas.width = canvas.parentElement?.clientWidth || 0;
    canvas.height = canvas.parentElement?.clientHeight || 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Image
    ctx.drawImage(
      img,
      offset.x,
      offset.y,
      img.width * scale,
      img.height * scale
    );

    // Draw Annotations
    annotations.forEach(ann => {
      const cls = classes.find(c => c.id === ann.classId);
      const color = cls?.color || "#7C3AED";
      const isSelected = selectedAnnId === ann.id;
      
      ctx.strokeStyle = color;
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.fillStyle = color + (isSelected ? "66" : "33"); // Higher opacity if selected

      if (ann.type === 'polygon' && ann.points) {
        ctx.beginPath();
        ann.points.forEach((pt, i) => {
          const px = offset.x + pt[0] * img.width * scale;
          const py = offset.y + pt[1] * img.height * scale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.stroke();
        ctx.fill();

        // Draw vertices if selected
        if (isSelected) {
          ann.points.forEach((pt) => {
            const px = offset.x + pt[0] * img.width * scale;
            const py = offset.y + pt[1] * img.height * scale;
            ctx.fillStyle = "white";
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(px, py, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }
      } else {
        const x = offset.x + ann.x * img.width * scale;
        const y = offset.y + ann.y * img.height * scale;
        const w = ann.width * img.width * scale;
        const h = ann.height * img.height * scale;

        ctx.strokeRect(x, y, w, h);
        ctx.fillRect(x, y, w, h);

        // Draw corners if selected
        if (isSelected) {
          ctx.fillStyle = "white";
          ctx.strokeStyle = color;
          const handleSize = 4;
          [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].forEach(([hx, hy]) => {
            ctx.beginPath();
            ctx.arc(hx, hy, handleSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }
      }

      // Label
      if (cls) {
        ctx.fillStyle = color;
        ctx.font = "10px sans-serif";
        const label = cls.name;
        const metrics = ctx.measureText(label);
        ctx.fillRect(
          offset.x + ann.x * img.width * scale,
          offset.y + ann.y * img.height * scale - 15,
          metrics.width + 10,
          15
        );
        ctx.fillStyle = "white";
        ctx.fillText(
          label,
          offset.x + ann.x * img.width * scale + 5,
          offset.y + ann.y * img.height * scale - 4
        );
      }
    });

    // Draw Active Drawing (BBox)
    if (isDrawing && tool === 'bbox') {
      const cls = classes.find(c => c.id === selectedClassId);
      ctx.strokeStyle = cls?.color || "#7C3AED";
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(
        startPos.x,
        startPos.y,
        currentPos.x - startPos.x,
        currentPos.y - startPos.y
      );
      ctx.setLineDash([]);
    }

    // Draw Active Polygon
    if (polyPoints.length > 0 && tool === 'polygon') {
      const cls = classes.find(c => c.id === selectedClassId);
      ctx.strokeStyle = cls?.color || "#7C3AED";
      ctx.beginPath();
      polyPoints.forEach((pt, i) => {
        const px = offset.x + pt[0] * img.width * scale;
        const py = offset.y + pt[1] * img.height * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      // Line to cursor
      ctx.lineTo(currentPos.x, currentPos.y);
      ctx.stroke();

      // Points
      polyPoints.forEach((pt) => {
        const px = offset.x + pt[0] * img.width * scale;
        const py = offset.y + pt[1] * img.height * scale;
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }
  }, [annotations, classes, offset, scale, isDrawing, startPos, currentPos, selectedClassId, selectedAnnId, tool, polyPoints]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const zoomToAnnotation = useCallback((ann: Annotation) => {
    const img = imageRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;

    const padding = 100;
    const availableWidth = canvas.width - padding;
    const availableHeight = canvas.height - padding;

    const annWidthPx = ann.width * img.width;
    const annHeightPx = ann.height * img.height;

    const scaleW = availableWidth / annWidthPx;
    const scaleH = availableHeight / annHeightPx;
    const newScale = Math.min(scaleW, scaleH, 2); // Cap zoom at 2x

    setScale(newScale);
    setOffset({
      x: canvas.width / 2 - (ann.x + ann.width / 2) * img.width * newScale,
      y: canvas.height / 2 - (ann.y + ann.height / 2) * img.height * newScale
    });
  }, []);

  // Handlers
  const pushHistory = (newAnns: Annotation[]) => {
    setHistory(prev => [...prev, newAnns]);
    setRedoStack([]);
    setAnnotations(newAnns);
  };

  const undo = () => {
    if (history.length > 1) {
      const current = history[history.length - 1];
      const previous = history[history.length - 2];
      setRedoStack(prev => [current, ...prev]);
      setHistory(prev => prev.slice(0, -1));
      setAnnotations(previous);
    }
  };

  const redo = () => {
    if (redoStack.length > 0) {
      const next = redoStack[0];
      setRedoStack(prev => prev.slice(1));
      setHistory(prev => [...prev, next]);
      setAnnotations(next);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Tool selection
      if (e.key.toLowerCase() === 'b') {
        setTool('bbox');
        setPolyPoints([]);
      }
      if (e.key.toLowerCase() === 'p') {
        setTool('polygon');
      }
      if (e.key.toLowerCase() === 's') {
        setTool('sam');
        setPolyPoints([]);
      }

      // Class selection
      if (e.key >= '1' && e.key <= '9') {
        const index = parseInt(e.key) - 1;
        if (classes[index]) {
          setSelectedClassId(classes[index].id);
        }
      }

      // Copy/Paste
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        const selected = annotations.find(a => a.id === selectedAnnId);
        if (selected) {
          setClipboard(selected);
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        if (clipboard) {
          const newAnn: Annotation = {
            ...clipboard,
            id: Math.random().toString(36).substr(2, 9),
            x: clipboard.x + 0.02, // Offset a bit
            y: clipboard.y + 0.02,
          };
          if (newAnn.points) {
            newAnn.points = newAnn.points.map(p => [p[0] + 0.02, p[1] + 0.02]);
          }
          pushHistory([...annotations, newAnn]);
          setSelectedAnnId(newAnn.id);
        }
      }

      // History
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        redo();
      }

      // Navigation
      if (e.key === 'ArrowRight') {
        nextImage();
      }
      if (e.key === 'ArrowLeft') {
        prevImage();
      }

      // Delete selected
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedAnnId) {
          pushHistory(annotations.filter(a => a.id !== selectedAnnId));
          setSelectedAnnId(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [history, redoStack, classes, annotations, selectedAnnId]);

  const runSamPrediction = async (x: number, y: number) => {
    if (!selectedClassId || isPredicting) return;
    setIsPredicting(true);
    try {
      // Get image as blob
      const imgRes = await fetch(`http://localhost:3001${images[currentImageIndex].url}`);
      const blob = await imgRes.blob();
      
      const formData = new FormData();
      formData.append("image", blob, "image.jpg");
      formData.append("x", x.toString());
      formData.append("y", y.toString());
      formData.append("label", "1");

      const res = await fetch(`http://localhost:3001/api/ai/sam/point`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        if (data.polygon && data.polygon.length > 0) {
          // Calculate bbox from polygon for compatibility
          const xs = data.polygon.map((p: any) => p[0]);
          const ys = data.polygon.map((p: any) => p[1]);
          const minX = Math.min(...xs);
          const minY = Math.min(...ys);
          const maxX = Math.max(...xs);
          const maxY = Math.max(...ys);

          const newAnn: Annotation = {
            id: Math.random().toString(36).substr(2, 9),
            classId: selectedClassId,
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY,
            type: 'polygon',
            points: data.polygon
          };
          pushHistory([...annotations, newAnn]);
        }
      }
    } catch (error) {
      console.error("SAM Prediction failed:", error);
    } finally {
      setIsPredicting(false);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || !imageRef.current) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const img = imageRef.current;
    const imgX = (x - offset.x) / (img.width * scale);
    const imgY = (y - offset.y) / (img.height * scale);

    // 1. Check for vertex clicks (for editing)
    for (const ann of annotations) {
      if (ann.type === 'polygon' && ann.points) {
        for (let i = 0; i < ann.points.length; i++) {
          const pt = ann.points[i];
          const dist = Math.sqrt(Math.pow(imgX - pt[0], 2) + Math.pow(imgY - pt[1], 2));
          if (dist < 0.015) { // Threshold for vertex click
            setDraggingVertex({ annId: ann.id, index: i });
            setSelectedAnnId(ann.id);
            return;
          }
        }
      }
    }

    if (imgX >= 0 && imgX <= 1 && imgY >= 0 && imgY <= 1) {
      if (tool === 'sam') {
        runSamPrediction(imgX, imgY);
      } else if (tool === 'polygon') {
        // Check if closing polygon (near first point)
        if (polyPoints.length > 2) {
          const firstPoint = polyPoints[0];
          const dist = Math.sqrt(Math.pow(imgX - firstPoint[0], 2) + Math.pow(imgY - firstPoint[1], 2));
          if (dist < 0.02) { // 2% threshold
            const xs = polyPoints.map(p => p[0]);
            const ys = polyPoints.map(p => p[1]);
            const minX = Math.min(...xs);
            const minY = Math.min(...ys);
            const maxX = Math.max(...xs);
            const maxY = Math.max(...ys);

            const newAnn: Annotation = {
              id: Math.random().toString(36).substr(2, 9),
              classId: selectedClassId!,
              x: minX,
              y: minY,
              width: maxX - minX,
              height: maxY - minY,
              type: 'polygon',
              points: polyPoints
            };
            pushHistory([...annotations, newAnn]);
            setPolyPoints([]);
            return;
          }
        }
        setPolyPoints([...polyPoints, [imgX, imgY]]);
      } else {
        // Selection or BBox
        const clickedAnn = [...annotations].reverse().find(ann => {
          return imgX >= ann.x && imgX <= ann.x + ann.width &&
                 imgY >= ann.y && imgY <= ann.y + ann.height;
        });

        if (clickedAnn && !isDrawing) {
          setSelectedAnnId(clickedAnn.id);
        } else {
          setSelectedAnnId(null);
          setIsDrawing(true);
          setStartPos({ x, y });
          setCurrentPos({ x, y });
        }
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || !imageRef.current) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setCurrentPos({ x, y });

    const img = imageRef.current;
    const imgX = (x - offset.x) / (img.width * scale);
    const imgY = (y - offset.y) / (img.height * scale);

    if (draggingVertex) {
      const newAnns = annotations.map(ann => {
        if (ann.id === draggingVertex.annId && ann.points) {
          const newPoints = [...ann.points];
          newPoints[draggingVertex.index] = [
            Math.max(0, Math.min(1, imgX)),
            Math.max(0, Math.min(1, imgY))
          ];
          
          // Recalculate bbox
          const xs = newPoints.map(p => p[0]);
          const ys = newPoints.map(p => p[1]);
          return {
            ...ann,
            points: newPoints as [number, number][],
            x: Math.min(...xs),
            y: Math.min(...ys),
            width: Math.max(...xs) - Math.min(...xs),
            height: Math.max(...ys) - Math.min(...ys)
          };
        }
        return ann;
      });
      setAnnotations(newAnns);
    }

    if (!isDrawing) return;
  };

  const handleMouseUp = () => {
    if (draggingVertex) {
      setDraggingVertex(null);
      pushHistory(annotations);
      return;
    }

    if (!isDrawing || tool !== 'bbox' || !imageRef.current) return;
    setIsDrawing(false);

    const img = imageRef.current;
    
    // Normalize coordinates
    let nx = (Math.min(startPos.x, currentPos.x) - offset.x) / (img.width * scale);
    let ny = (Math.min(startPos.y, currentPos.y) - offset.y) / (img.height * scale);
    let nw = Math.abs(currentPos.x - startPos.x) / (img.width * scale);
    let nh = Math.abs(currentPos.y - startPos.y) / (img.height * scale);

    // Bounds check
    nx = Math.max(0, Math.min(1, nx));
    ny = Math.max(0, Math.min(1, ny));
    nw = Math.min(1 - nx, nw);
    nh = Math.min(1 - ny, nh);

    if (nw > 0.001 && nh > 0.001 && selectedClassId) {
      const newAnn: Annotation = {
        id: Math.random().toString(36).substr(2, 9),
        classId: selectedClassId,
        x: nx,
        y: ny,
        width: nw,
        height: nh,
        type: 'bbox'
      };
      pushHistory([...annotations, newAnn]);
    }
  };

  const saveAnnotations = async () => {
    if (images.length === 0) return;
    setSaving(true);
    try {
      await fetch(`http://localhost:3001/api/projects/${id}/annotations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageFile: images[currentImageIndex].name,
          annotations
        }),
      });
    } catch (error) {
      console.error("Save failed:", error);
    } finally {
      setSaving(false);
    }
  };

  const nextImage = () => {
    saveAnnotations();
    setCurrentImageIndex((prev) => Math.min(images.length - 1, prev + 1));
  };

  const prevImage = () => {
    saveAnnotations();
    setCurrentImageIndex((prev) => Math.max(0, prev - 1));
  };

  if (loading) return <div className="min-h-screen bg-[#0F0F1E] flex items-center justify-center text-white">Loading...</div>;

  return (
    <div className="h-screen bg-[#0F0F1E] text-white flex flex-col overflow-hidden">
      {/* Top Header */}
      <header className="h-14 border-b border-white/5 flex items-center px-4 justify-between bg-[#16162A]">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => router.push(`/workspace/${id}`)}
            className="p-1.5 hover:bg-white/5 rounded-lg text-gray-400 hover:text-white transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="h-4 w-px bg-white/10 mx-2" />
          <h2 className="text-sm font-semibold truncate max-w-[200px]">
            {images[currentImageIndex]?.name || "Annotate"}
          </h2>
          <span className="text-[10px] bg-white/5 px-2 py-0.5 rounded text-gray-400">
            {currentImageIndex + 1} / {images.length}
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex bg-black/20 rounded-lg p-0.5 border border-white/5">
            <button 
              onClick={() => { setTool('bbox'); setPolyPoints([]); }}
              title="Bounding Box (B)"
              className={`p-2 rounded-md transition-colors ${tool === 'bbox' ? "text-[#7C3AED] bg-white/5" : "text-gray-400 hover:text-white"}`}
            >
              <Square size={16} />
            </button>
            <button 
              onClick={() => { setTool('polygon'); }}
              title="Polygon (P)"
              className={`p-2 rounded-md transition-colors ${tool === 'polygon' ? "text-[#7C3AED] bg-white/5" : "text-gray-400 hover:text-white"}`}
            >
              <Pentagon size={16} />
            </button>
            <button 
              onClick={() => { setTool('sam'); setPolyPoints([]); }}
              title="Magic Wand (S)"
              className={`p-2 rounded-md transition-colors ${tool === 'sam' ? "text-[#7C3AED] bg-white/5" : "text-gray-400 hover:text-white"}`}
            >
              <Wand2 size={16} />
            </button>
          </div>
          
          <div className="h-4 w-px bg-white/10" />

          <div className="flex bg-black/20 rounded-lg p-0.5 border border-white/5">
            <button 
              onClick={undo}
              disabled={history.length <= 1}
              className="p-2 text-gray-400 hover:text-white disabled:opacity-30"
              title="Undo (Ctrl+Z)"
            >
              <Undo size={16} />
            </button>
            <button 
              onClick={redo}
              disabled={redoStack.length === 0}
              className="p-2 text-gray-400 hover:text-white disabled:opacity-30"
              title="Redo (Ctrl+Y)"
            >
              <Redo size={16} />
            </button>
          </div>

          <div className="h-4 w-px bg-white/10" />
          
          <button 
            onClick={saveAnnotations}
            className="flex items-center gap-2 px-4 py-1.5 bg-[#7C3AED] hover:bg-[#6D31D4] text-xs font-bold rounded-lg transition-all"
          >
            {saving ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save size={14} />}
            SAVE
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Toolbar */}
        <aside className="w-14 border-r border-white/5 bg-[#16162A] flex flex-col items-center py-4 gap-4">
          <button className="p-2 hover:bg-white/5 text-gray-400 hover:text-white rounded-xl"><ZoomIn size={20} /></button>
          <button className="p-2 hover:bg-white/5 text-gray-400 hover:text-white rounded-xl"><ZoomOut size={20} /></button>
          <button className="p-2 hover:bg-white/5 text-gray-400 hover:text-white rounded-xl"><Maximize size={20} /></button>
          <div className="flex-1" />
          <button className="p-2 hover:bg-white/5 text-gray-400 hover:text-white rounded-xl"><Settings size={20} /></button>
        </aside>

        <div className="flex-1 relative bg-black/40 overflow-hidden flex items-center justify-center">
          {isPredicting && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-[1px]">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-bold text-white tracking-widest uppercase">AI Segmenting...</span>
              </div>
            </div>
          )}
          <canvas 
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            className={`${tool === 'sam' ? 'cursor-default' : 'cursor-crosshair'}`}
          />
          
          {/* Navigation Overlay */}
          <button 
            onClick={prevImage}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/80 rounded-full text-white/50 hover:text-white transition-all backdrop-blur-md border border-white/5"
          >
            <ChevronLeft size={24} />
          </button>
          <button 
            onClick={nextImage}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/80 rounded-full text-white/50 hover:text-white transition-all backdrop-blur-md border border-white/5"
          >
            <ChevronRight size={24} />
          </button>
        </div>

        {/* Right Sidebar */}
        <aside className="w-64 border-l border-white/5 bg-[#16162A] flex flex-col">
          <div className="p-4 border-b border-white/5">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Classes</h3>
            <div className="space-y-2">
              {classes.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedClassId(c.id)}
                  className={`
                    w-full flex items-center gap-3 p-2 rounded-lg border transition-all
                    ${selectedClassId === c.id ? "bg-[#7C3AED]/10 border-[#7C3AED]/50" : "bg-white/5 border-transparent hover:border-white/10"}
                  `}
                >
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
                  <span className="text-xs font-medium flex-1 text-left truncate">{c.name}</span>
                  <span className="text-[10px] text-gray-500 font-mono">{i + 1}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Annotations</h3>
              <span className="text-[10px] text-gray-500">{annotations.length} total</span>
            </div>
            
            <div className="space-y-2">
              {annotations.map((ann) => {
                const cls = classes.find(c => c.id === ann.classId);
                return (
                  <div 
                    key={ann.id}
                    onClick={() => {
                      setSelectedAnnId(ann.id);
                      zoomToAnnotation(ann);
                    }}
                    onMouseEnter={() => setSelectedAnnId(ann.id)}
                    onMouseLeave={() => { if (!draggingVertex) setSelectedAnnId(null); }}
                    className={`flex items-center gap-3 p-2 rounded-lg border transition-all group cursor-pointer ${selectedAnnId === ann.id ? "bg-[#7C3AED]/10 border-[#7C3AED]/50" : "bg-white/5 border-transparent hover:border-white/10"}`}
                  >
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cls?.color || "#7C3AED" }} />
                    <span className="text-xs text-gray-300 truncate flex-1">{cls?.name || "Unknown"}</span>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        pushHistory(annotations.filter(a => a.id !== ann.id));
                      }}
                      className="p-1 text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
