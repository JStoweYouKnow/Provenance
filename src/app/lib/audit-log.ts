import type { AnalyzeSubject } from "@/app/lib/analyze-access";
import { isAuditLogEnabled } from "./server-config";

export type AuditRecord = {
  event: "analyze";
  requestId: string;
  clientIp: string;
  outcome: "success" | "client_error" | "server_error" | "denied";
  reason?: string;
  /** upload | url — omit if denied before body parsed */
  mode?: "upload" | "url";
  authType?: "anonymous" | "api_key" | "session";
  userId?: string;
  orgId?: string;
};

export function auditFieldsFromSubject(
  subject: AnalyzeSubject | undefined
): Partial<Pick<AuditRecord, "authType" | "userId" | "orgId">> {
  if (!subject) return {};
  if (subject.type === "anonymous") return { authType: "anonymous" };
  if (subject.type === "api_key") return { authType: "api_key", orgId: subject.orgId };
  return {
    authType: "session",
    userId: subject.userId,
    orgId: subject.orgId,
  };
}

/**
 * Structured audit line (stdout). Forward to your SIEM / log drain in production.
 * Does not log raw media bytes or full paths to sensitive assets.
 */
export function auditLog(record: AuditRecord): void {
  if (!isAuditLogEnabled()) return;
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    service: "provenance",
    ...record,
  });
  console.log(line);
}
