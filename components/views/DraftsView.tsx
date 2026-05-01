"use client";

import { useMemo, useState } from "react";
import { daysSince, ageLabel } from "@/lib/utils";
import { storage } from "@/lib/storage";
import type { DDCase, FilterState, EmailDraft } from "@/lib/types";

interface Props {
  cases: DDCase[];
  filters: FilterState;
  onSelectCase: (c: DDCase) => void;
  onEmailDraft: (c: DDCase) => void;
}

export function DraftsView({ cases, filters, onSelectCase, onEmailDraft }: Props) {
  const [bulkLoading, setBulkLoading] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, EmailDraft | "loading" | "error">>({});

  const needsFollowUp = useMemo(() => {
    return cases.filter((c) => {
      if (filters.region !== "All" && c.sourceRegion !== filters.region) return false;
      if (filters.owner !== "All" && c.assessmentOwner !== filters.owner) return false;
      if (c.status === "DD Approved") return false;
      // Cases with respondent, 0% or low response, and reminder due
      const step = (c.questionnaireStep || "").toLowerCase();
      const r1 = (c.reminder1 || "").toLowerCase();
      return (
        (step.includes("2.") || step.includes("3.") || c.pctAnswered < 50) &&
        (r1.includes("send follow up") || daysSince(c.date) > 14)
      );
    }).sort((a, b) => daysSince(b.date) - daysSince(a.date));
  }, [cases, filters]);

  async function generateSingle(c: DDCase) {
    const cached = storage.getEmailDraft(c.assessmentId);
    if (cached) {
      setDrafts((d) => ({ ...d, [c.assessmentId]: cached }));
      return;
    }

    setDrafts((d) => ({ ...d, [c.assessmentId]: "loading" }));
    try {
      const res = await fetch("/api/generate-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ case: c, emailType: "follow_up" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const draft: EmailDraft = { ...data, generatedAt: new Date().toISOString() };
      storage.saveEmailDraft(c.assessmentId, draft);
      setDrafts((d) => ({ ...d, [c.assessmentId]: draft }));
    } catch {
      setDrafts((d) => ({ ...d, [c.assessmentId]: "error" }));
    }
  }

  async function bulkGenerate() {
    setBulkLoading(true);
    for (const c of needsFollowUp.slice(0, 20)) {
      await generateSingle(c);
    }
    setBulkLoading(false);
  }

  return (
    <div className="flex-1 overflow-auto p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Follow-up Drafts
          <span className="ml-2 text-base font-normal text-gray-500">
            ({needsFollowUp.length} cases need follow-up)
          </span>
        </h2>
        <button
          onClick={bulkGenerate}
          disabled={bulkLoading || needsFollowUp.length === 0}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {bulkLoading ? "Generating..." : "⚡ Bulk Generate (top 20)"}
        </button>
      </div>

      {needsFollowUp.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 text-gray-400">
          <span className="text-3xl mb-2">✉️</span>
          <p>No follow-up emails needed right now</p>
        </div>
      ) : (
        <div className="space-y-3">
          {needsFollowUp.map((c) => {
            const draft = drafts[c.assessmentId];
            const age = daysSince(c.date);
            return (
              <div key={c.assessmentId} className="rounded-lg border border-gray-200 bg-white p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <button
                      onClick={() => onSelectCase(c)}
                      className="font-semibold text-gray-900 hover:text-blue-700 text-left"
                    >
                      {c.partner}
                    </button>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {c.country} · {c.assessmentOwner} · {ageLabel(age)} old · {c.pctAnswered}% done
                    </p>
                    {draft && draft !== "loading" && draft !== "error" && (
                      <div className="mt-3 rounded bg-gray-50 border border-gray-200 p-3">
                        <p className="text-xs font-medium text-gray-500 mb-1">Subject: {draft.subject}</p>
                        <p className="text-sm text-gray-700 line-clamp-3">{draft.body}</p>
                        <div className="mt-2 flex gap-2">
                          <a
                            href={`mailto:${encodeURIComponent(draft.to || "")}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`}
                            className="text-xs text-blue-600 hover:underline"
                          >
                            📬 Open in email
                          </a>
                        </div>
                      </div>
                    )}
                    {draft === "loading" && (
                      <div className="mt-2 flex items-center gap-2 text-sm text-gray-400">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
                        Generating...
                      </div>
                    )}
                    {draft === "error" && (
                      <p className="mt-2 text-sm text-red-600">Failed to generate. Check API key.</p>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => generateSingle(c)}
                      disabled={draft === "loading"}
                      className="rounded border border-gray-200 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
                    >
                      {draft && draft !== "loading" && draft !== "error" ? "🔄 Regen" : "⚡ Generate"}
                    </button>
                    <button
                      onClick={() => onEmailDraft(c)}
                      className="rounded bg-blue-600 px-3 py-1.5 text-xs text-white hover:bg-blue-700 transition-colors"
                    >
                      📧 Full Draft
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
