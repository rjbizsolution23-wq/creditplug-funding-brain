"""
Standalone FastMCP Stdio Server — Funding & Underwriting Agent Brain (8 Tools)
==============================================================================
  1. funding_ask              — Search 1,666 Credit Plug videos, fact-checks, lenders & underwriting rules
  2. funding_match_client     — Match a client JSON profile against all 42+ lenders + build sequence stack
  3. funding_parse_bank_stmt  — Extract NSFs, MCA debits, ADB, deposits, gambling/crypto & transfer loops from PDF/TXT
  4. funding_parse_credit_rpt — Extract FICO, utilization, collections, charge-offs & inquiries from PDF/TXT
  5. funding_check_naics      — Check SBA 13 CFR 120.110 eligibility & high-risk NAICS flags
  6. funding_check_state_law  — Check 11-state Commercial Financing Disclosure Laws & CA/NY APR mandate
  7. funding_list_lenders     — Filter active vs quarantined/defunct lenders
  8. funding_fact_check_rules — Return current 2026 SBA/velocity/disclosure/prohibited-practice rules
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Optional

from mcp.server.fastmcp import FastMCP

sys.path.insert(0, str(Path(__file__).resolve().parent))
import brain_engine as be  # noqa: E402
import underwriting_engine as ue  # noqa: E402

mcp = FastMCP("CreditPlug-FundingBrain")


@mcp.tool()
def funding_ask(query: str, limit: int = 6) -> str:
    """Search 1,666 Credit Plug videos, 174 curated sources (A1-D), fact-checks, 49 lenders, and wiki/ADRs."""
    return json.dumps(be.ask_brain(query, limit=limit), indent=2, ensure_ascii=False)


@mcp.tool()
def funding_context_pack(task: str, max_chars: int = 10000) -> str:
    """Return a compact Smart-Zone (<3K tokens) Markdown context pack for any funding or underwriting task."""
    return be.context_pack(task, max_chars=max_chars)


@mcp.tool()
def funding_match_client(profile_json: str) -> str:
    """Match a client credit + business + bank statement JSON profile against all 42+ fact-checked lenders."""
    profile = json.loads(profile_json)
    return json.dumps(ue.match_client(profile), indent=2, ensure_ascii=False)


@mcp.tool()
def funding_parse_bank_stmt(file_path: str) -> str:
    """Parse a PDF or text business bank statement for deposits, ADB, NSFs, MCA debits, gambling, crypto, and transfer loops."""
    txt = ue.extract_text_from_file(Path(file_path))
    return json.dumps(ue.parse_bank_statement_text(txt), indent=2)


@mcp.tool()
def funding_parse_credit_rpt(file_path: str) -> str:
    """Parse a PDF or text credit report for FICO scores, utilization, collections, charge-offs, late marks, and inquiries."""
    txt = ue.extract_text_from_file(Path(file_path))
    return json.dumps(ue.parse_credit_report_text(txt), indent=2)


@mcp.tool()
def funding_check_naics(naics_code: str) -> str:
    """Check if a NAICS code is SBA-ineligible (13 CFR 120.110) or high-risk."""
    return json.dumps(ue._check_naics(naics_code, ue.load_rules()), indent=2)


@mcp.tool()
def funding_check_state_law(state_code: str) -> str:
    """Check state commercial financing disclosure laws & whether estimated APR is mandatory on MCAs."""
    st = state_code.upper().strip()
    laws = ue.load_rules()["commercial_financing_disclosure_laws"]
    return json.dumps({"state": st, "covered": st in laws, "details": laws.get(st, {"notes": "No state commercial disclosure statute on file."})}, indent=2)


@mcp.tool()
def funding_list_lenders(status: str = "active", category: Optional[str] = None) -> str:
    """List structured lenders filtered by status ('active', 'defunct', 'all') and optional category."""
    lnds = ue.load_lenders()
    if status != "all":
        lnds = [l for l in lnds if l.get("status") == status]
    if category:
        lnds = [l for l in lnds if l.get("category") == category]
    return json.dumps(lnds, indent=2)


@mcp.tool()
def funding_fact_check_rules() -> str:
    """Return 2026 SBA rules (SBSS sunset, SOP 50 10 8.1), issuer velocity rules, state disclosure laws, and illegal-practice bans."""
    return json.dumps(ue.load_rules(), indent=2)


if __name__ == "__main__":
    if not be.DEFAULT_DB_PATH.exists():
        be.build_brain()
    mcp.run()
