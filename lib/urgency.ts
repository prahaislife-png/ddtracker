import type { DDCase, UrgencyResult } from "./types";
import { daysSince } from "./utils";

export function calculateUrgency(c: DDCase): UrgencyResult {
  const age = daysSince(c.date);
  let score = age;

  // Red flags are highest priority
  if (c.redFlags > 0) score += 100;

  // Reminder status
  const r1 = (c.reminder1 || "").toLowerCase();
  const rf = (c.reminderFinal || "").toLowerCase();
  if (r1.includes("send follow up") && rf.includes("send follow up")) {
    score += 90;
  } else if (r1.includes("send follow up")) {
    score += 70;
  }

  // Status-based priority
  const status = c.status || "";
  if (status === "DD Review") score += 60;
  if (status.includes("Additional")) score += 55;
  if (status === "DD Requested") score += 50;
  if (status.includes("Supplementary")) score += 45;

  // Aggravating factors
  if (c.pctAnswered === 0 && age > 30 && status !== "DD Requested") score += 20;
  if (c.ddLevel === "Level 4") score += 15;
  if (c.point > 1.6) score += 10;

  let level: UrgencyResult["level"];
  let label: string;
  if (score >= 150) {
    level = "critical";
    label = "Critical";
  } else if (score >= 100) {
    level = "high";
    label = "Action needed";
  } else if (score >= 60) {
    level = "medium";
    label = "Follow up";
  } else {
    level = "low";
    label = "Monitor";
  }

  return { score, label, level };
}

export function emailTypeFromUrgency(c: DDCase): string {
  const age = daysSince(c.date);
  if (c.redFlags > 0) return "red_flag";
  if (age >= 90) return "escalation";
  if (age >= 60) return "final_reminder";
  if (age >= 30) return "second_reminder";
  if (c.status === "DD Requested") return "initiation";
  return "first_reminder";
}
