"use client";

import { CheckCircle2, Loader2, Clock, FileVideo, XCircle, ArrowRight, RefreshCw } from "lucide-react";
import type { ProvenanceReport, Verdict } from "@/app/lib/types";

export interface QueueItem {
  id: string;
  name: string;
  status: "pending" | "scanning" | "done" | "error";
  report?: ProvenanceReport;
  error?: string;
}

type QueueViewProps = {
  items: QueueItem[];
  onViewReport: (item: QueueItem) => void;
  onReset: () => void;
  projectName?: string;
};

function verdictBadge(verdict: Verdict): { label: string; color: string; bg: string } {
  switch (verdict) {
    case "ai-confirmed":
      return { label: "AI Confirmed", color: "#f85149", bg: "rgba(248,81,73,0.12)" };
    case "ai-probable":
      return { label: "AI Probable", color: "#d29922", bg: "rgba(210,153,34,0.12)" };
    case "ai-possible":
      return { label: "AI Possible", color: "#e3b341", bg: "rgba(227,179,65,0.10)" };
    case "human":
      return { label: "Human", color: "#3fb950", bg: "rgba(63,185,80,0.12)" };
    case "inconclusive":
      return { label: "Inconclusive", color: "#8b949e", bg: "rgba(139,148,158,0.12)" };
    default:
      return { label: "Unknown", color: "#8b949e", bg: "rgba(139,148,158,0.12)" };
  }
}

function StatusIcon({ status }: { status: QueueItem["status"] }) {
  switch (status) {
    case "done":
      return <CheckCircle2 size={14} style={{ color: "#3fb950" }} />;
    case "error":
      return <XCircle size={14} style={{ color: "#f85149" }} />;
    case "scanning":
      return <Loader2 size={14} className="animate-spin shrink-0" style={{ color: "var(--color-accent)" }} />;
    default:
      return <Clock size={14} style={{ color: "var(--ide-fg-dim)" }} />;
  }
}

