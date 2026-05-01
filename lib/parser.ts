import * as XLSX from "xlsx";
import type { DDCase, SourceRegion } from "./types";
import {
  normalizeString,
  parseNumber,
  parsePercentage,
  parseRedFlags,
  parseDDLevel,
  parseDate,
  formatDate,
} from "./utils";

// Column name mappings — tries common variants
const COL_MAP: Record<keyof Omit<DDCase, "sourceRegion" | "sourceFile" | "isManuallyAdded" | "cockpitNotes" | "cockpitTags">, string[]> = {
  date: ["date", "dt"],
  status: ["status", "stat"],
  partner: ["partner", "partner name"],
  partnerId: ["partner id", "partnerid"],
  partnerCrmId: ["partner crm id", "crm id", "partner crm"],
  assessmentId: ["asmt id", "assessment id", "assessmentid"],
  assessmentName: ["assessment name", "asmt name"],
  ddLevel: ["dd level", "level"],
  questionnaireStep: ["questionnaire step", "q step", "step"],
  numQuestions: ["# questions", "# q", "num questions", "questions"],
  numResponses: ["# responses", "# r", "num responses", "responses"],
  pctAnswered: ["% answered", "% ans", "pct answered", "percent answered"],
  followUps: ["#flups", "# flups", "follow ups", "followups", "flups"],
  redFlags: ["rfs", "red flags", "rf"],
  actionConditions: ["acs", "action conditions", "ac"],
  ddRequirements: ["due diligence requirements", "dd requirements", "dd req", "requirements"],
  assessmentOwner: ["assessment owner", "owner", "asmt owner"],
  ddssAssignee: ["ddss assignee", "assignee", "ddss"],
  partnerContact: ["partner contact", "contact", "partner compliance contact"],
  approval: ["approval", "appr"],
  approvalCondition: ["approval condition", "appr condition"],
  expDate: ["exp date", "expiry date", "expiration date", "exp"],
  notes: ["notes", "note"],
  country: ["country"],
  partnerRegion: ["partner region", "region", "sub-region", "subregion"],
  mainRegion: ["main region"],
  point: ["point", "pts", "points"],
  pointHL: ["point hl", "pointhl"],
  reminder1: ["reminder 1", "reminder1", "r1"],
  reminderFinal: ["reminder final", "reminderfinal", "final reminder"],
  pendingAction: ["pending action", "pending"],
  comment: ["comment", "comments"],
  spocComment: ["spoc comment", "spoc"],
  followUpTeamComment: ["follow up team comment", "fu team comment", "team comment"],
  finalOutcome: ["final outcome", "outcome"],
};

function findColumn(headers: string[], candidates: string[]): number {
  const lower = headers.map((h) => (h || "").toLowerCase().trim());
  for (const candidate of candidates) {
    const idx = lower.findIndex((h) => h === candidate || h.includes(candidate));
    if (idx !== -1) return idx;
  }
  return -1;
}

function findHeaderRow(sheet: XLSX.WorkSheet): { rowIndex: number; headers: string[] } {
  const range = XLSX.utils.decode_range(sheet["!ref"] || "A1");
  for (let r = range.s.r; r <= Math.min(range.s.r + 20, range.e.r); r++) {
    const row: string[] = [];
    for (let c = range.s.c; c <= range.e.c; c++) {
      const cell = sheet[XLSX.utils.encode_cell({ r, c })];
      row.push(cell ? String(cell.v || "").trim() : "");
    }
    const lower = row.map((h) => h.toLowerCase());
    // Header row must contain "status" and at least one of these
    if (
      lower.includes("status") &&
      (lower.some((h) => h.includes("partner")) || lower.some((h) => h.includes("assessment")))
    ) {
      return { rowIndex: r, headers: row };
    }
  }
  // Fallback: first row
  const firstRow: string[] = [];
  const range2 = XLSX.utils.decode_range(sheet["!ref"] || "A1");
  for (let c = range2.s.c; c <= range2.e.c; c++) {
    const cell = sheet[XLSX.utils.encode_cell({ r: range2.s.r, c })];
    firstRow.push(cell ? String(cell.v || "").trim() : "");
  }
  return { rowIndex: range2.s.r, headers: firstRow };
}

function parseCapacityFromSheet(sheet: XLSX.WorkSheet, headerRowIndex: number): Record<string, number> {
  const capacity: Record<string, number> = {};
  if (headerRowIndex <= 0) return capacity;

  const range = XLSX.utils.decode_range(sheet["!ref"] || "A1");

  // Look at rows before the header for name/capacity pairs
  for (let r = range.s.r; r < headerRowIndex; r++) {
    const rowVals: string[] = [];
    for (let c = range.s.c; c <= Math.min(range.e.c, 20); c++) {
      const cell = sheet[XLSX.utils.encode_cell({ r, c })];
      rowVals.push(cell ? String(cell.v || "").trim() : "");
    }

    // Look for name followed by a capacity number (0.0-1.0 range usually)
    for (let i = 0; i < rowVals.length - 1; i++) {
      const name = rowVals[i];
      const val = rowVals[i + 1];
      if (
        name &&
        name.length > 2 &&
        !/^\d/.test(name) &&
        val &&
        !isNaN(Number(val)) &&
        Number(val) > 0 &&
        Number(val) <= 2
      ) {
        capacity[name] = Number(val);
      }
    }
  }

  return capacity;
}

