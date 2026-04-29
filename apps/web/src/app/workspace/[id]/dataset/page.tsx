"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { ProjectDashboardHeader } from "@/components/workspace/dashboard/ProjectDashboardHeader";
import { Upload, Image as ImageIcon, Trash2, ExternalLink, Plus, X, Wand2, Play } from "lucide-react";
import { useDropzone } from "react-dropzone";

interface DatasetImage {
  name: string;
  size: number;
  updatedAt: string;
  url: string;
}

interface ProjectClass {
  id: string;
  name: string;
  color: string;
}

interface Job {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
  total: number;
  error?: string;
}

export default function DatasetPage() {
  const { id } = useParams();
  const [images, setImages] = useState<DatasetImage[]>([]);
  const [classes, setClasses] = useState<ProjectClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [showAutoLabelModal, setShowAutoLabelModal] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [activeJob, setActiveJob] = useState<Job | null>(null);

  const fetchImages = useCallback(async () => {
    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}/images`);
      if (response.ok) {
        const data = await response.json();
        setImages(data);
      }
    } catch (error) {
      console.error("Failed to fetch images:", error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchClasses = useCallback(async () => {
    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}/classes`);
      if (response.ok) {
        const data = await response.json();
        setClasses(data);
        if (data.length > 0) setSelectedClassId(data[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch classes:", error);
    }
  }, [id]);

  const checkJobs = useCallback(async () => {
    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}/jobs`);
      if (response.ok) {
        const jobs = await response.json();
        const processingJob = jobs.find((j: any) => j.status === 'processing' || j.status === 'pending');
        if (processingJob) {
          setActiveJob(processingJob);
        } else if (activeJob && activeJob.status === 'processing') {
          setActiveJob(null);
          fetchImages();
        }
      }
    } catch (error) {
      console.error("Failed to fetch jobs:", error);
    }
  }, [id, activeJob, fetchImages]);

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
      }
    };

    if (id) {
      fetchProject();
      fetchImages();
      fetchClasses();
    }
  }, [id, fetchImages, fetchClasses]);

  useEffect(() => {
    const interval = setInterval(checkJobs, 2000);
    return () => clearInterval(interval);
  }, [checkJobs]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setUploading(true);
    const formData = new FormData();
    acceptedFiles.forEach(file => {
      formData.append("images", file);
    });

    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}/images`, {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        await fetchImages();
      }
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setUploading(false);
    }
  }, [id, fetchImages]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    }
  });

  const handleDelete = async (imageName: string) => {
    if (!confirm(`Are you sure you want to delete ${imageName}?`)) return;

    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}/images/${imageName}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setImages(prev => prev.filter(img => img.name !== imageName));
      }
    } catch (error) {
      console.error("Delete failed:", error);
    }
  };

  const startBatchAutoLabel = async () => {
    if (!selectedClassId) return;
    try {
      const res = await fetch(`http://localhost:3001/api/projects/${id}/ai/batch-sam`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId: selectedClassId }),
      });
      if (res.ok) {
        const { jobId } = await res.json();
        setActiveJob({ id: jobId, status: 'pending', progress: 0, total: images.length });
        setShowAutoLabelModal(false);
      }
    } catch (error) {
      console.error("Failed to start batch auto-label:", error);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F0F1E] text-white">
      <ProjectDashboardHeader projectName={projectName || "Loading..."} />
      
      <main className="pt-24 pb-12 px-6 lg:px-12 max-w-7xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold">Dataset</h2>
            <p className="text-gray-400 text-sm mt-1">
              Manage your project images ({images.length} images)
            </p>
          </div>
          
          <div className="flex gap-3">
            <button 
              onClick={() => setShowAutoLabelModal(true)}
              className="px-4 py-2 bg-white/5 border border-white/10 hover:border-[#7C3AED]/50 hover:bg-[#7C3AED]/10 text-white rounded-lg transition-all flex items-center gap-2 text-sm font-semibold"
            >
              <Wand2 size={18} className="text-[#7C3AED]" />
              Auto-Label (Batch)
            </button>
            <div {...getRootProps()}>
              <input {...getInputProps()} />
              <button className="btn-primary flex items-center gap-2">
                <Plus size={18} />
                Upload Images
              </button>
            </div>
          </div>
        </div>

        {/* Job Progress */}
        {activeJob && (
          <div className="bg-[#1A1A2E] border border-[#7C3AED]/30 p-6 rounded-3xl space-y-4 animate-in fade-in slide-in-from-top-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#7C3AED]/20 rounded-xl flex items-center justify-center text-[#7C3AED]">
                  <Play size={20} className="animate-pulse" />
                </div>
                <div>
                  <h3 className="font-bold">Batch Auto-Labeling in Progress</h3>
                  <p className="text-xs text-gray-400">Using AI to segment objects in unannotated images</p>
                </div>
              </div>
              <span className="text-sm font-mono text-[#7C3AED]">
                {Math.round((activeJob.progress / (activeJob.total || 1)) * 100)}%
              </span>
            </div>
            <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-[#7C3AED] to-[#9F67FF] transition-all duration-500" 
                style={{ width: `${(activeJob.progress / (activeJob.total || 1)) * 100}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-gray-500 font-medium uppercase tracking-wider">
              <span>{activeJob.progress} processed</span>
              <span>{activeJob.total} total images</span>
            </div>
          </div>
        )}

        {/* Auto-Label Modal */}
        {showAutoLabelModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm animate-in fade-in">
            <div className="bg-[#16162A] border border-white/10 w-full max-w-md rounded-3xl overflow-hidden shadow-2xl">
              <div className="p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 bg-[#7C3AED]/10 rounded-2xl flex items-center justify-center text-[#7C3AED]">
                    <Wand2 size={24} />
                  </div>
                  <button onClick={() => setShowAutoLabelModal(false)} className="p-2 hover:bg-white/5 rounded-full text-gray-500">
                    <X size={20} />
                  </button>
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold">Batch Auto-Label</h3>
                  <p className="text-gray-400 text-sm">
                    Vision Forge will use MobileSAM to automatically segment objects in all unannotated images.
                  </p>
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Select Target Class</label>
                  <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-2">
                    {classes.map(c => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedClassId(c.id)}
                        className={`
                          flex items-center gap-3 p-3 rounded-xl border transition-all text-left
                          ${selectedClassId === c.id ? "bg-[#7C3AED]/10 border-[#7C3AED]/50" : "bg-white/5 border-transparent hover:border-white/5"}
                        `}
                      >
                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: c.color }} />
                        <span className="text-sm font-medium">{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={startBatchAutoLabel}
                  disabled={!selectedClassId || images.length === 0}
                  className="w-full py-4 bg-[#7C3AED] hover:bg-[#6D31D4] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-2xl transition-all shadow-lg shadow-[#7C3AED]/20 flex items-center justify-center gap-2"
                >
                  <Play size={18} />
                  START AUTO-LABELING
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Upload Dropzone */}
        {images.length === 0 && !loading && (
          <div 
            {...getRootProps()} 
            className={`
              border-2 border-dashed rounded-3xl p-20 flex flex-col items-center justify-center transition-all
              ${isDragActive ? "border-[#7C3AED] bg-[#7C3AED]/5" : "border-white/10 hover:border-white/20"}
            `}
          >
            <input {...getInputProps()} />
            <div className="w-16 h-16 bg-[#7C3AED]/10 rounded-2xl flex items-center justify-center text-[#7C3AED] mb-6">
              <Upload size={32} />
            </div>
            <h3 className="text-xl font-bold mb-2">Upload your first images</h3>
            <p className="text-gray-400 text-center max-w-sm mb-8">
              Drag and drop your images here, or click to browse. 
              Supports JPEG, PNG and WebP.
            </p>
            <button className="btn-primary">Browse Files</button>
          </div>
        )}

        {/* Image Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {images.map((image) => (
            <div 
              key={image.name} 
              className="group relative aspect-square rounded-2xl overflow-hidden bg-white/5 border border-white/10 hover:border-[#7C3AED]/50 transition-all"
            >
              <img 
                src={`http://localhost:3001${image.url}`} 
                alt={image.name}
                className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
              />
              
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              
              <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-2 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all">
                <p className="text-xs font-medium text-white truncate mb-2">{image.name}</p>
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleDelete(image.name)}
                    className="p-2 bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white rounded-lg transition-all"
                    title="Delete image"
                  >
                    <Trash2 size={14} />
                  </button>
                  <button 
                    className="flex-1 bg-white/10 hover:bg-[#7C3AED] text-white text-[10px] font-bold py-2 rounded-lg transition-all flex items-center justify-center gap-1"
                  >
                    <ExternalLink size={12} />
                    ANNOTATE
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Add more tile */}
          {images.length > 0 && (
            <div 
              {...getRootProps()}
              className="aspect-square rounded-2xl border-2 border-dashed border-white/10 hover:border-[#7C3AED]/50 hover:bg-[#7C3AED]/5 transition-all flex flex-col items-center justify-center cursor-pointer group"
            >
              <input {...getInputProps()} />
              <div className="w-10 h-10 bg-white/5 group-hover:bg-[#7C3AED]/20 rounded-xl flex items-center justify-center text-gray-400 group-hover:text-[#7C3AED] transition-all mb-3">
                <Plus size={20} />
              </div>
              <span className="text-xs font-medium text-gray-500 group-hover:text-gray-300 transition-colors">Add Images</span>
            </div>
          )}
        </div>

        {uploading && (
          <div className="fixed bottom-8 right-8 bg-[#1A1A2E] border border-[#7C3AED]/50 p-4 rounded-2xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-right-4">
            <div className="w-5 h-5 border-2 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
            <span className="text-sm font-medium">Uploading images...</span>
          </div>
        )}
      </main>
    </div>
  );
}
