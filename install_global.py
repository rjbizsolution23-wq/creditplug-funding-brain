"""
Global Wiring Installer for Credit Plug Funding & Underwriting Brain
====================================================================
Idempotently wires globally across:
  1. Skills (4 SKILL.md modules) -> ~/.agents/skills, ~/.gemini/config/skills, ~/.claude/skills, ~/.codex/skills
  2. MCP Server (`creditplug-funding-brain`, 8 tools) ->
       - Antigravity: ~/.gemini/config/mcp_config.json
       - Cursor:      ~/.cursor/mcp.json
       - Codex:       ~/.codex/config.toml
       - Claude Code: `claude mcp add -s user ...`
  3. Global Progressive-Disclosure Rule -> ~/.gemini/config/rules/creditplug-funding-brain.md
  4. Global CLI Shim (`funding-brain`) -> ~/.local/bin/ and Python Scripts dir
"""

from __future__ import annotations

import datetime as dt
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

BRAIN_DIR = Path(__file__).resolve().parent
HOME = Path.home()
PY_EXE = sys.executable
MCP_SCRIPT = str(BRAIN_DIR / "mcp_brain_server.py")
CLI_SCRIPT = str(BRAIN_DIR / "brain_cli.py")
SERVER_KEY = "creditplug-funding-brain"


def backup_file(path: Path) -> None:
    if path.exists():
        ts = dt.datetime.now().strftime("%Y%m%d_%H%M%S")
        shutil.copy2(path, path.with_name(f"{path.name}.bak_{ts}"))


def wire_skills() -> dict:
    src = BRAIN_DIR / "skills"
    skill_dirs = sorted(p for p in src.iterdir() if p.is_dir() and (p / "SKILL.md").exists())
    targets = [
        HOME / ".agents" / "skills",
        HOME / ".gemini" / "config" / "skills",
        HOME / ".claude" / "skills",
        HOME / ".codex" / "skills",
    ]
    report = {}
    for root in targets:
        root.mkdir(parents=True, exist_ok=True)
        for sdir in skill_dirs:
            dest = root / sdir.name
            dest.mkdir(parents=True, exist_ok=True)
            shutil.copy2(sdir / "SKILL.md", dest / "SKILL.md")
        report[str(root)] = len(skill_dirs)
    return report


def wire_json_mcp(cfg: Path) -> str:
    cfg.parent.mkdir(parents=True, exist_ok=True)
    if cfg.exists():
        backup_file(cfg)
        data = json.loads(cfg.read_text(encoding="utf-8"))
    else:
        data = {}
    data.setdefault("mcpServers", {})[SERVER_KEY] = {"command": PY_EXE, "args": [MCP_SCRIPT]}
    cfg.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    return f"wired -> {cfg}"


def wire_codex_toml(toml: Path) -> str:
    toml.parent.mkdir(parents=True, exist_ok=True)
    existing = toml.read_text(encoding="utf-8") if toml.exists() else ""
    header = f"[mcp_servers.{SERVER_KEY}]"
    if header in existing:
        return f"already present -> {toml}"
    if toml.exists():
        backup_file(toml)
    py_t = PY_EXE.replace("\\", "\\\\")
    sc_t = MCP_SCRIPT.replace("\\", "\\\\")
    toml.write_text(existing.rstrip() + f'\n\n{header}\ncommand = "{py_t}"\nargs = ["{sc_t}"]\n', encoding="utf-8")
    return f"wired -> {toml}"


def wire_claude_cli() -> str:
    claude = shutil.which("claude")
    if not claude:
        return "skipped (claude CLI not on PATH)"
    subprocess.run([claude, "mcp", "remove", "-s", "user", SERVER_KEY], capture_output=True, text=True)
    p = subprocess.run([claude, "mcp", "add", "-s", "user", SERVER_KEY, "--", PY_EXE, MCP_SCRIPT], capture_output=True, text=True)
    return "wired (claude user scope)" if p.returncode == 0 else f"failed ({p.returncode}): {(p.stderr or p.stdout).strip()[:120]}"


def wire_global_rule() -> str:
    rdir = HOME / ".gemini" / "config" / "rules"
    rdir.mkdir(parents=True, exist_ok=True)
    rp = rdir / "creditplug-funding-brain.md"
    rp.write_text(
        f"""---
trigger: model_decision
description: Fact-checked Business Funding, Credit Report & Bank Statement Underwriting Brain (49 lenders, 2026 SBA SBSS sunset & SOP 50 10 8.1, 11-state disclosure laws, PDF bank/credit forensics, 1,666 @creditplug videos & 47 2026 plays).
---

# Global Funding & Underwriting Brain Router

When analyzing credit reports, business bank statements, SBA loans, business credit cards, LOCs, MCAs, or funding sequences:
- Query the global **`creditplug-funding-brain`** MCP server (`funding_ask`, `funding_match_client`, `funding_parse_bank_stmt`, `funding_parse_credit_rpt`, `funding_check_naics`, `funding_check_state_law`, `funding_list_lenders`, `funding_fact_check_rules`), OR run `funding-brain match --profile <client.json>`.
- Launch the local zero-leak PDF Upload Web Portal via `python "{BRAIN_DIR}\\portal_server.py"` (http://127.0.0.1:8090).
- **Mandatory Guardrails:** Never recommend defunct lenders (`Sable`, `BlockFi`, `SeedFi`, `TomoCredit`, `Summa`, `LightStream`); enforce **CA/NY estimated APR disclosures** on MCAs; reflect **2026 SBA SBSS sunset** & **SOP 50 10 8.1**; strictly reject CPNs, hiding liabilities, and §609/CROA fraud myths.
- Local Brain Root: `{BRAIN_DIR}`
""",
        encoding="utf-8",
    )
    return f"wired -> {rp}"


def wire_global_cli() -> list[str]:
    out = []
    for bdir in (HOME / ".local" / "bin", Path(PY_EXE).parent / "Scripts"):
        try:
            bdir.mkdir(parents=True, exist_ok=True)
            if os.name == "nt":
                shim = bdir / "funding-brain.cmd"
                shim.write_text(f'@echo off\r\n"{PY_EXE}" "{CLI_SCRIPT}" %*\r\n', encoding="utf-8")
            else:
                shim = bdir / "funding-brain"
                shim.write_text(f'#!/usr/bin/env bash\nexec "{PY_EXE}" "{CLI_SCRIPT}" "$@"\n', encoding="utf-8")
                shim.chmod(0o755)
            out.append(str(shim))
        except Exception as exc:
            out.append(f"skipped {bdir}: {exc}")
    return out


def main() -> int:
    sys.path.insert(0, str(BRAIN_DIR))
    import brain_engine as be  # noqa: E402

    stats = be.build_brain()
    print(
        json.dumps(
            {
                "brain_built": stats,
                "skills": wire_skills(),
                "mcp_antigravity": wire_json_mcp(HOME / ".gemini" / "config" / "mcp_config.json"),
                "mcp_cursor": wire_json_mcp(HOME / ".cursor" / "mcp.json"),
                "mcp_codex": wire_codex_toml(HOME / ".codex" / "config.toml"),
                "mcp_claude": wire_claude_cli(),
                "global_rule": wire_global_rule(),
                "global_cli": wire_global_cli(),
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
