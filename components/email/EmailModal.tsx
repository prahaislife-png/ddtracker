"use client";

import { useState } from "react";
import { buildMailtoLink, buildGmailLink, truncateForMailto } from "@/lib/email";
import { storage } from "@/lib/storage";
import type { DDCase, EmailDraft } from "@/lib/types";
import { emailTypeFromUrgency } from "@/lib/urgency";

interface Props {
  ddCase: DDCase;
  initialDraft?: EmailDraft | null;
  onClose: () => void;
}

const URGENCY_LABELS: Record<string, { label: string; color: string }> = {
  first_reminder: { label: "First Reminder", color: "bg-green-100 text-green-700" },
  second_reminder: { label: "Second Reminder", color: "bg-yellow-100 text-yellow-700" },
  final_reminder: { label: "Final Reminder", color: "bg-orange-100 text-orange-700" },
  escalation: { label: "Escalation", color: "bg-red-100 text-red-700" },
  red_flag: { label: "Red Flag", color: "bg-red-100 text-red-700" },
  initiation: { label: "Initiation", color: "bg-blue-100 text-blue-700" },
};

export function EmailModal({ ddCase, initialDraft, onClose }: Props) {
  const [subject, setSubject] = useState(initialDraft?.subject || "");
  const [body, setBody] = useState(initialDraft?.body || "");
  const [to, setTo] = useState(initialDraft?.to || ddCase.partnerContact || "");
  const [urgencyLevel, setUrgencyLevel] = useState(initialDraft?.urgencyLevel || "");
  const [loading, setLoading] = useState(!initialDraft);
  const [error, setError] = useState("");
  const [customInstruction, setCustomInstruction] = useState("");
  const [copied, setCopied] = useState(false);

  const emailType = emailTypeFromUrgency(ddCase);

  async function generate(instruction?: string) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/generate-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          case: ddCase,
          emailType: instruction ? "custom" : emailType,
          customInstruction: instruction,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setSubject(data.subject);
      setBody(data.body);
      setTo(data.to || to);
      setUrgencyLevel(data.urgencyLevel);
      storage.saveEmailDraft(ddCase.assessmentId, {
        subject: data.subject,
        body: data.body,
        to: data.to || to,
        urgencyLevel: data.urgencyLevel,
        generatedAt: new Date().toISOString(),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate email");
    } finally {
      setLoading(false);
    }
  }

  // Auto-generate on mount if no initial draft
  useState(() => {
    if (!initialDraft) generate();
  });

  function copyToClipboard() {
    const full = `To: ${to}\nSubject: ${subject}\n\n${body}`;
    navigator.clipboard.writeText(full).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const urgencyMeta = URGENCY_LABELS[urgencyLevel] || { label: urgencyLevel, color: "bg-gray-100 text-gray-700" };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="relative mx-4 w-full max-w-2xl rounded-xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <h3 className="font-semibold text-gray-900">Email Draft</h3>
            {urgencyLevel && (
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${urgencyMeta.color}`}>
                {urgencyMeta.label}
              </span>
            )}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-xl leading-none">
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              <p className="text-sm text-gray-500">Generating email with Claude AI...</p>
            </div>
          ) : error ? (
            <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
              {error}
              <button
                onClick={() => generate()}
                className="ml-4 text-red-600 underline hover:no-underline"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
                <input
                  type="email"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="recipient@partner.com"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Body</label>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={10}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
            </>
          )}

          {/* Regenerate with instruction */}
          {!loading && !error && (
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Custom instruction (optional)..."
                value={customInstruction}
                onChange={(e) => setCustomInstruction(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && generate(customInstruction)}
                className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={() => generate(customInstruction || undefined)}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors whitespace-nowrap"
              >
                🔄 Regenerate
              </button>
            </div>
          )}
        </div>

        {/* Footer actions */}
        {!loading && !error && (
          <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4">
            <div className="flex gap-2">
              <a
                href={buildMailtoLink(to, subject, truncateForMailto(body))}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                📬 Open in Outlook
              </a>
              <a
                href={buildGmailLink(to, subject, body)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-lg bg-red-50 border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 transition-colors"
              >
                Gmail
              </a>
              <button
                onClick={copyToClipboard}
                className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                {copied ? "✓ Copied!" : "📋 Copy"}
              </button>
            </div>
            <button onClick={onClose} className="text-sm text-gray-500 hover:text-gray-700">
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
