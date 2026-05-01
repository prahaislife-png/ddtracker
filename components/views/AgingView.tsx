"use client";

import { useMemo, useState } from "react";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { daysSince, ageLabel } from "@/lib/utils";
import type { DDCase, FilterState } from "@/lib/types";

interface Props {
  cases: DDCase[];
  filters: FilterState;
  onSelectCase: (c: DDCase) => void;
}

interface Band {
  label: string;
  min: number;
  max: number;
  color: string;
  headerColor: string;
}

const BANDS: Band[] = [
  { label: "Critical", min: 90, max: Infinity, color: "border-red-200", headerColor: "bg-red-50 border-red-200 text-red-700" },
  { label: "At Risk", min: 60, max: 90, color: "border-orange-200", headerColor: "bg-orange-50 border-orange-200 text-orange-700" },
  { label: "Watch", min: 30, max: 60, color: "border-yellow-200", headerColor: "bg-yellow-50 border-yellow-200 text-yellow-700" },
  { label: "On Track", min: 0, max: 30, color: "border-green-200", headerColor: "bg-green-50 border-green-200 text-green-700" },
];

export function AgingView({ cases, filters, onSelectCase }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set(["Critical", "At Risk"]));

  const filtered = useMemo(() => {
    return cases.filter((c) => {
      if (c.status === "DD Approved") return false;
      if (filters.region !== "All" && c.sourceRegion !== filters.region) return false;
      if (filters.owner !== "All" && c.assessmentOwner !== filters.owner) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!c.partner.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [cases, filters]);

  function toggleBand(label: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }

  return (
    <div className="flex-1 overflow-auto p-4">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Aging / SLA Risk</h2>

      <div className="space-y-4">
        {BANDS.map((band) => {
          const bandCases = filtered.filter((c) => {
            const age = daysSince(c.date);
            return age >= band.min && age < band.max;
          }).sort((a, b) => daysSince(b.date) - daysSince(a.date));

          const isOpen = expanded.has(band.label);

          return (
            <div key={band.label} className={`rounded-lg border ${band.color}`}>
              <button
                onClick={() => toggleBand(band.label)}
                className={`flex w-full items-center justify-between rounded-t-lg px-4 py-3 border ${band.headerColor} ${!isOpen ? "rounded-b-lg" : ""}`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{band.label}</span>
                  <span className="rounded-full bg-white/60 px-2.5 py-0.5 text-sm font-bold">
                    {bandCases.length}
                  </span>
                  {band.label === "Critical" && bandCases.length > 0 && (
                    <span className="text-sm">⚠️ Requires immediate action</span>
                  )}
                </div>
                <span className="text-lg">{isOpen ? "▲" : "▼"}</span>
              </button>

              {isOpen && bandCases.length > 0 && (
                <div className="divide-y divide-gray-100">
                  {bandCases.map((c) => {
                    const age = daysSince(c.date);
                    const stalledFinal = c.reminderFinal?.toLowerCase().includes("send follow up") && c.pctAnswered === 0;

                    return (
                      <button
                        key={c.assessmentId}
                        onClick={() => onSelectCase(c)}
                        className="flex w-full items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900 truncate">{c.partner}</span>
                            {stalledFinal && (
                              <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">final sent · 0%</span>
                            )}
                            {c.redFlags > 0 && <span className="text-xs">🚩</span>}
                          </div>
                          <p className="text-xs text-gray-500">{c.country} · {c.assessmentOwner} · {c.status}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className={`text-sm font-medium ${age >= 90 ? "text-red-600" : age >= 60 ? "text-orange-500" : "text-yellow-600"}`}>
                            {ageLabel(age)}
                          </p>
                          <p className="text-xs text-gray-400">{c.pctAnswered}% done</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {isOpen && bandCases.length === 0 && (
                <div className="px-4 py-3 text-sm text-gray-400">No cases in this range</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
