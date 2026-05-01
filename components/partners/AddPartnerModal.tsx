"use client";

import { useState } from "react";
import type { DDCase, SourceRegion } from "@/lib/types";
import { storage } from "@/lib/storage";

interface Props {
  owners: string[];
  countries: string[];
  onClose: () => void;
  onAdd: (partner: DDCase) => void;
}

const STATUSES = [
  "DD Requested",
  "Partner Information Requested",
  "Supplementary Information Requested",
  "Additional Partner Information Requested",
  "DD Review",
  "DD Approved",
];

const DD_LEVELS = ["Level 1", "Level 2", "Level 3", "Level 4"];
const REGIONS: SourceRegion[] = ["APAC", "Americas", "EMEA"];

export function AddPartnerModal({ owners, countries, onClose, onAdd }: Props) {
  const [form, setForm] = useState({
    partner: "",
    country: "",
    ddLevel: "Level 2",
    assessmentOwner: owners[0] || "",
    status: "DD Requested",
    sourceRegion: "APAC" as SourceRegion,
    notes: "",
    partnerContact: "",
  });

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.partner || !form.country) return;

    const id = `manual-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const newCase: DDCase = {
      date: new Date().toISOString().split("T")[0],
      status: form.status,
      partner: form.partner,
      partnerId: "",
      partnerCrmId: "",
      assessmentId: id,
      assessmentName: `${form.partner} - DD Assessment`,
      ddLevel: form.ddLevel,
      questionnaireStep: "1. Not yet sent",
      numQuestions: 0,
      numResponses: 0,
      pctAnswered: 0,
      followUps: 0,
      redFlags: 0,
      actionConditions: "",
      ddRequirements: "",
      assessmentOwner: form.assessmentOwner,
      ddssAssignee: "",
      partnerContact: form.partnerContact,
      approval: "",
      approvalCondition: "",
      expDate: "",
      notes: form.notes,
      country: form.country,
      partnerRegion: form.sourceRegion,
      mainRegion: form.sourceRegion,
      point: 1.0,
      pointHL: 1.0,
      reminder1: "",
      reminderFinal: "",
      pendingAction: "",
      comment: "",
      spocComment: "",
      followUpTeamComment: "",
      finalOutcome: "",
      sourceRegion: form.sourceRegion,
      sourceFile: "manual",
      isManuallyAdded: true,
      cockpitNotes: [],
      cockpitTags: [],
    };

    storage.addManualPartner(newCase);
    onAdd(newCase);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="relative mx-4 w-full max-w-lg rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h3 className="font-semibold text-gray-900">Add Partner</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-xl leading-none">✕</button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          <Field label="Partner Name *">
            <input
              required
              type="text"
              value={form.partner}
              onChange={(e) => set("partner", e.target.value)}
              placeholder="e.g. Acme Corp Ltd"
              className="input"
            />
          </Field>

          <Field label="Country *">
            <input
              required
              list="countries-list"
              type="text"
              value={form.country}
              onChange={(e) => set("country", e.target.value)}
              placeholder="e.g. India"
              className="input"
            />
            <datalist id="countries-list">
              {countries.map((c) => <option key={c} value={c} />)}
            </datalist>
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="DD Level">
              <select value={form.ddLevel} onChange={(e) => set("ddLevel", e.target.value)} className="input">
                {DD_LEVELS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </Field>
            <Field label="Region">
              <select value={form.sourceRegion} onChange={(e) => set("sourceRegion", e.target.value as SourceRegion)} className="input">
                {REGIONS.map((r) => <option key={r}>{r}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Status">
            <select value={form.status} onChange={(e) => set("status", e.target.value)} className="input">
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>

          <Field label="Assessment Owner">
            <select value={form.assessmentOwner} onChange={(e) => set("assessmentOwner", e.target.value)} className="input">
              {owners.map((o) => <option key={o}>{o}</option>)}
              <option value="">Unassigned</option>
            </select>
          </Field>

          <Field label="Partner Contact Email">
            <input
              type="email"
              value={form.partnerContact}
              onChange={(e) => set("partnerContact", e.target.value)}
              placeholder="compliance@partner.com"
              className="input"
            />
          </Field>

          <Field label="Notes">
            <textarea
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              rows={3}
              placeholder="Any initial notes..."
              className="input resize-none"
            />
          </Field>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
              Add Partner
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      {children}
    </div>
  );
}
