"use client";

import type { ReactNode } from "react";
import { FolderOpen, Search, Settings2, PanelLeft } from "lucide-react";
import type { IdeActivity } from "@/app/lib/ide-activity";

type IdeShellProps = {
  children: ReactNode;
  sidebar: ReactNode;
  title?: string;
  /** Extra controls in the title bar (e.g. auth). */
  titleBarRight?: ReactNode;
  statusLeft?: string;
  statusRight?: string;
  /** Show narrow activity bar (IDE default) */
  showActivity?: boolean;
  /** Which activity icon is highlighted; wire with `onActivityChange` for sidebar switching. */
  activity?: IdeActivity;
  onActivityChange?: (activity: IdeActivity) => void;
};

const ACTIVITIES: { id: IdeActivity; icon: typeof FolderOpen; title: string; label: string }[] = [
  { id: "explorer", icon: FolderOpen, title: "Explorer", label: "Explorer" },
  { id: "search", icon: Search, title: "Search", label: "Search" },
  { id: "panel", icon: PanelLeft, title: "Outline / secondary sidebar", label: "Outline" },
  { id: "settings", icon: Settings2, title: "Settings", label: "Settings" },
];

export function IdeShell({
  children,
  sidebar,
  title = "Provenance",
  titleBarRight,
  statusLeft,
  statusRight,
  showActivity = true,
  activity = "explorer",
  onActivityChange,
}: IdeShellProps) {
  return (
    <div
      className="h-full min-h-0 flex flex-col overflow-hidden font-sans text-[13px]"
      style={{
        background: "var(--ide-bg)",
        color: "var(--ide-fg)",
      }}
    >
      {/* Title bar */}
      <header
        className="h-9 shrink-0 flex items-center gap-3 px-3 border-b select-none"
        style={{
          background: "var(--ide-titlebar)",
          borderColor: "var(--ide-border)",
        }}
      >
        <div className="flex items-center gap-1.5 opacity-80" aria-hidden="true">
          <span className="w-3 h-3 rounded-full" style={{ background: "#ff5f57" }} />
          <span className="w-3 h-3 rounded-full" style={{ background: "#febc2e" }} />
          <span className="w-3 h-3 rounded-full" style={{ background: "#28c840" }} />
        </div>
        <span
          className="text-[11px] font-medium tracking-wide uppercase"
          style={{ color: "var(--ide-fg-dim)" }}
        >
          {title}
        </span>
        <div className="flex-1" />
        {titleBarRight}
        <span className="text-[11px] font-mono shrink-0" style={{ color: "var(--ide-fg-dim)" }}>
          Browser
        </span>
      </header>

      <div className="flex flex-1 min-h-0">
        {showActivity && (
          <nav
            className="w-12 shrink-0 flex flex-col items-center py-2 gap-1 border-r"
            style={{
              background: "var(--ide-activity)",
              borderColor: "var(--ide-border)",
            }}
            aria-label="Activity bar"
          >
            {ACTIVITIES.slice(0, 2).map(({ id, icon: Icon, title: tip, label }) => {
              const pressed = activity === id;
              return (
                <button
                  key={id}
                  type="button"
                  className="w-9 h-9 rounded flex items-center justify-center transition-opacity hover:opacity-95"
                  style={{
                    background: pressed ? "var(--ide-activity-active)" : "transparent",
                    color: pressed ? "var(--ide-fg)" : "var(--ide-fg-muted)",
                    opacity: pressed ? 1 : 0.65,
                  }}
                  title={tip}
                  aria-label={label}
                  aria-pressed={pressed}
                  onClick={() => onActivityChange?.(id)}
                >
                  <Icon size={18} strokeWidth={1.5} />
                </button>
              );
            })}
            <div className="flex-1 min-h-4" />
            {ACTIVITIES.slice(2).map(({ id, icon: Icon, title: tip, label }) => {
              const pressed = activity === id;
              return (
                <button
                  key={id}
                  type="button"
                  className="w-9 h-9 rounded flex items-center justify-center transition-opacity hover:opacity-95"
                  style={{
                    background: pressed ? "var(--ide-activity-active)" : "transparent",
                    color: pressed ? "var(--ide-fg)" : "var(--ide-fg-muted)",
                    opacity: pressed ? 1 : 0.65,
                  }}
                  title={tip}
                  aria-label={label}
                  aria-pressed={pressed}
                  onClick={() => onActivityChange?.(id)}
                >
                  <Icon size={18} strokeWidth={1.5} />
                </button>
              );
            })}
          </nav>
        )}

        {/* Sidebar */}
        <aside
          className="w-[220px] shrink-0 flex flex-col min-h-0 border-r font-mono text-[12px]"
          style={{
            background: "var(--ide-sidebar)",
            borderColor: "var(--ide-border)",
          }}
        >
          {sidebar}
        </aside>

        {/* Editor / main */}
        <main
          className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden"
          style={{ background: "var(--ide-editor)" }}
        >
          {children}
        </main>
      </div>

      {/* Status bar */}
      <footer
        className="h-6 shrink-0 flex items-center justify-between px-2 text-[11px] font-mono border-t select-none"
        style={{
          background: "var(--ide-statusbar)",
          borderColor: "var(--ide-border)",
          color: "var(--ide-statusbar-fg)",
        }}
      >
        <span className="truncate pr-2 opacity-95">{statusLeft ?? "Ready"}</span>
        <span className="shrink-0 pl-2 opacity-95">{statusRight ?? ""}</span>
      </footer>
    </div>
  );
}
