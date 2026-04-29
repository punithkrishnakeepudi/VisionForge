"use client";

import { useEffect, useState } from "react";
import { PieChart, BarChart2, AlertCircle, Activity } from "lucide-react";

interface Stats {
  classDistribution: Array<{
    id: string;
    name: string;
    color: string;
    count: number;
  }>;
  images: {
    total: number;
    annotated: number;
    unannotated: number;
  };
  annotations: {
    total: number;
    avgPerImage: number;
  };
}

export const DatasetHealth = ({ projectId }: { projectId: string }) => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(`http://localhost:3001/api/projects/${projectId}/stats`);
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [projectId]);

  if (loading || !stats) return null;

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
        <Activity size={16} />
        Dataset Health
      </h3>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Class Distribution */}
        <div className="p-8 rounded-3xl bg-white/5 border border-white/10 space-y-6">
          <div className="flex items-center justify-between">
            <h4 className="font-bold flex items-center gap-2">
              <BarChart2 size={18} className="text-[#7C3AED]" />
              Class Distribution
            </h4>
            <span className="text-[10px] text-gray-500 font-mono">Total: {stats.annotations.total}</span>
          </div>

          <div className="space-y-4">
            {stats.classDistribution.map((cls) => {
              const percentage = stats.annotations.total > 0 
                ? (cls.count / stats.annotations.total) * 100 
                : 0;
              return (
                <div key={cls.id} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-300 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cls.color }} />
                      {cls.name}
                    </span>
                    <span className="text-gray-500">{cls.count} ({Math.round(percentage)}%)</span>
                  </div>
                  <div className="w-full h-1.5 bg-black/20 rounded-full overflow-hidden">
                    <div 
                      className="h-full transition-all duration-1000" 
                      style={{ width: `${percentage}%`, backgroundColor: cls.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Completion Progress */}
        <div className="p-8 rounded-3xl bg-white/5 border border-white/10 space-y-6">
          <h4 className="font-bold flex items-center gap-2">
            <PieChart size={18} className="text-[#7C3AED]" />
            Completion Progress
          </h4>

          <div className="flex items-center gap-8">
            <div className="relative w-32 h-32">
              <svg className="w-full h-full" viewBox="0 0 36 36">
                <path
                  className="text-white/5 stroke-current"
                  strokeWidth="3"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-[#7C3AED] stroke-current"
                  strokeWidth="3"
                  strokeDasharray={`${(stats.images.annotated / (stats.images.total || 1)) * 100}, 100`}
                  strokeLinecap="round"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold">{Math.round((stats.images.annotated / (stats.images.total || 1)) * 100)}%</span>
                <span className="text-[8px] text-gray-500 uppercase font-bold tracking-widest">Done</span>
              </div>
            </div>

            <div className="flex-1 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Annotated Images</span>
                <span className="text-sm font-bold">{stats.images.annotated}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Unannotated Images</span>
                <span className="text-sm font-bold text-orange-400">{stats.images.unannotated}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Avg. Box per Image</span>
                <span className="text-sm font-bold">{stats.annotations.avgPerImage}</span>
              </div>
            </div>
          </div>

          {stats.images.unannotated > 0 && (
            <div className="p-3 bg-orange-400/10 border border-orange-400/20 rounded-xl flex items-center gap-3 text-orange-400">
              <AlertCircle size={16} className="shrink-0" />
              <p className="text-[10px] font-medium leading-relaxed">
                You have {stats.images.unannotated} unannotated images. Use Batch Auto-Label to speed up your workflow.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
