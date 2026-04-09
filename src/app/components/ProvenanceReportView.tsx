"use client";

import { useState } from "react";
import type { ProvenanceReport, TechnicalProfile } from "@/app/lib/types";
import { CheckCircle2, AlertTriangle, HelpCircle, ShieldAlert, ChevronLeft, Fingerprint, MessageSquareQuote, Clock } from "lucide-react";

function formatWhen(isoOrRaw: string): string {
  const d = new Date(isoOrRaw);
  if (!Number.isNaN(d.getTime())) {
    return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  }
  return isoOrRaw;
}

function truncateHash(hex: string): string {
  if (hex.length <= 20) return hex;
  return `${hex.slice(0, 10)}…${hex.slice(-8)}`;
}

function technicalRows(technical: TechnicalProfile | undefined): [string, string][] {
  if (!technical) return [];
  const labels: Record<string, string> = {
    majorBrand: "Major brand",
    compatibleBrands: "Compatible brands",
    compressorId: "Compressor / codec ID",
    videoProfile: "Profile",
    bitDepth: "Bit depth",
    colorPrimaries: "Color primaries",
    transferCharacteristics: "Transfer characteristics",
    matrixCoefficients: "Matrix coefficients",
    colorSpace: "Color space",
    chromaSubsampling: "Chroma subsampling",
    audioFormat: "Audio format",
    audioSampleRate: "Audio sample rate",
    audioChannels: "Audio channels",
    fieldOrder: "Field order",
  };
  return (Object.entries(technical) as [keyof typeof labels, string | number | undefined][])
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => [labels[k] ?? k, String(v)]);
}

export type ReportTab = "summary" | "metadata" | "c2pa" | "timeline";

type ProvenanceReportViewProps = {
  report: ProvenanceReport;
  onReset: () => void;
  /** When both are set, tab state is controlled by the parent (e.g. outline in the panel sidebar). */
  activeTab?: ReportTab;
  onTabChange?: (tab: ReportTab) => void;
};

