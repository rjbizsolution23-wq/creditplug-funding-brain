---
name: underwrite-client-funding
description: Analyze a client's personal/business credit report and 3-12 months of business bank statements against 42+ fact-checked lenders to output pre-qualified loans, cards, LOCs, SBA options, dollar estimates, bureau routing, and remediation steps.
---

# Underwrite Client Funding Workflow

1. **Collect / Parse Inputs:** Gather all fields in `DATA_POINTS_AND_INPUT_SCHEMA.md`. If given raw PDFs/TXT:
   - Run `python funding_brain/brain_cli.py parse-bank <statement.pdf>`
   - Run `python funding_brain/brain_cli.py parse-credit <report.pdf>`
2. **Run Deterministic Matcher:** Execute `python funding_brain/brain_cli.py match --profile <client.json>`.
3. **Verify Compliance Before Presenting:**
   - Never recommend quarantined defunct lenders (`Sable`, `BlockFi`, `SeedFi`, `TomoCredit`, `Summa Office`, `LightStream`).
   - Flag **CA & NY mandatory estimated APR disclosures** on MCAs and clearly warn when cost is high factor-rate capital.
   - Apply **2026 SBA rules** (SBSS sunset March 1, 2026; SOP 50 10 8.1; 13 CFR § 120.110 NAICS exclusions).
4. **Deliver Client Funding Stack:** Present **Tier 1 (No-PG/Soft-Pull)** → **Tier 2 (Prime Bureau-Diversified Cards/LOCs)** → **Tier 3 (Embedded/Revenue LOCs)** → **Tier 5 (SBA/Acquisition/DSCR)** → **Tier 4 (High-Cost MCA Last Resort)** plus the concrete **Remediation Plan** to unlock higher limits.
