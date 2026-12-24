# ADR-003: Evidence Hierarchy (`A1` → `A2` → `B` → `C` → `D`)

- **Status:** Accepted (2026-12-24)
- **Context:** Creator videos (Tier C) and community data points (Tier D) contain sponsored claims, outdated rules, and survivorship bias.
- **Decision:** Tag every source in `data/rj_source_registry.json` with an explicit evidence tier (`A1` official written rule, `A2` institutional video, `B` editorial synthesis, `C` creator/training, `D` community self-report). Official `A1` written terms override lower tiers. Unpublished rules are labeled `UNKNOWN`. Never extrapolate population approval rates from anecdotes.
- **Consequences:** Clean separation between verified underwriting policy and discovery signals.
