"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/landing/Header";
import { PageHeader } from "@/components/workspace/PageHeader";
import { SearchFilterBar } from "@/components/workspace/SearchFilterBar";
import { ProjectGrid } from "@/components/workspace/ProjectGrid";
import { Project } from "@/types/project";

export default function WorkspacePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await fetch('http://localhost:3001/api/projects');
        if (response.ok) {
          const data = await response.json();
          // Map backend data to frontend Project type
          const mappedProjects = data.map((p: any) => ({
            id: p.id,
            name: p.name,
            description: p.description,
            type: p.type || 'detection',
            createdAt: new Date(p.createdAt).toLocaleDateString(),
            updatedAt: new Date(p.updatedAt).toLocaleDateString(),
            imageCount: p.imageCount || 0,
            annotationCount: p.annotationCount || 0,
            classCount: p.classCount || 0,
            completionProgress: p.completionProgress || 0
          }));
          setProjects(mappedProjects);
        }
      } catch (error) {
        console.error("Failed to fetch projects:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  return (
    <div className="min-h-screen bg-[#0F0F1E] text-white">
      <Header />
      <div className="pt-16 container mx-auto max-w-7xl">
        <PageHeader />
        <SearchFilterBar />
        <ProjectGrid projects={projects} loading={loading} />
      </div>
    </div>
  );
}
