/**
 * Optional multi-tenant allowlist (studio deployments).
 * When ALLOWED_ORG_IDS is set, every authenticated request must resolve to one of these orgs.
 */

export function getAllowedOrgIds(): string[] | null {
  const raw = process.env.ALLOWED_ORG_IDS?.trim();
  if (!raw) return null;
  const ids = raw.split(",").map((s) => s.trim()).filter(Boolean);
  return ids.length ? ids : null;
}

export function validateOrganization(
  orgFromSession: string | undefined,
  headerOrg: string | undefined
): { ok: true } | { ok: false; status: number; message: string } {
  const allowed = getAllowedOrgIds();
  if (!allowed) return { ok: true };

  const effective = (orgFromSession ?? headerOrg)?.trim();
  if (!effective) {
    return {
      ok: false,
      status: 403,
      message:
        "Organization is required. Send X-Organization-Id or configure your IdP to emit the configured org claim.",
    };
  }
  if (!allowed.includes(effective)) {
    return {
      ok: false,
      status: 403,
      message: "Organization is not permitted for this deployment.",
    };
  }
  return { ok: true };
}
