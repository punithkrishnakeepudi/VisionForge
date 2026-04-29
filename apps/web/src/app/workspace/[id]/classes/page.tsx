"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { ProjectDashboardHeader } from "@/components/workspace/dashboard/ProjectDashboardHeader";
import { Plus, Trash2, Edit2, Check, X, Tag } from "lucide-react";

interface ProjectClass {
  id: string;
  name: string;
  color: string;
}

export default function ClassesPage() {
  const { id } = useParams();
  const [classes, setClasses] = useState<ProjectClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [projectName, setProjectName] = useState("");
  const [newClassName, setNewClassName] = useState("");
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingColor, setEditingColor] = useState("");

  const fetchClasses = useCallback(async () => {
    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}/classes`);
      if (response.ok) {
        const data = await response.json();
        setClasses(data);
      }
    } catch (error) {
      console.error("Failed to fetch classes:", error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await fetch(`http://localhost:3001/api/projects/${id}`);
        if (response.ok) {
          const data = await response.json();
          setProjectName(data.name);
        }
      } catch (error) {
        console.error("Failed to fetch project:", error);
      }
    };

    if (id) {
      fetchProject();
      fetchClasses();
    }
  }, [id, fetchClasses]);

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;

    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}/classes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newClassName.trim() }),
      });

      if (response.ok) {
        setNewClassName("");
        fetchClasses();
      }
    } catch (error) {
      console.error("Failed to add class:", error);
    }
  };

  const handleDeleteClass = async (classId: string) => {
    if (!confirm("Are you sure? This will not remove existing annotations but they will lose their class metadata.")) return;

    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}/classes/${classId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        fetchClasses();
      }
    } catch (error) {
      console.error("Failed to delete class:", error);
    }
  };

  const startEditing = (c: ProjectClass) => {
    setEditingClassId(c.id);
    setEditingName(c.name);
    setEditingColor(c.color);
  };

  const cancelEditing = () => {
    setEditingClassId(null);
  };

  const handleUpdateClass = async (classId: string) => {
    try {
      const response = await fetch(`http://localhost:3001/api/projects/${id}/classes/${classId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editingName, color: editingColor }),
      });

      if (response.ok) {
        setEditingClassId(null);
        fetchClasses();
      }
    } catch (error) {
      console.error("Failed to update class:", error);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F0F1E] text-white">
      <ProjectDashboardHeader projectName={projectName || "Loading..."} />
      
      <main className="pt-24 pb-12 px-6 lg:px-12 max-w-5xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold">Project Classes</h2>
            <p className="text-gray-400 text-sm mt-1">
              Define the categories for your dataset
            </p>
          </div>
        </div>

        {/* Add Class Form */}
        <form onSubmit={handleAddClass} className="flex gap-4 p-6 rounded-2xl bg-white/5 border border-white/10">
          <input 
            type="text" 
            placeholder="Class Name (e.g. Person, Car, Helmet)" 
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#7C3AED] transition-all"
            value={newClassName}
            onChange={(e) => setNewClassName(e.target.value)}
          />
          <button type="submit" className="btn-primary flex items-center gap-2">
            <Plus size={20} />
            Add Class
          </button>
        </form>

        {/* Classes List */}
        <div className="space-y-4">
          {classes.length === 0 && !loading ? (
            <div className="text-center py-20 bg-white/5 rounded-3xl border border-dashed border-white/10">
              <Tag size={48} className="mx-auto text-gray-600 mb-4" />
              <h3 className="text-xl font-bold">No classes defined yet</h3>
              <p className="text-gray-400 mt-2">Add your first class above to start annotating</p>
            </div>
          ) : (
            classes.map((c) => (
              <div 
                key={c.id} 
                className="group flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-white/20 transition-all"
              >
                {editingClassId === c.id ? (
                  <>
                    <input 
                      type="color" 
                      value={editingColor}
                      onChange={(e) => setEditingColor(e.target.value)}
                      className="w-12 h-12 rounded-lg bg-transparent border-none cursor-pointer"
                    />
                    <input 
                      type="text" 
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-[#7C3AED]"
                    />
                    <button 
                      onClick={() => handleUpdateClass(c.id)}
                      className="p-2 bg-emerald-500/20 text-emerald-500 hover:bg-emerald-500 hover:text-white rounded-xl transition-all"
                    >
                      <Check size={20} />
                    </button>
                    <button 
                      onClick={cancelEditing}
                      className="p-2 bg-white/10 text-gray-400 hover:bg-white/20 hover:text-white rounded-xl transition-all"
                    >
                      <X size={20} />
                    </button>
                  </>
                ) : (
                  <>
                    <div 
                      className="w-12 h-12 rounded-xl shadow-lg border border-white/10" 
                      style={{ backgroundColor: c.color }}
                    />
                    <div className="flex-1">
                      <h4 className="font-bold text-lg">{c.name}</h4>
                      <code className="text-[10px] text-gray-500 uppercase font-mono">{c.id}</code>
                    </div>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => startEditing(c)}
                        className="p-2 bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white rounded-xl transition-all"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => handleDeleteClass(c.id)}
                        className="p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
