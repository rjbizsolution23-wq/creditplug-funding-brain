# Funding & Underwriting Agent Brain (`funding_brain/`)

A fact-checked **Business Funding, Credit Report & Bank Statement Underwriting Corpus + Matcher Engine** built from **Credit Plug's full 1,666-video YouTube channel (`@creditplug`)** + the seed video [`xM9yT8fdtxk`](https://www.youtube.com/watch?v=xM9yT8fdtxk) (*Cashera Instant*), cross-verified against official 2026 primary sources (`sba.gov`, `ecfr.gov`, `sec.gov`, `ftc.gov`, `cfpb.gov`, and lender disclosures).

- **Live Cloudflare Edge Portal:** https://funding.rjbusinesssolutions.org (`https://funding-brain-portal.rickjefferson.workers.dev`)
- **GitHub:** https://github.com/rjbizsolution23-wq/creditplug-funding-brain
- **License:** MIT

## Quick Commands

```powershell
# Rebuild SQLite WAL + FTS5 Brain
python funding_brain/brain_cli.py build

# Search 1,666 videos, fact-checks, 49 lenders & rules
python funding_brain/brain_cli.py ask "SBA SBSS sunset Cashera"

# Match a client credit report + bank statements profile against all 49 lenders
python funding_brain/brain_cli.py match --profile funding_brain/examples/sample_client_profile.json

# Parse a real PDF/TXT business bank statement for NSFs, MCA debits, ADB & gambling/crypto flags
python funding_brain/brain_cli.py parse-bank path/to/statement.pdf

# Parse a real PDF/TXT credit report for FICO scores, utilization, collections & inquiries
python funding_brain/brain_cli.py parse-credit path/to/credit_report.pdf

# Deploy the Cloudflare Edge Portal & API (no localhost needed)
wrangler deploy --config funding_brain/cloudflare/wrangler.jsonc
wrangler secret put WEBHOOK_SECRET --config funding_brain/cloudflare/wrangler.jsonc

# (Optional) Launch local FastAPI portal instead (http://127.0.0.1:8090)
python funding_brain/portal_server.py

# Wire globally (4 skills x 4 agent dirs, 8-tool MCP server, global rule, funding-brain CLI)
python funding_brain/install_global.py

# Run automated verification suite
pytest funding_brain/tests/test_funding_brain.py -v
```

## Cloudflare Edge Portal & CRM Integration

- **Live Cloudflare Worker (`cloudflare/`):** Deployed at `https://funding.rjbusinesssolutions.org` (also on `https://funding-brain-portal.rickjefferson.workers.dev`, 8–10 ms startup, 173 KiB gzipped). Uses browser-side `pdf.js` so raw bank statement & credit report PDFs are parsed locally in the browser and never leave the user's device, then scored deterministically on Cloudflare Edge against all 49 lenders, 2026 SBA rules, and 11-state disclosure laws.
  - Endpoints: `GET /`, `GET /health`, `GET /api/lenders`, `GET /api/rules`, `GET /api/ask?q=...`, `POST /api/parse-bank`, `POST /api/parse-credit`, `POST /api/match`, `POST /api/push-crm`.
  - Live CRM push targets `https://crm.rjbusinesssolutions.org/api/webhook/activity` using the encrypted `WEBHOOK_SECRET` Worker secret.
- **Local FastAPI Portal (`portal_server.py`):** Optional local fallback running on `http://127.0.0.1:8090` with the same API surface.
- **RJ Sovereign CRM Bridge (`crm_bridge.py`):** Posts scored underwriting results to `http://127.0.0.1:8040/api/webhook/activity` (with `X-Webhook-Secret`), and automatically falls back to `data/crm_outbox.jsonl` if the CRM server is offline.
- **Native CRM Endpoint:** In `rj_sovereign_crm/engine/crm_pipeline_bridge.py`, `"Business Funding & Credit Advisory"` is registered in `NICHE_BLUEPRINTS` and `POST /api/funding/underwrite` runs the deterministic matcher and auto-creates a scored Deal + Activity entry.

## Global Wiring (`install_global.py`)

