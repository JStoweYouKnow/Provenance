"use client";

import { useCallback, useEffect, useState } from "react";
import { clearStoredApiKey, getStoredApiKey, setStoredApiKey } from "@/app/lib/client-auth";

export function SettingsSidebar({
  rulesVersion,
  apiKeyConfigured,
  sessionAuthAvailable,
  urlAnalysisEnabled,
  onApiKeySaved,
}: {
  rulesVersion: string;
  /** Server has PROVENANCE_API_KEY — show API key field. */
  apiKeyConfigured: boolean;
  urlAnalysisEnabled: boolean;
  sessionAuthAvailable: boolean;
  onApiKeySaved?: () => void;
}) {
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [keyStored, setKeyStored] = useState(false);

  useEffect(() => {
    setKeyStored(Boolean(getStoredApiKey()));
  }, []);

  const handleSave = useCallback(() => {
    setStoredApiKey(apiKeyInput);
    setKeyStored(Boolean(getStoredApiKey()));
    setApiKeyInput("");
    onApiKeySaved?.();
  }, [apiKeyInput, onApiKeySaved]);

  const handleClear = useCallback(() => {
    clearStoredApiKey();
    setApiKeyInput("");
    setKeyStored(false);
    onApiKeySaved?.();
  }, [onApiKeySaved]);

  return (
    <>
      <div
        className="px-3 py-2 text-[10px] font-semibold tracking-wider uppercase border-b"
        style={{ borderColor: "var(--ide-border)", color: "var(--ide-fg-dim)" }}
      >
        Settings
      </div>
      <div className="flex-1 overflow-y-auto py-3 px-3 space-y-4 text-[11px]" style={{ color: "var(--ide-fg-muted)" }}>
        {sessionAuthAvailable && (
          <div>
            <div className="uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--ide-fg-dim)" }}>
              SSO
            </div>
            <p className="mb-2">
              Use <strong style={{ color: "var(--ide-fg)" }}>Sign in</strong> in the title bar for OIDC / OAuth access.
              Session cookies are httpOnly; do not rely on browser API key storage for high-assurance workflows.
            </p>
          </div>
        )}

        {apiKeyConfigured && (
          <div>
            <div className="uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--ide-fg-dim)" }}>
              API key
            </div>
            <p className="mb-2">
              Machine / automation access: paste the key for <code className="font-mono">POST /api/analyze</code> (also{" "}
              <code className="font-mono">Authorization: Bearer</code>). Stored in this tab session only (sessionStorage).
            </p>
            <div className="flex items-center gap-2 mb-2">
              <span
                className="text-[10px] px-1.5 py-0.5 rounded"
                style={{
                  background: keyStored ? "rgba(63, 185, 80, 0.15)" : "var(--ide-list-hover)",
                  color: keyStored ? "#3fb950" : "var(--ide-fg-dim)",
                }}
              >
                {keyStored ? "Key stored for this session" : "No key stored"}
              </span>
            </div>
            <input
              type="password"
              autoComplete="off"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="API key"
              className="w-full px-2 py-1.5 mb-2 text-[11px] font-mono rounded-sm border outline-none"
              style={{
                borderColor: "var(--ide-border)",
                background: "var(--ide-panel)",
                color: "var(--ide-fg)",
              }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={!apiKeyInput.trim()}
                className="px-2 py-1 text-[10px] rounded-sm border disabled:opacity-40"
                style={{
                  background: "var(--ide-activity-active)",
                  borderColor: "var(--ide-border)",
                  color: "var(--ide-fg)",
                  cursor: "pointer",
                }}
              >
                Save
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="px-2 py-1 text-[10px] rounded-sm border"
                style={{
                  background: "transparent",
                  borderColor: "var(--ide-border)",
                  color: "var(--ide-fg-muted)",
                  cursor: "pointer",
                }}
              >
                Clear
              </button>
            </div>
          </div>
        )}

        <div>
          <div className="uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--ide-fg-dim)" }}>
            Remote URL analysis
          </div>
          <p>
            {urlAnalysisEnabled ? (
              <>Fetching media by URL is <span style={{ color: "var(--ide-fg)" }}>enabled</span> on this server.</>
            ) : (
              <>
                Fetching by URL is <span style={{ color: "#e3b341" }}>disabled</span> (policy). Use file upload only,
                or ask your administrator to set <code className="font-mono">ALLOW_URL_ANALYSIS=true</code>.
              </>
            )}
          </p>
        </div>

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
          <p className="mb-2">
            Endpoint: <code className="font-mono">POST /api/analyze</code> — multipart file or JSON{" "}
            <code className="font-mono">{"{ \"url\": \"…\" }"}</code> when URL analysis is enabled.
          </p>
          <a
            href="/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="block px-2 py-1.5 rounded-sm border text-[10px] font-mono text-center transition-opacity hover:opacity-90"
            style={{
              borderColor: "var(--ide-border)",
              background: "var(--ide-activity-active)",
              color: "var(--ide-fg-muted)",
            }}
          >
            Open API Reference ↗
          </a>
        </div>
      </div>
    </>
  );
}
