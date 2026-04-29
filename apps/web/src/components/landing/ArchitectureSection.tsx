"use client";

import { useRef } from "react";
import { GitPullRequest } from "lucide-react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger);

export const ArchitectureSection = () => {
  const container = useRef<HTMLDivElement>(null);
  const layersRef = useRef<(HTMLDivElement | null)[]>([]);

  useGSAP(() => {
    if (!container.current) return;

    // Entrance animation - more robust fromTo
    gsap.fromTo(".arch-layer", 
      {
        opacity: 0,
        z: -100
      },
      {
        opacity: 1,
        z: (i) => i * 60,
        stagger: 0.2,
        duration: 1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: container.current,
          start: "top 75%",
          toggleActions: "play none none none",
          once: true
        }
      }
    );

    // Floating animation (separate from entrance to avoid conflicts)
    layersRef.current.forEach((layer, i) => {
      if (!layer) return;
      
      gsap.to(layer, {
        y: -15 - (i * 5),
        duration: 2 + (i * 0.5),
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: i * 0.3
      });
    });
  }, { scope: container });

  return (
    <section ref={container} className="py-24 bg-[#0F0F1E] overflow-hidden">
      <div className="container mx-auto px-6 lg:px-12 grid lg:grid-cols-2 gap-20 items-center">
        <div>
          <h2 className="text-xs font-bold text-purple-400 uppercase tracking-[0.2em] mb-4">
            Built for Developers
          </h2>
          <h3 className="text-4xl font-bold mb-6">Open. Extensible. Future-ready.</h3>
          <p className="text-gray-400 text-lg mb-8 leading-relaxed">
            Vision Forge is designed to be modular, extensible, and developer-friendly. 
            Fork it, extend it, and forge your own vision. Our architecture separates 
            the heavy lifting from the UI, ensuring smooth performance even with 
            massive datasets.
          </p>
          <Link href="https://github.com/visionforge" target="_blank" className="btn-secondary inline-flex">
            <GitPullRequest size={20} />
            Explore on GitHub
          </Link>
        </div>

        <div className="relative [perspective:1000px]">
          <div
            className="relative w-full aspect-square max-w-[500px] mx-auto"
            style={{ 
              transformStyle: "preserve-3d",
              transform: "rotateX(25deg) rotateY(-25deg)"
            }}
          >
            {/* Stacked Layers */}
            {[
              { label: "ANNOTATION ENGINE", color: "bg-purple-400" },
              { label: "DATA PIPELINE", color: "bg-purple-500" },
              { label: "MODEL TOOLKIT", color: "bg-purple-600" },
              { label: "LOCAL RUNTIME", color: "bg-cyan-400" },
            ].map((layer, i) => (
              <div
                key={i}
                ref={(el) => { layersRef.current[i] = el; }}
                className="arch-layer absolute inset-0 m-auto w-full h-24 rounded-xl border-4 border-white/10 shadow-2xl flex items-center justify-center opacity-0"
                style={{ 
                  backgroundColor: layer.color.replace('bg-', ''), // Note: Simplified for the style prop or keep classes
                  boxShadow: `0 ${i * 10}px 30px rgba(0,0,0,0.5)`,
                  // Use the actual class for background
                }}
              >
                {/* Use className for background to match tailwind */}
                <div className={`absolute inset-0 ${layer.color} rounded-lg -z-10`} />
                <span className="text-black font-black tracking-tighter text-xl italic relative z-10">
                  {layer.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
