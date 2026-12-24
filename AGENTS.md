# Funding & Underwriting Agent Brain (`funding_brain/`)

> **Smart-Zone Router (`<60` lines — ADR-001):** Read [`wiki/index.md`](wiki/index.md) or call `funding-brain context-pack "<task>"` instead of loading full docs.

## Routing Map

| Need | Pointer |
| :--- | :--- |
| **Master Wiki Catalog (start here)** | [`wiki/index.md`](wiki/index.md) · ledger: [`wiki/log.md`](wiki/log.md) |
| **Architecture Decisions (5 ADRs)** | [`docs/adr/`](docs/adr/) |
| **Structured Truth (`data/`)** | `lender_matrix.json` (49) · `underwriting_rules.json` · `rj_source_registry.json` (174, `A1`–`D`) · `corpus_compact.json` (1,666) |
| **4 Executable Skills** | [`skills/`](skills/) (`underwrite-client-funding`, `bank-statement-forensics`, `credit-profile-optimizer`, `funding-sequence-architect`) |
| **Live Cloudflare Edge Portal** | `https://funding.rjbusinesssolutions.org` ([`cloudflare/`](cloudflare/)) |
| **Context Pack (Smart Zone `<3K` tok)** | `funding-brain context-pack "<task>"` (MCP: `funding_context_pack`) |
| **Match / Parse / Ask / Lint (CLI)** | `funding-brain match --profile <json>` · `parse-bank <pdf>` · `ask "<q>"` · `lint` |
| **FastMCP Server (9 Tools)** | `python funding_brain/mcp_brain_server.py` |

## Non-Negotiable Guardrails (ADR-002 / ADR-003 / ADR-004)
1. **No defunct lenders:** Never recommend `Sable`, `BlockFi`, `SeedFi`, `TomoCredit`, `Summa Office Supplies`, or standalone `LightStream` (`status == "active"` only).
2. **Evidence hierarchy:** Official written `A1` rules override `A2`/`B`/`C`/`D` videos & community DPs; unpublished rules = `UNKNOWN`. Never extrapolate approval odds from anecdotes.
3. **Score separation & legal compliance:** Separate bureau + score model/version + as-of date. Enforce FCRA, ECOA/Reg B, TILA/Reg Z, CROA, FDCPA; reject CPNs, hiding debt, fake docs, and §609 myths.
4. **2026 SBA & disclosure rules:** FICO SBSS sunset **Mar 1, 2026**; SOP 50 10 8.1 **Oct 1, 2026**; mandatory estimated APR disclosure on MCAs in **CA & NY** (11 disclosure states tracked).
5. **MCAs honestly:** Label as purchases of future receivables with factor rates (often high effective APR), ranked strictly last.