Idempotently installs:
- **4 `SKILL.md` modules** (`underwrite-client-funding`, `bank-statement-forensics`, `credit-profile-optimizer`, `funding-sequence-architect`) into `~/.agents/skills`, `~/.gemini/config/skills`, `~/.claude/skills`, and `~/.codex/skills`.
- **8-tool FastMCP Server (`creditplug-funding-brain`)** into Antigravity (`~/.gemini/config/mcp_config.json`), Cursor (`~/.cursor/mcp.json`), Codex (`~/.codex/config.toml`), and Claude Code (`claude mcp add -s user`). Existing config files are backed up as `.bak_*` before edits.
- **Global rule:** `~/.gemini/config/rules/creditplug-funding-brain.md`.
- **Global CLI shim:** `funding-brain` in `~/.local/bin` and Python `Scripts`.

## Key Files
- [`AGENTS.md`](AGENTS.md) — Minimal router & compliance guardrails
- [`glossary.md`](glossary.md) — 45+ canonical underwriting/bureau/legal terms
- [`RJ_CREDIT_APPROVAL_PLAYBOOK.md`](RJ_CREDIT_APPROVAL_PLAYBOOK.md) — Evidence hierarchy (`A1`–`D`), 60-field taxonomy, FCRA/ECOA/Reg Z/CROA boundaries, 12 agent roles & freshness cadence
- [`RJ_CREDIT_APPROVAL_KNOWLEDGE_DIRECTORY.md`](RJ_CREDIT_APPROVAL_KNOWLEDGE_DIRECTORY.md) — Full 174-source directory (74 YouTube channels, 14 videos, 86 written references)
- [`RJ_CREDIT_APPROVAL_RESEARCH_AGENT.md`](RJ_CREDIT_APPROVAL_RESEARCH_AGENT.md) — Portable lending research agent spec
- [`data/rj_source_registry.json`](data/rj_source_registry.json) / [`rj_source_registry.csv`](data/rj_source_registry.csv) — 174 curated US lending records (Tiers `A1`–`D`)
- [`data/rj_data_point_template.csv`](data/rj_data_point_template.csv) — Canonical 60-column DP observation template
- [`FACT_CHECK_AUDIT_LOG.md`](FACT_CHECK_AUDIT_LOG.md) — Full 2026 verification audit (SBSS sunset, SOP 50 10 8.1, CA/NY disclosures, defunct lenders & fraud myths)
- [`RECENT_2026_CORPUS.md`](RECENT_2026_CORPUS.md) — Dedicated 2026-only corpus covering 47 public 2026 videos
- [`CREDIT_PLUG_MASTER_DOSSIER_2026.md`](CREDIT_PLUG_MASTER_DOSSIER_2026.md) — 1,666-video channel breakdown, CU S–D tier list & 113 links
- [`DATA_POINTS_AND_INPUT_SCHEMA.md`](DATA_POINTS_AND_INPUT_SCHEMA.md) — Complete 5-layer intake checklist & schema
- [`data/lender_matrix.json`](data/lender_matrix.json) — 49 lenders (43 active + 6 quarantined defunct)
- [`data/underwriting_rules.json`](data/underwriting_rules.json) — SBA 13 CFR § 120.110, high-risk NAICS, 11-state disclosure laws, issuer velocity rules & bank red-flag regexes
- [`cloudflare/`](cloudflare/) — Production Cloudflare Worker (`funding.rjbusinesssolutions.org`: D1, R2, Workers AI 5-Agent Council, `toMarkdown` Edge OCR, What-If Simulator, CA/NY APR Disclosures, Magic-Link Intake, 174-Source Intel Explorer)
- [`underwriting_engine.py`](underwriting_engine.py) — Deterministic PDF/text parser + loan matcher + funding sequencer
- [`portal_server.py`](portal_server.py) — Optional local FastAPI dark-mode PDF upload portal (`http://127.0.0.1:8090`)
- [`crm_bridge.py`](crm_bridge.py) — CRM webhook dispatcher with JSONL outbox fallback
- [`install_global.py`](install_global.py) — Idempotent global installer for skills, MCP, rule & CLI shim
- [`mcp_brain_server.py`](mcp_brain_server.py) — 8-tool FastMCP stdio server
