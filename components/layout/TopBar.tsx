"use client";

import type { SourceRegion } from "@/lib/types";

interface LoadedFile {
  region: SourceRegion;
  name: string;
  caseCount: number;
}

interface Props {
  loadedFiles: LoadedFile[];
  totalCases: number;
  onAddPartner: () => void;
  onReloadFile: (region: SourceRegion) => void;
}

const regionColors: Record<SourceRegion, string> = {
  APAC: "bg-blue-100 text-blue-800 border-blue-200",
  Americas: "bg-purple-100 text-purple-800 border-purple-200",
  EMEA: "bg-teal-100 text-teal-800 border-teal-200",
};

export function TopBar({ loadedFiles, totalCases, onAddPartner, onReloadFile }: Props) {
  return (
    <div className="flex h-14 items-center gap-3 border-b border-gray-200 bg-white px-4">
      <div className="flex flex-1 items-center gap-2 overflow-x-auto">
        {loadedFiles.map((f) => (
          <div
            key={f.region}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap ${regionColors[f.region]}`}
          >
            <span>{f.region}</span>
            <span className="opacity-70">—</span>
            <span>{f.caseCount} cases</span>
            <span className="text-green-600">✓</span>
            <button
              onClick={() => onReloadFile(f.region)}
              className="ml-1 text-gray-400 hover:text-gray-700 transition-colors"
              title={`Replace ${f.region} tracker`}
            >
              ↺
            </button>
          </div>
        ))}
        {loadedFiles.length === 0 && (
          <span className="text-sm text-gray-400">No files loaded — upload trackers below</span>
        )}
      </div>
      <button
        onClick={onAddPartner}
        className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
      >
        <span>+</span>
        <span>Add Partner</span>
      </button>
    </div>
  );
}
