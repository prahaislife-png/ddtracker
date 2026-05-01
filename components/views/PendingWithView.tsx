"use client";

import { useMemo, useState } from "react";
import { daysSince, ageLabel } from "@/lib/utils";
import type { DDCase, FilterState } from "@/lib/types";

interface Props {
  cases: DDCase[];
  filters: FilterState;
  onSelectCase: (c: DDCase) => void;
}

interface Group {
  key: string;
  label: string;
  icon: string;
  color: string;
  cases: DDCase[];
}

function classifyCase(c: DDCase): string {
  const comment = (c.comment + " " + c.spocComment + " " + c.notes).toLowerCase();
  const step = (c.questionnaireStep || "").toLowerCase();

  if (comment.includes("terminated") || comment.includes("rejected")) return "services";
  if (comment.includes("oec")) return "oec";
  if (comment.includes("compliance")) return "compliance";
  if (comment.includes("recruitment")) return "recruitment";

  if (
    c.status === "DD Requested" ||
    c.status === "DD Review" ||
    step.includes("5.") ||
    step.includes("8.")
  )
    return "pvt";

  if (
    (step.includes("2.") || step.includes("3.")) && c.pctAnswered < 50
  )
    return "partner";

  return "partner";
}

export function PendingWithView({ cases, filters, onSelectCase }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set(["partner", "pvt"]));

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

  const groups = useMemo<Group[]>(() => {
    const byGroup = new Map<string, DDCase[]>();
    const defs: Group[] = [
      { key: "partner", label: "Partner", icon: "🏢", color: "border-blue-200 bg-blue-50", cases: [] },
      { key: "pvt", label: "PVT / DD Team", icon: "🔬", color: "border-purple-200 bg-purple-50", cases: [] },
      { key: "services", label: "Services", icon: "⚙️", color: "border-gray-200 bg-gray-50", cases: [] },
      { key: "oec", label: "OEC", icon: "📋", color: "border-yellow-200 bg-yellow-50", cases: [] },
      { key: "compliance", label: "Compliance", icon: "✅", color: "border-green-200 bg-green-50", cases: [] },
      { key: "recruitment", label: "Recruitment", icon: "👤", color: "border-orange-200 bg-orange-50", cases: [] },
    ];

    for (const c of filtered) {
      const groupKey = classifyCase(c);
      if (!byGroup.has(groupKey)) byGroup.set(groupKey, []);
      byGroup.get(groupKey)!.push(c);
    }

    return defs.map((g) => ({ ...g, cases: byGroup.get(g.key) || [] }));
  }, [filtered]);

  function toggle(key: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div className="flex-1 overflow-auto p-4">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Pending With</h2>
      <div className="space-y-3">
        {groups.map((g) => {
          const isOpen = expanded.has(g.key);
          return (
            <div key={g.key} className={`rounded-lg border ${g.color}`}>
              <button
                onClick={() => toggle(g.key)}
                className="flex w-full items-center justify-between px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span>{g.icon}</span>
                  <span className="font-semibold text-gray-800">{g.label}</span>
                  <span className="rounded-full bg-white border border-gray-200 px-2.5 py-0.5 text-sm font-bold text-gray-700">
                    {g.cases.length}
                  </span>
                </div>
                <span className="text-gray-500">{isOpen ? "▲" : "▼"}</span>
              </button>

              {isOpen && g.cases.length > 0 && (
                <div className="border-t border-gray-200 divide-y divide-gray-100 bg-white rounded-b-lg">
                  {g.cases.map((c) => (
                    <button
                      key={c.assessmentId}
                      onClick={() => onSelectCase(c)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-left"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate text-sm">{c.partner}</p>
                        <p className="text-xs text-gray-500">{c.country} · {c.assessmentOwner}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xs text-gray-600">{ageLabel(daysSince(c.date))}</p>
                        <p className="text-xs text-gray-400">{c.pctAnswered}%</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {isOpen && g.cases.length === 0 && (
                <div className="px-4 py-2 text-sm text-gray-400 border-t border-gray-100 bg-white rounded-b-lg">
                  No cases
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
