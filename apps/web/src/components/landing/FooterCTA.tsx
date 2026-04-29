"use client";

import { useRef } from "react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger);

export const FooterCTA = () => {
  const container = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!container.current) return;

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: container.current,
        start: "top 85%",
        toggleActions: "play none none none",
        once: true
      }
    });

    tl.fromTo(".cta-content > *", 
      {
        opacity: 0,
        y: 30
      },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        stagger: 0.2,
        ease: "power2.out"
      }
    );
  }, { scope: container });

  return (
    <section ref={container} className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0F0F1E] to-[#7C3AED]/10 -z-10" />
      
      <div className="cta-content container mx-auto px-6 lg:px-12 text-center">
        <h2 className="text-3xl lg:text-5xl font-bold mb-6 opacity-0">
          Ready to forge the future of computer vision?
        </h2>
        <p className="text-gray-400 text-lg mb-10 max-w-2xl mx-auto opacity-0">
          Join thousands of developers building the next generation of AI tools. 
          Start annotating your datasets locally today.
        </p>
        <div className="opacity-0">
          <Link href="/workspace" className="btn-primary px-10 py-4 text-xl font-bold mx-auto inline-flex shadow-[0_0_30px_rgba(124,58,237,0.4)]">
            Get Started Now
            <ArrowRight size={24} />
          </Link>
        </div>
      </div>
    </section>
  );
};
