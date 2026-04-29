"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { Search, Layout, Database, Pencil, Tag, Download, Home, X } from "lucide-react";

export const CommandPalette = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const { id } = useParams();

  const togglePalette = useCallback(() => setIsOpen(prev => !prev), []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        togglePalette();
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePalette]);

  const COMMANDS = [
    { name: "Go to Workspace", icon: Home, action: () => router.push("/workspace"), shortcut: "G W" },
    ...(id ? [
      { name: "Project Dashboard", icon: Layout, action: () => router.push(`/workspace/${id}`), shortcut: "P D" },
      { name: "Manage Dataset", icon: Database, action: () => router.push(`/workspace/${id}/dataset`), shortcut: "D S" },
      { name: "Annotation Studio", icon: Pencil, action: () => router.push(`/workspace/${id}/annotate`), shortcut: "A N" },
      { name: "Manage Classes", icon: Tag, action: () => router.push(`/workspace/${id}/classes`), shortcut: "C L" },
      { name: "Export Dataset", icon: Download, action: () => router.push(`/workspace/${id}/export`), shortcut: "E X" },
    ] : [])
  ];

  const filteredCommands = COMMANDS.filter(cmd => 
    cmd.name.toLowerCase().includes(query.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4 sm:px-6">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
      
      <div className="relative w-full max-w-2xl bg-[#16162A] border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center px-4 py-3 border-b border-white/5">
          <Search className="text-gray-400 mr-3" size={20} />
          <input 
            autoFocus
            type="text" 
            placeholder="Type a command or search..." 
            className="flex-1 bg-transparent text-white outline-none placeholder-gray-500 text-lg"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button 
            onClick={() => setIsOpen(false)}
            className="p-1 hover:bg-white/5 rounded-lg text-gray-500 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {filteredCommands.length > 0 ? (
            filteredCommands.map((cmd, i) => (
              <button
                key={cmd.name}
                onClick={() => {
                  cmd.action();
                  setIsOpen(false);
                }}
                className="w-full flex items-center justify-between p-3 hover:bg-white/5 rounded-xl transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-gray-400 group-hover:text-[#7C3AED] group-hover:bg-[#7C3AED]/10 transition-all">
                    <cmd.icon size={18} />
                  </div>
                  <span className="text-sm font-medium text-gray-300 group-hover:text-white transition-colors">
                    {cmd.name}
                  </span>
                </div>
                {cmd.shortcut && (
                  <span className="text-[10px] font-mono text-gray-600 bg-white/5 px-2 py-1 rounded-md uppercase tracking-widest">
                    {cmd.shortcut}
                  </span>
                )}
              </button>
            ))
          ) : (
            <div className="py-12 text-center">
              <p className="text-gray-500 text-sm">No commands found for "{query}"</p>
            </div>
          )}
        </div>

        <div className="px-4 py-3 bg-black/20 border-t border-white/5 flex items-center gap-6">
          <div className="flex items-center gap-2">
            <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] text-gray-400 font-sans">ESC</kbd>
            <span className="text-[10px] text-gray-500 uppercase font-bold tracking-tight">Close</span>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] text-gray-400 font-sans">↵</kbd>
            <span className="text-[10px] text-gray-500 uppercase font-bold tracking-tight">Select</span>
          </div>
        </div>
      </div>
    </div>
  );
};
