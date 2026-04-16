/**
 * Session history — persists the last N provenance reports in localStorage.
 * This is client-only; call only from browser contexts.
 */
import type { ProvenanceReport, Verdict } from "./types";

const HISTORY_KEY = "provenance_history";
const MAX_ENTRIES = 30;

export interface HistoryEntry {
  /** Uses contentSha256 as stable identifier */
  id: string;
  filename: string;
  analyzedAt: string;
  verdict: Verdict;
  confidence: number;
  detectedModel: string;
  detectedTool: string;
  projectName?: string;
  /** Full report stored so we can restore it without re-analysis */
  report: ProvenanceReport;
}

function readRaw(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function writeRaw(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
  } catch {
    // localStorage full — silently no-op; history is best-effort
  }
}

/** Load all history entries, newest-first. */
export function loadHistory(): HistoryEntry[] {
  return readRaw();
}

/** Prepend a report to history, evicting oldest entries beyond MAX_ENTRIES. */
export function saveToHistory(report: ProvenanceReport): void {
  const entry: HistoryEntry = {
    id: report.contentSha256,
    filename: report.filename,
    analyzedAt: report.analyzedAt,
    verdict: report.verdict,
    confidence: report.confidence,
    detectedModel: report.detectedModel,
    detectedTool: report.detectedTool,
    projectName: report.projectName,
    report,
  };

  const existing = readRaw();
  // Deduplicate by SHA-256 — re-analyzing the same file refreshes the entry
  const deduplicated = existing.filter((e) => e.id !== entry.id);
  const updated = [entry, ...deduplicated].slice(0, MAX_ENTRIES);
  writeRaw(updated);
}

/** Remove a single entry by id (contentSha256). */
export function removeFromHistory(id: string): void {
  const updated = readRaw().filter((e) => e.id !== id);
  writeRaw(updated);
}

/** Wipe all history. */
export function clearHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // no-op
  }
}
