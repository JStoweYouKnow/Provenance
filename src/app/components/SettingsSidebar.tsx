"use client";

export function SettingsSidebar({ rulesVersion }: { rulesVersion: string }) {
  return (
    <>
      <div
        className="px-3 py-2 text-[10px] font-semibold tracking-wider uppercase border-b"
        style={{ borderColor: "var(--ide-border)", color: "var(--ide-fg-dim)" }}
      >
        Settings
      </div>
      <div className="flex-1 overflow-y-auto py-3 px-3 space-y-4 text-[11px]" style={{ color: "var(--ide-fg-muted)" }}>
        <div>
          <div className="uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--ide-fg-dim)" }}>
            Rules
          </div>
          <p>
            Signature database <span className="font-mono" style={{ color: "var(--ide-fg)" }}>v{rulesVersion}</span>
          </p>
        </div>
        <div>
          <div className="uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--ide-fg-dim)" }}>
            Theme
          </div>
          <p>Editor colors follow your system light/dark preference.</p>
        </div>
        <div>
          <div className="uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--ide-fg-dim)" }}>
            API
          </div>
          <p className="mb-2">Analysis endpoint: POST multipart file upload or JSON <code className="font-mono">{"{ \"url\": \"…\" }"}</code>.</p>
          <code
            className="block px-2 py-1.5 rounded-sm border text-[10px] font-mono break-all"
            style={{ borderColor: "var(--ide-border)", background: "var(--ide-panel)", color: "var(--ide-fg)" }}
          >
            /api/analyze
          </code>
        </div>
      </div>
    </>
  );
}
