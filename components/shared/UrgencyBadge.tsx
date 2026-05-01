"use client";

import { cn } from "@/lib/utils";
import type { UrgencyLevel } from "@/lib/types";

interface Props {
  level: UrgencyLevel;
  label: string;
  size?: "sm" | "md";
}

const styles: Record<UrgencyLevel, string> = {
  critical: "bg-red-100 text-red-700 border-red-200",
  high: "bg-orange-100 text-orange-700 border-orange-200",
  medium: "bg-yellow-100 text-yellow-700 border-yellow-200",
  low: "bg-green-100 text-green-700 border-green-200",
};

const dots: Record<UrgencyLevel, string> = {
  critical: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-yellow-500",
  low: "bg-green-500",
};

export function UrgencyBadge({ level, label, size = "md" }: Props) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border font-medium",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
        styles[level]
      )}
    >
      <span className={cn("rounded-full", size === "sm" ? "h-1.5 w-1.5" : "h-2 w-2", dots[level])} />
      {label}
    </span>
  );
}
