# Security & production posture

## What ships in this repo

| Capability | Implementation |
|------------|----------------|
| **SSO / OAuth** | Auth.js (`next-auth` v5): optional **GitHub** and **generic OIDC** (`AUTH_OIDC_*`) for Okta, Azure AD, Keycloak, etc. |
| **API keys** | `PROVENANCE_API_KEY` — `Authorization: Bearer` or `X-API-Key` for automation. |
| **Auth policy** | `PROVENANCE_AUTH_MODE`: `api_key` \| `session` \| `api_key_or_session` (default). |
| **Tenancy** | `ALLOWED_ORG_IDS` + `X-Organization-Id` header and/or IdP claim (`AUTH_ORG_CLAIM`, default `org_id`). |
| **Rate limits** | In-process sliding window; optional **Upstash Redis** (`UPSTASH_*`) for multi-instance limits. |
| **Audit** | JSON lines to stdout with `requestId`, IP, `authType`, `userId`, `orgId`, outcome. |
| **URL policy** | `ALLOW_URL_ANALYSIS`; SSRF mitigations in `url-safety` + `remote-fetch`. |
| **Health** | `GET /api/health` — liveness for Kubernetes / load balancers. |
| **SBOM helper** | `npm run sbom` — writes `sbom-npm-ls.json` (npm tree); add CycloneDX in CI if procurement requires it. |

See **`.env.example`** for all variables.

## What you still own outside the app

- **WAF / edge rate limits**, **DLP**, **VPC-only** networking, **KMS**, **contractual terms**, **SOC2** — platform and legal, not TypeScript.
- **Session storage in browser for API keys** is convenient but **XSS-sensitive**; prefer server-side or gateway secrets for high assurance.

## Reporting issues

Use your organization’s coordinated disclosure process.
