"use client";

import { useState, useCallback } from "react";
import { UploadZone } from "@/app/components/UploadZone";
import { ScanningView } from "@/app/components/ScanningView";
import { ProvenanceReportView } from "@/app/components/ProvenanceReportView";
import type { ProvenanceReport } from "@/app/lib/types";

type AppState = "idle" | "scanning" | "done" | "error";

const SCAN_DURATION_MS = 2200; // minimum animation time before showing results

export default function Home() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [filename, setFilename] = useState("");
  const [report, setReport] = useState<ProvenanceReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState("");

  const runAnalysis = useCallback(async (formData: FormData | { url: string }, name: string) => {
    console.error("DEBUG: runAnalysis called for", name);
    setFilename(name);
    setError(null);
    setAppState("scanning");
    console.error("DEBUG: appState set to scanning");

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

      // Ensure minimum scan animation time
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, SCAN_DURATION_MS - elapsed);
      await new Promise((r) => setTimeout(r, remaining));

      if (!res.ok || !data.success) {
        throw new Error(data.error ?? `Server error: ${res.status}`);
      }

      setReport(data.report);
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
      console.error("DEBUG: handleFile called with", file.name);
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
  }, []);

  return (
    <main className="min-h-screen" style={{ background: "var(--color-bg)" }}>
      <div className="max-w-2xl mx-auto px-4 py-12">

        {/* ── Header ── */}
        <div className="mb-10">
          <div
            className="inline-flex items-center gap-2 px-2.5 py-1 rounded text-[11px] font-semibold uppercase tracking-wider mb-4"
            style={{
              background: "#E1F5EE",
              color: "#085041",
            }}
          >
            <span
              className="inline-block w-1.5 h-1.5 rounded-full bg-accent"
              style={{ animation: "blink 1.4s infinite" }}
            />
            Provenance Engine v0.1
          </div>

          <h1
            className="text-[30px] font-semibold tracking-tight mb-2"
            style={{ color: "var(--color-text)", lineHeight: 1.2 }}
          >
            AI video provenance tracer
          </h1>
          <p className="text-[14px] leading-relaxed" style={{ color: "var(--color-muted)" }}>
            Upload a video file or provide a URL to analyze its metadata, encoder
            signatures, and C2PA credentials — and identify which AI model or tool
            generated it.
          </p>
        </div>

        {/* ── Idle / Upload State ── */}
        {appState === "idle" && (
          <div className="animate-fade">
            <UploadZone onFile={handleFile} />

            {/* OR divider */}
            <div
              className="flex items-center gap-3 my-5 text-[13px]"
              style={{ color: "var(--color-hint)" }}
            >
              <div className="flex-1 h-px" style={{ background: "var(--color-border)" }} />
              or analyze by URL
              <div className="flex-1 h-px" style={{ background: "var(--color-border)" }} />
            </div>

            {/* URL input */}
            <div className="flex gap-2 mb-8">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleUrl()}
                placeholder="https://example.com/video.mp4"
                className="flex-1 px-4 py-2.5 rounded-lg text-[13px] font-mono outline-none transition-all"
                style={{
                  border: "0.5px solid var(--color-border)",
                  background: "var(--color-bg)",
                  color: "var(--color-text)",
                }}
              />
              <button
                onClick={handleUrl}
                disabled={!urlInput.trim()}
                className="px-5 py-2.5 rounded-lg text-[13px] font-medium transition-all hover:opacity-80 disabled:opacity-40"
                style={{
                  background: "var(--color-text)",
                  color: "var(--color-bg)",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Analyze
              </button>
            </div>

            {/* Info callout */}
            <div
              className="rounded-xl p-5 text-[13px] leading-relaxed"
              style={{
                background: "var(--color-bg-2)",
                border: "0.5px solid var(--color-border)",
                color: "var(--color-muted)",
              }}
            >
              <p className="font-medium mb-2" style={{ color: "var(--color-text)" }}>
                What this tool detects
              </p>
              <ul className="space-y-1.5">
                {[
                  "XMP, EXIF, and IPTC metadata tags embedded by AI generation tools",
                  "C2PA content credentials — cryptographically signed provenance manifests",
                  "Container-level encoder fingerprints (QuickTime atoms, MKV tags)",
                  "Camera EXIF data and GPS coordinates indicating human-originated content",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <span style={{ color: "#1D9E75" }}>→</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* ── Scanning State ── */}
        {appState === "scanning" && <ScanningView filename={filename} />}

        {/* ── Results State ── */}
        {appState === "done" && report && (
          <ProvenanceReportView report={report} onReset={handleReset} />
        )}

        {/* ── Error State ── */}
        {appState === "error" && (
          <div className="animate-fade">
            <div
              className="rounded-xl p-6 text-center border"
              style={{
                background: "#FCEBEB",
                borderColor: "#F7C1C1",
              }}
            >
              <p className="text-[15px] font-medium mb-2" style={{ color: "#A32D2D" }}>
                Analysis failed
              </p>
              <p className="text-[13px] mb-5" style={{ color: "#791F1F" }}>
                {error}
              </p>
              <button
                onClick={handleReset}
                className="px-5 py-2 rounded-lg text-[13px] font-medium transition-all hover:opacity-80"
                style={{
                  background: "#A32D2D",
                  color: "#fff",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <p
          className="mt-12 text-[12px] text-center font-mono"
          style={{ color: "var(--color-hint)" }}
        >
          provenance-tracer · reads XMP, EXIF, IPTC, C2PA · no files stored
        </p>
      </div>
    </main>
  );
}
