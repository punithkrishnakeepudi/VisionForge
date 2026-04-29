"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

export const PageHeader = () => {
  const container = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.from(".header-content > *", {
      opacity: 0,
      x: -20,
      duration: 0.6,
      stagger: 0.1,
      ease: "power2.out"
    });
  }, { scope: container });

  return (
    <div ref={container} className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 px-4 pt-10">
      <div className="header-content">
        <h1 className="text-4xl font-bold text-white mb-2">Your Projects</h1>
        <p className="text-gray-400 text-lg">Manage and organize your computer vision datasets</p>
      </div>
      <div className="header-content">
        <Link 
          href="/workspace/new" 
          className="btn-primary px-6 py-3 text-lg font-semibold flex items-center gap-2 shadow-[0_0_20px_rgba(124,58,237,0.3)]"
        >
          <Plus size={20} />
          Create New Project
        </Link>
      </div>
    </div>
  );
};
