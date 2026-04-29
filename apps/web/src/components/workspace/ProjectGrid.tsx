"use client";

import { ProjectCard } from "./ProjectCard";
import { Project } from "@/types/project";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Package } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

interface ProjectGridProps {
  projects: Project[];
  loading: boolean;
}

export const ProjectGrid = ({ projects, loading }: ProjectGridProps) => {
  const container = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (projects.length > 0) {
      gsap.fromTo(".project-card-wrapper", 
        { 
          opacity: 0, 
          y: 30 
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: container.current,
            start: "top 85%",
            toggleActions: "play none none none",
            once: true
          }
        }
      );
    }
  }, { dependencies: [projects, loading], scope: container });

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 px-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-[320px] bg-white/5 rounded-xl animate-pulse border border-white/5" />
        ))}
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
        <div className="w-20 h-20 bg-purple-500/10 rounded-full flex items-center justify-center mb-6">
          <Package size={40} className="text-purple-500" />
        </div>
        <h3 className="text-2xl font-bold text-white mb-2">No Projects Yet</h3>
        <p className="text-gray-400 max-w-sm mb-8">
          Get started by creating your first computer vision dataset project.
        </p>
        <button className="btn-primary px-8 py-3 font-bold">
          Create Your First Project
        </button>
      </div>
    );
  }

  return (
    <div ref={container} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 px-4 pb-20">
      {projects.map((project) => (
        <div key={project.id} className="project-card-wrapper opacity-0">
          <ProjectCard project={project} />
        </div>
      ))}
    </div>
  );
};
