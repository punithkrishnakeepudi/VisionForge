"use client";

import { MoreVertical, ExternalLink, Image as ImageIcon, MapPin, Tag } from "lucide-react";
import { useRouter } from "next/navigation";
import { Project } from "@/types/project";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

interface ProjectCardProps {
  project: Project;
}

export const ProjectCard = ({ project }: ProjectCardProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useGSAP(() => {
    // Hover effect
    const el = cardRef.current;
    if (!el) return;

    const hoverTl = gsap.timeline({ paused: true });
    hoverTl.to(el, {
      y: -5,
      scale: 1.02,
      borderColor: "rgba(124, 58, 237, 0.5)",
      backgroundColor: "rgba(124, 58, 237, 0.12)",
      boxShadow: "0 20px 40px rgba(0,0,0,0.4), 0 0 20px rgba(124, 58, 237, 0.2)",
      duration: 0.3,
      ease: "power2.out"
    });

    const onMouseEnter = () => hoverTl.play();
    const onMouseLeave = () => hoverTl.reverse();

    el.addEventListener("mouseenter", onMouseEnter);
    el.addEventListener("mouseleave", onMouseLeave);

    return () => {
      el.removeEventListener("mouseenter", onMouseEnter);
      el.removeEventListener("mouseleave", onMouseLeave);
    };
  }, { scope: cardRef });

  const handleOpenStudio = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (project.id) {
      router.push(`/workspace/${project.id}`);
    } else {
      console.error("Project ID is missing", project);
    }
  };

  const typeIcons = {
    detection: "🎯",
    segmentation: "🎨",
    classification: "📁"
  };

  const typeColors = {
    detection: "text-purple-400 border-purple-400/30 bg-purple-400/10",
    segmentation: "text-cyan-400 border-cyan-400/30 bg-cyan-400/10",
    classification: "text-pink-400 border-pink-400/30 bg-pink-400/10"
  };

  return (
    <div 
      ref={cardRef}
      className="project-card glass-panel p-6 rounded-xl border border-purple-500/20 bg-purple-500/5 transition-all flex flex-col h-[320px]"
    >
      <div className="flex items-center justify-between mb-4">
        <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${typeColors[project.type]}`}>
          {typeIcons[project.type]} {project.type}
        </span>
        <button className="text-gray-500 hover:text-white transition-colors">
          <MoreVertical size={18} />
        </button>
      </div>

      <div className="flex-1">
        <h3 className="text-xl font-bold text-white mb-1 line-clamp-1">{project.name}</h3>
        <p className="text-xs text-gray-500 mb-4">Created {project.createdAt}</p>
        
        <p className="text-sm text-gray-400 line-clamp-2 mb-6 h-10">
          {project.description || "No description provided."}
        </p>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-gray-400">
              <ImageIcon size={14} />
              <span className="text-[10px] uppercase font-bold tracking-wider">Images</span>
            </div>
            <span className="text-lg font-mono text-purple-400">{project.imageCount}</span>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-gray-400">
              <MapPin size={14} />
              <span className="text-[10px] uppercase font-bold tracking-wider">Annos</span>
            </div>
            <span className="text-lg font-mono text-cyan-400">{project.annotationCount}</span>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-gray-400">
              <Tag size={14} />
              <span className="text-[10px] uppercase font-bold tracking-wider">Classes</span>
            </div>
            <span className="text-lg font-mono text-pink-400">{project.classCount}</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex justify-between text-[10px] uppercase font-bold text-gray-500">
            <span>Progress</span>
            <span>{project.completionProgress}%</span>
          </div>
          <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-600 to-purple-400" 
              style={{ width: `${project.completionProgress}%` }}
            />
          </div>
        </div>

        <button 
          onClick={handleOpenStudio}
          className="btn-primary w-full py-2 text-sm font-bold flex items-center justify-center gap-2 group"
        >
          Open Studio
          <ExternalLink size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
};
