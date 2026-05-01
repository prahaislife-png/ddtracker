"use client";

import { useRef, useState } from "react";
import type { SourceRegion } from "@/lib/types";

interface SlotProps {
  region: SourceRegion;
  loaded: boolean;
  caseCount: number;
  onFile: (file: File, region: SourceRegion) => void;
}

function UploadSlot({ region, loaded, caseCount, onFile }: SlotProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const regionColors = {
    APAC: "border-blue-300 hover:border-blue-500 hover:bg-blue-50",
    Americas: "border-purple-300 hover:border-purple-500 hover:bg-purple-50",
    EMEA: "border-teal-300 hover:border-teal-500 hover:bg-teal-50",
  };

  const regionBg = {
    APAC: "bg-blue-50 border-blue-400",
    Americas: "bg-purple-50 border-purple-400",
    EMEA: "bg-teal-50 border-teal-400",
  };

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith(".xlsx")) onFile(file, region);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onFile(file, region);
    e.target.value = "";
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-all cursor-pointer
        ${dragging ? regionBg[region] : loaded ? regionBg[region] : regionColors[region]}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx"
        className="hidden"
        onChange={handleChange}
      />
      {loaded ? (
        <>
          <span className="text-3xl mb-2">✅</span>
          <p className="font-semibold text-gray-800">{region} Tracker</p>
          <p className="text-sm text-gray-500 mt-1">{caseCount} cases loaded</p>
          <p className="text-xs text-gray-400 mt-2">Click to replace</p>
        </>
      ) : (
        <>
          <span className="text-3xl mb-2">📂</span>
          <p className="font-semibold text-gray-700">{region} Tracker</p>
          <p className="text-sm text-gray-400 mt-1">Drop .xlsx file here</p>
          <p className="text-xs text-gray-400 mt-1">or click to browse</p>
        </>
      )}
    </div>
  );
}

interface Props {
  loadedRegions: Partial<Record<SourceRegion, number>>;
  onFile: (file: File, region: SourceRegion) => void;
}

export function FileUpload({ loadedRegions, onFile }: Props) {
  const regions: SourceRegion[] = ["APAC", "Americas", "EMEA"];

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-8">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-gray-900">DD Action Cockpit</h1>
        <p className="mt-2 text-gray-500">Upload your regional tracker files to get started</p>
      </div>
      <div className="grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
        {regions.map((r) => (
          <UploadSlot
            key={r}
            region={r}
            loaded={!!loadedRegions[r]}
            caseCount={loadedRegions[r] || 0}
            onFile={onFile}
          />
        ))}
      </div>
      {Object.keys(loadedRegions).length > 0 && (
        <p className="mt-6 text-sm text-gray-400">
          You can load more trackers or start exploring loaded data using the sidebar
        </p>
      )}
    </div>
  );
}
