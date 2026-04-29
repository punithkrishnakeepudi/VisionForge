"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ProjectDashboardHeader } from "@/components/workspace/dashboard/ProjectDashboardHeader";
import { ProjectOverview } from "@/components/workspace/dashboard/ProjectOverview";
import { QuickActionsGrid } from "@/components/workspace/dashboard/QuickActionsGrid";
import { DatasetHealth } from "@/components/workspace/dashboard/DatasetHealth";

export default function ProjectDashboardPage() {
  const { id } = useParams();
  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await fetch(`http://localhost:3001/api/projects/${id}`);
        if (!response.ok) {
          throw new Error("Project not found");
        }
        const data = await response.json();
        setProject({
          ...data,
          createdAt: new Date(data.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          }),
          status: data.status || "active"
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch project");
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchProject();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0F0F1E] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400 text-sm animate-pulse">Loading project details...</p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-[#0F0F1E] flex items-center justify-center">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold text-white">Oops! Project not found</h2>
          <p className="text-gray-400">The project you are looking for doesn't exist or has been moved.</p>
          <a 
            href="/workspace" 
            className="inline-block px-6 py-2 bg-[#7C3AED] text-white rounded-lg hover:bg-[#6D31D4] transition-colors"
          >
            Back to Workspace
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F0F1E] text-white">
      <ProjectDashboardHeader projectName={project.name} />
      
      <main className="pt-24 pb-12 px-6 lg:px-12 max-w-7xl mx-auto space-y-12">
        <ProjectOverview project={project} />
        
        <DatasetHealth projectId={id as string} />

        <div className="space-y-6">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
            Quick Actions
          </h3>
          <QuickActionsGrid />
        </div>
      </main>
    </div>
  );
}
