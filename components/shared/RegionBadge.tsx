"use client";

import { cn } from "@/lib/utils";
import type { SourceRegion } from "@/lib/types";

interface Props {
  region: SourceRegion | string;
  size?: "sm" | "md";
}

const styles: Record<string, string> = {
  APAC: "bg-blue-100 text-blue-700",
  Americas: "bg-purple-100 text-purple-700",
  EMEA: "bg-teal-100 text-teal-700",
};

export function RegionBadge({ region, size = "md" }: Props) {
  const style = styles[region] || "bg-gray-100 text-gray-700";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded font-medium",
        size === "sm" ? "px-1.5 py-0.5 text-xs" : "px-2 py-0.5 text-xs",
        style
      )}
    >
      {region}
    </span>
  );
}
