"use client";

import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { RegionBadge } from "@/components/shared/RegionBadge";
import { calculateUrgency } from "@/lib/urgency";
import { daysSince, ageLabel } from "@/lib/utils";
import type { DDCase } from "@/lib/types";

interface Props {
  ddCase: DDCase;
  onClick: (c: DDCase) => void;
  onEmailClick: (c: DDCase, e: React.MouseEvent) => void;
  isSelected?: boolean;
}

export function CaseRow({ ddCase, onClick, onEmailClick, isSelected }: Props) {
  const urgency = calculateUrgency(ddCase);
  const age = daysSince(ddCase.date);

  return (
    <tr
      className={`cursor-pointer border-b border-gray-100 hover:bg-blue-50/40 transition-colors ${isSelected ? "bg-blue-50" : ""}`}
      onClick={() => onClick(ddCase)}
    >
      <td className="px-3 py-2.5 w-32">
        <UrgencyBadge level={urgency.level} label={urgency.label} size="sm" />
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-900 text-sm">{ddCase.partner}</span>
          {ddCase.isManuallyAdded && (
            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-500">manual</span>
          )}
          {ddCase.redFlags > 0 && (
            <span className="text-xs">{"🚩".repeat(Math.min(ddCase.redFlags, 3))}</span>
          )}
        </div>
        {ddCase.assessmentName && (
          <p className="text-xs text-gray-400 truncate max-w-xs">{ddCase.assessmentName}</p>
        )}
      </td>
      <td className="px-3 py-2.5 text-sm text-gray-600 whitespace-nowrap">{ddCase.country || "—"}</td>
      <td className="px-3 py-2.5">
        <RegionBadge region={ddCase.sourceRegion} size="sm" />
      </td>
      <td className="px-3 py-2.5 text-sm text-gray-600 whitespace-nowrap">{ddCase.ddLevel || "—"}</td>
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-16 rounded-full bg-gray-200">
            <div
              className="h-1.5 rounded-full bg-blue-500"
              style={{ width: `${Math.min(ddCase.pctAnswered, 100)}%` }}
            />
          </div>
          <span className="text-xs text-gray-600">{ddCase.pctAnswered}%</span>
        </div>
      </td>
      <td className="px-3 py-2.5 text-sm text-gray-600 whitespace-nowrap">
        <span className={age > 60 ? "text-red-600 font-medium" : age > 30 ? "text-orange-500" : ""}>
          {ageLabel(age)}
        </span>
      </td>
      <td className="px-3 py-2.5 text-sm text-gray-700 whitespace-nowrap">{ddCase.assessmentOwner || "—"}</td>
      <td className="px-3 py-2.5">
        <button
          onClick={(e) => onEmailClick(ddCase, e)}
          className="rounded bg-blue-50 px-2 py-1 text-xs text-blue-700 hover:bg-blue-100 transition-colors whitespace-nowrap"
          title="Draft email"
        >
          📧 Draft
        </button>
      </td>
    </tr>
  );
}
