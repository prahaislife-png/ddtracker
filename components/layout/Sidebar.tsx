"use client";

import { cn } from "@/lib/utils";
import type { ViewId } from "@/lib/types";

interface NavItem {
  id: ViewId;
  icon: string;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: "queue", icon: "📋", label: "Action Queue" },
  { id: "workload", icon: "👥", label: "Workload" },
  { id: "aging", icon: "⏰", label: "Aging / SLA" },
  { id: "pending", icon: "🔄", label: "Pending With" },
  { id: "drafts", icon: "✉️", label: "Follow-up Drafts" },
  { id: "summary", icon: "📊", label: "Change Summary" },
];

interface Props {
  activeView: ViewId;
  onViewChange: (view: ViewId) => void;
}

export function Sidebar({ activeView, onViewChange }: Props) {
  return (
    <aside className="flex h-full w-56 flex-col bg-[#1a1f2e] text-white">
      <div className="flex h-14 items-center px-4 border-b border-white/10">
        <span className="text-sm font-semibold text-white/90 leading-tight">DD Action<br />Cockpit</span>
      </div>
      <nav className="flex-1 overflow-y-auto py-2">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            onClick={() => onViewChange(item.id)}
            className={cn(
              "flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors",
              activeView === item.id
                ? "bg-[#2d3a52] text-white"
                : "text-[#8892a4] hover:bg-[#252d40] hover:text-white"
            )}
          >
            <span className="text-base">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
