import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { DDRequirementItem } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function daysSince(dateStr: string): number {
  if (!dateStr) return 0;
  const parsed = parseDate(dateStr);
  if (!parsed) return 0;
  const now = new Date();
  const diffMs = now.getTime() - parsed.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function parseDate(dateStr: string): Date | null {
  if (!dateStr) return null;

  // Excel serial number
  const serial = Number(dateStr);
  if (!isNaN(serial) && serial > 1000 && serial < 100000) {
    return new Date((serial - 25569) * 86400000);
  }

  // Try standard date parsing
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) return d;

  // Try DD/MM/YYYY or DD.MM.YYYY
  const parts = dateStr.split(/[\/\.\-]/);
  if (parts.length === 3) {
    const [a, b, c] = parts;
    if (c.length === 4) {
      // DD/MM/YYYY
      const attempt = new Date(`${c}-${b.padStart(2, "0")}-${a.padStart(2, "0")}`);
      if (!isNaN(attempt.getTime())) return attempt;
    }
  }

  return null;
}

export function formatDate(dateStr: string): string {
  const d = parseDate(dateStr);
  if (!d) return dateStr || "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function parsePercentage(val: unknown): number {
  if (val === null || val === undefined || val === "") return 0;
  if (typeof val === "number") {
    // Excel stores percentages as decimals (0.982 = 98.2%)
    if (val <= 1) return Math.round(val * 100);
    return Math.round(val);
  }
  const str = String(val).replace(",", ".").replace("%", "").trim();
  const num = parseFloat(str);
  if (isNaN(num)) return 0;
  if (num <= 1) return Math.round(num * 100);
  return Math.round(num);
}

export function parseRedFlags(val: unknown): number {
  if (!val) return 0;
  const str = String(val);
  // Match patterns like 🚩(2) or 🚩🚩
  const match = str.match(/🚩\((\d+)\)/);
  if (match) return parseInt(match[1]);
  // Count raw flag emojis
  const flags = (str.match(/🚩/g) || []).length;
  if (flags > 0) return flags;
  // Plain number
  const num = parseInt(str);
  return isNaN(num) ? 0 : num;
}

export function parseDDLevel(val: unknown): string {
  if (!val) return "";
  const str = String(val).trim();
  // Normalize to title case "Level X"
  return str.replace(/^level\s+(\d)/i, (_, n) => `Level ${n}`);
}

export function parseDDRequirements(raw: string): DDRequirementItem[] {
  if (!raw) return [];
  const segments = raw.split(/\||\n/).map((s) => s.trim()).filter(Boolean);
  return segments.map((seg) => {
    let status: DDRequirementItem["status"] = "not-started";
    let emoji = "🔎";

    if (seg.includes("✔️") || seg.includes("✔")) {
      status = "completed";
      emoji = "✔️";
    } else if (seg.includes("📁")) {
      status = "pending";
      emoji = "📁";
    } else if (seg.includes("👍")) {
      status = "approved";
      emoji = "👍";
    } else if (seg.includes("👎")) {
      status = "issues";
      emoji = "👎";
    } else if (seg.includes("🔎")) {
      status = "review";
      emoji = "🔎";
    }

    const label = seg
      .replace(/✔️|✔|📁|👍|👎|🔎/g, "")
      .replace(/\s+/g, " ")
      .trim();

    return { label: label || seg, status, emoji };
  });
}

export function normalizeString(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val).trim();
}

export function parseNumber(val: unknown): number {
  if (val === null || val === undefined || val === "") return 0;
  const num = Number(val);
  return isNaN(num) ? 0 : num;
}

export function ageLabel(days: number): string {
  if (days < 0) return "future";
  if (days === 0) return "today";
  if (days === 1) return "1 day";
  return `${days} days`;
}

export function truncate(str: string, max: number): string {
  if (!str) return "";
  return str.length > max ? str.slice(0, max) + "…" : str;
}
