"use client";

import { useState, useCallback } from "react";
import { UploadZone } from "@/app/components/UploadZone";
import { ScanningView } from "@/app/components/ScanningView";
import { ProvenanceReportView } from "@/app/components/ProvenanceReportView";
import { IdeShell } from "@/app/components/IdeShell";
import { ExplorerSidebar } from "@/app/components/ExplorerSidebar";
import { SearchSidebar } from "@/app/components/SearchSidebar";
import { PanelSidebar } from "@/app/components/PanelSidebar";
import { SettingsSidebar } from "@/app/components/SettingsSidebar";
import type { ReportTab } from "@/app/components/ProvenanceReportView";
import type { ProvenanceReport } from "@/app/lib/types";
import type { IdeActivity } from "@/app/lib/ide-activity";
import { SIGNATURE_DATABASE_VERSION } from "@/app/lib/model-signatures";

type AppState = "idle" | "scanning" | "done" | "error";

const SCAN_DURATION_MS = 2200;

export default function Home() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [filename, setFilename] = useState("");
  const [report, setReport] = useState<ProvenanceReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [activity, setActivity] = useState<IdeActivity>("explorer");
  const [reportTab, setReportTab] = useState<ReportTab>("summary");

  const runAnalysis = useCallback(async (formData: FormData | { url: string }, name: string) => {
    setFilename(name);
    setError(null);
    setAppState("scanning");

    const startTime = Date.now();

    try {
      let res: Response;

      if (formData instanceof FormData) {
        res = await fetch("/api/analyze", {
          method: "POST",
          body: formData,
        });
      } else {
        res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      }

      const data = await res.json();

      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, SCAN_DURATION_MS - elapsed);
      await new Promise((r) => setTimeout(r, remaining));

      if (!res.ok || !data.success) {
        throw new Error(data.error ?? `Server error: ${res.status}`);
      }

      setReport(data.report);
      setReportTab("summary");
      setAppState("done");
    } catch (err) {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, SCAN_DURATION_MS - elapsed);
      await new Promise((r) => setTimeout(r, remaining));

      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
      setAppState("error");
    }
  }, []);

  const handleFile = useCallback(
    (file: File) => {
      const fd = new FormData();
      fd.append("file", file);
      runAnalysis(fd, file.name);
    },
    [runAnalysis]
  );

  const handleUrl = useCallback(() => {
    if (!urlInput.trim()) return;
    const name = urlInput.split("/").pop() ?? "remote-video.mp4";
    runAnalysis({ url: urlInput.trim() }, name);
  }, [urlInput, runAnalysis]);

  const handleReset = useCallback(() => {
    setAppState("idle");
    setReport(null);
    setError(null);
    setFilename("");
    setUrlInput("");
    setReportTab("summary");
    setActivity("explorer");
  }, []);

  const statusLeft =
    appState === "scanning"
      ? "Analyzing provenance…"
      : appState === "done" && filename
        ? `UTF-8  ${filename}`
        : appState === "error"
          ? "Analysis failed"
          : "Ready";

  const statusRight =
    appState === "done" && report
      ? `SHA-256 ${report.contentSha256.slice(0, 8)}…`
      : `Rules ${SIGNATURE_DATABASE_VERSION}  |  provenance-engine`;

  const sidebar =
    activity === "explorer" ? (
      <ExplorerSidebar
        appState={appState}
        filename={filename}
        rulesVersion={SIGNATURE_DATABASE_VERSION}
      />
    ) : activity === "search" ? (
      <SearchSidebar report={report} />
    ) : activity === "panel" ? (
      <PanelSidebar
        hasReport={appState === "done" && report !== null}
        activeTab={reportTab}
        onSelectTab={setReportTab}
      />
    ) : (
      <SettingsSidebar rulesVersion={SIGNATURE_DATABASE_VERSION} />
    );

  return (
    <IdeShell
      activity={activity}
      onActivityChange={setActivity}
      sidebar={sidebar}
      statusLeft={statusLeft}
      statusRight={statusRight}
    >
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <div
          className={`flex-1 overflow-y-auto overflow-x-hidden min-h-0 ${
            appState === "done" ? "p-0 flex flex-col" : "p-4 md:p-5"
          }`}
        >
          {appState === "idle" && (
            <div className="animate-fade max-w-2xl">
              <div className="mb-6 border-b pb-4" style={{ borderColor: "var(--ide-border)" }}>
                <h1
                  className="text-lg font-semibold tracking-tight mb-1 font-mono-ide"
                  style={{ color: "var(--ide-fg)" }}
                >
                  Welcome — Provenance
                </h1>
                <p className="text-[13px] leading-relaxed" style={{ color: "var(--ide-fg-muted)" }}>
                  Open a video from disk or analyze a remote URL. Metadata, encoder fingerprints, and C2PA
                  credentials are read locally; files are not stored.
                </p>
              </div>

              <UploadZone onFile={handleFile} />

              <div
                className="flex items-center gap-3 my-5 text-[12px] font-mono-ide"
                style={{ color: "var(--ide-fg-dim)" }}
              >
                <div className="flex-1 h-px" style={{ background: "var(--ide-border)" }} />
                or fetch by URL
                <div className="flex-1 h-px" style={{ background: "var(--ide-border)" }} />
              </div>

              <div className="flex gap-2 mb-6">
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleUrl()}
                  placeholder="https://example.com/video.mp4"
                  className="flex-1 min-w-0 px-3 py-2 text-[12px] font-mono-ide outline-none rounded-sm border"
                  style={{
                    borderColor: "var(--ide-border)",
                    background: "var(--ide-panel)",
                    color: "var(--ide-fg)",
                  }}
                />
                <button
                  onClick={handleUrl}
                  disabled={!urlInput.trim()}
                  className="px-4 py-2 text-[12px] font-mono-ide rounded-sm border transition-opacity disabled:opacity-40"
                  style={{
                    background: "var(--ide-activity-active)",
                    borderColor: "var(--ide-border)",
                    color: "var(--ide-fg)",
                    cursor: "pointer",
                  }}
                >
                  Analyze
                </button>
              </div>

              <div
                className="ide-editor-surface rounded-sm p-4 text-[12px] leading-relaxed font-mono-ide"
                style={{ color: "var(--ide-fg-muted)" }}
              >
                <p className="font-semibold mb-2" style={{ color: "var(--ide-fg)" }}>
                  // What we inspect
                </p>
                <ul className="space-y-1.5 list-none pl-0">
                  {[
                    "XMP, EXIF, IPTC tags from generation tools",
                    "C2PA content credentials (when embedded)",
                    "Container / encoder strings (QuickTime, MKV, …)",
                    "Camera EXIF + GPS vs synthetic markers",
                  ].map((item) => (
                    <li key={item} className="flex gap-2">
                      <span style={{ color: "var(--color-accent)" }}>·</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {appState === "scanning" && <ScanningView filename={filename} />}

          {appState === "done" && report && (
            <div className="flex flex-col flex-1 min-h-0">
              <ProvenanceReportView
                report={report}
                onReset={handleReset}
                activeTab={reportTab}
                onTabChange={setReportTab}
              />
            </div>
          )}

          {appState === "error" && (
            <div className="animate-fade max-w-lg ide-editor-surface rounded-sm p-6 border">
              <p className="text-[13px] font-medium mb-2 font-mono-ide" style={{ color: "#f85149" }}>
                Error
              </p>
              <p className="text-[12px] mb-5 font-mono-ide" style={{ color: "var(--ide-fg-muted)" }}>
                {error}
              </p>
              <button
                onClick={handleReset}
                className="px-4 py-2 text-[12px] font-mono-ide rounded-sm border transition-opacity"
                style={{
                  background: "var(--ide-list-active)",
                  borderColor: "var(--ide-border)",
                  color: "var(--ide-fg)",
                  cursor: "pointer",
                }}
              >
                Close and retry
              </button>
            </div>
          )}
        </div>
      </div>
    </IdeShell>
  );
}
