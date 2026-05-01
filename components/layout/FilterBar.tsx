"use client";

import { cn } from "@/lib/utils";
import type { FilterState, SourceRegion } from "@/lib/types";

const REGIONS: (SourceRegion | "All")[] = ["All", "APAC", "Americas", "EMEA"];

interface Props {
  filters: FilterState;
  owners: string[];
  onChange: (filters: FilterState) => void;
}

export function FilterBar({ filters, owners, onChange }: Props) {
  return (
    <div className="flex items-center gap-4 border-b border-gray-200 bg-gray-50 px-4 py-2">
      {/* Region pills */}
      <div className="flex gap-1">
        {REGIONS.map((r) => (
          <button
            key={r}
            onClick={() => onChange({ ...filters, region: r })}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              filters.region === r
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-600 border border-gray-200 hover:border-blue-300 hover:text-blue-600"
            )}
          >
            {r}
          </button>
        ))}
      </div>

      <div className="h-4 w-px bg-gray-300" />

      {/* Owner dropdown */}
      <select
        value={filters.owner}
        onChange={(e) => onChange({ ...filters, owner: e.target.value })}
        className="rounded-lg border border-gray-200 bg-white px-3 py-1 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="All">All owners</option>
        {owners.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>

      {/* Search */}
      <div className="ml-auto">
        <input
          type="text"
          placeholder="Search partners..."
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          className="rounded-lg border border-gray-200 bg-white px-3 py-1 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 w-48"
        />
      </div>
    </div>
  );
}
