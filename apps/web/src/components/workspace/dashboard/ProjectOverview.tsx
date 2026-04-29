"use client";

import { Calendar, Tag, Activity } from "lucide-react";

interface ProjectOverviewProps {
  project: {
    name: string;
    type: string;
    createdAt: string;
    status: string;
    imageCount: number;
    annotationCount: number;
    classCount: number;
  };
}

export const ProjectOverview = ({ project }: ProjectOverviewProps) => {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-4">
        <h2 className="text-4xl font-bold text-white tracking-tight">
          Project: {project.name}
        </h2>
        <div className="flex flex-wrap gap-6 text-sm text-gray-400">
          <div className="flex items-center gap-2">
            <Tag size={16} className="text-[#7C3AED]" />
            <span>Type: <span className="text-white capitalize">{project.type}</span></span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-[#7C3AED]" />
            <span>Created: <span className="text-white">{project.createdAt}</span></span>
          </div>
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-[#7C3AED]" />
            <span>Status: <span className="text-green-400 capitalize">{project.status}</span></span>
          </div>
        </div>
        <div className="h-px w-full bg-gradient-to-r from-[#7C3AED]/50 to-transparent" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Images", value: project.imageCount, color: "from-blue-500/20 to-blue-500/5" },
          { label: "Annotations", value: project.annotationCount, color: "from-purple-500/20 to-purple-500/5" },
          { label: "Classes", value: project.classCount, color: "from-emerald-500/20 to-emerald-500/5" },
        ].map((stat) => (
          <div 
            key={stat.label}
            className={`p-6 rounded-2xl bg-gradient-to-br ${stat.color} border border-white/5 hover:border-white/10 transition-all group`}
          >
            <p className="text-sm font-medium text-gray-400 mb-1">{stat.label}</p>
            <p className="text-3xl font-bold text-white group-hover:scale-110 transition-transform origin-left">
              {stat.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