export function QueueView({ items, onViewReport, onReset, projectName }: QueueViewProps) {
  const done = items.filter((i) => i.status === "done").length;
  const errors = items.filter((i) => i.status === "error").length;
  const scanning = items.filter((i) => i.status === "scanning").length;
  const pending = items.filter((i) => i.status === "pending").length;
  const total = items.length;
  const isComplete = scanning === 0 && pending === 0;

  const aiCount = items.filter((i) => i.report?.verdict?.startsWith("ai")).length;
  const humanCount = items.filter((i) => i.report?.verdict === "human").length;

  return (
    <div className="animate-fade flex flex-col h-full min-h-0 border-t border-[var(--ide-border)]">
      {/* Header */}
      <div
        className="shrink-0 flex items-center gap-3 px-4 py-3 border-b font-mono-ide"
        style={{ borderColor: "var(--ide-border)", background: "var(--ide-tab-bar)" }}
      >
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1.5 px-2 py-1 rounded-sm border text-[12px] transition-colors hover:opacity-90"
          style={{
            borderColor: "var(--ide-border)",
            background: "var(--ide-list-hover)",
            color: "var(--ide-fg-muted)",
          }}
        >
          <RefreshCw size={12} />
          New Analysis
        </button>

        <span style={{ color: "var(--ide-fg-dim)" }}>/</span>

        <span className="text-[12px]" style={{ color: "var(--ide-fg)" }}>
          {projectName ? (
            <>
              <span style={{ color: "var(--ide-fg-muted)" }}>{projectName}</span>
              <span style={{ color: "var(--ide-fg-dim)" }}> · </span>
            </>
          ) : null}
          Batch Queue — {total} file{total !== 1 ? "s" : ""}
        </span>

        <div className="flex-1" />

        <div className="flex items-center gap-3 text-[11px] font-mono-ide" style={{ color: "var(--ide-fg-dim)" }}>
          {done > 0 && <span style={{ color: "#3fb950" }}>{done} done</span>}
          {scanning > 0 && <span style={{ color: "var(--color-accent)" }}>{scanning} scanning</span>}
          {pending > 0 && <span>{pending} pending</span>}
          {errors > 0 && <span style={{ color: "#f85149" }}>{errors} failed</span>}
        </div>
      </div>

      {/* Summary bar — shown when complete */}
      {isComplete && (done > 0 || errors > 0) && (
        <div
          className="shrink-0 px-4 py-3 border-b text-[13px] font-mono-ide flex flex-wrap gap-4"
          style={{ borderColor: "var(--ide-border)", background: "var(--ide-panel)", color: "var(--ide-fg-muted)" }}
        >
          <span>
            Batch complete —{" "}
            <span style={{ color: "var(--ide-fg)" }}>{done}</span> analyzed,{" "}
            {errors > 0 && (
              <>
                <span style={{ color: "#f85149" }}>{errors}</span> failed,{" "}
              </>
            )}
          </span>
          {aiCount > 0 && (
            <span>
              <span style={{ color: "#f85149" }}>{aiCount}</span> AI-flagged
            </span>
          )}
          {humanCount > 0 && (
            <span>
              <span style={{ color: "#3fb950" }}>{humanCount}</span> human-originated
            </span>
          )}
        </div>
      )}

      {/* Queue list */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <table className="w-full text-[12px] font-mono-ide border-collapse">
          <thead className="sticky top-0 z-10" style={{ background: "var(--ide-panel)" }}>
            <tr className="border-b" style={{ borderColor: "var(--ide-border)" }}>
              <th
                className="text-left px-4 py-2 font-semibold text-[10px] uppercase tracking-wider w-8"
                style={{ color: "var(--ide-fg-dim)" }}
              >
                #
              </th>
              <th
                className="text-left px-2 py-2 font-semibold text-[10px] uppercase tracking-wider"
                style={{ color: "var(--ide-fg-dim)" }}
              >
                File
              </th>
              <th
                className="text-left px-2 py-2 font-semibold text-[10px] uppercase tracking-wider w-36 hidden sm:table-cell"
                style={{ color: "var(--ide-fg-dim)" }}
              >
                Verdict
              </th>
              <th
                className="text-left px-2 py-2 font-semibold text-[10px] uppercase tracking-wider w-24 hidden md:table-cell"
                style={{ color: "var(--ide-fg-dim)" }}
              >
                Detected Tool
              </th>
              <th
                className="text-right px-4 py-2 font-semibold text-[10px] uppercase tracking-wider w-24"
                style={{ color: "var(--ide-fg-dim)" }}
              >
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => {
              const badge = item.report ? verdictBadge(item.report.verdict) : null;

              return (
                <tr
                  key={item.id}
                  className="border-b transition-colors"
                  style={{
                    borderColor: "var(--ide-border)",
                    background: idx % 2 === 0 ? "var(--ide-editor)" : "var(--ide-panel)",
                  }}
                >
                  {/* Row number */}
                  <td className="px-4 py-3 text-[11px]" style={{ color: "var(--ide-fg-dim)" }}>
                    {idx + 1}
                  </td>

                  {/* Filename + status icon */}
                  <td className="px-2 py-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <StatusIcon status={item.status} />
                      <FileVideo size={12} className="shrink-0" style={{ color: "var(--ide-fg-dim)" }} />
                      <span
                        className="truncate max-w-[200px] sm:max-w-xs"
                        title={item.name}
                        style={{ color: item.status === "error" ? "#f85149" : "var(--ide-fg)" }}
                      >
                        {item.name}
                      </span>
                      {item.status === "error" && item.error && (
                        <span className="text-[11px] truncate max-w-[120px]" style={{ color: "#f85149" }} title={item.error}>
                          — {item.error}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Verdict badge */}
                  <td className="px-2 py-3 hidden sm:table-cell">
                    {badge ? (
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap"
                        style={{ background: badge.bg, color: badge.color }}
                      >
                        {badge.label}
                      </span>
                    ) : item.status === "scanning" ? (
                      <span style={{ color: "var(--ide-fg-dim)" }}>Analyzing…</span>
                    ) : item.status === "pending" ? (
                      <span style={{ color: "var(--ide-fg-dim)" }}>Queued</span>
                    ) : (
                      <span style={{ color: "#f85149" }}>Failed</span>
                    )}
                  </td>

                  {/* Detected tool */}
                  <td className="px-2 py-3 hidden md:table-cell">
                    {item.report ? (
                      <span className="truncate max-w-[140px] block" style={{ color: "var(--ide-fg-muted)" }}>
                        {item.report.detectedTool}
                      </span>
                    ) : (
                      <span style={{ color: "var(--ide-fg-dim)" }}>—</span>
                    )}
                  </td>

                  {/* Action */}
                  <td className="px-4 py-3 text-right">
                    {item.status === "done" && item.report && (
                      <button
                        type="button"
                        onClick={() => onViewReport(item)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-sm border text-[11px] transition-colors hover:opacity-90"
                        style={{
                          borderColor: "var(--ide-border)",
                          background: "var(--ide-list-hover)",
                          color: "var(--ide-fg-muted)",
                        }}
                      >
                        View
                        <ArrowRight size={11} />
                      </button>
                    )}
                    {(item.status === "pending" || item.status === "scanning") && (
                      <span className="text-[11px]" style={{ color: "var(--ide-fg-dim)" }}>
                        {item.status === "scanning" ? "…" : "—"}
                      </span>
                    )}
                    {item.status === "error" && (
                      <span className="text-[11px]" style={{ color: "#f85149" }}>
                        Failed
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <p
        className="shrink-0 py-2 px-4 text-[10px] border-t font-mono-ide"
        style={{ borderColor: "var(--ide-border)", color: "var(--ide-fg-dim)", background: "var(--ide-panel)" }}
      >
        // {isComplete ? `batch complete · ${done}/${total} analyzed` : `processing ${total - done - errors} remaining…`} · no files persisted
      </p>
    </div>
  );
}
