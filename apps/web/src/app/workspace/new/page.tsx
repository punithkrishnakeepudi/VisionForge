"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Header } from "@/components/landing/Header";
import { 
  ArrowLeft, 
  Plus, 
  BoxSelect, 
  Shapes, 
  Tag, 
  Upload, 
  X,
  ChevronRight,
  Info
} from "lucide-react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

// Validation Schema
const projectSchema = z.object({
  name: z.string()
    .min(1, 'Project name is required')
    .max(100, 'Project name too long')
    .regex(/^[a-zA-Z0-9\s\-_]+$/, 'Invalid characters (use alphanumeric, spaces, -, _)'),
  description: z.string().max(500, 'Description too long').optional(),
  type: z.enum(['detection', 'segmentation', 'classification']),
  width: z.number().min(256).max(4096),
  height: z.number().min(256).max(4096),
});

type ProjectFormData = z.infer<typeof projectSchema>;

const PROJECT_TYPES = [
  {
    id: 'detection',
    title: 'Object Detection',
    description: 'Annotate bounding boxes for objects.',
    icon: BoxSelect,
    color: 'from-purple-500 to-indigo-500'
  },
  {
    id: 'segmentation',
    title: 'Instance Segmentation',
    description: 'Trace polygon masks for precision.',
    icon: Shapes,
    color: 'from-pink-500 to-rose-500'
  },
  {
    id: 'classification',
    title: 'Image Classification',
    description: 'Classify entire images into categories.',
    icon: Tag,
    color: 'from-blue-500 to-cyan-500'
  }
];

