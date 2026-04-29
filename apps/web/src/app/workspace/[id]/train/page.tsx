"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { ProjectDashboardHeader } from "@/components/workspace/dashboard/ProjectDashboardHeader";
import { BrainCircuit, Play, Settings2, Database, AlertCircle, CheckCircle2, Loader2, Package } from "lucide-react";

interface Job {
  id: string;
  status: string;
  progress: number;
  type: string;
  createdAt: string;
  error?: string;
}

interface Model {
  id: string;
  name: string;
  version: string;
  path: string;
  metrics: any;
  createdAt: string;
}

export default function TrainPage() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [projectName, setProjectName] = useState("");
  
  // Form state
  const [modelVariant, setModelVariant] = useState("yolov8n.pt");
  const [epochs, setEpochs] = useState(50);
  const [batchSize, setBatchSize] = useState(16);
  const [imgsz, setImgsz] = useState(640);
  
  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [models, setModels] = useState<Model[]>([]);
  const [starting, setStarting] = useState(false);

  const fetchProject = useCallback(async () => {
    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}`);
      if (response.ok) {
        const data = await response.json();
        setProjectName(data.name);
      }
    } catch (error) {
      console.error("Failed to fetch project:", error);
    }
  }, [id]);

  const fetchModels = useCallback(async () => {
    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}/models`);
      if (response.ok) {
        const data = await response.json();
        setModels(data);
      }
    } catch (error) {
      console.error("Failed to fetch models:", error);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchProject();
      fetchModels();
      setLoading(false);
    }
  }, [id, fetchProject, fetchModels]);

  useEffect(() => {
    if (!id) return;
    
    const eventSource = new EventSource(`http://localhost:3001/api/projects/${id}/jobs/stream`);
    
    eventSource.onmessage = (event) => {
      try {
        const jobs: Job[] = JSON.parse(event.data);
        const trainingJob = jobs.find(j => j.type === 'training' && (j.status === 'pending' || j.status === 'preparing' || j.status === 'training'));
        
        if (trainingJob) {
          setActiveJob(trainingJob);
        } else if (activeJob && (activeJob.status === 'training' || activeJob.status === 'preparing' || activeJob.status === 'pending')) {
          // A job just finished or failed
          const finishedJob = jobs.find(j => j.id === activeJob.id);
          if (finishedJob) {
             setActiveJob(finishedJob);
             if (finishedJob.status === 'completed') {
                fetchModels();
             }
          }
        }
      } catch (error) {
        console.error("Failed to parse SSE data:", error);
      }
    };

    return () => {
      eventSource.close();
    };
  }, [id, activeJob?.id, activeJob?.status, fetchModels]);

  const handleStartTraining = async () => {
    setStarting(true);
    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}/train`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelVariant,
          epochs,
          batch: batchSize,
          imgsz
        })
      });
      
      if (response.ok) {
        // SSE will pick up the new job automatically
      }
    } catch (error) {
      console.error("Failed to start training:", error);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F0F1E] text-white">
      <ProjectDashboardHeader projectName={projectName || "Loading..."} />
      
      <main className="pt-24 pb-12 px-6 lg:px-12 max-w-6xl mx-auto space-y-12">
        <div className="space-y-4">
          <h2 className="text-4xl font-bold flex items-center gap-3">
            <BrainCircuit size={36} className="text-[#7C3AED]" />
            Train Model
          </h2>
          <p className="text-gray-400">Configure and train a YOLOv8 object detection model on your local dataset.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Configuration Panel */}
          <div className="lg:col-span-1 space-y-6">
            <div className="p-6 bg-[#16162A] rounded-3xl border border-white/10 space-y-6 shadow-xl">
              <h3 className="text-lg font-bold flex items-center gap-2 border-b border-white/10 pb-4">
                <Settings2 size={20} className="text-[#7C3AED]" />
                Configuration
              </h3>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Model Variant</label>
                  <select 
                    value={modelVariant}
                    onChange={(e) => setModelVariant(e.target.value)}
                    disabled={!!activeJob && activeJob.status !== 'completed' && activeJob.status !== 'error' && activeJob.status !== 'failed'}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED] outline-none transition-all disabled:opacity-50"
                  >
                    <option value="yolov8n.pt">YOLOv8 Nano (Fastest)</option>
                    <option value="yolov8s.pt">YOLOv8 Small (Balanced)</option>
                    <option value="yolov8m.pt">YOLOv8 Medium (Accurate)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Epochs</label>
                    <span className="text-xs font-mono text-[#7C3AED]">{epochs}</span>
                  </div>
                  <input 
                    type="range" 
                    min="10" 
                    max="300" 
                    step="10"
                    value={epochs}
                    onChange={(e) => setEpochs(parseInt(e.target.value))}
                    disabled={!!activeJob && activeJob.status !== 'completed' && activeJob.status !== 'error' && activeJob.status !== 'failed'}
                    className="w-full h-1.5 bg-black/40 rounded-lg appearance-none cursor-pointer accent-[#7C3AED] disabled:opacity-50"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Batch Size</label>
                    <span className="text-xs font-mono text-[#7C3AED]">{batchSize}</span>
                  </div>
                  <input 
                    type="range" 
                    min="2" 
                    max="64" 
                    step="2"
                    value={batchSize}
                    onChange={(e) => setBatchSize(parseInt(e.target.value))}
                    disabled={!!activeJob && activeJob.status !== 'completed' && activeJob.status !== 'error' && activeJob.status !== 'failed'}
                    className="w-full h-1.5 bg-black/40 rounded-lg appearance-none cursor-pointer accent-[#7C3AED] disabled:opacity-50"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Image Size</label>
                  <select 
                    value={imgsz}
                    onChange={(e) => setImgsz(parseInt(e.target.value))}
                    disabled={!!activeJob && activeJob.status !== 'completed' && activeJob.status !== 'error' && activeJob.status !== 'failed'}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED] outline-none transition-all disabled:opacity-50"
                  >
                    <option value="320">320px (Faster)</option>
                    <option value="640">640px (Standard)</option>
                    <option value="1280">1280px (High Res)</option>
                  </select>
                </div>
              </div>

              <button 
                onClick={handleStartTraining}
                disabled={starting || (!!activeJob && activeJob.status !== 'completed' && activeJob.status !== 'error' && activeJob.status !== 'failed')}
                className="w-full py-4 bg-[#7C3AED] hover:bg-[#6D31D4] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#7C3AED]/20"
              >
                {starting ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
                {starting ? "STARTING..." : "START TRAINING"}
              </button>
            </div>
          </div>

          {/* Main Dashboard Area */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Active Job Progress */}
            {activeJob && (activeJob.status === 'pending' || activeJob.status === 'preparing' || activeJob.status === 'training' || activeJob.status === 'error' || activeJob.status === 'failed') ? (
              <div className="p-8 bg-[#16162A] rounded-3xl border border-[#7C3AED]/30 shadow-[0_0_30px_rgba(124,58,237,0.1)] relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
                  {(activeJob.status === 'training' || activeJob.status === 'preparing') && (
                    <div 
                      className="h-full bg-gradient-to-r from-[#7C3AED] to-[#9F67FF] transition-all duration-1000 ease-linear"
                      style={{ width: `${activeJob.progress}%` }}
                    />
                  )}
                </div>
                
                <div className="flex flex-col items-center justify-center text-center py-10 space-y-6">
                  {activeJob.status === 'error' || activeJob.status === 'failed' ? (
                    <>
                      <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center border border-red-500/20 text-red-500">
                        <AlertCircle size={40} />
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold text-red-400 mb-2">Training Failed</h3>
                        <p className="text-sm text-gray-400 max-w-md mx-auto">{activeJob.error || 'An unknown error occurred during training.'}</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="relative w-32 h-32">
                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                          <path
                            className="text-white/5 stroke-current"
                            strokeWidth="3"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                          <path
                            className="text-[#7C3AED] stroke-current"
                            strokeWidth="3"
                            strokeDasharray={`${activeJob.progress}, 100`}
                            strokeLinecap="round"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            style={{ transition: 'stroke-dasharray 1s linear' }}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-3xl font-bold text-white">{activeJob.progress}%</span>
                        </div>
                      </div>
                      
                      <div>
                        <h3 className="text-2xl font-bold text-white mb-2">
                          {activeJob.status === 'preparing' ? 'Preparing Dataset...' : 'Training in Progress'}
                        </h3>
                        <p className="text-sm text-gray-400">
                          {activeJob.status === 'preparing' 
                            ? 'Exporting annotations and generating YOLO dataset.' 
                            : 'Running YOLOv8 optimization. This may take a while depending on your hardware.'}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 bg-white/5 rounded-3xl border border-white/10 flex flex-col items-center justify-center text-center py-16">
                <Database size={48} className="text-gray-600 mb-4" />
                <h3 className="text-xl font-bold text-gray-300 mb-2">Ready to Train</h3>
                <p className="text-sm text-gray-500 max-w-sm">
                  Configure your parameters on the left and click "Start Training" to begin local optimization.
                </p>
              </div>
            )}

            {/* Model Registry */}
            <div className="space-y-4 pt-4">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <Package size={20} className="text-[#7C3AED]" />
                Model Registry
              </h3>
              
              {models.length === 0 ? (
                <div className="p-6 bg-white/5 border border-white/10 rounded-2xl text-center text-sm text-gray-500">
                  No models trained yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {models.map(model => (
                    <div key={model.id} className="p-5 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-between group hover:border-[#7C3AED]/50 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-400">
                          <CheckCircle2 size={20} />
                        </div>
                        <div>
                          <h4 className="font-bold text-white flex items-center gap-2">
                            {model.name}
                            <span className="text-[10px] font-mono px-2 py-0.5 bg-white/10 rounded-full text-gray-300">v{model.version}</span>
                          </h4>
                          <p className="text-xs text-gray-400 mt-1">
                            Trained on {new Date(model.createdAt).toLocaleDateString()} at {new Date(model.createdAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <button className="px-4 py-2 bg-white/5 hover:bg-[#7C3AED] text-sm font-bold rounded-xl transition-all">
                          DOWNLOAD .PT
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
