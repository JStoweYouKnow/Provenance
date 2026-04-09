"use client";

import { FileVideo, FileQuestion, Loader2 } from "lucide-react";

type AppState = "idle" | "scanning" | "done" | "error";

export function ExplorerSidebar({
  appState,
  filename,
  rulesVersion,
}: {
  appState: AppState;
  filename: string;
  rulesVersion: string;
}) {
  return (
    <>
      <div
        className="px-3 py-2 text-[10px] font-semibold tracking-wider uppercase border-b"
        style={{ borderColor: "var(--ide-border)", color: "var(--ide-fg-dim)" }}
      >
        Explorer
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        <div className="px-2 py-1 text-[10px] uppercase tracking-wider" style={{ color: "var(--ide-fg-dim)" }}>
          Open editors
        </div>
        {appState === "idle" && (
          <div className="px-2 py-1.5 mx-1 rounded flex items-center gap-2" style={{ background: "var(--ide-list-hover)" }}>
            <FileQuestion size={14} style={{ color: "var(--ide-fg-muted)" }} />
            <span className="truncate" style={{ color: "var(--ide-fg-muted)" }}>
              No file open
            </span>
          </div>
        )}
        {appState === "scanning" && (
          <div className="px-2 py-1.5 mx-1 rounded flex items-center gap-2" style={{ background: "var(--ide-list-active)" }}>
            <Loader2 size={14} className="animate-spin shrink-0" style={{ color: "var(--color-accent)" }} />
            <span className="truncate" style={{ color: "var(--ide-fg)" }}>
              {filename || "…"}
            </span>
          </div>
        )}
        {(appState === "done" || appState === "error") && filename && (
          <div
            className="px-2 py-1.5 mx-1 rounded flex items-center gap-2"
            style={{
              background: appState === "done" ? "var(--ide-list-active)" : "transparent",
            }}
          >
            <FileVideo size={14} className="shrink-0" style={{ color: "var(--color-accent)" }} />
            <span className="truncate" style={{ color: "var(--ide-fg)" }}>
              {filename}
            </span>
          </div>
        )}
      </div>
      <div
        className="border-t px-3 py-2 text-[10px] space-y-1"
        style={{ borderColor: "var(--ide-border)", color: "var(--ide-fg-dim)" }}
      >
        <div className="uppercase tracking-wider font-semibold">Workspace</div>
        <div>rules v{rulesVersion}</div>
      </div>
    </>
  );
}
