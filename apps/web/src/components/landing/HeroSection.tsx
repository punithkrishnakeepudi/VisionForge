"use client";

import { motion } from "framer-motion";
import { ArrowRight, GitPullRequest, Star } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

export const HeroSection = () => {
  const container = useRef(null);
  const dashboardRef = useRef(null);
  const barsRef = useRef<HTMLDivElement[]>([]);

  useGSAP(() => {
    // Floating animation for the dashboard
    gsap.to(dashboardRef.current, {
      y: 15,
      duration: 2,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });

    // Animate bars on load
    gsap.from(".stat-bar-fill", {
      width: 0,
      duration: 1.5,
      stagger: 0.2,
      ease: "power4.out",
      delay: 0.5
    });

    // Subtle glow pulse
    gsap.to(".glow-element", {
      opacity: 0.4,
      duration: 1.5,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });
  }, { scope: container });

  return (
    <section ref={container} className="relative min-h-[90vh] flex items-center pt-20 overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-purple-600/20 rounded-full blur-[128px] glow-element" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-cyan-400/10 rounded-full blur-[128px] glow-element" />

      <div className="container mx-auto px-6 lg:px-12 grid lg:grid-cols-2 gap-12 items-center relative z-10">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-purple-500/30 bg-purple-500/10 text-xs font-medium text-purple-400 uppercase tracking-wider mb-6">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
            </span>
            Open Source Computer Vision
          </div>

          <h1 className="text-5xl lg:text-7xl font-bold leading-tight mb-6">
            Build. Annotate. <br />
            Train. Deploy. <br />
            <span className="text-[#7C3AED]">All Locally.</span>
          </h1>

          <p className="text-lg text-gray-400 max-w-xl mb-10 leading-relaxed">
            Vision Forge is a local-first, open source platform for computer vision. 
            Annotate data, create datasets, and build models — on your machine, your way.
          </p>

          <div className="flex flex-wrap gap-4 mb-10">
            <Link href="/workspace" className="btn-primary px-8 py-3 text-lg font-semibold shadow-[0_0_20px_rgba(124,58,237,0.3)]">
              Launch Workspace
              <ArrowRight size={20} />
            </Link>
            <Link href="https://github.com/visionforge" target="_blank" className="btn-secondary px-8 py-3 text-lg font-semibold">
              <GitPullRequest size={20} />
              View on GitHub
            </Link>
          </div>

          <div className="flex items-center gap-2 text-gray-500">
            <Star className="text-yellow-500 fill-yellow-500" size={18} />
            <span className="text-sm font-medium">Star us on GitHub</span>
            <span className="px-2 py-0.5 rounded bg-gray-800 text-xs text-gray-300">12.4k</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="relative"
        >
          {/* Mock Dashboard Card */}
          <div ref={dashboardRef} className="glass-panel rounded-xl overflow-hidden shadow-2xl relative">
            <div className="h-8 bg-gray-900/50 flex items-center px-4 gap-2 border-b border-white/5">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/50" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/50" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/50" />
              </div>
              <div className="mx-auto text-[10px] text-gray-500 font-mono tracking-widest uppercase">
                Vision Forge Dashboard
              </div>
            </div>
            
            <div className="p-1">
              <div className="aspect-video bg-gray-950 rounded-lg relative overflow-hidden group">
                {/* Mock Live Inference */}
                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1545143333-6382f1d5b893?auto=format&fit=crop&q=80&w=1000')] bg-cover bg-center opacity-60" />
                
                {/* Bounding Boxes */}
                <div className="absolute top-1/4 left-1/4 w-32 h-40 border-2 border-purple-500 rounded animate-pulse">
                  <span className="absolute -top-6 left-0 bg-purple-500 text-[10px] px-1.5 py-0.5 rounded text-white font-bold">
                    CAR 0.98
                  </span>
                </div>
                <div className="absolute top-1/3 right-1/4 w-24 h-28 border-2 border-cyan-400 rounded animate-pulse [animation-delay:0.5s]">
                  <span className="absolute -top-6 left-0 bg-cyan-400 text-[10px] px-1.5 py-0.5 rounded text-white font-bold">
                    PERSON 0.92
                  </span>
                </div>

                <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
                  <div className="glass-panel p-3 rounded-lg flex flex-col gap-1">
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider font-bold">Inference Speed</span>
                    <span className="text-xl font-mono text-cyan-400">18ms</span>
                  </div>
                  <div className="flex gap-2">
                    <div className="w-12 h-12 rounded-full border-2 border-white/10 flex items-center justify-center backdrop-blur-md">
                      <div className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="h-1 bg-gray-800 rounded-full overflow-hidden">
                  <div 
                    style={{ width: "72%" }}
                    className="h-full bg-purple-500 stat-bar-fill" 
                  />
                </div>
                <div className="flex justify-between text-[10px] uppercase font-bold text-gray-500">
                  <span>GPU Usage</span>
                  <span>72%</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-1 bg-gray-800 rounded-full overflow-hidden">
                  <div 
                    style={{ width: "60%" }}
                    className="h-full bg-cyan-400 stat-bar-fill" 
                  />
                </div>
                <div className="flex justify-between text-[10px] uppercase font-bold text-gray-500">
                  <span>FPS</span>
                  <span>60</span>
                </div>
              </div>
            </div>
          </div>

          {/* Decorative Elements */}
          <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-purple-500/20 rounded-full blur-2xl -z-10" />
        </motion.div>
      </div>
    </section>
  );
};
