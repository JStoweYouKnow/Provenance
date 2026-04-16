"use client";

const STORAGE_KEY = "provenance_api_key";

export function getStoredApiKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredApiKey(value: string): void {
  if (typeof window === "undefined") return;
  const v = value.trim();
  if (!v) {
    sessionStorage.removeItem(STORAGE_KEY);
    return;
  }
  sessionStorage.setItem(STORAGE_KEY, v);
}

export function clearStoredApiKey(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(STORAGE_KEY);
}

const PROJECT_KEY = "provenance_project_name";

export function getStoredProjectName(): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(PROJECT_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setStoredProjectName(name: string): void {
  if (typeof window === "undefined") return;
  const v = name.trim().slice(0, 120);
  try {
    if (v) localStorage.setItem(PROJECT_KEY, v);
    else localStorage.removeItem(PROJECT_KEY);
  } catch {
    // no-op
  }
}

/** Headers for POST /api/analyze from the browser (optional session API key + project name). */
export function getAnalyzeFetchHeaders(isJsonBody: boolean): HeadersInit {
  const h: Record<string, string> = {};
  if (isJsonBody) {
    h["Content-Type"] = "application/json";
  }
  const k = getStoredApiKey();
  if (k) {
    h["X-API-Key"] = k;
  }
  const p = getStoredProjectName();
  if (p) {
    h["X-Project-Name"] = p;
  }
  return h;
}
