"use client";

import { useMemo, useState } from "react";
import { CaseRow } from "@/components/cases/CaseRow";
import { MetricCard } from "@/components/shared/MetricCard";
import { calculateUrgency } from "@/lib/urgency";
import { daysSince } from "@/lib/utils";
import type { DDCase, FilterState } from "@/lib/types";

const PAGE_SIZE = 50;

interface Props {
  cases: DDCase[];
  filters: FilterState;
  selectedCase: DDCase | null;
  onSelectCase: (c: DDCase) => void;
  onEmailDraft: (c: DDCase, e: React.MouseEvent) => void;
}

export function ActionQueue({ cases, filters, selectedCase, onSelectCase, onEmailDraft }: Props) {
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    return cases.filter((c) => {
      if (filters.region !== "All" && c.sourceRegion !== filters.region) return false;
      if (filters.owner !== "All" && c.assessmentOwner !== filters.owner) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!c.partner.toLowerCase().includes(q) && !c.country.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [cases, filters]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => calculateUrgency(b).score - calculateUrgency(a).score);
  }, [filtered]);

  const paged = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);

  // Metrics
  const activeCases = cases.filter((c) => c.status !== "DD Approved").length;
  const overdue = cases.filter((c) => daysSince(c.date) > 30).length;
  const redFlagCount = cases.filter((c) => c.redFlags > 0).length;
  const zeroResponse = cases.filter(
    (c) => c.pctAnswered === 0 && c.status !== "DD Requested" && c.status !== "DD Approved"
  ).length;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        <MetricCard label="Active cases" value={activeCases} color="default" />
        <MetricCard label="Overdue >30d" value={overdue} color={overdue > 0 ? "orange" : "default"} />
        <MetricCard label="Red flags" value={redFlagCount} color={redFlagCount > 0 ? "red" : "default"} />
        <MetricCard label="Zero response" value={zeroResponse} color={zeroResponse > 0 ? "yellow" : "default"} />
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto px-4 pb-4">
        {sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-gray-400">
            <span className="text-3xl mb-2">🔍</span>
            <p>No cases match your filters</p>
          </div>
        ) : (
          <>
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b-2 border-gray-200">
                  <th className="px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-500 w-32">Priority</th>
                  <th className="px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-500">Partner</th>
                  <th className="px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-500">Country</th>
                  <th className="px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-500">Region</th>
                  <th className="px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-500">Level</th>
                  <th className="px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-500">% Done</th>
                  <th className="px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-500">Age</th>
                  <th className="px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-500">Owner</th>
                  <th className="px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-500">Action</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((c) => (
                  <CaseRow
                    key={c.assessmentId}
                    ddCase={c}
                    onClick={onSelectCase}
                    onEmailClick={onEmailDraft}
                    isSelected={selectedCase?.assessmentId === c.assessmentId}
                  />
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
                <span>{sorted.length} cases total</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="rounded border border-gray-200 px-3 py-1 hover:bg-gray-50 disabled:opacity-40"
                  >
                    ← Prev
                  </button>
                  <span>
                    Page {page + 1} of {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={page === totalPages - 1}
                    className="rounded border border-gray-200 px-3 py-1 hover:bg-gray-50 disabled:opacity-40"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
