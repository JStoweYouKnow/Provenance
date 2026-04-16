"use client";

/**
 * Legal and limitation copy suitable for enterprise / studio review.
 * Not legal advice — customers should have counsel approve deployment-specific terms.
 */
export function ProvenanceDisclaimer() {
  return (
    <div
      className="rounded-sm border p-4 text-[11px] leading-relaxed space-y-3 font-mono-ide"
      style={{
        borderColor: "var(--ide-border)",
        background: "var(--ide-panel)",
        color: "var(--ide-fg-muted)",
      }}
    >
      <p className="font-semibold uppercase tracking-wider" style={{ color: "var(--ide-fg-dim)" }}>
        Limitations & use
      </p>
      <p>
        Results are <strong style={{ color: "var(--ide-fg)" }}>heuristic</strong> — based on embedded metadata,
        container strings, and C2PA when present. They are{" "}
        <strong style={{ color: "var(--ide-fg)" }}>not</strong> cryptographic proof of origin or absence of
        manipulation. Re-encoded or social-media files often lack reliable metadata.
      </p>
      <p>
        This tool does <strong style={{ color: "var(--ide-fg)" }}>not</strong> persist your uploads in application
        storage; analysis uses a temporary file on the server and deletes it afterward. Your organization’s
        security, retention, and acceptable-use policies still apply.
      </p>
      <p className="text-[10px]" style={{ color: "var(--ide-fg-dim)" }}>
        For chain-of-custody and contractual evidence, follow your studio’s forensic and legal workflows — not
        this report alone.
      </p>
    </div>
  );
}

export function AuthRequiredBanner({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <div
      className="mb-4 rounded-sm border px-3 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[12px] font-mono-ide"
      style={{
        borderColor: "rgba(210, 153, 34, 0.45)",
        background: "rgba(210, 153, 34, 0.1)",
        color: "#e3b341",
      }}
    >
      <span>
        Sign in (title bar) or add an API key under Settings — this server requires credentials for analysis.
      </span>
      <button
        type="button"
        onClick={onOpenSettings}
        className="shrink-0 px-2 py-1 rounded-sm border text-[11px] font-medium"
        style={{
          borderColor: "var(--ide-border)",
          background: "var(--ide-activity-active)",
          color: "var(--ide-fg)",
          cursor: "pointer",
        }}
      >
        Open Settings
      </button>
    </div>
  );
}
