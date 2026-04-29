"use client";

import { Database, Pencil, Layers, BrainCircuit } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

const ACTIONS = [
  {
    title: "Dataset",
    description: "Upload & manage images",
    icon: Database,
    href: "/dataset",
    color: "text-blue-400",
    bg: "bg-blue-400/10",
  },
  {
    title: "Annotate",
    description: "Label data and manage progress",
    icon: Pencil,
    href: "/annotate",
    color: "text-purple-400",
    bg: "bg-purple-400/10",
  },
  {
    title: "Classes",
    description: "Manage label categories",
    icon: Layers,
    href: "/classes",
    color: "text-emerald-400",
    bg: "bg-emerald-400/10",
  },
  {
    title: "Train Model",
    description: "Train a YOLO model locally",
    icon: BrainCircuit,
    href: "/train",
    color: "text-orange-400",
    bg: "bg-orange-400/10",
  },
];

export const QuickActionsGrid = () => {
  const { id } = useParams();

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {ACTIONS.map((action) => (
        <Link
          key={action.title}
          href={`/workspace/${id}${action.href}`}
          className="group relative p-8 rounded-2xl bg-white/5 border border-white/10 hover:border-[#7C3AED]/50 transition-all overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[#7C3AED]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          
          <div className="relative z-10 space-y-4">
            <div className={`w-12 h-12 rounded-xl ${action.bg} flex items-center justify-center ${action.color}`}>
              <action.icon size={24} />
            </div>
            
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-white group-hover:text-[#7C3AED] transition-colors">
                {action.title}
              </h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                {action.description}
              </p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
};
