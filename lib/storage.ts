import type { CockpitStorage, DDCase, CockpitNote, EmailDraft } from "./types";

const STORAGE_KEY = "dd-cockpit-v1";

const DEFAULT_STORAGE: CockpitStorage = {
  manualPartners: [],
  caseNotes: {},
  caseTags: {},
  emailDrafts: {},
  preferences: {
    defaultOwnerFilter: "All",
    defaultRegionFilter: "All",
    emailSignature: "",
    preferredEmailClient: "mailto",
  },
  loadedFiles: [],
};

function safeGet(): CockpitStorage {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STORAGE };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_STORAGE, ...parsed };
  } catch {
    return { ...DEFAULT_STORAGE };
  }
}

function safeSet(data: CockpitStorage): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // localStorage quota exceeded or private browsing — silently fail
  }
}

export const storage = {
  get(): CockpitStorage {
    return safeGet();
  },

  getManualPartners(): DDCase[] {
    return safeGet().manualPartners;
  },

  addManualPartner(partner: DDCase): void {
    const data = safeGet();
    data.manualPartners = data.manualPartners.filter((p) => p.assessmentId !== partner.assessmentId);
    data.manualPartners.push(partner);
    safeSet(data);
  },

  updateManualPartner(partner: DDCase): void {
    const data = safeGet();
    data.manualPartners = data.manualPartners.map((p) =>
      p.assessmentId === partner.assessmentId ? partner : p
    );
    safeSet(data);
  },

  deleteManualPartner(assessmentId: string): void {
    const data = safeGet();
    data.manualPartners = data.manualPartners.filter((p) => p.assessmentId !== assessmentId);
    safeSet(data);
  },

  getNotes(assessmentId: string): CockpitNote[] {
    return safeGet().caseNotes[assessmentId] || [];
  },

  addNote(assessmentId: string, text: string): CockpitNote {
    const data = safeGet();
    const note: CockpitNote = { text, timestamp: new Date().toISOString() };
    if (!data.caseNotes[assessmentId]) data.caseNotes[assessmentId] = [];
    data.caseNotes[assessmentId].push(note);
    safeSet(data);
    return note;
  },

  deleteNote(assessmentId: string, index: number): void {
    const data = safeGet();
    if (data.caseNotes[assessmentId]) {
      data.caseNotes[assessmentId].splice(index, 1);
    }
    safeSet(data);
  },

  getTags(assessmentId: string): string[] {
    return safeGet().caseTags[assessmentId] || [];
  },

  setTags(assessmentId: string, tags: string[]): void {
    const data = safeGet();
    data.caseTags[assessmentId] = tags;
    safeSet(data);
  },

  getEmailDraft(assessmentId: string): EmailDraft | null {
    return safeGet().emailDrafts[assessmentId] || null;
  },

  saveEmailDraft(assessmentId: string, draft: EmailDraft): void {
    const data = safeGet();
    data.emailDrafts[assessmentId] = draft;
    safeSet(data);
  },

  getPreferences() {
    return safeGet().preferences;
  },

  setPreference<K extends keyof CockpitStorage["preferences"]>(
    key: K,
    value: CockpitStorage["preferences"][K]
  ): void {
    const data = safeGet();
    data.preferences[key] = value;
    safeSet(data);
  },

  getLoadedFiles() {
    return safeGet().loadedFiles;
  },

  setLoadedFiles(files: CockpitStorage["loadedFiles"]): void {
    const data = safeGet();
    data.loadedFiles = files;
    safeSet(data);
  },

  // Merge cockpit notes/tags from storage into a list of parsed cases
  hydrateCases(cases: DDCase[]): DDCase[] {
    const data = safeGet();
    return cases.map((c) => ({
      ...c,
      cockpitNotes: data.caseNotes[c.assessmentId] || [],
      cockpitTags: data.caseTags[c.assessmentId] || [],
    }));
  },
};
