# ADR-001: Progressive Disclosure & Smart Zone (`<150K` Tokens)

- **Status:** Accepted (2026-12-24)
- **Context:** Large monolithic instruction files and dumping full JSON/Markdown corpora into agent prompts degrades reasoning quality and burns token budgets.
- **Decision:** Keep `AGENTS.md` strictly `<60` lines as a minimal router. Store compiled knowledge in `wiki/` behind `wiki/index.md`, and fetch only task-relevant slices via `funding-brain context-pack "<task>"` or MCP `funding_context_pack`.
- **Consequences:** Faster, sharper agent responses with lower token usage and fewer hallucinations.
