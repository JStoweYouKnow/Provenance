"use client";

import { useState } from "react";
import type { ProvenanceReport } from "@/app/lib/types";
import { CheckCircle2, AlertTriangle, HelpCircle, ShieldAlert, ChevronLeft, Fingerprint, Database, Tags, RefreshCw } from "lucide-react";

export function ProvenanceReportView({ report, onReset }: { report: ProvenanceReport; onReset: () => void }) {
  const [activeTab, setActiveTab] = useState<"summary" | "metadata" | "c2pa">("summary");

  const getVerdictInfo = () => {
    switch (report.verdict) {
      case "ai-confirmed":
        return { icon: AlertTriangle, color: "#E53935", bg: "#FFEBEE", text: "AI Generated (Confirmed)" };
      case "ai-probable":
        return { icon: AlertTriangle, color: "#FB8C00", bg: "#FFF3E0", text: "Likely AI Generated" };
      case "ai-possible":
        return { icon: HelpCircle, color: "#FDD835", bg: "#FFFDE7", text: "Possibly AI Generated" };
      case "human":
        return { icon: CheckCircle2, color: "#43A047", bg: "#E8F5E9", text: "Human Originated" };
      default:
        return { icon: HelpCircle, color: "var(--color-muted)", bg: "var(--color-bg-2)", text: "Unknown Origin" };
    }
  };

  const vInfo = getVerdictInfo();
  const Icon = vInfo.icon;

  return (
    <div className="animate-fade">
      <button 
        onClick={onReset}
        className="mb-6 flex items-center gap-1.5 text-[13px] font-medium transition-colors hover:opacity-80"
        style={{ color: "var(--color-muted)" }}
      >
        <ChevronLeft size={16} />
        Analyze another video
      </button>

      {/* Main Card */}
      <div 
        className="rounded-2xl border overflow-hidden mb-6"
        style={{ borderColor: "var(--color-border)", background: "var(--color-bg)" }}
      >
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
              <span className="opacity-70">File:</span>
              <span className="font-medium truncate max-w-[150px]" title={report.filename} style={{ color: "var(--color-text)" }}>{report.filename}</span>
            </div>
            <div className="hidden sm:block w-px h-4" style={{ background: "var(--color-border)" }} />
            <div className="flex items-center gap-1.5">
              <span className="opacity-70">Size:</span>
              <span className="font-medium" style={{ color: "var(--color-text)" }}>{report.fileSize}</span>
            </div>
          </div>
        </div>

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
                <div className="flex items-start justify-between gap-4">
                  <span style={{ color: "var(--color-text)" }}>{sig.text}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap" style={{ background: "var(--color-bg-2)", color: "var(--color-muted)" }}>
                    {sig.source}
                  </span>
                </div>
              </div>
            ))}
            {report.signals.length === 0 && (
              <p className="text-[13px] italic" style={{ color: "var(--color-muted)" }}>No signals detected.</p>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-4 border-b hide-scrollbar overflow-x-auto" style={{ borderColor: 'var(--color-border)' }}>
        {(["summary", "metadata", "c2pa"] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-1 py-2 text-[14px] font-medium capitalize border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab 
                ? "border-[var(--color-accent)] text-[var(--color-text)]" 
                : "border-transparent text-[var(--color-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-border)]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="py-2">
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
          <div className="animate-fade">
            {Object.keys(report.metadata).filter(k => k !== "raw" && report.metadata[k as keyof typeof report.metadata] != null && report.metadata[k as keyof typeof report.metadata] !== "").length > 0 ? (
             <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--color-border)" }}>
               <table className="w-full text-left text-[13px] border-collapse">
                 <tbody className="divide-y" style={{ borderColor: "var(--color-border)" }}>
                   {Object.entries(report.metadata)
                     .filter(([k, v]) => k !== "raw" && v !== undefined && v !== null && v !== "")
                     .map(([k, v], i) => (
                     <tr key={k} style={{ background: i % 2 === 0 ? "var(--color-bg)" : "var(--color-bg-2)" }}>
                       <td className="p-3 font-medium w-1/3 border-r" style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}>{k}</td>
                       <td className="p-3 break-all" style={{ color: "var(--color-text)" }}>{String(v)}</td>
                     </tr>
                   ))}
                 </tbody>
               </table>
             </div>
            ) : (
             <p className="text-[13px]" style={{ color: "var(--color-muted)" }}>No visible high-level metadata tags.</p>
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
      </div>
    </div>
  );
}
