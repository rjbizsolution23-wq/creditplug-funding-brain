# ADR-002: Deterministic Rules & Linters Over Prose

- **Status:** Accepted (2026-12-24)
- **Context:** Relying purely on LLM prompts to remember defunct lenders, Chase 5/24, SBA 13 CFR § 120.110, or schema validity leads to silent drift and risky recommendations.
- **Decision:** Encode all hard constraints inside deterministic modules (`underwriting_engine.py`, `cloudflare/src/underwriting.ts`, `disclosures.ts`) and enforce data/repo hygiene automatically via `tests/test_data_integrity.py` and `funding-brain lint`.
- **Consequences:** LLMs synthesize and explain; deterministic code decides eligibility, flags, and APR math.
