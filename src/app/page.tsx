"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { UploadZone } from "@/app/components/UploadZone";
import { ScanningView } from "@/app/components/ScanningView";
import { ProvenanceReportView } from "@/app/components/ProvenanceReportView";
import { QueueView } from "@/app/components/QueueView";
import type { QueueItem } from "@/app/components/QueueView";
import { IdeShell } from "@/app/components/IdeShell";
import { ExplorerSidebar } from "@/app/components/ExplorerSidebar";
import { SearchSidebar } from "@/app/components/SearchSidebar";
import { PanelSidebar } from "@/app/components/PanelSidebar";
import { SettingsSidebar } from "@/app/components/SettingsSidebar";
import { AuthToolbar } from "@/app/components/AuthToolbar";
import { AuthRequiredBanner, ProvenanceDisclaimer } from "@/app/components/ProvenanceDisclaimer";
import type { ReportTab } from "@/app/components/ProvenanceReportView";
import type { ProvenanceReport } from "@/app/lib/types";
import type { IdeActivity } from "@/app/lib/ide-activity";
import { getStoredApiKey, getAnalyzeFetchHeaders, getStoredProjectName, setStoredProjectName } from "@/app/lib/client-auth";
import { SIGNATURE_DATABASE_VERSION } from "@/app/lib/model-signatures";
import { saveToHistory } from "@/app/lib/session-history";
import { randomUUID } from "@/app/lib/uuid-compat";

type AppState = "idle" | "scanning" | "done" | "error" | "queue";

const SCAN_DURATION_MS = 2200;

