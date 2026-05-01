"use client";

import { useMemo } from "react";
import { daysSince, formatDate, ageLabel } from "@/lib/utils";
import type { DDCase, FilterState } from "@/lib/types";

interface Props {
  cases: DDCase[];
  filters: FilterState;
  onSelectCase: (c: DDCase) => void;
}

interface Section {
  title: string;
  icon: string;
  cases: DDCase[];
  description: string;
  color: string;
}

export function ChangeSummary({ cases, filters, onSelectCase }: Props) {
  const today = new Date();

  const sections = useMemo<Section[]>(() => {
    const filtered = cases.filter((c) => {
      if (filters.region !== "All" && c.sourceRegion !== filters.region) return false;
      if (filters.owner !== "All" && c.assessmentOwner !== filters.owner) return false;
      return true;
    });

    const newThisWeek = filtered.filter((c) => daysSince(c.date) <= 7 && c.status === "DD Requested");

    const readyForReview = filtered.filter(
      (c) =>
        c.pctAnswered === 100 &&
        c.status !== "DD Approved" &&
        (c.status === "DD Review" || c.questionnaireStep?.includes("8."))
    );

    const redFlags = filtered.filter((c) => c.redFlags > 0 && c.status !== "DD Approved");

    const stale = filtered.filter(
      (c) => daysSince(c.date) >= 60 && c.pctAnswered === 0 && c.status !== "DD Approved" && c.status !== "DD Requested"
    );

    const approachingDeadline = filtered.filter((c) => {
      if (!c.expDate || c.status === "DD Approved") return false;
      const exp = new Date(c.expDate);
      const daysLeft = Math.floor((exp.getTime() - today.getTime()) / 86400000);
      return daysLeft >= 0 && daysLeft <= 14;
    }).sort((a, b) => new Date(a.expDate).getTime() - new Date(b.expDate).getTime());

    const recentlyApproved = filtered.filter(
      (c) => c.status === "DD Approved" && daysSince(c.date) <= 30
    );

    return [
      { title: "New This Week", icon: "🆕", cases: newThisWeek, description: "DD Requested in the last 7 days", color: "border-blue-200" },
      { title: "Ready for Review", icon: "✅", cases: readyForReview, description: "100% submitted — awaiting review sign-off", color: "border-green-200" },
      { title: "Red Flags", icon: "🚩", cases: redFlags, description: "Active cases with flagged risk indicators", color: "border-red-200" },
      { title: "Stale (60d+ · 0% response)", icon: "🕰️", cases: stale, description: "Inactive for 60+ days with no questionnaire responses", color: "border-orange-200" },
      { title: "Approaching Deadline", icon: "⏳", cases: approachingDeadline, description: "Expiry within 14 days", color: "border-yellow-200" },
      { title: "Recently Approved", icon: "🎉", cases: recentlyApproved, description: "DD Approved in the last 30 days", color: "border-gray-200" },
    ];
  }, [cases, filters, today]);

  const hasAnyData = sections.some((s) => s.cases.length > 0);

  return (
    <div className="flex-1 overflow-auto p-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Change Summary</h2>
          <p className="text-sm text-gray-500">
            Morning briefing · {today.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
          </p>
        </div>
      </div>

      {!hasAnyData ? (
        <div className="flex flex-col items-center justify-center h-48 text-gray-400">
          <span className="text-3xl mb-2">📊</span>
          <p>No data loaded yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((s) => (
            <div key={s.title} className={`rounded-lg border ${s.color} overflow-hidden`}>
              <div className="flex items-center justify-between px-4 py-3 bg-gray-50">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{s.icon}</span>
                  <div>
                    <span className="font-semibold text-gray-900">{s.title}</span>
                    <span className="ml-2 rounded-full bg-white border border-gray-200 px-2 py-0.5 text-xs font-bold text-gray-700">
                      {s.cases.length}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 hidden sm:block">{s.description}</p>
              </div>

              {s.cases.length === 0 ? (
                <div className="px-4 py-2 text-sm text-gray-400 bg-white">None</div>
              ) : (
                <div className="bg-white divide-y divide-gray-100">
                  {s.cases.slice(0, 10).map((c) => (
                    <button
                      key={c.assessmentId}
                      onClick={() => onSelectCase(c)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-left transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-gray-900 truncate">{c.partner}</p>
                        <p className="text-xs text-gray-500">{c.country} · {c.assessmentOwner} · {c.status}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        {c.expDate && (
                          <p className="text-xs text-orange-600 font-medium">Exp: {formatDate(c.expDate)}</p>
                        )}
                        {c.redFlags > 0 && <span className="text-xs">{"🚩".repeat(Math.min(c.redFlags, 3))}</span>}
                        <p className="text-xs text-gray-400">{ageLabel(daysSince(c.date))}</p>
                      </div>
                    </button>
                  ))}
                  {s.cases.length > 10 && (
                    <div className="px-4 py-2 text-xs text-gray-400 text-center bg-gray-50">
                      +{s.cases.length - 10} more
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
