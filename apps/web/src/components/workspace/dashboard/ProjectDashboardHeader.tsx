"use client";

import { ChevronLeft, Settings, Search } from "lucide-react";
import Link from "next/link";

interface ProjectDashboardHeaderProps {
  projectName: string;
}

export const ProjectDashboardHeader = ({ projectName }: ProjectDashboardHeaderProps) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 flex items-center px-6 bg-[#0F0F1E]/80 backdrop-blur-md border-b border-white/5">
      <div className="flex items-center gap-4">
        <Link 
          href="/workspace" 
          className="p-2 hover:bg-white/5 rounded-lg transition-colors text-gray-400 hover:text-white"
        >
          <ChevronLeft size={20} />
        </Link>
        
        <div className="h-4 w-[1px] bg-white/10" />
        
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#7C3AED] rounded-md flex items-center justify-center font-bold text-white text-sm">
            V
          </div>
          <h1 className="text-sm font-medium text-gray-300">Vision Forge</h1>
          <span className="text-gray-600">/</span>
          <span className="text-sm font-semibold text-white">{projectName}</span>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-gray-400">
          <Search size={14} />
          <span className="text-xs">Search project...</span>
          <kbd className="ml-2 px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-sans">⌘K</kbd>
        </div>
        
        <button className="p-2 hover:bg-white/5 rounded-lg transition-colors text-gray-400 hover:text-white">
          <Settings size={20} />
        </button>
      </div>
    </header>
  );
};
