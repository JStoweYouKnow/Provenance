import Link from "next/link";

export const metadata = {
  title: "API Reference — D'Angelo Provenance Engine",
  description:
    "Integration reference for studio pipeline teams. REST API, authentication, webhook callbacks, and code examples.",
};

// ── Shared primitives ──────────────────────────────────────────────────────

function Section({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mb-16 scroll-mt-24">
      {children}
    </section>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[22px] font-semibold tracking-tight mb-4 pb-3 border-b" style={{ borderColor: "#2d2d2d", color: "#e0e0e0" }}>
      {children}
    </h2>
  );
}

function H3({ children }: { children: React.ReactNode }) {
  return <h3 className="text-[16px] font-semibold mt-8 mb-3" style={{ color: "#cccccc" }}>{children}</h3>;
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-[14px] leading-relaxed mb-4" style={{ color: "#9e9e9e" }}>{children}</p>;
}

function Badge({ color, children }: { color: string; children: React.ReactNode }) {
  const styles: Record<string, { bg: string; fg: string }> = {
    green:  { bg: "rgba(63,185,80,0.15)",  fg: "#3fb950" },
    blue:   { bg: "rgba(0,122,204,0.18)",  fg: "#58a6ff" },
    yellow: { bg: "rgba(210,153,34,0.15)", fg: "#e3b341" },
    gray:   { bg: "rgba(139,148,158,0.15)",fg: "#8b949e" },
  };
  const s = styles[color] ?? styles.gray;
  return (
    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full font-mono" style={{ background: s.bg, color: s.fg }}>
      {children}
    </span>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="text-[12px] px-1.5 py-0.5 rounded font-mono" style={{ background: "#2d2d2d", color: "#ce9178" }}>
      {children}
    </code>
  );
}

function Pre({ children, lang = "bash" }: { children: string; lang?: string }) {
  return (
    <div className="rounded-lg overflow-hidden mb-6 border" style={{ borderColor: "#2d2d2d" }}>
      <div className="flex items-center justify-between px-4 py-2 border-b" style={{ background: "#252526", borderColor: "#2d2d2d" }}>
        <span className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "#6a6a6a" }}>{lang}</span>
      </div>
      <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed font-mono" style={{ background: "#1e1e1e", color: "#d4d4d4" }}>
        {children}
      </pre>
    </div>
  );
}

function FieldRow({ name, type, required, desc }: { name: string; type: string; required?: boolean; desc: string }) {
  return (
    <tr className="border-b" style={{ borderColor: "#2d2d2d" }}>
      <td className="py-3 pr-4 align-top font-mono text-[13px] whitespace-nowrap" style={{ color: "#ce9178" }}>{name}</td>
      <td className="py-3 pr-4 align-top font-mono text-[12px] whitespace-nowrap" style={{ color: "#4ec9b0" }}>{type}</td>
      <td className="py-3 pr-4 align-top text-[12px]">
        {required ? <Badge color="yellow">required</Badge> : <Badge color="gray">optional</Badge>}
      </td>
      <td className="py-3 text-[13px] leading-relaxed" style={{ color: "#9e9e9e" }}>{desc}</td>
    </tr>
  );
}

// ── TOC entries ────────────────────────────────────────────────────────────

const TOC = [
  { id: "quickstart",    label: "Quick Start" },
  { id: "auth",          label: "Authentication" },
  { id: "endpoints",     label: "Endpoints" },
  { id: "upload",        label: "→ POST /api/analyze (file)" },
  { id: "url",           label: "→ POST /api/analyze (URL)" },
  { id: "capabilities",  label: "→ GET /api/analyze" },
  { id: "reports",       label: "→ GET /api/reports" },
  { id: "health",        label: "→ GET /api/health" },
  { id: "response",      label: "Response Schema" },
  { id: "webhooks",      label: "Webhooks" },
  { id: "large-files",   label: "Large File Workflow" },
  { id: "integrations",  label: "Studio Integrations" },
  { id: "sso",           label: "SSO / Enterprise Auth" },
  { id: "errors",        label: "Error Codes" },
  { id: "env",           label: "Environment Reference" },
];

// ── Page ──────────────────────────────────────────────────────────────────

