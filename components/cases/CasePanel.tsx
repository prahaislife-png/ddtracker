"use client";

import { useState, useEffect } from "react";
import { CaseTimeline } from "./CaseTimeline";
import { DDChecklist } from "./DDChecklist";
import { RegionBadge } from "@/components/shared/RegionBadge";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { calculateUrgency } from "@/lib/urgency";
import { daysSince, ageLabel, formatDate } from "@/lib/utils";
import { storage } from "@/lib/storage";
import type { DDCase, CockpitNote } from "@/lib/types";

interface Props {
  ddCase: DDCase | null;
  onClose: () => void;
  onEmailDraft: (ddCase: DDCase, emailType?: string) => void;
}

export function CasePanel({ ddCase, onClose, onEmailDraft }: Props) {
  const [notes, setNotes] = useState<CockpitNote[]>([]);
  const [newNote, setNewNote] = useState("");

  useEffect(() => {
    if (ddCase) {
      setNotes(storage.getNotes(ddCase.assessmentId));
    }
  }, [ddCase?.assessmentId]);

  if (!ddCase) return null;

  const urgency = calculateUrgency(ddCase);
  const age = daysSince(ddCase.date);

  function addNote() {
    if (!newNote.trim() || !ddCase) return;
    const note = storage.addNote(ddCase.assessmentId, newNote.trim());
    setNotes([...notes, note]);
    setNewNote("");
  }

  function deleteNote(index: number) {
    if (!ddCase) return;
    storage.deleteNote(ddCase.assessmentId, index);
    setNotes(notes.filter((_, i) => i !== index));
  }

  function copyCase() {
    if (!ddCase) return;
    const text = [
      `Partner: ${ddCase.partner}`,
      `Country: ${ddCase.country}`,
      `Status: ${ddCase.status}`,
      `DD Level: ${ddCase.ddLevel}`,
      `Age: ${ageLabel(age)}`,
      `Response: ${ddCase.pctAnswered}% (${ddCase.numResponses}/${ddCase.numQuestions})`,
      `Owner: ${ddCase.assessmentOwner}`,
      `Red Flags: ${ddCase.redFlags}`,
      `Assessment ID: ${ddCase.assessmentId}`,
    ].join("\n");
    navigator.clipboard.writeText(text).catch(() => {});
  }

  return (
    <div className="flex h-full w-96 flex-col border-l border-gray-200 bg-white shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
        <button onClick={onClose} className="text-sm text-gray-500 hover:text-gray-800">
          ← Back
        </button>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-lg leading-none">
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Title */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{ddCase.partner}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-sm text-gray-600">
              {ddCase.country && `🌍 ${ddCase.country}`}
            </span>
            {ddCase.ddLevel && (
              <span className="text-sm text-gray-600">{ddCase.ddLevel}</span>
            )}
            {ddCase.point > 0 && (
              <span className="text-sm text-gray-600">{ddCase.point} pts</span>
            )}
            <RegionBadge region={ddCase.sourceRegion} size="sm" />
            <UrgencyBadge level={urgency.level} label={urgency.label} size="sm" />
            {ddCase.isManuallyAdded && (
              <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-500">manual</span>
            )}
          </div>
        </div>

        {/* Timeline */}
        {ddCase.status && (
          <div>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-gray-400">Status Progress</p>
            <CaseTimeline currentStatus={ddCase.status} />
          </div>
        )}

        {/* Key facts */}
        <div className="rounded-lg bg-gray-50 p-3 space-y-2">
          <Row label="Status" value={ddCase.status} />
          <Row label="Age" value={ageLabel(age)} highlight={age > 60} />
          <Row
            label="Response"
            value={`${ddCase.pctAnswered}% (${ddCase.numResponses} of ${ddCase.numQuestions} q.)`}
          />
          <Row label="Owner" value={ddCase.assessmentOwner} />
          <Row label="Region" value={ddCase.sourceRegion} />
          {ddCase.partnerContact && <Row label="Contact" value={ddCase.partnerContact} />}
          {ddCase.expDate && <Row label="Exp. Date" value={formatDate(ddCase.expDate)} />}
          {ddCase.redFlags > 0 && (
            <Row label="Red Flags" value={"🚩".repeat(Math.min(ddCase.redFlags, 5))} highlight />
          )}
          {ddCase.followUps > 0 && <Row label="Follow-ups sent" value={String(ddCase.followUps)} />}
        </div>

        {/* DD Checklist */}
        {ddCase.ddRequirements && (
          <div>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-gray-400">DD Requirements</p>
            <DDChecklist ddRequirements={ddCase.ddRequirements} />
          </div>
        )}

        {/* Tracker comments */}
        {(ddCase.comment || ddCase.notes || ddCase.spocComment) && (
          <div>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-gray-400">Tracker Comments</p>
            {ddCase.comment && <p className="text-sm text-gray-600">{ddCase.comment}</p>}
            {ddCase.notes && <p className="text-sm text-gray-600">{ddCase.notes}</p>}
            {ddCase.spocComment && <p className="text-sm text-gray-500 italic">{ddCase.spocComment}</p>}
          </div>
        )}

        {/* Cockpit notes */}
        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-gray-400">Cockpit Notes</p>
          {notes.length === 0 && (
            <p className="text-sm text-gray-400">No notes yet</p>
          )}
          <ul className="space-y-2 mb-2">
            {notes.map((n, i) => (
              <li key={i} className="rounded bg-yellow-50 border border-yellow-200 p-2 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-gray-800">{n.text}</p>
                  <button
                    onClick={() => deleteNote(i)}
                    className="text-gray-400 hover:text-red-500 text-xs shrink-0"
                  >
                    ✕
                  </button>
                </div>
                <p className="mt-0.5 text-xs text-gray-400">
                  {new Date(n.timestamp).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add a note..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addNote()}
              className="flex-1 rounded border border-gray-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={addNote}
              disabled={!newNote.trim()}
              className="rounded bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              Add
            </button>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="border-t border-gray-200 p-4 space-y-2">
        <button
          onClick={() => onEmailDraft(ddCase, "follow_up")}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          📧 Draft follow-up
        </button>
        {ddCase.redFlags > 0 || age > 60 ? (
          <button
            onClick={() => onEmailDraft(ddCase, "escalation")}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-100 transition-colors"
          >
            ⚠️ Draft escalation
          </button>
        ) : null}
        <button
          onClick={copyCase}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-gray-50 border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
        >
          📋 Copy case summary
        </button>
      </div>
    </div>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-2 text-sm">
      <span className="text-gray-500 shrink-0">{label}</span>
      <span className={`text-right ${highlight ? "font-medium text-red-600" : "text-gray-800"}`}>{value}</span>
    </div>
  );
}
