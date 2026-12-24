# RJ Sovereign Funding & Underwriting Agent Brain (`funding_brain/`)

A fact-checked **Business Funding, Credit Report & Bank Statement Underwriting OS** combining **Credit Plug's 1,666-video catalog (`@creditplug`)** + the **174-source RJ Credit Approval Intelligence Registry (`A1`–`D`)**, structured using **Andrej Karpathy's LLM Wiki (`wiki/index.md` + `wiki/log.md`)** and **Matt Pocock's Deep Modules, Smart-Zone Progressive Disclosure (`<150K`), ADRs (`docs/adr/`), and Deterministic Linters (`funding-brain lint`)**.

- **Live Cloudflare Edge Portal:** https://funding.rjbusinesssolutions.org (`https://funding-brain-portal.rickjefferson.workers.dev`)
- **GitHub:** https://github.com/rjbizsolution23-wq/creditplug-funding-brain
- **License:** MIT

## Repository Architecture (Single Source of Truth)

```text
funding_brain/
├── AGENTS.md                 # Thin Smart-Zone router (<60 lines — ADR-001)
├── wiki/                     # Karpathy LLM Wiki (load index.md first!)
│   ├── index.md              # Master catalog of all pages, ADRs & data files
│   ├── log.md                # Append-only chronological build & deploy ledger
│   ├── glossary.md           # 45+ canonical underwriting/bureau/legal terms
│   ├── fact-check-audit.md   # 2026 SBA/disclosure audit & defunct quarantine
│   ├── data-points-schema.md # 5-layer client underwriting intake checklist
│   ├── credit-plug-dossier.md# 1,666-video channel breakdown & CU S–D tiers
│   ├── recent-2026-corpus.md # 47 public 2026 @creditplug plays
│   ├── approval-playbook.md  # Evidence hierarchy A1–D, FCRA/ECOA/Reg Z/CROA & 12 roles
│   ├── knowledge-directory.md# Readable 174-source directory
│   └── research-agent-spec.md# Portable US lending research agent contract
├── docs/adr/                 # 5 Architectural Decision Records (ADR-001..005)
├── data/                     # Single Source of Truth (shared by Python & Cloudflare Edge)
│   ├── lender_matrix.json    # 49 lenders (43 active + 6 quarantined defunct)
│   ├── underwriting_rules.json # SBA 2026, NAICS 13 CFR 120.110, 11-state laws, velocity
│   ├── rj_source_registry.json / .csv # 174 curated US sources (A1–D)
│   ├── rj_data_point_template.csv     # Canonical 60-column DP observation template
│   ├── recent_2026_videos.json        # 47 public 2026 videos
│   └── corpus_compact.json            # 1,666 videos + 148 deep metadata
├── skills/                   # 4 executable SKILL.md agent workflows
├── cloudflare/               # Live Edge Portal (D1, R2, Workers AI 5-Agent Council, OCR)
├── tests/                    # Automated tests + deterministic integrity linter
├── brain_engine.py           # SQLite WAL + FTS5 + context_pack() + lint_brain()
├── underwriting_engine.py    # PDF/text parser + 49-lender matcher + sequencer
├── brain_cli.py              # Global `funding-brain` CLI
├── mcp_brain_server.py       # 9-tool FastMCP stdio server
├── crm_bridge.py             # RJ Sovereign CRM webhook + JSONL outbox fallback
├── portal_server.py          # Optional local FastAPI portal (:8090)
└── install_global.py         # Idempotent installer (skills, MCP, global rule, CLI shim)
```

## Quick Commands

```powershell
# Smart-Zone context pack (<3K tokens) for any task
funding-brain context-pack "Cashera CA gig worker MCA APR"

# Deterministic schema, defunct-quarantine, A1 URL & wiki-link linter (ADR-002)
funding-brain lint

# Rebuild SQLite WAL + FTS5 index (1,666 videos, 174 sources, 49 lenders, wiki & ADRs)
funding-brain build

# Hybrid search across videos, curated sources (A1-D), lenders, wiki & ADRs
funding-brain ask "SBA SBSS sunset Experian FCRA"

# Match a client profile against all 49 lenders + build sequence stack
funding-brain match --profile funding_brain/examples/sample_client_profile.json

# Run full test & integrity suite
pytest funding_brain/tests -v

# Deploy live Cloudflare Edge Portal (custom domain + D1 + R2 + Workers AI + cron)
wrangler deploy --config funding_brain/cloudflare/wrangler.jsonc
```

## Live Cloudflare Edge Features (`https://funding.rjbusinesssolutions.org`)
- **Zero-leak browser PDF parsing** (`pdf.js`) + **Edge OCR** (`env.AI.toMarkdown()`) for scans/photos
- **Multi-document auto-classifier** (`/api/analyze-docs`) + **Statement Math Reconciliation**
- **Top 10 Highest-Confidence Money Spotlight** + **What-If Simulator** (`/api/what-if`)
- **5-Agent Sovereign Underwriting Council** + **Grounded Copilot Chat** (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`)
- **CA/NY/TX/FL Commercial Financing Disclosure & APR Calculator** (`/api/disclosure/calculate` → R2/D1 archive)
- **D1 Deal Vault, Expiring Magic-Link Client Intake (`/intake/:token`), 60-col DP Observations & Audit Log**
- **174-Source Intelligence Explorer** (`/api/sources`, `/api/sources/template.csv`) + **Monday Freshness Cron**
- **Live CRM Webhook:** pushes deals straight to `https://crm.rjbusinesssolutions.org/api/webhook/activity` (encrypted `WEBHOOK_SECRET`)