export function ProvenanceReportView({ report, onReset, activeTab: controlledTab, onTabChange }: ProvenanceReportViewProps) {
  const [internalTab, setInternalTab] = useState<ReportTab>("summary");
  const controlled = controlledTab !== undefined && onTabChange !== undefined;
  const activeTab = controlled ? controlledTab : internalTab;
  const setActiveTab = controlled ? onTabChange : setInternalTab;

  const getVerdictInfo = () => {
    switch (report.verdict) {
      case "ai-confirmed":
        return { icon: AlertTriangle, color: "#f85149", bg: "rgba(248, 81, 73, 0.14)", text: "AI Generated (Confirmed)" };
      case "ai-probable":
        return { icon: AlertTriangle, color: "#d29922", bg: "rgba(210, 153, 34, 0.14)", text: "Likely AI Generated" };
      case "ai-possible":
        return { icon: HelpCircle, color: "#e3b341", bg: "rgba(227, 179, 65, 0.12)", text: "Possibly AI Generated" };
      case "inconclusive":
        return { icon: HelpCircle, color: "#8b949e", bg: "rgba(139, 148, 158, 0.14)", text: "Inconclusive" };
      case "human":
        return { icon: CheckCircle2, color: "#3fb950", bg: "rgba(63, 185, 80, 0.14)", text: "Human Originated" };
      default:
        return { icon: HelpCircle, color: "var(--ide-fg-muted)", bg: "var(--ide-list-active)", text: "Unknown Origin" };
    }
  };

  const vInfo = getVerdictInfo();
  const Icon = vInfo.icon;

  return (
    <div className="animate-fade flex flex-col h-full min-h-0 -m-0 md:-m-0 border-t border-[var(--ide-border)]">
      <div
        className="shrink-0 flex items-center gap-2 px-3 py-2 border-b font-mono-ide text-[12px]"
        style={{ borderColor: "var(--ide-border)", background: "var(--ide-tab-bar)" }}
      >
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1 px-2 py-1 rounded-sm border transition-colors hover:opacity-90"
          style={{
            borderColor: "var(--ide-border)",
            background: "var(--ide-list-hover)",
            color: "var(--ide-fg-muted)",
          }}
        >
          <ChevronLeft size={14} />
          Close
        </button>
        <span style={{ color: "var(--ide-fg-dim)" }}>/</span>
        <span className="truncate" style={{ color: "var(--ide-fg)" }}>
          {report.filename}
        </span>
      </div>

      <div className="ide-editor-surface border-t-0 rounded-b-sm overflow-hidden mb-0 flex flex-col flex-1 min-h-0">
        <div className="p-6 border-b" style={{ borderColor: "var(--color-border)" }}>
          <div className="flex flex-col md:flex-row md:items-start justify-between mb-4 gap-4">
            <div>
              <p className="text-[13px] font-medium mb-1" style={{ color: "var(--color-muted)" }}>
                Analysis Result
              </p>
              <h2 className="text-[24px] font-semibold tracking-tight" style={{ color: "var(--color-text)" }}>
                {report.detectedModel}
              </h2>
              {report.detectedModel !== "No AI model detected" && (
                <p className="text-[14px] mt-0.5" style={{ color: "var(--color-muted)" }}>
                  by {report.detectedTool}
                </p>
              )}
            </div>
            
            <div 
              className="flex items-center gap-2 px-3 py-1.5 rounded-full whitespace-nowrap"
              style={{ background: vInfo.bg, color: vInfo.color }}
            >
              <Icon size={16} />
              <span className="text-[13px] font-semibold tracking-wide uppercase">{vInfo.text}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-[13px]" style={{ color: "var(--color-muted)" }}>
            <div className="flex items-center gap-1.5">
              <span className="opacity-70">Confidence:</span>
              <span className="font-medium" style={{ color: "var(--color-text)" }}>{report.confidence}%</span>
            </div>
            <div className="hidden sm:block w-px h-4" style={{ background: "var(--color-border)" }} />
            <div className="flex items-center gap-1.5">
              <span className="opacity-70">Evidence:</span>
              <span className="font-medium capitalize" style={{ color: "var(--color-text)" }}>{report.evidenceQuality}</span>
            </div>
            <div className="hidden sm:block w-px h-4" style={{ background: "var(--color-border)" }} />
            <div className="flex items-center gap-1.5">
              <span className="opacity-70">File:</span>
              <span className="font-medium truncate max-w-[150px]" title={report.filename} style={{ color: "var(--color-text)" }}>{report.filename}</span>
            </div>
            <div className="hidden sm:block w-px h-4" style={{ background: "var(--color-border)" }} />
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="opacity-70 shrink-0">SHA-256:</span>
              <span
                className="font-mono text-[12px] font-medium truncate max-w-[min(100%,14rem)]"
                title={report.contentSha256}
                style={{ color: "var(--color-text)" }}
              >
                {truncateHash(report.contentSha256)}
              </span>
            </div>
            <div className="hidden sm:block w-px h-4" style={{ background: "var(--color-border)" }} />
            <div className="flex items-center gap-1.5">
              <span className="opacity-70">Size:</span>
              <span className="font-medium" style={{ color: "var(--color-text)" }}>{report.fileSize}</span>
            </div>
          </div>

          {report.consistencyWarnings.length > 0 && (
            <div className="mt-4 space-y-2">
              {report.consistencyWarnings.map((w, i) => (
                <p
                  key={i}
                  className="text-[13px] rounded-sm px-3 py-2 border font-mono-ide"
                  style={{
                    background: w.level === "warning" ? "rgba(210, 153, 34, 0.12)" : "var(--ide-list-active)",
                    borderColor: w.level === "warning" ? "rgba(210, 153, 34, 0.35)" : "var(--ide-border)",
                    color: w.level === "warning" ? "#e3b341" : "var(--ide-fg-muted)",
                  }}
                >
                  <span className="font-semibold mr-1">{w.level === "warning" ? "Warning:" : "Note:"}</span>
                  {w.text}
                </p>
              ))}
            </div>
          )}

          {(report.evidenceSummary.familyCount > 0 || report.evidenceSummary.c2paAnchored) && (
            <p className="text-[12px] mt-3 leading-relaxed" style={{ color: "var(--color-hint)" }}>
              {report.evidenceSummary.c2paAnchored && (
                <span>C2PA anchored. </span>
              )}
              {report.evidenceSummary.familyCount > 0 && (
                <span>
                  Signal families: {report.evidenceSummary.families.join(", ")}
                  {report.evidenceSummary.strongestTagWeight > 0 && (
                    <span> · strongest tag weight {report.evidenceSummary.strongestTagWeight}</span>
                  )}
                </span>
              )}
            </p>
          )}

          {report.verdict === "inconclusive" && (
            <p className="text-[13px] mt-3 rounded-lg px-3 py-2" style={{ background: "var(--color-bg-2)", color: "var(--color-muted)" }}>
              Not enough independent evidence for a strong attribution — result is intentionally conservative. Re-export or social compression often strips metadata.
            </p>
          )}
        </div>

        {/* Detected Prompt */}
        {report.detectedPrompt && (
          <div className="p-6 border-b" style={{ borderColor: "var(--color-border)" }}>
            <h3 className="text-[13px] font-medium mb-2 flex items-center gap-2" style={{ color: "var(--color-muted)" }}>
              <MessageSquareQuote size={15} style={{ color: "var(--color-accent)" }} />
              Generation Prompt
              <span
                className="text-[11px] px-2 py-0.5 rounded-full"
                style={{
                  background: report.detectedPrompt.confidence === "high" ? "#E8F5E9" : report.detectedPrompt.confidence === "medium" ? "#FFF8E1" : "var(--color-bg-2)",
                  color: report.detectedPrompt.confidence === "high" ? "#2E7D32" : report.detectedPrompt.confidence === "medium" ? "#F57F17" : "var(--color-muted)",
                }}
              >
                {report.detectedPrompt.confidence} confidence
              </span>
            </h3>
            <blockquote
              className="text-[14px] leading-relaxed pl-4 border-l-2 italic"
              style={{
                color: "var(--color-text)",
                borderColor: "var(--color-accent)",
              }}
            >
              &ldquo;{report.detectedPrompt.text}&rdquo;
            </blockquote>
            <p className="text-[12px] mt-2" style={{ color: "var(--color-hint)" }}>
              Found in {report.detectedPrompt.source}
            </p>
          </div>
        )}

        {/* Signals */}
        <div className="p-6 bg-[var(--color-bg-2)]">
          <h3 className="text-[14px] font-medium mb-3 flex items-center gap-2" style={{ color: "var(--color-text)" }}>
            <Fingerprint size={16} style={{ color: "var(--color-accent)" }} />
            Detection Signals
          </h3>
          <div className="space-y-2">
            {report.signals.map((sig, i) => (
              <div 
                key={i} 
                className="p-3 rounded-lg border text-[13px]"
                style={{ 
                  background: "var(--color-bg)",
                  borderColor: sig.level === "high" || sig.level === "clear" ? "var(--color-accent)" : "var(--color-border)",
                  borderLeftWidth: sig.level === "high" || sig.level === "clear" ? "4px" : "1px"
                }}
              >
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <span style={{ color: "var(--color-text)" }}>{sig.text}</span>
                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    {sig.weight != null && (
                      <span
                        className="text-[11px] px-2 py-0.5 rounded-full font-medium"
                        style={{ background: "rgba(63, 185, 80, 0.15)", color: "#3fb950" }}
                      >
                        weight {sig.weight}
                      </span>
                    )}
                    {sig.signalFamily && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: "var(--color-bg-2)", color: "var(--color-hint)" }}>
                        {sig.signalFamily}
                      </span>
                    )}
                    <span className="text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap" style={{ background: "var(--color-bg-2)", color: "var(--color-muted)" }}>
                      {sig.source}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {report.signals.length === 0 && (
              <p className="text-[13px] italic" style={{ color: "var(--color-muted)" }}>No signals detected.</p>
            )}
          </div>
        </div>
      </div>

      <div className="ide-tab-strip shrink-0">
        {(["summary", "metadata", "c2pa", "timeline"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            className="ide-tab"
            data-active={activeTab === tab ? "true" : "false"}
            onClick={() => setActiveTab(tab)}
          >
            {tab === "timeline" ? "Timeline" : tab}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 px-4 py-3 font-mono-ide text-[12px]">
        {activeTab === "summary" && (
          <div className="space-y-6 animate-fade">
            {report.alternatives && report.alternatives.length > 0 ? (
              <div>
                <h3 className="text-[13px] font-medium mb-3 uppercase tracking-wider" style={{ color: "var(--color-hint)" }}>Alternative Candidates</h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {report.alternatives.map((alt, i) => (
                    <div key={i} className="p-3 rounded-xl border" style={{ borderColor: "var(--color-border)", background: "var(--color-bg-2)" }}>
                      <p className="text-[14px] font-medium" style={{ color: "var(--color-text)" }}>{alt.name}</p>
                      <div className="flex items-center justify-between mt-1 text-[12px]" style={{ color: "var(--color-muted)" }}>
                        <span>{alt.tool}</span>
                        <span>{alt.probability}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-[13px]" style={{ color: "var(--color-muted)" }}>No alternative options evaluated with positive probability.</p>
            )}
          </div>
        )}

        {activeTab === "metadata" && (
          <div className="animate-fade space-y-6">
            {technicalRows(report.metadata.technical).length > 0 && (
              <div>
                <h3 className="text-[13px] font-medium mb-3 uppercase tracking-wider" style={{ color: "var(--color-hint)" }}>Technical / encoding</h3>
                <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--color-border)" }}>
                  <table className="w-full text-left text-[13px] border-collapse">
                    <tbody className="divide-y" style={{ borderColor: "var(--color-border)" }}>
                      {technicalRows(report.metadata.technical).map(([label, val], i) => (
                        <tr key={label} style={{ background: i % 2 === 0 ? "var(--color-bg)" : "var(--color-bg-2)" }}>
                          <td className="p-3 font-medium w-1/3 border-r" style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}>{label}</td>
                          <td className="p-3 break-all" style={{ color: "var(--color-text)" }}>{val}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {Object.keys(report.metadata).filter((k) => {
              if (k === "raw" || k === "technical") return false;
              const v = report.metadata[k as keyof typeof report.metadata];
              return v != null && v !== "";
            }).length > 0 ? (
             <div>
               <h3 className="text-[13px] font-medium mb-3 uppercase tracking-wider" style={{ color: "var(--color-hint)" }}>Summary fields</h3>
               <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--color-border)" }}>
               <table className="w-full text-left text-[13px] border-collapse">
                 <tbody className="divide-y" style={{ borderColor: "var(--color-border)" }}>
                   {Object.entries(report.metadata)
                     .filter(([k, v]) => k !== "raw" && k !== "technical" && v !== undefined && v !== null && v !== "")
                     .map(([k, v], i) => (
                     <tr key={k} style={{ background: i % 2 === 0 ? "var(--color-bg)" : "var(--color-bg-2)" }}>
                       <td className="p-3 font-medium w-1/3 border-r" style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}>{k}</td>
                       <td className="p-3 break-all" style={{ color: "var(--color-text)" }}>{String(v)}</td>
                     </tr>
                   ))}
                 </tbody>
               </table>
             </div>
             </div>
            ) : (
             technicalRows(report.metadata.technical).length === 0 ? (
               <p className="text-[13px]" style={{ color: "var(--color-muted)" }}>No visible high-level metadata tags.</p>
             ) : null
            )}
          </div>
        )}

        {activeTab === "c2pa" && (
          <div className="animate-fade">
            {report.c2pa.present ? (
              <div className="p-6 rounded-xl border flex flex-col gap-5" style={{ borderColor: "var(--color-border)", background: "var(--color-bg)" }}>
                <div className="flex items-center gap-3">
                  <ShieldAlert size={28} style={{ color: "var(--color-accent)" }} />
                  <div>
                    <h3 className="font-medium text-[15px]" style={{ color: "var(--color-text)" }}>Content Credential Found</h3>
                    <p className="text-[13px]" style={{ color: "var(--color-muted)" }}>This file contains a cryptographically signed manifest.</p>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg" style={{ background: "var(--color-bg-2)" }}>
                    <p className="text-[12px] uppercase font-semibold mb-1" style={{ color: "var(--color-hint)" }}>Issuer</p>
                    <p className="text-[14px] font-medium" style={{ color: "var(--color-text)" }}>{report.c2pa.issuer || "Unknown"}</p>
                  </div>
                  <div className="p-4 rounded-lg" style={{ background: "var(--color-bg-2)" }}>
                    <p className="text-[12px] uppercase font-semibold mb-1" style={{ color: "var(--color-hint)" }}>Claim Generator</p>
                    <p className="text-[14px] font-medium" style={{ color: "var(--color-text)" }}>{report.c2pa.claimGenerator || "Unknown"}</p>
                  </div>
                </div>

                {report.c2pa.validationStatus && report.c2pa.validationStatus.length > 0 && (
                  <div>
                    <p className="text-[12px] uppercase font-semibold mb-2" style={{ color: "var(--color-hint)" }}>Validation status</p>
                    <ul className="space-y-2 text-[13px]">
                      {report.c2pa.validationStatus.map((v, i) => (
                        <li key={i} className="rounded-lg p-3 border" style={{ borderColor: "var(--color-border)", background: "var(--color-bg-2)" }}>
                          <span className="font-mono text-[12px]" style={{ color: "var(--color-text)" }}>{v.code}</span>
                          {v.explanation && (
                            <p className="mt-1" style={{ color: "var(--color-muted)" }}>{v.explanation}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {report.c2pa.actions && report.c2pa.actions.length > 0 && (
                  <div>
                    <p className="text-[12px] uppercase font-semibold mb-2" style={{ color: "var(--color-hint)" }}>Claimed actions</p>
                    <div className="flex flex-wrap gap-2">
                      {report.c2pa.actions.map((a, i) => (
                        <span key={i} className="text-[12px] px-2 py-1 rounded-md border" style={{ borderColor: "var(--color-border)", color: "var(--color-text)" }}>{a}</span>
                      ))}
                    </div>
                  </div>
                )}

                {report.c2pa.assertionDetails && report.c2pa.assertionDetails.length > 0 && (
                  <div>
                    <p className="text-[12px] uppercase font-semibold mb-2" style={{ color: "var(--color-hint)" }}>Assertions</p>
                    <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--color-border)" }}>
                      <table className="w-full text-left text-[12px] border-collapse">
                        <thead>
                          <tr style={{ background: "var(--color-bg-2)" }}>
                            <th className="p-2 border-b font-medium" style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}>Label</th>
                            <th className="p-2 border-b font-medium" style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}>Kind</th>
                            <th className="p-2 border-b font-medium" style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}>Summary</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y" style={{ borderColor: "var(--color-border)" }}>
                          {report.c2pa.assertionDetails.map((row, i) => (
                            <tr key={i} style={{ background: i % 2 === 0 ? "var(--color-bg)" : "var(--color-bg-2)" }}>
                              <td className="p-2 align-top font-mono break-all" style={{ color: "var(--color-text)" }}>{row.label}</td>
                              <td className="p-2 align-top" style={{ color: "var(--color-muted)" }}>{row.kind ?? "—"}</td>
                              <td className="p-2 align-top break-all whitespace-pre-wrap" style={{ color: "var(--color-text)" }}>{row.summary ?? "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-10 text-center rounded-xl border" style={{ borderColor: "var(--color-border)", background: "var(--color-bg-2)" }}>
                <ShieldAlert size={36} className="mx-auto mb-4 opacity-30" style={{ color: "var(--color-muted)" }} />
                <p className="text-[15px] font-medium" style={{ color: "var(--color-text)" }}>No Content Credentials</p>
                <p className="text-[13px] mt-2 max-w-sm mx-auto" style={{ color: "var(--color-muted)" }}>This video does not contain a C2PA manifest. Provenance analysis relies entirely on implicit metadata signals.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "timeline" && (
          <div className="animate-fade space-y-6">
            <p className="text-[13px] leading-relaxed rounded-lg p-4" style={{ background: "var(--color-bg-2)", color: "var(--color-muted)" }}>
              <strong style={{ color: "var(--color-text)" }}>How to read this.</strong> Filesystem times are for{" "}
              <strong>this copy</strong> on the server right after upload or URL fetch. Embedded dates come from the file&apos;s metadata and may
              differ from when the video was edited; they are not a full edit history.
            </p>

            <div>
              <h3 className="text-[13px] font-medium mb-3 flex items-center gap-2" style={{ color: "var(--color-text)" }}>
                <Clock size={16} style={{ color: "var(--color-accent)" }} />
                This copy (filesystem)
              </h3>
              <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--color-border)" }}>
                <table className="w-full text-left text-[13px] border-collapse">
                  <tbody className="divide-y" style={{ borderColor: "var(--color-border)" }}>
                    <tr style={{ background: "var(--color-bg)" }}>
                      <td className="p-3 font-medium w-2/5 border-r" style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}>Modified (mtime)</td>
                      <td className="p-3 font-mono" style={{ color: "var(--color-text)" }}>{formatWhen(report.filesystemObserved.modifiedAt)}</td>
                    </tr>
                    <tr style={{ background: "var(--color-bg-2)" }}>
                      <td className="p-3 font-medium border-r" style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}>Accessed (atime)</td>
                      <td className="p-3 font-mono" style={{ color: "var(--color-text)" }}>{formatWhen(report.filesystemObserved.accessedAt)}</td>
                    </tr>
                    {report.filesystemObserved.birthtime && (
                      <tr style={{ background: "var(--color-bg)" }}>
                        <td className="p-3 font-medium border-r" style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}>Birth / created (OS)</td>
                        <td className="p-3 font-mono" style={{ color: "var(--color-text)" }}>{formatWhen(report.filesystemObserved.birthtime)}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 className="text-[13px] font-medium mb-3" style={{ color: "var(--color-text)" }}>
                Embedded dates (metadata + C2PA)
              </h3>
              {report.metadataDates.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--color-border)" }}>
                  <table className="w-full text-left text-[13px] border-collapse">
                    <thead>
                      <tr style={{ background: "var(--color-bg-2)" }}>
                        <th className="p-3 font-medium text-left border-b" style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}>Label</th>
                        <th className="p-3 font-medium text-left border-b" style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}>Tag</th>
                        <th className="p-3 font-medium text-left border-b" style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}>Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: "var(--color-border)" }}>
                      {report.metadataDates.map((row, i) => (
                        <tr key={`${row.exiftoolKey}-${i}`} style={{ background: i % 2 === 0 ? "var(--color-bg)" : "var(--color-bg-2)" }}>
                          <td className="p-3 align-top" style={{ color: "var(--color-text)" }}>{row.label}</td>
                          <td className="p-3 align-top font-mono text-[12px]" style={{ color: "var(--color-muted)" }}>{row.exiftoolKey}</td>
                          <td className="p-3 break-all" style={{ color: "var(--color-text)" }}>{row.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-[13px]" style={{ color: "var(--color-muted)" }}>No date/time tags or C2PA signature time found in this file.</p>
              )}
            </div>
          </div>
        )}
      </div>

      <p
        className="shrink-0 py-2 px-4 text-[10px] border-t font-mono-ide"
        style={{ borderColor: "var(--ide-border)", color: "var(--ide-fg-dim)", background: "var(--ide-panel)" }}
      >
        // signature-rules v{report.signatureVersion} · no files persisted
      </p>
    </div>
  );
}