export default function DocsPage() {
  return (
    <div className="min-h-screen" style={{ background: "#1e1e1e", color: "#cccccc" }}>
      {/* Top nav */}
      <header className="sticky top-0 z-20 border-b" style={{ background: "#252526", borderColor: "#2d2d2d" }}>
        <div className="max-w-7xl mx-auto px-6 h-12 flex items-center gap-6">
          <Link href="/" className="text-[13px] font-semibold font-mono tracking-tight" style={{ color: "#cccccc" }}>
            ← D&apos;Angelo
          </Link>
          <span style={{ color: "#3c3c3c" }}>|</span>
          <span className="text-[13px] font-mono" style={{ color: "#858585" }}>API Reference</span>
          <div className="flex-1" />
          <Badge color="blue">v0.1 · Rules 1.2.0</Badge>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-12 flex gap-12">
        {/* Sidebar TOC */}
        <aside className="hidden lg:block w-52 shrink-0">
          <nav className="sticky top-20 space-y-0.5">
            {TOC.map(({ id, label }) => (
              <a
                key={id}
                href={`#${id}`}
                className="block px-2 py-1 rounded text-[12px] font-mono transition-colors hover:opacity-90"
                style={{
                  color: label.startsWith("→") ? "#6a6a6a" : "#9e9e9e",
                  paddingLeft: label.startsWith("→") ? "1.5rem" : undefined,
                }}
              >
                {label.startsWith("→") ? label.slice(2) : label}
              </a>
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0 max-w-3xl">
          <h1 className="text-[32px] font-bold tracking-tight mb-3" style={{ color: "#e0e0e0" }}>
            API Reference
          </h1>
          <P>
            D&apos;Angelo exposes a REST API for programmatic access — integrate provenance analysis
            into Shotgrid pipelines, Frame.io automations, DAM ingest workflows, or custom CI/CD
            gates. All endpoints accept and return JSON; file uploads use multipart form data.
          </P>

          {/* ── Quick Start ── */}
          <Section id="quickstart">
            <H2>Quick Start</H2>
            <P>Analyze a file from the command line in one request:</P>
            <Pre lang="bash">{`curl -X POST https://your-deployment.vercel.app/api/analyze \\
  -H "X-API-Key: your-api-key" \\
  -H "X-Project-Name: Untitled Feature S1E03" \\
  -F "file=@/path/to/clip.mp4" | jq '.report.verdict'`}</Pre>

            <P>Analyze a remote URL (e.g. a clip in your cloud storage):</P>
            <Pre lang="bash">{`curl -X POST https://your-deployment.vercel.app/api/analyze \\
  -H "X-API-Key: your-api-key" \\
  -H "Content-Type: application/json" \\
  -d '{"url": "https://cdn.example.com/dailies/scene-42.mov"}'`}</Pre>

            <P>Python example:</P>
            <Pre lang="python">{`import httpx, json

BASE = "https://your-deployment.vercel.app"
API_KEY = "your-api-key"

with open("clip.mp4", "rb") as f:
    resp = httpx.post(
        f"{BASE}/api/analyze",
        headers={
            "X-API-Key": API_KEY,
            "X-Project-Name": "Untitled Feature S1E03",
        },
        files={"file": ("clip.mp4", f, "video/mp4")},
        timeout=120,
    )

report = resp.json()["report"]
print(report["verdict"], report["confidence"], report["detectedModel"])`}</Pre>
          </Section>

          {/* ── Authentication ── */}
          <Section id="auth">
            <H2>Authentication</H2>
            <P>
              The server supports three auth modes, configured via <Code>PROVENANCE_AUTH_MODE</Code>.
              The default (<Code>api_key_or_session</Code>) accepts either method.
            </P>

            <H3>API Key</H3>
            <P>Pass the key in either header — both are accepted:</P>
            <Pre lang="bash">{`# Authorization header (Bearer)
curl -H "Authorization: Bearer your-api-key" ...

# X-API-Key header
curl -H "X-API-Key: your-api-key" ...`}</Pre>
            <P>
              The server key is set via <Code>PROVENANCE_API_KEY</Code>. Keys must be at least 32
              characters. Use a secret manager or Vercel Environment Variables to store them.
            </P>

            <H3>OAuth / OIDC Session (browser)</H3>
            <P>
              Sign in via the web UI. The server creates a JWT session (max 8 hours) that is sent
              automatically on same-origin requests. Configure providers via{" "}
              <Code>AUTH_GITHUB_ID</Code> / <Code>AUTH_OIDC_*</Code> environment variables.
            </P>

            <H3>Service Accounts (automation)</H3>
            <P>
              For CI/CD and pipeline robots, generate a long-lived API key and store it in your
              secret manager. Rotate quarterly or on personnel change.
            </P>
          </Section>

          {/* ── Endpoints ── */}
          <Section id="endpoints">
            <H2>Endpoints</H2>
          </Section>

          <Section id="upload">
            <div className="flex items-center gap-3 mb-4">
              <Badge color="green">POST</Badge>
              <code className="text-[15px] font-mono" style={{ color: "#cccccc" }}>/api/analyze</code>
              <span className="text-[13px]" style={{ color: "#6a6a6a" }}>file upload</span>
            </div>
            <P>Upload a video or image for provenance analysis. Use <Code>multipart/form-data</Code>.</P>

            <H3>Request headers</H3>
            <div className="overflow-x-auto rounded-lg border mb-6" style={{ borderColor: "#2d2d2d" }}>
              <table className="w-full text-left border-collapse">
                <thead style={{ background: "#252526" }}>
                  <tr>
                    {["Header", "Type", "Required", "Description"].map((h) => (
                      <th key={h} className="px-4 py-2 text-[11px] uppercase tracking-wider font-semibold" style={{ color: "#6a6a6a" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <FieldRow name="X-API-Key" type="string" required desc="API key for server-to-server calls." />
                  <FieldRow name="X-Project-Name" type="string" desc="Production or job label (max 120 chars). Stamped on the report and included in compliance certificates." />
                  <FieldRow name="X-Webhook-Url" type="string" desc="HTTPS URL to POST the completed report to. Delivery is fire-and-forget." />
                  <FieldRow name="X-Webhook-Secret" type="string" desc="Echoed back as X-Provenance-Secret on the webhook POST, for receiver verification." />
                  <FieldRow name="X-Organization-Id" type="string" desc="Tenant ID for multi-org deployments. Must match ALLOWED_ORG_IDS if configured." />
                  <FieldRow name="X-Request-Id" type="string" desc="Optional idempotency / tracing ID. Echoed in the response header." />
                </tbody>
              </table>
            </div>

            <H3>Form fields</H3>
            <div className="overflow-x-auto rounded-lg border mb-6" style={{ borderColor: "#2d2d2d" }}>
              <table className="w-full text-left border-collapse">
                <thead style={{ background: "#252526" }}>
                  <tr>
                    {["Field", "Type", "Required", "Description"].map((h) => (
                      <th key={h} className="px-4 py-2 text-[11px] uppercase tracking-wider font-semibold" style={{ color: "#6a6a6a" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <FieldRow name="file" type="File" required desc="Media file to analyze. Max 500 MB. Accepted types: MP4, MOV (ProRes), MXF, WebM, MKV, AVI, MPEG, JPG, PNG, WebP, HEIC, TIFF, EXR, DPX, DNG, AVIF." />
                </tbody>
              </table>
            </div>

            <H3>Supported formats</H3>
            <Pre lang="text">{`Video:  MP4 · MOV (H.264, ProRes) · MXF · WebM · MKV · AVI · MPEG · OGG
Image:  JPEG · PNG · WebP · HEIC · HEIF · TIFF · AVIF
Pro:    OpenEXR (.exr) · DPX · Adobe DNG · RAW (camera-dependent)`}</Pre>
          </Section>

          <Section id="url">
            <div className="flex items-center gap-3 mb-4">
              <Badge color="green">POST</Badge>
              <code className="text-[15px] font-mono" style={{ color: "#cccccc" }}>/api/analyze</code>
              <span className="text-[13px]" style={{ color: "#6a6a6a" }}>remote URL</span>
            </div>
            <P>
              Analyze a file hosted at an HTTPS URL. Use <Code>application/json</Code>. This is the
              recommended approach for large files (e.g. ProRes in cloud storage) since the server
              streams the download without holding it in browser memory. Must be enabled via{" "}
              <Code>ALLOW_URL_ANALYSIS=true</Code>.
            </P>
            <Pre lang="json">{`{
  "url": "https://cdn.example.com/dailies/scene-042-prores.mov"
}`}</Pre>
            <P>
              The server validates the URL against an SSRF blocklist (private IPs, metadata endpoints,
              link-local addresses) before downloading. Redirects are followed up to 5 hops with
              re-validation at each hop.
            </P>
          </Section>

          <Section id="capabilities">
            <div className="flex items-center gap-3 mb-4">
              <Badge color="blue">GET</Badge>
              <code className="text-[15px] font-mono" style={{ color: "#cccccc" }}>/api/analyze</code>
            </div>
            <P>Returns server capability flags. No authentication required. Use to probe feature availability before making analysis requests.</P>
            <Pre lang="json">{`{
  "status": "ok",
  "service": "provenance",
  "version": "0.1.0",
  "signatureDatabaseVersion": "1.2.0",
  "capabilities": {
    "requireCredential": false,
    "urlAnalysis": true,
    "apiKeyConfigured": true,
    "sessionAuthAvailable": false,
    "rateLimitWindowMs": 60000,
    "rateLimitMax": 60,
    "supportedMimeTypes": ["video/mp4", "video/quicktime", ...]
  }
}`}</Pre>
          </Section>

          <Section id="reports">
            <div className="flex items-center gap-3 mb-4">
              <Badge color="blue">GET</Badge>
              <code className="text-[15px] font-mono" style={{ color: "#cccccc" }}>/api/reports</code>
            </div>
            <P>
              List stored provenance reports. Requires <Code>BLOB_READ_WRITE_TOKEN</Code> (Vercel
              Blob). Returns an empty list gracefully when storage is not configured.
            </P>

            <H3>Query parameters</H3>
            <div className="overflow-x-auto rounded-lg border mb-6" style={{ borderColor: "#2d2d2d" }}>
              <table className="w-full text-left border-collapse">
                <thead style={{ background: "#252526" }}>
                  <tr>
                    {["Param", "Type", "Description"].map((h) => (
                      <th key={h} className="px-4 py-2 text-[11px] uppercase tracking-wider font-semibold" style={{ color: "#6a6a6a" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["project", "string", "Filter by production / project name (exact match)."],
                    ["limit", "number", "Max results per page (1–200, default 50)."],
                    ["cursor", "string", "Pagination cursor from a previous response."],
                  ].map(([n, t, d]) => (
                    <tr key={n} className="border-b" style={{ borderColor: "#2d2d2d" }}>
                      <td className="py-3 pr-4 font-mono text-[13px]" style={{ color: "#ce9178" }}>{n}</td>
                      <td className="py-3 pr-4 font-mono text-[12px]" style={{ color: "#4ec9b0" }}>{t}</td>
                      <td className="py-3 text-[13px]" style={{ color: "#9e9e9e" }}>{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pre lang="bash">{`# List all reports for a production
curl "https://your-deployment.vercel.app/api/reports?project=Untitled+Feature+S1E03" \\
  -H "X-API-Key: your-api-key"`}</Pre>
          </Section>

          <Section id="health">
            <div className="flex items-center gap-3 mb-4">
              <Badge color="blue">GET</Badge>
              <code className="text-[15px] font-mono" style={{ color: "#cccccc" }}>/api/health</code>
            </div>
            <P>Liveness probe. No authentication. Returns HTTP 200 with <Code>{`{"status":"ok"}`}</Code>. Use in Kubernetes readiness probes or uptime monitors.</P>
          </Section>

          {/* ── Response schema ── */}
          <Section id="response">
            <H2>Response Schema</H2>
            <P>
              Every successful analysis returns a <Code>ProvenanceReport</Code> object. Key fields:
            </P>
            <Pre lang="json">{`{
  "success": true,
  "report": {
    "filename": "scene-042.mp4",
    "fileSize": "142.3 MB",
    "mimeType": "video/mp4",
    "projectName": "Untitled Feature S1E03",
    "contentSha256": "a3f9c2...",

    // Verdict
    "verdict": "ai-confirmed",
    // ai-confirmed | ai-probable | ai-possible | human | inconclusive | unknown
    "confidence": 94,          // 0–100
    "evidenceQuality": "rich", // rich | typical | sparse | stripped

    // Detected tool
    "detectedModel": "OpenAI Sora",
    "detectedTool": "OpenAI",
    "detectedPrompt": {
      "text": "a cinematic shot of a city at dusk...",
      "source": "XMP:Description",
      "confidence": "high"     // high | medium | low
    },

    // Signals driving the verdict
    "signals": [
      {
        "level": "high",       // high | med | low | clear | info
        "text": "XMP:CreatorTool explicitly identifies OpenAI Sora",
        "source": "xmp",
        "fieldKey": "XMP:CreatorTool",
        "fieldValue": "OpenAI Sora 1.0",
        "weight": 10,
        "signalFamily": "xmp"
      }
    ],

    // Alternative candidate models
    "alternatives": [
      { "name": "Runway Gen-3 Alpha", "tool": "Runway ML", "probability": 12 }
    ],

    // Evidence summary
    "evidenceSummary": {
      "families": ["xmp", "c2pa"],
      "familyCount": 2,
      "strongestTagWeight": 10,
      "c2paAnchored": true,
      "calibrationNote": null
    },

    // C2PA content credential
    "c2pa": {
      "present": true,
      "issuer": "OpenAI",
      "claimGenerator": "Sora/1.0",
      "signedAt": "2025-11-14T09:22:01Z",
      "validationStatus": [{ "code": "claimSignature.validated" }]
    },

    // Raw metadata (exiftool)
    "metadata": {
      "codec": "H.264",
      "resolution": "1920x1080",
      "fps": "24",
      "duration": "00:00:08",
      "xmpCreatorTool": "OpenAI Sora 1.0",
      "technical": { "colorPrimaries": "BT.709", "bitDepth": "8" },
      "raw": { "XMP:CreatorTool": "OpenAI Sora 1.0", ... }
    },

    // Timestamps
    "analyzedAt": "2026-04-16T14:30:00.000Z",
    "processingMs": 1240,
    "signatureVersion": "1.2.0",
    "consistencyWarnings": [],
    "metadataDates": [...],
    "filesystemObserved": { "modifiedAt": "...", "accessedAt": "..." }
  }
}`}</Pre>
          </Section>

          {/* ── Webhooks ── */}
          <Section id="webhooks">
            <H2>Webhooks</H2>
            <P>
              Pass <Code>X-Webhook-Url</Code> on any analyze request. After analysis completes, the
              server POSTs the result to your endpoint (fire-and-forget, 8 s timeout). The analyze
              HTTP response is not delayed.
            </P>
            <Pre lang="bash">{`curl -X POST https://your-deployment.vercel.app/api/analyze \\
  -H "X-API-Key: your-api-key" \\
  -H "X-Webhook-Url: https://your-pipeline.example.com/hooks/provenance" \\
  -H "X-Webhook-Secret: shared-secret-for-verification" \\
  -F "file=@scene-042.mp4"`}</Pre>

            <H3>Webhook payload</H3>
            <Pre lang="json">{`{
  "event": "analysis.complete",
  "requestId": "uuid",
  "report": { ... }  // full ProvenanceReport
}`}</Pre>

            <H3>Verification headers</H3>
            <div className="overflow-x-auto rounded-lg border mb-6" style={{ borderColor: "#2d2d2d" }}>
              <table className="w-full text-left border-collapse">
                <tbody>
                  <FieldRow name="X-Provenance-Event" type="string" desc="Always analysis.complete." />
                  <FieldRow name="X-Provenance-Secret" type="string" desc="Echo of X-Webhook-Secret you sent. Verify this matches before trusting the payload." />
                  <FieldRow name="X-Provenance-Signature" type="string" desc="HMAC-SHA256 of the body as sha256=<hex>. Present when WEBHOOK_SIGNING_SECRET is set on the server." />
                </tbody>
              </table>
            </div>

            <H3>Shotgrid / ShotGrid example</H3>
            <Pre lang="python">{`# In your Shotgrid event daemon or automation script:
import hmac, hashlib, json

SIGNING_SECRET = "server-webhook-signing-secret"

def handle_provenance_webhook(request):
    sig = request.headers.get("X-Provenance-Signature", "")
    expected = "sha256=" + hmac.new(
        SIGNING_SECRET.encode(), request.body, hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(sig, expected):
        return 401

    payload = json.loads(request.body)
    report = payload["report"]

    # Tag the Shotgrid version with the verdict
    sg.update("Version", version_id, {
        "sg_ai_verdict": report["verdict"],
        "sg_ai_confidence": report["confidence"],
        "sg_ai_model": report["detectedModel"],
    })`}</Pre>
          </Section>

          {/* ── Large file workflow ── */}
          <Section id="large-files">
            <H2>Large File Workflow</H2>
            <P>
              The direct upload limit is <strong style={{ color: "#cccccc" }}>500 MB</strong>. ProRes
              4K files, R3D packages, and ARRIRAW clips routinely exceed this. The recommended
              pattern for large files is URL-based analysis:
            </P>

            <ol className="list-decimal list-inside space-y-3 mb-6 text-[14px]" style={{ color: "#9e9e9e" }}>
              <li>Upload the file to your cloud storage (AWS S3, GCS, Azure Blob, Backblaze B2, or Cloudflare R2).</li>
              <li>Generate a time-limited pre-signed URL (e.g. 1-hour expiry).</li>
              <li>
                <Code>POST /api/analyze</Code> with <Code>{`{"url": "<presigned-url>"}`}</Code>.
              </li>
              <li>The server streams the download directly — no browser memory involved.</li>
            </ol>

            <Pre lang="python">{`import boto3, httpx

s3 = boto3.client("s3")
presigned = s3.generate_presigned_url(
    "get_object",
    Params={"Bucket": "studio-dailies", "Key": "s1e03/scene-042.mov"},
    ExpiresIn=3600,
)

resp = httpx.post(
    "https://your-deployment.vercel.app/api/analyze",
    headers={"X-API-Key": "...", "Content-Type": "application/json"},
    json={"url": presigned},
    timeout=300,  # allow time for large download + analysis
)
print(resp.json()["report"]["verdict"])`}</Pre>

            <P>
              <strong style={{ color: "#cccccc" }}>Note:</strong> The server validates all URLs
              against an SSRF blocklist before downloading. Pre-signed S3/GCS/Azure URLs are public
              HTTPS URLs and pass validation. Internal storage URLs (e.g.{" "}
              <Code>s3://</Code> protocol or VPC-only endpoints) will be rejected — use pre-signed
              HTTPS URLs only.
            </P>
          </Section>

          {/* ── Studio integrations ── */}
          <Section id="integrations">
            <H2>Studio Integrations</H2>

            <H3>Shotgrid / ShotGrid Pipeline</H3>
            <P>
              Add a provenance check to your ingest step using the Shotgrid event daemon or a
              scheduled automation:
            </P>
            <Pre lang="python">{`# sg_provenance_check.py — run after version ingest
import httpx, shotgun_api3

PROVENANCE_URL = "https://your-deployment.vercel.app/api/analyze"
API_KEY = "your-provenance-api-key"

def check_version(sg, version_id: int, local_path: str) -> None:
    with open(local_path, "rb") as f:
        resp = httpx.post(
            PROVENANCE_URL,
            headers={
                "X-API-Key": API_KEY,
                "X-Project-Name": f"SG:{version_id}",
            },
            files={"file": (local_path, f)},
            timeout=120,
        )
    report = resp.json()["report"]

    # Write back to Shotgrid
    sg.update("Version", version_id, {
        "sg_ai_verdict":     report["verdict"],
        "sg_ai_confidence":  report["confidence"],
        "sg_ai_model":       report["detectedModel"],
        "sg_provenance_sha": report["contentSha256"],
    })

    # Flag for review if AI detected
    if report["verdict"] in ("ai-confirmed", "ai-probable"):
        sg.update("Version", version_id, {"sg_status_list": "ai_review"})`}</Pre>

            <H3>Frame.io</H3>
            <P>
              Use Frame.io webhooks to trigger analysis when assets are uploaded:
            </P>
            <Pre lang="javascript">{`// frameio-webhook-handler.js (Next.js API route / Express endpoint)
export async function POST(req) {
  const event = await req.json();
  if (event.type !== "asset.created") return new Response("ok");

  const asset = event.resource;
  // Frame.io provides an HTTPS download URL
  const resp = await fetch("https://your-deployment.vercel.app/api/analyze", {
    method: "POST",
    headers: {
      "X-API-Key": process.env.PROVENANCE_API_KEY,
      "X-Project-Name": asset.project?.name ?? "Frame.io",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url: asset.original }),
  });

  const { report } = await resp.json();

  // Post a comment with the verdict
  await frameioClient.createComment(asset.id, {
    text: \`Provenance: \${report.verdict} (\${report.confidence}%) — \${report.detectedModel}\`,
  });
}`}</Pre>

            <H3>Aspera / IBM Aspera on Cloud</H3>
            <P>
              Aspera transfers emit post-transfer events that can trigger provenance analysis on
              arrival. Configure a post-transfer hook that calls the analyze API with the transferred
              file path or the Aspera-hosted URL.
            </P>

            <H3>Iconik DAM</H3>
            <P>
              Use Iconik&apos;s custom action framework to add a &ldquo;Check Provenance&rdquo; action to
              assets. The action calls <Code>POST /api/analyze</Code> and writes the verdict back as
              an Iconik custom metadata field.
            </P>
          </Section>

          {/* ── SSO ── */}
          <Section id="sso">
            <H2>SSO / Enterprise Auth</H2>
            <P>
              D&apos;Angelo supports OpenID Connect (OIDC), which covers the vast majority of studio
              identity providers. Most enterprise IdPs — Okta, Azure Active Directory, Ping Identity,
              and Google Workspace — support OIDC in addition to SAML.
            </P>

            <H3>Okta</H3>
            <Pre lang="bash">{`# .env
AUTH_OIDC_ISSUER=https://your-org.okta.com
AUTH_OIDC_CLIENT_ID=0oaXXXXXXXXXXXXXXXXX
AUTH_OIDC_CLIENT_SECRET=your-client-secret
AUTH_ORG_CLAIM=groups            # or custom claim for org routing
AUTH_SECRET=<openssl rand -base64 32>`}</Pre>

            <H3>Azure Active Directory / Entra ID</H3>
            <Pre lang="bash">{`AUTH_OIDC_ISSUER=https://login.microsoftonline.com/<tenant-id>/v2.0
AUTH_OIDC_CLIENT_ID=<app-registration-client-id>
AUTH_OIDC_CLIENT_SECRET=<client-secret>
AUTH_ORG_CLAIM=tid               # Azure tenant ID claim`}</Pre>

            <H3>Ping Identity</H3>
            <Pre lang="bash">{`AUTH_OIDC_ISSUER=https://auth.pingone.com/<env-id>/as
AUTH_OIDC_CLIENT_ID=<client-id>
AUTH_OIDC_CLIENT_SECRET=<client-secret>`}</Pre>

            <H3>Multi-tenancy</H3>
            <P>
              Lock the deployment to specific org IDs (from the IdP JWT claim) using:
            </P>
            <Pre lang="bash">{`ALLOWED_ORG_IDS=org-vfx-studio,org-post-house,org-distribution
AUTH_ORG_CLAIM=org_id            # JWT claim that carries the org value`}</Pre>
            <P>
              Requests from users whose org claim is not in the allowlist receive HTTP 403.
              API-key callers can set <Code>X-Organization-Id</Code> to self-identify.
            </P>
          </Section>

          {/* ── Error codes ── */}
          <Section id="errors">
            <H2>Error Codes</H2>
            <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "#2d2d2d" }}>
              <table className="w-full text-left border-collapse">
                <thead style={{ background: "#252526" }}>
                  <tr>
                    {["Status", "Condition", "Resolution"].map((h) => (
                      <th key={h} className="px-4 py-2 text-[11px] uppercase tracking-wider font-semibold" style={{ color: "#6a6a6a" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["400", "Invalid JSON / missing URL", "Check request body format."],
                    ["400", "SSRF check failed", "URL resolves to a private or reserved IP. Use a public HTTPS URL."],
                    ["401", "Missing or invalid API key", "Set X-API-Key or sign in via the web UI."],
                    ["403", "Org not in allowlist", "Check ALLOWED_ORG_IDS configuration or X-Organization-Id header."],
                    ["403", "URL analysis disabled", "Set ALLOW_URL_ANALYSIS=true or use file upload."],
                    ["413", "File too large", "Max 500 MB for direct upload. Use the URL-based workflow for larger files."],
                    ["415", "Unsupported MIME type", "Check the list of supported formats above."],
                    ["429", "Rate limit exceeded", "Back off and retry after the Retry-After header value (seconds)."],
                    ["500", "Analysis failed", "Include the X-Request-Id header value when contacting support."],
                  ].map(([status, condition, resolution]) => (
                    <tr key={condition} className="border-b" style={{ borderColor: "#2d2d2d" }}>
                      <td className="px-4 py-3 font-mono text-[13px] whitespace-nowrap" style={{ color: "#f85149" }}>{status}</td>
                      <td className="px-4 py-3 text-[13px]" style={{ color: "#cccccc" }}>{condition}</td>
                      <td className="px-4 py-3 text-[13px]" style={{ color: "#9e9e9e" }}>{resolution}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          {/* ── Environment reference ── */}
          <Section id="env">
            <H2>Environment Reference</H2>
            <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "#2d2d2d" }}>
              <table className="w-full text-left border-collapse">
                <thead style={{ background: "#252526" }}>
                  <tr>
                    {["Variable", "Default", "Description"].map((h) => (
                      <th key={h} className="px-4 py-2 text-[11px] uppercase tracking-wider font-semibold" style={{ color: "#6a6a6a" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["PROVENANCE_API_KEY",        "—",       "Server API key (≥32 chars). Required for api_key auth mode."],
                    ["PROVENANCE_AUTH_MODE",       "api_key_or_session", "api_key | session | api_key_or_session"],
                    ["AUTH_SECRET",               "—",       "NextAuth.js session secret. Required when session auth is used."],
                    ["AUTH_OIDC_ISSUER",           "—",       "OIDC provider issuer URL (Okta, Azure AD, Ping, etc.)."],
                    ["AUTH_OIDC_CLIENT_ID",        "—",       "OIDC client ID."],
                    ["AUTH_OIDC_CLIENT_SECRET",    "—",       "OIDC client secret."],
                    ["AUTH_ORG_CLAIM",             "org_id",  "JWT claim used for tenant routing."],
                    ["AUTH_GITHUB_ID",             "—",       "GitHub OAuth app ID (optional)."],
                    ["AUTH_GITHUB_SECRET",         "—",       "GitHub OAuth app secret (optional)."],
                    ["ALLOWED_ORG_IDS",            "—",       "Comma-separated org ID allowlist. Empty = allow all authenticated users."],
                    ["ALLOW_URL_ANALYSIS",         "false (prod)", "Enable POST /api/analyze with {url: ...} body."],
                    ["BLOB_READ_WRITE_TOKEN",       "—",       "Vercel Blob token. Enables server-side report persistence and GET /api/reports."],
                    ["WEBHOOK_SIGNING_SECRET",      "—",       "HMAC-SHA256 secret for signing webhook payloads."],
                    ["UPSTASH_REDIS_REST_URL",      "—",       "Upstash Redis URL for distributed rate limiting (multi-instance deployments)."],
                    ["UPSTASH_REDIS_REST_TOKEN",    "—",       "Upstash Redis token."],
                    ["RATE_LIMIT_WINDOW_MS",        "60000",   "Rate limit sliding window in milliseconds."],
                    ["RATE_LIMIT_MAX_REQUESTS",     "60",      "Max requests per client per window."],
                    ["AUDIT_LOG",                   "true",    "Emit structured JSON audit events to stdout."],
                  ].map(([v, d, desc]) => (
                    <tr key={v} className="border-b" style={{ borderColor: "#2d2d2d" }}>
                      <td className="px-4 py-3 font-mono text-[12px] whitespace-nowrap" style={{ color: "#ce9178" }}>{v}</td>
                      <td className="px-4 py-3 font-mono text-[12px] whitespace-nowrap" style={{ color: "#4ec9b0" }}>{d}</td>
                      <td className="px-4 py-3 text-[13px]" style={{ color: "#9e9e9e" }}>{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </main>
      </div>
    </div>
  );
}