export default function Home() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [filename, setFilename] = useState("");
  const [report, setReport] = useState<ProvenanceReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [activity, setActivity] = useState<IdeActivity>("explorer");
  const [reportTab, setReportTab] = useState<ReportTab>("summary");
  const [requireCredential, setRequireCredential] = useState(false);
  const [urlAnalysisEnabled, setUrlAnalysisEnabled] = useState(true);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [apiKeyConfigured, setApiKeyConfigured] = useState(false);
  const [sessionAuthAvailable, setSessionAuthAvailable] = useState(false);
  const [authSession, setAuthSession] = useState<{ user?: { email?: string | null } } | null | undefined>(undefined);

  // Production / project name
  const [projectName, setProjectNameState] = useState("");
  useEffect(() => {
    setProjectNameState(getStoredProjectName());
  }, []);
  const handleProjectNameChange = (name: string) => {
    setProjectNameState(name);
    setStoredProjectName(name);
  };

  // Batch queue state
  const [queue, setQueue] = useState<QueueItem[]>([]);
  // true when the user came from queue → clicking Close in ProvenanceReportView returns to queue
  const [viewingFromQueue, setViewingFromQueue] = useState(false);
  // Prevents React strict-mode double-runs from processing queue twice
  const queueRunning = useRef(false);

  useEffect(() => {
    setHasApiKey(Boolean(getStoredApiKey()));
  }, []);

  useEffect(() => {
    fetch("/api/analyze")
      .then((r) => r.json())
      .then(
        (data: {
          capabilities?: {
            requireCredential?: boolean;
            requireAuth?: boolean;
            urlAnalysis?: boolean;
            apiKeyConfigured?: boolean;
            sessionAuthAvailable?: boolean;
          };
        }) => {
          const caps = data?.capabilities;
          setRequireCredential(Boolean(caps?.requireCredential ?? caps?.requireAuth));
          setUrlAnalysisEnabled(caps?.urlAnalysis !== false);
          setApiKeyConfigured(Boolean(caps?.apiKeyConfigured));
          setSessionAuthAvailable(Boolean(caps?.sessionAuthAvailable));
        }
      )
      .catch(() => {
        setRequireCredential(false);
        setUrlAnalysisEnabled(true);
        setApiKeyConfigured(false);
        setSessionAuthAvailable(false);
      });
  }, []);

  useEffect(() => {
    if (!sessionAuthAvailable) {
      setAuthSession(null);
      return;
    }
    const load = () => {
      fetch("/api/auth/session")
        .then((r) => r.json())
        .then((d: { user?: { email?: string | null } } | null) => setAuthSession(d))
        .catch(() => setAuthSession(null));
    };
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [sessionAuthAvailable]);

  const hasSession = Boolean(authSession?.user);
  const sessionStillLoading = sessionAuthAvailable && authSession === undefined;
  const canRunAnalysis =
    (!requireCredential || hasApiKey || hasSession) &&
    !(sessionStillLoading && !hasApiKey);

  // ── Single-file analysis (existing behaviour) ──────────────────────────────
  const runAnalysis = useCallback(async (formData: FormData | { url: string }, name: string) => {
    setFilename(name);
    setError(null);
    setViewingFromQueue(false);
    setAppState("scanning");

    const startTime = Date.now();

    try {
      let res: Response;

      if (formData instanceof FormData) {
        res = await fetch("/api/analyze", {
          method: "POST",
          body: formData,
          headers: getAnalyzeFetchHeaders(false),
        });
      } else {
        res = await fetch("/api/analyze", {
          method: "POST",
          headers: getAnalyzeFetchHeaders(true),
          body: JSON.stringify(formData),
        });
      }

      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        report?: ProvenanceReport;
      };
      const supportRef = res.headers.get("x-request-id");

      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, SCAN_DURATION_MS - elapsed);
      await new Promise((r) => setTimeout(r, remaining));

      if (!res.ok || !data.success) {
        const base = data.error ?? `Server error: ${res.status}`;
        const msg =
          supportRef && !base.includes(supportRef) ? `${base} · Ref: ${supportRef}` : base;
        throw new Error(msg);
      }

      if (!data.report) throw new Error("Invalid response: missing report.");

      saveToHistory(data.report);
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

  // ── Batch queue processing ─────────────────────────────────────────────────
  const runQueue = useCallback(async (files: File[]) => {
    if (queueRunning.current) return;
    queueRunning.current = true;

    const items: QueueItem[] = files.map((f) => ({
      id: randomUUID(),
      name: f.name,
      status: "pending",
    }));

    setQueue(items);
    setViewingFromQueue(false);
    setAppState("queue");

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const itemId = items[i].id;

      setQueue((prev) =>
        prev.map((item) => (item.id === itemId ? { ...item, status: "scanning" } : item))
      );

      try {
        const fd = new FormData();
        fd.append("file", file);

        const res = await fetch("/api/analyze", {
          method: "POST",
          body: fd,
          headers: getAnalyzeFetchHeaders(false),
        });

        const data = (await res.json()) as {
          success?: boolean;
          error?: string;
          report?: ProvenanceReport;
        };

        if (!res.ok || !data.success || !data.report) {
          throw new Error(data.error ?? `Server error: ${res.status}`);
        }

        saveToHistory(data.report);

        setQueue((prev) =>
          prev.map((item) =>
            item.id === itemId ? { ...item, status: "done", report: data.report } : item
          )
        );
      } catch (err) {
        setQueue((prev) =>
          prev.map((item) =>
            item.id === itemId
              ? {
                  ...item,
                  status: "error",
                  error: err instanceof Error ? err.message : "Analysis failed",
                }
              : item
          )
        );
      }
    }

    queueRunning.current = false;
  }, []);

  // ── File / URL handlers ────────────────────────────────────────────────────
  const handleFiles = useCallback(
    (files: File[]) => {
      if (files.length === 1) {
        const fd = new FormData();
        fd.append("file", files[0]);
        runAnalysis(fd, files[0].name);
      } else {
        runQueue(files);
      }
    },
    [runAnalysis, runQueue]
  );

  const handleFile = useCallback(
    (file: File) => handleFiles([file]),
    [handleFiles]
  );

  const handleUrl = useCallback(() => {
    if (!urlInput.trim() || !urlAnalysisEnabled) return;
    const name = urlInput.split("/").pop() ?? "remote-video.mp4";
    runAnalysis({ url: urlInput.trim() }, name);
  }, [urlInput, urlAnalysisEnabled, runAnalysis]);

  const handleReset = useCallback(() => {
    queueRunning.current = false;
    setAppState("idle");
    setReport(null);
    setQueue([]);
    setError(null);
    setFilename("");
    setUrlInput("");
    setReportTab("summary");
    setActivity("explorer");
    setViewingFromQueue(false);
  }, []);

  // Called from QueueView when user clicks "View" on a completed item
  const handleViewQueueItem = useCallback((item: QueueItem) => {
    if (!item.report) return;
    setReport(item.report);
    setFilename(item.name);
    setReportTab("summary");
    setViewingFromQueue(true);
    setAppState("done");
  }, []);

  // Returns from report view back to queue
  const handleBackToQueue = useCallback(() => {
    setAppState("queue");
    setReport(null);
    setViewingFromQueue(false);
  }, []);

  // ── Status bar strings ─────────────────────────────────────────────────────
  const statusLeft =
    appState === "scanning"
      ? "Analyzing provenance…"
      : appState === "queue"
        ? `Batch queue · ${queue.filter((i) => i.status === "done").length}/${queue.length} done`
        : appState === "done" && filename
          ? `UTF-8  ${filename}`
          : appState === "error"
            ? "Analysis failed"
            : "Ready";

  const statusRight =
    appState === "done" && report
      ? `SHA-256 ${report.contentSha256.slice(0, 8)}…`
      : `Rules ${SIGNATURE_DATABASE_VERSION}  |  provenance-engine`;

  // ── Sidebar ────────────────────────────────────────────────────────────────
  const explorerAppState: "idle" | "scanning" | "done" | "error" =
    appState === "queue" ? "idle" : appState === "done" || appState === "error" ? appState : appState as "idle" | "scanning";

  const sidebar =
    activity === "explorer" ? (
      <ExplorerSidebar
        appState={explorerAppState}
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
      <SettingsSidebar
        rulesVersion={SIGNATURE_DATABASE_VERSION}
        apiKeyConfigured={apiKeyConfigured}
        sessionAuthAvailable={sessionAuthAvailable}
        urlAnalysisEnabled={urlAnalysisEnabled}
        onApiKeySaved={() => setHasApiKey(Boolean(getStoredApiKey()))}
      />
    );

  return (
    <IdeShell
      activity={activity}
      onActivityChange={setActivity}
      sidebar={sidebar}
      titleBarRight={
        <AuthToolbar sessionAuthAvailable={sessionAuthAvailable} session={authSession} />
      }
      statusLeft={statusLeft}
      statusRight={statusRight}
    >
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <div
          className={`flex-1 overflow-y-auto overflow-x-hidden min-h-0 ${
            appState === "done" || appState === "queue" ? "p-0 flex flex-col" : "p-4 md:p-5"
          }`}
        >
          {/* ── Idle: upload zone ── */}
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
                  Analyze video or image files for AI-generated content — individually or in batch.
                  Metadata, encoder fingerprints, and C2PA credentials are inspected in a temporary
                  workspace; files are not persisted.
                </p>
              </div>

              {requireCredential && !canRunAnalysis && (
                <AuthRequiredBanner onOpenSettings={() => setActivity("settings")} />
              )}

              {/* Production label */}
              <div className="mb-4">
                <label
                  htmlFor="project-name"
                  className="block text-[11px] font-mono-ide mb-1.5 uppercase tracking-wider"
                  style={{ color: "var(--ide-fg-dim)" }}
                >
                  Production / Project
                </label>
                <input
                  id="project-name"
                  type="text"
                  value={projectName}
                  onChange={(e) => handleProjectNameChange(e.target.value)}
                  placeholder="e.g. Untitled Feature — S1E03 VFX Review"
                  maxLength={120}
                  className="w-full px-3 py-2 text-[12px] font-mono-ide outline-none rounded-sm border"
                  style={{
                    borderColor: "var(--ide-border)",
                    background: "var(--ide-panel)",
                    color: "var(--ide-fg)",
                  }}
                />
                <p className="text-[10px] mt-1 font-mono-ide" style={{ color: "var(--ide-fg-dim)" }}>
                  Tags all analyses in this session. Included in exported certificates.
                </p>
              </div>

              <UploadZone onFile={handleFile} onFiles={handleFiles} disabled={!canRunAnalysis} />

              {urlAnalysisEnabled ? (
                <>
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
                      placeholder="https://example.com/media-file.mp4"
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
                </>
              ) : (
                <p className="my-4 text-[12px] font-mono-ide" style={{ color: "var(--ide-fg-dim)" }}>
                  Remote URL fetch is disabled on this deployment. Use file upload, or enable{" "}
                  <code className="font-mono">ALLOW_URL_ANALYSIS</code> in server configuration.
                </p>
              )}

              <div className="mb-6">
                <ProvenanceDisclaimer />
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
                    "Container / encoder strings (QuickTime, MKV, MXF, …)",
                    "Camera EXIF + GPS vs synthetic markers",
                    `AI model fingerprint database — ${SIGNATURE_DATABASE_VERSION} (22+ models)`,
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

          {/* ── Scanning: single file ── */}
          {appState === "scanning" && <ScanningView filename={filename} />}

          {/* ── Done: single report ── */}
          {appState === "done" && report && (
            <div className="flex flex-col flex-1 min-h-0">
              <ProvenanceReportView
                report={report}
                onReset={handleReset}
                onBack={viewingFromQueue ? handleBackToQueue : undefined}
                backLabel={viewingFromQueue ? "Back to Queue" : undefined}
                activeTab={reportTab}
                onTabChange={setReportTab}
              />
            </div>
          )}

          {/* ── Batch queue ── */}
          {appState === "queue" && (
            <div className="flex flex-col flex-1 min-h-0">
              <QueueView
                items={queue}
                onViewReport={handleViewQueueItem}
                onReset={handleReset}
                projectName={projectName || undefined}
              />
            </div>
          )}

          {/* ── Error ── */}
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
