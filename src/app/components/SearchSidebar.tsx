"use client";

import { useMemo, useState } from "react";
import type { ProvenanceReport } from "@/app/lib/types";

export function SearchSidebar({ report }: { report: ProvenanceReport | null }) {
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    if (!report || !query.trim()) return [];
    const needle = query.toLowerCase();
    return report.signals
      .map((sig, index) => ({ sig, index }))
      .filter(
        ({ sig }) =>
          sig.text.toLowerCase().includes(needle) ||
          sig.source.toLowerCase().includes(needle) ||
          (sig.fieldValue != null && String(sig.fieldValue).toLowerCase().includes(needle)) ||
          (sig.fieldKey != null && sig.fieldKey.toLowerCase().includes(needle))
      );
  }, [report, query]);

  return (
    <>
      <div
        className="px-3 py-2 text-[10px] font-semibold tracking-wider uppercase border-b"
        style={{ borderColor: "var(--ide-border)", color: "var(--ide-fg-dim)" }}
      >
        Search
      </div>
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden p-2 gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter signals…"
          autoComplete="off"
          className="w-full px-2 py-1.5 text-[11px] font-mono-ide rounded-sm border outline-none shrink-0"
          style={{
            borderColor: "var(--ide-border)",
            background: "var(--ide-panel)",
            color: "var(--ide-fg)",
          }}
        />
        {!report && (
          <p className="text-[11px] px-1 leading-relaxed" style={{ color: "var(--ide-fg-muted)" }}>
            Run an analysis to search detection signals and field text.
          </p>
        )}
        {report && query.trim() && (
          <div className="flex-1 overflow-y-auto space-y-1 min-h-0">
            {matches.length === 0 ? (
              <p className="text-[11px] px-1" style={{ color: "var(--ide-fg-muted)" }}>
                No matching signals.
              </p>
            ) : (
              matches.map(({ sig, index }) => (
                <div
                  key={`${index}-${sig.text.slice(0, 24)}`}
                  className="px-2 py-1.5 rounded text-[11px] leading-snug border"
                  style={{
                    borderColor: "var(--ide-border)",
                    background: "var(--ide-list-hover)",
                    color: "var(--ide-fg)",
                  }}
                >
                  <span className="line-clamp-3">{sig.text}</span>
                  <div className="mt-1 opacity-70 truncate" style={{ color: "var(--ide-fg-dim)" }}>
                    {sig.source}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
        {report && !query.trim() && (
          <p className="text-[11px] px-1" style={{ color: "var(--ide-fg-muted)" }}>
            {report.signals.length} signal{report.signals.length === 1 ? "" : "s"} — type to filter.
          </p>
        )}
      </div>
    </>
  );
}
