# Funding & Underwriting Agent Brain (`funding_brain/`)

> **Design Rule:** Keep this root file ultra-minimal (Smart Zone `<150K` tokens). Load skills, lender rules, fact-checks, and video intelligence **on demand**.

## Quick Routing Map

| Need | Location / Command |
| :--- | :--- |
| **Underwriting & Lending Glossary (45+ terms)** | [`glossary.md`](glossary.md) |
| **Fact-Check Audit Log (SBA, Bureaus, Myths, Defunct Lenders)** | [`FACT_CHECK_AUDIT_LOG.md`](FACT_CHECK_AUDIT_LOG.md) |
| **Complete Credit Plug Dossier (1,666 videos + `xM9yT8fdtxk`)** | [`CREDIT_PLUG_MASTER_DOSSIER_2026.md`](CREDIT_PLUG_MASTER_DOSSIER_2026.md) |
| **All Required Data Points & JSON Input Schema** | [`DATA_POINTS_AND_INPUT_SCHEMA.md`](DATA_POINTS_AND_INPUT_SCHEMA.md) |
| **Structured 42+ Lender Matrix** | [`data/lender_matrix.json`](data/lender_matrix.json) |
| **NAICS, SBA, Bureau Velocity & State Disclosure Rules** | [`data/underwriting_rules.json`](data/underwriting_rules.json) |
| **4 Executable Skills (`SKILL.md`)** | [`skills/`](skills/) |
| **Match Client Credit + Bank Statements (CLI)** | `python funding_brain/brain_cli.py match --profile <client.json>` |
| **Parse PDF Bank Statement / Credit Text** | `python funding_brain/brain_cli.py parse-bank <file.pdf|txt>` |
| **Hybrid Brain Search (CLI)** | `python funding_brain/brain_cli.py ask "<query>"` |
| **FastMCP Server (8 Tools)** | `python funding_brain/mcp_brain_server.py` |

## Non-Negotiable Compliance & Fact-Check Rules
1. **Never recommend defunct/bankrupt lenders** (`Sable`, `BlockFi`, `SeedFi`, `TomoCredit`, `Summa Office Supplies`, `LightStream` standalone personal loans). Always verify `status == "active"`.
2. **Never advise illegal credit practices** (CPNs = federal bank fraud/felony; hiding debt or fabricating income/documents = loan/bank fraud; fake §609/Metro-2 "guaranteed deletion" claims violate CROA/FTC).
3. **Reflect 2026 SBA Rules:** Mandatory **FICO SBSS sunset March 1, 2026**; **SOP 50 10 8.1** effective October 1, 2026.
4. **Apply State Commercial Financing Disclosures:** Flag CA & NY mandatory **estimated APR** disclosures on MCAs/sales-based financing, plus FL/GA/VA/UT/CT/KS/MO/TX/LA rules.
5. **Treat MCAs honestly:** Label Merchant Cash Advances (`Cashera Instant`, `Bitty Advance`, `Credibly`, etc.) as **purchases of future receivables** with factor rates (often high effective APR) — never as low-cost loans.
