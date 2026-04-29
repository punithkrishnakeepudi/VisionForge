"use client";

import { Search, ChevronDown, Filter } from "lucide-react";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

export const SearchFilterBar = () => {
  const container = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.from(".filter-item", {
      opacity: 0,
      y: 10,
      duration: 0.5,
      stagger: 0.1,
      ease: "power2.out",
      delay: 0.3
    });
  }, { scope: container });

  return (
    <div ref={container} className="flex flex-col lg:flex-row gap-4 mb-8 px-4">
      <div className="filter-item flex-1 relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
        <input 
          type="text" 
          placeholder="Search projects by name..." 
          className="w-full bg-purple-500/5 border border-purple-500/20 rounded-xl py-3 pl-12 pr-4 text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500/50 transition-all"
        />
      </div>
      
      <div className="filter-item flex gap-4">
        <button className="bg-purple-500/5 border border-purple-500/20 rounded-xl px-4 py-3 text-sm font-medium text-gray-300 flex items-center gap-2 hover:bg-purple-500/10 transition-all">
          Sort: Newest First
          <ChevronDown size={16} />
        </button>
        
        <button className="bg-purple-500/5 border border-purple-500/20 rounded-xl px-4 py-3 text-sm font-medium text-gray-300 flex items-center gap-2 hover:bg-purple-500/10 transition-all">
          <Filter size={16} />
          Type: All
          <ChevronDown size={16} />
        </button>
      </div>
    </div>
  );
};
