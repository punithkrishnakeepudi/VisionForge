"use client";

import Link from "next/link";
import { ArrowRight, GitPullRequest } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger);

export const Header = () => {
  const headerRef = useRef<HTMLElement>(null);

  useGSAP(() => {
    ScrollTrigger.create({
      start: "top -20",
      onUpdate: (self) => {
        if (self.direction === 1) {
          gsap.to(headerRef.current, {
            backgroundColor: "rgba(15, 15, 30, 0.8)",
            backdropFilter: "blur(12px)",
            duration: 0.3,
            ease: "power2.out"
          });
        } else if (self.scroll() < 20) {
          gsap.to(headerRef.current, {
            backgroundColor: "transparent",
            backdropFilter: "blur(0px)",
            duration: 0.3,
            ease: "power2.out"
          });
        }
      }
    });
  }, { scope: headerRef });

  return (
    <header
      ref={headerRef}
      className="fixed top-0 left-0 right-0 z-50 h-16 flex items-center px-6 lg:px-12 bg-transparent transition-colors duration-300"
    >
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-[#7C3AED] rounded-md flex items-center justify-center font-bold text-white">
          V
        </div>
        <span className="text-xl font-bold tracking-tight">Vision Forge</span>
      </div>

      <nav className="hidden md:flex items-center gap-8 ml-12">
        <Link href="#features" className="text-sm text-gray-300 hover:text-white transition-colors">
          Features
        </Link>
        <Link href="#why" className="text-sm text-gray-300 hover:text-white transition-colors">
          Why
        </Link>
        <Link href="/docs" className="text-sm text-gray-300 hover:text-white transition-colors">
          Docs
        </Link>
        <Link 
          href="https://github.com/visionforge" 
          target="_blank" 
          className="text-sm text-gray-300 hover:text-white transition-colors flex items-center gap-1"
        >
          <GitPullRequest size={16} />
          GitHub
        </Link>
      </nav>

      <div className="ml-auto flex items-center gap-4">
        <Link href="/workspace" className="btn-primary py-1.5 text-sm">
          Get Started
          <ArrowRight size={16} />
        </Link>
      </div>
    </header>
  );
};
