"use client";

import { GitPullRequest, X, Globe, Mail } from "lucide-react";
import Link from "next/link";

export const Footer = () => {
  return (
    <footer className="bg-[#050510] py-20 border-t border-white/5">
      <div className="container mx-auto px-6 lg:px-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 bg-[#7C3AED] rounded-md flex items-center justify-center font-bold text-white">
                V
              </div>
              <span className="text-xl font-bold tracking-tight">Vision Forge</span>
            </div>
            <p className="text-sm text-gray-500 leading-relaxed mb-6">
              100% local-first computer vision dataset annotation and management platform.
            </p>
            <div className="flex gap-4">
              <Link href="#" className="text-gray-600 hover:text-purple-500 transition-colors">
                <GitPullRequest size={20} />
              </Link>
              <Link href="#" className="text-gray-600 hover:text-purple-500 transition-colors">
                <X size={20} />
              </Link>
              <Link href="#" className="text-gray-600 hover:text-purple-500 transition-colors">
                <Globe size={20} />
              </Link>
              <Link href="#" className="text-gray-600 hover:text-purple-500 transition-colors">
                <Mail size={20} />
              </Link>
            </div>
          </div>

          <div>
            <h4 className="font-bold mb-6">Product</h4>
            <ul className="space-y-4 text-sm text-gray-500">
              <li><Link href="#features" className="hover:text-white transition-colors">Features</Link></li>
              <li><Link href="/docs" className="hover:text-white transition-colors">Docs</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Roadmap</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Changelog</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-6">Resources</h4>
            <ul className="space-y-4 text-sm text-gray-500">
              <li><Link href="#" className="hover:text-white transition-colors">GitHub</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Community</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Blog</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Support</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-6">Legal</h4>
            <ul className="space-y-4 text-sm text-gray-500">
              <li><Link href="#" className="hover:text-white transition-colors">License</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Privacy</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Terms</Link></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-white/5 text-xs text-gray-600 gap-4">
          <p>© 2024 Vision Forge. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <GitPullRequest size={14} />
              12.4k Stars
            </span>
            <span>Built by the community.</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
