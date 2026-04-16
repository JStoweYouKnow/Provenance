"use client";

type SessionPayload = { user?: { email?: string | null; name?: string | null } } | null;

/**
 * Sign in / Sign out when Auth.js is configured (OIDC / GitHub, etc.).
 * Parent loads `/api/auth/session` and passes the result.
 */
export function AuthToolbar({
  sessionAuthAvailable,
  session,
}: {
  sessionAuthAvailable: boolean;
  session: SessionPayload | undefined;
}) {
  if (!sessionAuthAvailable) return null;
  if (session === undefined) {
    return (
      <span className="text-[10px] font-mono opacity-50" style={{ color: "var(--ide-fg-dim)" }}>
        …
      </span>
    );
  }
  if (session?.user) {
    const label = session.user.email ?? session.user.name ?? "Signed in";
    return (
      <div className="flex items-center gap-2 text-[10px] font-mono-ide max-w-[200px]">
        <span className="truncate" title={label} style={{ color: "var(--ide-fg-muted)" }}>
          {label}
        </span>
        <a
          href="/api/auth/signout"
          className="shrink-0 underline hover:opacity-90"
          style={{ color: "var(--color-accent)" }}
        >
          Sign out
        </a>
      </div>
    );
  }
  return (
    <a
      href="/api/auth/signin"
      className="text-[10px] font-mono underline hover:opacity-90 shrink-0"
      style={{ color: "var(--color-accent)" }}
    >
      Sign in
    </a>
  );
}
