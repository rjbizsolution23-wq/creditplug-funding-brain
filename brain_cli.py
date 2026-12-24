"""
Funding & Underwriting Brain CLI
================================
Usage:
  python funding_brain/brain_cli.py build
  python funding_brain/brain_cli.py stats
  python funding_brain/brain_cli.py ask "SBA SBSS sunset rules and Cashera"
  python funding_brain/brain_cli.py match --profile client.json
  python funding_brain/brain_cli.py parse-bank statement.pdf
  python funding_brain/brain_cli.py parse-credit report.pdf
  python funding_brain/brain_cli.py lenders --status active
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import brain_engine as be  # noqa: E402
import underwriting_engine as ue  # noqa: E402


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="funding-brain", description="Credit Plug + Fact-Checked Underwriting Brain & Loan Matcher")
    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("build", help="Rebuild funding_brain.db SQLite FTS5 index")
    sub.add_parser("stats", help="Show corpus stats")

    p_ask = sub.add_parser("ask", help="Query 1,666 videos, 174 sources, 49 lenders & wiki/ADRs")
    p_ask.add_argument("query")
    p_ask.add_argument("--limit", type=int, default=6)

    p_cp = sub.add_parser("context-pack", help="Build a compact Smart-Zone (<3K tok) Markdown context pack")
    p_cp.add_argument("task")
    p_cp.add_argument("--max-chars", type=int, default=10000)

    sub.add_parser("lint", help="Run deterministic repo, wiki-link, schema & quarantine linter (ADR-002)")

    p_match = sub.add_parser("match", help="Match a client JSON profile against all 42+ lenders & rules")
    p_match.add_argument("--profile", required=True, help="Path to client profile JSON")

    p_bank = sub.add_parser("parse-bank", help="Parse PDF/TXT business bank statement for red flags & metrics")
    p_bank.add_argument("path")

    p_cred = sub.add_parser("parse-credit", help="Parse PDF/TXT credit report for scores, util, collections & inquiries")
    p_cred.add_argument("path")

    p_lnd = sub.add_parser("lenders", help="List structured lenders")
    p_lnd.add_argument("--status", choices=["active", "defunct", "all"], default="active")

    args = parser.parse_args(argv)

    if args.cmd == "build":
        print(json.dumps(be.build_brain(), indent=2))
        return 0
    if args.cmd == "stats":
        print(json.dumps(be.get_stats(), indent=2))
        return 0
    if args.cmd == "ask":
        print(json.dumps(be.ask_brain(args.query, limit=args.limit), indent=2, ensure_ascii=False))
        return 0
    if args.cmd == "context-pack":
        print(be.context_pack(args.task, max_chars=args.max_chars))
        return 0
    if args.cmd == "lint":
        res = be.lint_brain()
        print(json.dumps(res, indent=2))
        return 0 if res["ok"] else 1
    if args.cmd == "match":
        profile = json.loads(Path(args.profile).read_text(encoding="utf-8"))
        print(json.dumps(ue.match_client(profile), indent=2, ensure_ascii=False))
        return 0
    if args.cmd == "parse-bank":
        txt = ue.extract_text_from_file(Path(args.path))
        print(json.dumps(ue.parse_bank_statement_text(txt), indent=2))
        return 0
    if args.cmd == "parse-credit":
        txt = ue.extract_text_from_file(Path(args.path))
        print(json.dumps(ue.parse_credit_report_text(txt), indent=2))
        return 0
    if args.cmd == "lenders":
        lnds = ue.load_lenders()
        if args.status != "all":
            lnds = [l for l in lnds if l.get("status") == args.status]
        print(json.dumps(lnds, indent=2))
        return 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
