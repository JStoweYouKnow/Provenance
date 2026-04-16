"use client";

import { LayoutList } from "lucide-react";
import type { ReportTab } from "@/app/components/ProvenanceReportView";

const SECTIONS: { tab: ReportTab; label: string }[] = [
  { tab: "summary", label: "Summary" },
  { tab: "metadata", label: "Metadata" },
  { tab: "c2pa", label: "C2PA" },
  { tab: "timeline", label: "Timeline" },
  { tab: "compliance", label: "Compliance" },
];

export function PanelSidebar({
  hasReport,
  activeTab,
  onSelectTab,
}: {
  hasReport: boolean;
  activeTab: ReportTab;
  onSelectTab: (tab: ReportTab) => void;
}) {
  return (
    <>
      <div
        className="px-3 py-2 text-[10px] font-semibold tracking-wider uppercase border-b flex items-center gap-2"
        style={{ borderColor: "var(--ide-border)", color: "var(--ide-fg-dim)" }}
      >
        <LayoutList size={12} aria-hidden />
        Outline
      </div>
      <div className="flex-1 overflow-y-auto py-2 px-1 space-y-0.5">
        {SECTIONS.map(({ tab, label }) => {
          const active = hasReport && activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              disabled={!hasReport}
              onClick={() => onSelectTab(tab)}
              className="w-full text-left px-2 py-1.5 rounded text-[11px] font-mono-ide transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: active ? "var(--ide-list-active)" : "transparent",
                color: active ? "var(--ide-fg)" : "var(--ide-fg-muted)",
              }}
            >
              {label}
            </button>
          );
        })}
        {!hasReport && (
          <p className="px-2 pt-2 text-[11px] leading-relaxed" style={{ color: "var(--ide-fg-muted)" }}>
            Open a report to jump between Summary, Metadata, C2PA, Timeline, and Compliance.
          </p>
        )}
      </div>
    </>
  );
}
