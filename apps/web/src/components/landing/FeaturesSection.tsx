"use client";

import { useRef } from "react";
import { Crosshair, Server, BarChart3, Package, Code, GitBranch } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger);

const features = [
  {
    title: "Annotate with Precision",
    description: "Powerful annotation tools for detection, segmentation, and classification.",
    icon: Crosshair,
  },
  {
    title: "Local First",
    description: "All your data stays on your machine. No cloud dependency, no lock-in.",
    icon: Server,
  },
  {
    title: "Git-Backed Versioning",
    description: "Every change is tracked. Roll back to any previous version with ease.",
    icon: GitBranch,
  },
  {
    title: "Real-time Inference",
    description: "Run models locally with visualization and performance metrics.",
    icon: BarChart3,
  },
  {
    title: "Export & Integrate",
    description: "Export datasets in YOLO, COCO, and more. Train in your favorite frameworks.",
    icon: Package,
  },
  {
    title: "Open Source",
    description: "Built by and for the community. Contribute and make it better.",
    icon: Code,
  },
];

export const FeaturesSection = () => {
  const container = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!container.current) return;

    // Use a more robust fromTo approach
    gsap.fromTo(".feature-card", 
      { 
        opacity: 0, 
        y: 40 
      },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: container.current,
          start: "top 85%", // Trigger slightly earlier
          toggleActions: "play none none none", // Keep visible once triggered
          once: true, // Only run once to prevent "stuck" invisible states
        }
      }
    );
  }, { scope: container });

  return (
    <section ref={container} id="features" className="py-24 bg-[#0A0A15]">
      <div className="container mx-auto px-6 lg:px-12">
        <div className="text-center mb-16">
          <h2 className="text-xs font-bold text-purple-400 uppercase tracking-[0.2em] mb-4">
            Powerful Features
          </h2>
          <h3 className="text-4xl font-bold mb-4">Everything you need, without the cloud.</h3>
          <div className="w-24 h-1 bg-purple-500 mx-auto rounded-full" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
          {features.map((feature, index) => (
            <div
              key={index}
              className="feature-card glass-panel p-8 rounded-xl hover:border-purple-500/50 hover:-translate-y-1 transition-all duration-300 group opacity-0" // Start with opacity-0 but JS will handle it
            >
              <div className="w-12 h-12 bg-purple-500/10 rounded-lg flex items-center justify-center mb-6 group-hover:bg-purple-500/20 transition-colors">
                <feature.icon className="text-[#7C3AED]" size={24} />
              </div>
              <h4 className="text-lg font-bold mb-3">{feature.title}</h4>
              <p className="text-sm text-gray-400 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
