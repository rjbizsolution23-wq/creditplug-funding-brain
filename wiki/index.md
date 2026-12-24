# Funding Brain Wiki Index (`wiki/index.md`)

> **Karpathy LLM Wiki Rule:** Load this tiny index FIRST instead of stuffing full files into context. Pull only the single page or ADR you need (keeps sessions inside the Smart Zone `<150K` tokens).

## Compiled Knowledge Pages (`wiki/`)

| Page | Purpose | Est. Size |
| :--- | :--- | :--- |
| [glossary.md](glossary.md) | Canonical DDD ubiquitous language (45+ underwriting, bureau & legal terms) | ~8 KB |
| [fact-check-audit.md](fact-check-audit.md) | 2026 primary-source audit (SBSS sunset, SOP 50 10 8.1, CA/NY laws, defunct lenders) | ~9 KB |
| [data-points-schema.md](data-points-schema.md) | 5-layer client underwriting intake schema & checklist | ~6 KB |
| [credit-plug-dossier.md](credit-plug-dossier.md) | 1,666-video `@creditplug` breakdown, CU S–D tiers & 113 extracted links | ~6 KB |
| [recent-2026-corpus.md](recent-2026-corpus.md) | 47 public 2026 Credit Plug plays & analyses | ~46 KB |
| [approval-playbook.md](approval-playbook.md) | Evidence hierarchy (`A1`–`D`), 60-field taxonomy, FCRA/ECOA/Reg Z/CROA & 12 roles | ~12 KB |
| [knowledge-directory.md](knowledge-directory.md) | Readable index of 174 curated US lending sources (74 channels, 14 videos, 86 refs) | ~30 KB |
| [research-agent-spec.md](research-agent-spec.md) | Portable US lending research agent prompt & output contract | ~3 KB |
| [log.md](log.md) | Append-only chronological ledger of builds, fact-checks, migrations & deploys | ~2 KB |

## Architectural Decision Records (`docs/adr/`)

| ADR | Decision |
| :--- | :--- |
| [001-progressive-disclosure-and-smart-zone.md](../docs/adr/001-progressive-disclosure-and-smart-zone.md) | Keep `AGENTS.md` `<60` lines; pull knowledge via `context-pack` & FTS5 |
| [002-deterministic-rules-over-prose.md](../docs/adr/002-deterministic-rules-over-prose.md) | Enforce lender matching, red flags, defunct quarantine & integrity via code/tests |
| [003-evidence-hierarchy-a1-to-d.md](../docs/adr/003-evidence-hierarchy-a1-to-d.md) | Rank evidence `A1 > A2 > B > C > D`; official written terms always override |
| [004-zero-leak-client-pdf-and-glba.md](../docs/adr/004-zero-leak-client-pdf-and-glba.md) | Extract PDFs client-side (`pdf.js`); keep secrets encrypted; enforce GLBA posture |
| [005-dual-edge-and-local-architecture.md](../docs/adr/005-dual-edge-and-local-architecture.md) | Single `data/` truth shared by Cloudflare Edge Worker + local SQLite/MCP/CLI |

## Structured Data (`data/`) — Single Source of Truth

| File | Contents |
| :--- | :--- |
| [lender_matrix.json](../data/lender_matrix.json) | 49 lenders (43 active + 6 quarantined defunct) |
| [underwriting_rules.json](../data/underwriting_rules.json) | SBA 2026 rules, NAICS 13 CFR 120.110, 11-state laws, velocity & red-flag regexes |
| [rj_source_registry.json](../data/rj_source_registry.json) | 174 curated US lending records (`A1`: 76, `A2`: 23, `B`: 7, `C`: 65, `D`: 3) |
| [rj_source_registry.csv](../data/rj_source_registry.csv) | Spreadsheet export of the 174-source registry |
| [rj_data_point_template.csv](../data/rj_data_point_template.csv) | Canonical 60-column DP observation template |
| [recent_2026_videos.json](../data/recent_2026_videos.json) | 47 public 2026 `@creditplug` videos |
| [corpus_compact.json](../data/corpus_compact.json) | 1,666 `@creditplug` videos + 148 deep metadata descriptions |
