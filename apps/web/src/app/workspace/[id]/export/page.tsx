"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { ProjectDashboardHeader } from "@/components/workspace/dashboard/ProjectDashboardHeader";
import { Download, FileJson, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export default function ExportPage() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [projectName, setProjectName] = useState("");
  const [exporting, setExporting] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [trainRatio, setTrainRatio] = useState(80);

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await fetch(`http://localhost:3001/api/projects/${id}`);
        if (response.ok) {
          const data = await response.json();
          setProjectName(data.name);
        }
      } catch (error) {
        console.error("Failed to fetch project:", error);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchProject();
    }
  }, [id]);

  const handleExport = async (format: 'yolo' | 'coco' | 'voc') => {
    setExporting(format);
    setExportSuccess(false);
    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}/export/${format}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trainRatio: trainRatio / 100 })
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${projectName.replace(/\s+/g, '_')}_${format.toUpperCase()}.zip`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setExportSuccess(true);
      }
    } catch (error) {
      console.error("Export failed:", error);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F0F1E] text-white">
      <ProjectDashboardHeader projectName={projectName || "Loading..."} />
      
      <main className="pt-24 pb-12 px-6 lg:px-12 max-w-5xl mx-auto space-y-12">
        <div className="space-y-4">
          <h2 className="text-4xl font-bold">Export Dataset</h2>
          <p className="text-gray-400">Transform your annotations into production-ready formats.</p>
          
          {/* Split Slider */}
          <div className="p-6 bg-white/5 rounded-2xl border border-white/10 max-w-md">
            <div className="flex justify-between items-center mb-4">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Train / Val Split</span>
              <span className="text-sm font-mono text-[#7C3AED]">{trainRatio}% / {100 - trainRatio}%</span>
            </div>
            <input 
              type="range" 
              min="50" 
              max="100" 
              value={trainRatio} 
              onChange={(e) => setTrainRatio(parseInt(e.target.value))}
              className="w-full h-1.5 bg-black/40 rounded-lg appearance-none cursor-pointer accent-[#7C3AED]"
            />
            <div className="flex justify-between mt-2 text-[10px] text-gray-500 font-mono">
              <span>50/50</span>
              <span>80/20</span>
              <span>100/0</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* YOLO Card */}
          <div className="p-8 rounded-3xl bg-gradient-to-br from-[#7C3AED]/20 to-[#7C3AED]/5 border border-[#7C3AED]/30 flex flex-col gap-6 group hover:border-[#7C3AED] transition-all">
            <div className="w-14 h-14 bg-[#7C3AED] rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(124,58,237,0.4)]">
              <Download size={28} className="text-white" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold">YOLO</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                v5, v8, v10. Images + labels (txt) + data.yaml.
              </p>
            </div>
            <button 
              onClick={() => handleExport('yolo')}
              disabled={exporting !== null}
              className="mt-auto w-full py-4 bg-[#7C3AED] hover:bg-[#6D31D4] disabled:opacity-50 text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-2"
            >
              {exporting === 'yolo' ? <Loader2 size={20} className="animate-spin" /> : <Download size={20} />}
              {exporting === 'yolo' ? 'PREPARING...' : 'EXPORT'}
            </button>
          </div>

          {/* COCO Card */}
          <div className="p-8 rounded-3xl bg-white/5 border border-white/10 flex flex-col gap-6 group hover:border-blue-500/50 transition-all">
            <div className="w-14 h-14 bg-blue-500/20 rounded-2xl flex items-center justify-center">
              <FileJson size={28} className="text-blue-400" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold">COCO</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Standard JSON format for detection and segmentation.
              </p>
            </div>
            <button 
              onClick={() => handleExport('coco')}
              disabled={exporting !== null}
              className="mt-auto w-full py-4 bg-blue-500/20 hover:bg-blue-500/30 disabled:opacity-50 text-blue-400 font-bold rounded-2xl transition-all flex items-center justify-center gap-2"
            >
              {exporting === 'coco' ? <Loader2 size={20} className="animate-spin" /> : <Download size={20} />}
              {exporting === 'coco' ? 'PREPARING...' : 'EXPORT'}
            </button>
          </div>

          {/* Pascal VOC Card */}
          <div className="p-8 rounded-3xl bg-white/5 border border-white/10 flex flex-col gap-6 group hover:border-emerald-500/50 transition-all">
            <div className="w-14 h-14 bg-emerald-500/20 rounded-2xl flex items-center justify-center">
              <FileJson size={28} className="text-emerald-400" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold">VOC</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Pascal VOC XML format. Widely supported.
              </p>
            </div>
            <button 
              onClick={() => handleExport('voc')}
              disabled={exporting !== null}
              className="mt-auto w-full py-4 bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-50 text-emerald-400 font-bold rounded-2xl transition-all flex items-center justify-center gap-2"
            >
              {exporting === 'voc' ? <Loader2 size={20} className="animate-spin" /> : <Download size={20} />}
              {exporting === 'voc' ? 'PREPARING...' : 'EXPORT'}
            </button>
          </div>
        </div>

        {exportSuccess && (
          <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-4 text-emerald-400 animate-in fade-in slide-in-from-bottom-4">
            <CheckCircle2 size={24} />
            <div>
              <p className="font-bold">Export Complete!</p>
              <p className="text-sm opacity-80">Your dataset has been packaged and download should start automatically.</p>
            </div>
          </div>
        )}

        <div className="p-6 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-start gap-4 text-blue-400">
          <AlertCircle size={24} className="shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Pro Tip</p>
            <p className="text-sm opacity-80 leading-relaxed">
              Use the slider above to customize your train/validation split. Vision Forge automatically shuffles your dataset before exporting to ensure a fair distribution.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
