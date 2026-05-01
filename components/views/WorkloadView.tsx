"use client";

import { useMemo } from "react";
import type { DDCase, FilterState, OwnerStats } from "@/lib/types";

interface Props {
  cases: DDCase[];
  capacities: Record<string, number>;
  filters: FilterState;
  onOwnerClick: (owner: string) => void;
}

export function WorkloadView({ cases, capacities, filters, onOwnerClick }: Props) {
  const stats = useMemo(() => {
    const filtered = cases.filter((c) => {
      if (filters.region !== "All" && c.sourceRegion !== filters.region) return false;
      return true;
    });

    const byOwner = new Map<string, DDCase[]>();
    for (const c of filtered) {
      const owner = c.assessmentOwner || "Unassigned";
      if (!byOwner.has(owner)) byOwner.set(owner, []);
      byOwner.get(owner)!.push(c);
    }

    const ownerStats: OwnerStats[] = [];
    for (const [name, ownCases] of byOwner) {
      const active = ownCases.filter((c) => c.status !== "DD Approved");
      const totalPoints = ownCases.reduce((s, c) => s + (c.point || 0), 0);
      const capacity = capacities[name] ?? 1.0;

      ownerStats.push({
        name,
        totalCases: ownCases.length,
        activeCases: active.length,
        totalPoints: Math.round(totalPoints * 10) / 10,
        inReview: ownCases.filter((c) => c.status === "DD Review").length,
        redFlags: ownCases.filter((c) => c.redFlags > 0).length,
        newRequests: ownCases.filter((c) => c.status === "DD Requested").length,
        capacity,
      });
    }

    return ownerStats.sort((a, b) => b.activeCases - a.activeCases);
  }, [cases, capacities, filters]);

  return (
    <div className="flex-1 overflow-auto p-4">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Owner Workload</h2>

      {stats.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 text-gray-400">
          <span className="text-3xl mb-2">👥</span>
          <p>No owner data loaded</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map((s) => {
            const load = s.capacity > 0 ? Math.min((s.totalPoints / (s.capacity * 20)) * 100, 100) : 0;
            const loadColor =
              load >= 90 ? "bg-red-500" : load >= 70 ? "bg-orange-400" : load >= 50 ? "bg-yellow-400" : "bg-green-500";

            return (
              <button
                key={s.name}
                onClick={() => onOwnerClick(s.name)}
                className="rounded-xl border border-gray-200 bg-white p-4 text-left hover:border-blue-300 hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">{s.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Capacity: {s.capacity * 100}%</p>
                  </div>
                  {s.redFlags > 0 && (
                    <span className="text-sm">{"🚩".repeat(Math.min(s.redFlags, 3))}</span>
                  )}
                </div>

                {/* Load bar */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                    <span>Load</span>
                    <span>{Math.round(load)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-200">
                    <div
                      className={`h-2 rounded-full transition-all ${loadColor}`}
                      style={{ width: `${load}%` }}
                    />
                  </div>
                </div>

                {/* Stats grid */}
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <Stat label="Active" value={s.activeCases} />
                  <Stat label="Pts" value={s.totalPoints} />
                  <Stat label="In Review" value={s.inReview} />
                  <Stat label="Red Flags" value={s.redFlags} highlight={s.redFlags > 0} />
                  <Stat label="New Req." value={s.newRequests} />
                  <Stat label="Total" value={s.totalCases} />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className="rounded bg-gray-50 p-2">
      <p className={`text-lg font-bold ${highlight && value > 0 ? "text-red-600" : "text-gray-900"}`}>
        {value}
      </p>
      <p className="text-xs text-gray-500">{label}</p>
    </div>
  );
}