export default function NewProjectPage() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      type: 'detection',
      width: 1280,
      height: 720
    }
  });

  const selectedType = watch('type');

  useGSAP(() => {
    gsap.from(".animate-in", {
      opacity: 0,
      y: 20,
      duration: 0.6,
      stagger: 0.1,
      ease: "power2.out"
    });
  }, { scope: containerRef });

  const onSubmit = async (data: ProjectFormData) => {
    try {
      // For MVP, we'll use a multipart-style or sequential approach
      // First create project
      const response = await fetch('http://localhost:3001/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (response.ok) {
        const project = await response.json();
        // In a real app, we'd upload images here
        router.push('/workspace');
      }
    } catch (error) {
      console.error("Failed to create project:", error);
    }
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
      setUploadedFiles(prev => [...prev, ...files]);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#0F0F1E] text-white">
      <Header />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_0%,_rgba(124,58,237,0.05)_0%,_transparent_50%)] pointer-events-none" />

      <div ref={containerRef} className="relative pt-24 pb-12 container mx-auto max-w-4xl px-4">
        <Link 
          href="/workspace" 
          className="animate-in inline-flex items-center gap-2 text-gray-500 hover:text-white transition-colors mb-6 group text-sm"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Back to Workspace
        </Link>

        <div className="animate-in mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold mb-2">Create New Project</h1>
            <p className="text-gray-400">Set up a new local dataset for annotation</p>
          </div>
          <div className="hidden md:flex items-center gap-2 text-[10px] font-bold text-gray-600 uppercase tracking-widest bg-white/5 px-3 py-1.5 rounded-full border border-white/5">
            <Info size={12} />
            Local-First Project
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Section 1: Basic Info */}
          <div className="animate-in glass-panel p-6 rounded-2xl border border-white/5 grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Project Name *</label>
              <input 
                {...register('name')}
                placeholder="e.g. Kitchen Object Detection" 
                className={`w-full bg-white/[0.03] border ${errors.name ? 'border-red-500/50' : 'border-white/10'} rounded-xl py-3 px-4 text-white focus:outline-none focus:border-purple-500/50 transition-all`}
              />
              {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Description</label>
              <input 
                {...register('description')}
                placeholder="Brief summary of the dataset" 
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-purple-500/50 transition-all"
              />
            </div>
          </div>

          {/* Section 2: Project Type */}
          <div className="animate-in space-y-3">
            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-1">Annotation Type *</label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PROJECT_TYPES.map((type) => {
                const Icon = type.icon;
                const active = selectedType === type.id;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setValue('type', type.id as any)}
                    className={`group relative p-5 rounded-2xl border text-left transition-all duration-300 ${
                      active 
                        ? 'bg-purple-500/10 border-purple-500/50 shadow-[0_0_20px_rgba(124,58,237,0.1)]' 
                        : 'bg-white/[0.02] border-white/5 hover:border-white/20'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 bg-gradient-to-br ${type.color} bg-opacity-10`}>
                      <Icon className="text-white" size={20} />
                    </div>
                    <h3 className="font-bold text-white mb-1">{type.title}</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">{type.description}</p>
                    {active && <div className="absolute bottom-2 right-2 w-1.5 h-1.5 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.8)]" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Section 3: Image Upload (Simplified) */}
            <div className="animate-in space-y-3">
              <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-1">Initial Images (Optional)</label>
              <div 
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
                className={`h-40 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center transition-all cursor-pointer ${
                  isDragging ? 'bg-purple-500/10 border-purple-500/50' : 'bg-white/[0.02] border-white/5 hover:border-white/10'
                }`}
              >
                <div className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center mb-3 text-gray-400">
                  <Upload size={20} />
                </div>
                <p className="text-xs font-medium text-gray-400">Drag images or click to browse</p>
                <p className="text-[10px] text-gray-600 mt-1">JPG, PNG, WebP (Max 50MB)</p>
              </div>
              {uploadedFiles.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  <span className="text-[10px] bg-purple-500/20 text-purple-400 px-2 py-1 rounded-full border border-purple-500/20 flex items-center gap-1">
                    {uploadedFiles.length} files selected
                    <button onClick={() => setUploadedFiles([])}><X size={10} /></button>
                  </span>
                </div>
              )}
            </div>

            {/* Section 4: Advanced Settings */}
            <div className="animate-in space-y-3">
              <div className="flex items-center justify-between px-1">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Advanced Settings</label>
                <button 
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="text-[10px] font-bold text-purple-400 flex items-center gap-1 hover:text-purple-300 transition-colors"
                >
                  {showAdvanced ? 'Hide' : 'Show'}
                  <ChevronRight size={10} className={`transition-transform ${showAdvanced ? 'rotate-90' : ''}`} />
                </button>
              </div>
              
              <div className={`glass-panel p-5 rounded-2xl border border-white/5 space-y-4 overflow-hidden transition-all duration-500 ${showAdvanced ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0 pointer-events-none py-0'}`}>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Width (px)</label>
                    <input 
                      type="number" 
                      {...register('width', { valueAsNumber: true })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-purple-500/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Height (px)</label>
                    <input 
                      type="number" 
                      {...register('height', { valueAsNumber: true })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-purple-500/50"
                    />
                  </div>
                </div>
                <p className="text-[9px] text-gray-500 italic">Default dimensions for canvas rendering. Auto-detection enabled on upload.</p>
              </div>

              {!showAdvanced && (
                <div className="h-[108px] border border-white/5 border-dashed rounded-2xl flex items-center justify-center">
                  <p className="text-[10px] text-gray-600 italic">Settings hidden</p>
                </div>
              )}
            </div>
          </div>

          <div className="animate-in pt-4 flex items-center gap-4">
            <Link href="/workspace" className="px-8 py-4 rounded-xl border border-white/10 font-bold hover:bg-white/5 transition-colors">
              Cancel
            </Link>
            <button 
              disabled={isSubmitting}
              type="submit" 
              className="flex-1 relative group overflow-hidden rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 p-px shadow-[0_0_30px_rgba(124,58,237,0.3)] transition-all active:scale-[0.98]"
            >
              <div className="relative flex items-center justify-center gap-2 bg-[#0F0F1E]/20 px-8 py-4 transition-colors group-hover:bg-transparent">
                <span className="text-lg font-bold tracking-tight text-white">
                  {isSubmitting ? "Forging Project..." : "Create Project"}
                </span>
                {!isSubmitting && <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />}
              </div>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