function getCellValue(sheet: XLSX.WorkSheet, row: number, col: number): unknown {
  if (col === -1) return "";
  const cell = sheet[XLSX.utils.encode_cell({ r: row, c: col })];
  if (!cell) return "";
  return cell.v;
}

export interface ParseResult {
  cases: DDCase[];
  owners: string[];
  capacities: Record<string, number>;
  rowCount: number;
}

export function parseExcelFile(buffer: ArrayBuffer, region: SourceRegion, fileName: string): ParseResult {
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  const { rowIndex: headerRow, headers } = findHeaderRow(sheet);
  const capacities = parseCapacityFromSheet(sheet, headerRow);

  // Build column index map
  const colIdx: Record<string, number> = {};
  for (const [field, candidates] of Object.entries(COL_MAP)) {
    colIdx[field] = findColumn(headers, candidates);
  }

  const range = XLSX.utils.decode_range(sheet["!ref"] || "A1");
  const cases: DDCase[] = [];
  const ownerSet = new Set<string>();

  for (let r = headerRow + 1; r <= range.e.r; r++) {
    const get = (field: string) => getCellValue(sheet, r, colIdx[field]);

    const partnerVal = normalizeString(get("partner"));
    if (!partnerVal) continue; // Skip empty rows

    const assessmentId =
      normalizeString(get("assessmentId")) ||
      `${region}-${r}-${partnerVal}`;

    const rawDate = get("date");
    let dateStr = "";
    if (rawDate !== "" && rawDate !== null && rawDate !== undefined) {
      const d = parseDate(String(rawDate));
      dateStr = d ? d.toISOString().split("T")[0] : normalizeString(rawDate);
    }

    const owner = normalizeString(get("assessmentOwner"));
    if (owner) ownerSet.add(owner);

    const ddCase: DDCase = {
      date: dateStr,
      status: normalizeString(get("status")),
      partner: partnerVal,
      partnerId: normalizeString(get("partnerId")),
      partnerCrmId: normalizeString(get("partnerCrmId")),
      assessmentId,
      assessmentName: normalizeString(get("assessmentName")),
      ddLevel: parseDDLevel(get("ddLevel")),
      questionnaireStep: normalizeString(get("questionnaireStep")),
      numQuestions: parseNumber(get("numQuestions")),
      numResponses: parseNumber(get("numResponses")),
      pctAnswered: parsePercentage(get("pctAnswered")),
      followUps: parseNumber(get("followUps")),
      redFlags: parseRedFlags(get("redFlags")),
      actionConditions: normalizeString(get("actionConditions")),
      ddRequirements: normalizeString(get("ddRequirements")),
      assessmentOwner: owner,
      ddssAssignee: normalizeString(get("ddssAssignee")),
      partnerContact: normalizeString(get("partnerContact")),
      approval: normalizeString(get("approval")),
      approvalCondition: normalizeString(get("approvalCondition")),
      expDate: (() => {
        const raw = get("expDate");
        if (!raw) return "";
        const d = parseDate(String(raw));
        return d ? d.toISOString().split("T")[0] : normalizeString(raw);
      })(),
      notes: normalizeString(get("notes")),
      country: normalizeString(get("country")),
      partnerRegion: normalizeString(get("partnerRegion")),
      mainRegion: normalizeString(get("mainRegion")) || region,
      point: parseNumber(get("point")) || 1.0,
      pointHL: parseNumber(get("pointHL")),
      reminder1: normalizeString(get("reminder1")),
      reminderFinal: normalizeString(get("reminderFinal")),
      pendingAction: normalizeString(get("pendingAction")),
      comment: normalizeString(get("comment")),
      spocComment: normalizeString(get("spocComment")),
      followUpTeamComment: normalizeString(get("followUpTeamComment")),
      finalOutcome: normalizeString(get("finalOutcome")),
      sourceRegion: region,
      sourceFile: fileName,
      isManuallyAdded: false,
      cockpitNotes: [],
      cockpitTags: [],
    };

    cases.push(ddCase);
  }

  return {
    cases,
    owners: Array.from(ownerSet),
    capacities,
    rowCount: cases.length,
  };
}

export function mergeCases(allCases: DDCase[]): DDCase[] {
  const byId = new Map<string, DDCase>();

  for (const c of allCases) {
    const existing = byId.get(c.assessmentId);
    if (!existing) {
      byId.set(c.assessmentId, c);
    } else {
      // Keep the one with the later date
      const existingDate = existing.date ? new Date(existing.date).getTime() : 0;
      const newDate = c.date ? new Date(c.date).getTime() : 0;
      if (newDate > existingDate) {
        byId.set(c.assessmentId, { ...c, cockpitNotes: existing.cockpitNotes, cockpitTags: existing.cockpitTags });
      }
    }
  }

  return Array.from(byId.values());
}
