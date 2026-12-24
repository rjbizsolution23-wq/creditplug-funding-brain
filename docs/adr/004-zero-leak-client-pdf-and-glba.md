# ADR-004: Zero-Leak Client PDF Extraction & GLBA Posture

- **Status:** Accepted (2026-12-24)
- **Context:** Bank statements, credit reports, and EIN letters carry sensitive Nonpublic Personal Information (NPI) governed by the FTC GLBA Safeguards Rule (16 CFR Part 314).
- **Decision:** Extract text-PDF contents locally in the user's browser via `pdf.js` so raw PDFs are never uploaded to servers by default. Only invoke server-side `env.AI.toMarkdown()` OCR when the user explicitly submits a scan. Store secrets strictly in Wrangler encrypted secrets (never in source/git). Log mutations in D1 `audit_log`. Protect broker dashboards with Cloudflare Access (MFA) and public intake forms with Turnstile.
- **Consequences:** Dramatically lower data-breach surface and clear audit trail.
