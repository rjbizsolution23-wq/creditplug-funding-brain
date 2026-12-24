# ADR-005: Dual Edge + Local Single Source of Truth

- **Status:** Accepted (2026-12-24)
- **Context:** Duplicating lender lists or rules between Python (local MCP/CLI) and TypeScript (Cloudflare Edge) causes drift.
- **Decision:** Store ALL structured truth exclusively under `data/` (`lender_matrix.json`, `underwriting_rules.json`, `rj_source_registry.json`, `corpus_compact.json`, `recent_2026_videos.json`). Both Python (`brain_engine.py`, `underwriting_engine.py`) and Cloudflare Workers (`cloudflare/src/*`) import directly from `data/`.
- **Consequences:** Updating one JSON file upgrades the local CLI, MCP server, FastAPI portal, and global Cloudflare Edge portal simultaneously.
