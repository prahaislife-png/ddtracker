"use client";

import { parseDDRequirements } from "@/lib/utils";

interface Props {
  ddRequirements: string;
}

const statusStyles = {
  completed: "text-green-600",
  approved: "text-green-700",
  pending: "text-orange-500",
  review: "text-blue-500",
  issues: "text-red-600",
  "not-started": "text-gray-400",
};

export function DDChecklist({ ddRequirements }: Props) {
  const items = parseDDRequirements(ddRequirements);

  if (items.length === 0) {
    return <p className="text-sm text-gray-400">No requirements data</p>;
  }

  return (
    <ul className="space-y-1.5">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2 text-sm">
          <span className={`mt-0.5 text-base leading-none ${statusStyles[item.status]}`}>
            {item.emoji}
          </span>
          <span className="text-gray-700">{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
