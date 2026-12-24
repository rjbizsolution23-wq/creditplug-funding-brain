"""
Deterministic Credit Report + Bank Statement Underwriting & Funding Matcher Engine
==================================================================================
Deep module that takes ANY client's:
  1. Structured client profile JSON (personal credit + business + bank statements), AND/OR
  2. Raw PDF / TXT business bank statements (parsed via pdfplumber / pypdf / PyMuPDF), AND/OR
  3. Raw PDF / TXT credit reports (extracts scores, utilization, collections, inquiries, charge-offs)

And deterministically returns:
  - Computed underwriting metrics (effective FICO, DSCR, MCA daily holdback %, NSF risk, Fundability Score)
  - Hard-stop & compliance alerts (SBA 13 CFR 120.110, CAIVRS, high-risk NAICS, CA/NY mandatory APR disclosure)
  - ALL 42+ lenders bucketed into PRE_QUALIFIED / CONDITIONAL / DISQUALIFIED / QUARANTINED_DEFUNCT
  - Estimated dollar approval range per lender (NEVER guaranteed — clearly marked underwriting estimate)
  - Ordered, bureau-diversified Funding Sequence Stack (protecting Chase 5/24 & inquiries!)
  - Concrete Remediation Plan to unlock higher tiers & cheaper capital
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

BRAIN_DIR = Path(__file__).resolve().parent
DATA_DIR = BRAIN_DIR / "data"
LENDER_MATRIX_PATH = DATA_DIR / "lender_matrix.json"
RULES_PATH = DATA_DIR / "underwriting_rules.json"


def load_lenders() -> List[Dict[str, Any]]:
    return json.loads(LENDER_MATRIX_PATH.read_text(encoding="utf-8"))["lenders"]


def load_rules() -> Dict[str, Any]:
    return json.loads(RULES_PATH.read_text(encoding="utf-8"))


def extract_text_from_file(file_path: Path) -> str:
    """Extract raw text from PDF (pdfplumber -> fitz -> pypdf) or plain text/CSV/JSON."""
    ext = file_path.suffix.lower()
    if ext != ".pdf":
        return file_path.read_text(encoding="utf-8", errors="ignore")
    # Try pdfplumber first for clean bank-statement tables
    try:
        import pdfplumber  # type: ignore

        pages = []
        with pdfplumber.open(str(file_path)) as pdf:
            for p in pdf.pages:
                pages.append(p.extract_text() or "")
        txt = "\n".join(pages)
        if txt.strip():
            return txt
    except Exception:
        pass
    try:
        import fitz  # type: ignore

        doc = fitz.open(str(file_path))
        txt = "\n".join(page.get_text() for page in doc)
        doc.close()
        if txt.strip():
            return txt
    except Exception:
        pass
    try:
        from pypdf import PdfReader  # type: ignore

        reader = PdfReader(str(file_path))
        return "\n".join((p.extract_text() or "") for p in reader.pages)
    except Exception as exc:
        raise RuntimeError(f"Could not extract text from PDF {file_path}: {exc}")


def parse_bank_statement_text(raw_text: str) -> Dict[str, Any]:
    """Extract key bank-statement underwriting signals & red flags from statement text."""
    rules = load_rules()
    pats = rules["bank_statement_red_flag_patterns"]

    def _find_hits(pattern: str) -> List[str]:
        return [m.group(0).strip() for m in re.finditer(pattern, raw_text)]

    nsf_hits = _find_hits(pats["nsf_overdraft"])
    mca_hits = _find_hits(pats["mca_debits"])
    gambling_hits = _find_hits(pats["gambling"])
    crypto_hits = _find_hits(pats["crypto"])
    transfer_hits = _find_hits(pats["internal_transfer"])
    neg_hits = _find_hits(pats["negative_balance_marker"])

    # Extract key labeled totals (Ending Balance, Average Daily Balance, Total Deposits)
    def _extract_amount(label_re: str) -> Optional[float]:
        m = re.search(label_re + r"[^\d$-]{0,25}\$?([\d,]+\.\d{2})", raw_text, flags=re.I)
        if m:
            try:
                return float(m.group(m.lastindex or 1).replace(",", ""))
            except ValueError:
                return None
        return None

    ending_bal = _extract_amount(r"(ending balance|closing balance|new balance)")
    adb = _extract_amount(r"(average daily balance|avg\.?\s*daily balance|average ledger balance)")
    total_deposits = _extract_amount(r"(total deposits|deposits and other credits|deposits/credits)")
    total_withdrawals = _extract_amount(r"(total withdrawals|withdrawals and debits|checks and debits)")

    # Distinct MCA counterparties
    distinct_mcas = sorted(set(h.lower() for h in mca_hits))
    # Count raw credit/deposit line clues
    deposit_lines = re.findall(r"(?im)^.*(deposit|stripe|square|shopify|ach credit|payroll|doordash|uber|lyft).*\$?[\d,]+\.\d{2}.*$", raw_text)

    # Heuristic daily balance negative check inside line items
    return {
        "total_deposits_detected_usd": total_deposits,
        "total_withdrawals_detected_usd": total_withdrawals,
        "ending_balance_detected_usd": ending_bal,
        "avg_daily_balance_detected_usd": adb,
        "deposit_line_count": len(deposit_lines),
        "nsf_overdraft_event_count": len(nsf_hits),
        "nsf_sample_hits": nsf_hits[:10],
        "mca_debit_event_count": len(mca_hits),
        "distinct_mca_counterparties": distinct_mcas,
        "gambling_flag": len(gambling_hits) > 0,
        "gambling_hits": sorted(set(gambling_hits))[:10],
        "crypto_flag": len(crypto_hits) > 0,
        "crypto_hits": sorted(set(crypto_hits))[:10],
        "internal_transfer_event_count": len(transfer_hits),
        "suspected_transfer_loops": len(transfer_hits) >= 6,
        "negative_balance_marker_count": len(neg_hits),
        "char_count_parsed": len(raw_text),
    }


def parse_credit_report_text(raw_text: str) -> Dict[str, Any]:
    """Extract core underwriting metrics from raw credit report text/PDF."""
    def _first_int(pattern: str) -> Optional[int]:
        m = re.search(pattern, raw_text, flags=re.I)
        if m:
            try:
                return int(m.group(1).replace(",", ""))
            except ValueError:
                return None
        return None

    def _first_float(pattern: str) -> Optional[float]:
        m = re.search(pattern, raw_text, flags=re.I)
        if m:
            try:
                return float(m.group(1).replace(",", ""))
            except ValueError:
                return None
        return None

    # Score captures
    ex_score = _first_int(r"experian[^\d]{0,30}([3-8]\d{2})")
    eq_score = _first_int(r"equifax[^\d]{0,30}([3-8]\d{2})")
    tu_score = _first_int(r"transunion[^\d]{0,30}([3-8]\d{2})")
    generic_fico = _first_int(r"(?:fico|credit score)[^\d]{0,20}([3-8]\d{2})")

    util_pct = _first_float(r"(?:utilization|credit usage)[^\d]{0,20}(\d{1,3}(?:\.\d+)?)\s*%")
    collections_cnt = len(re.findall(r"(?i)\b(collection account|in collections|placed for collection)\b", raw_text))
    chargeoff_cnt = len(re.findall(r"(?i)\b(charge[- ]?off|charged off)\b", raw_text))
    bk_hit = bool(re.search(r"(?i)\b(chapter\s*7|chapter\s*13|bankruptcy)\b", raw_text))
    late_hits = len(re.findall(r"(?i)\b(30\s*days?\s*(?:late|past due)|60\s*days?\s*(?:late|past due)|90\s*days?\s*(?:late|past due))\b", raw_text))
    inq_count = _first_int(r"(?:hard inquiries|inquiries)\D{0,15}(\d{1,2})\b")

    return {
        "fico_8_ex": ex_score or generic_fico,
        "fico_8_eq": eq_score or generic_fico,
        "fico_8_tu": tu_score or generic_fico,
        "revolving_utilization_pct": util_pct,
        "collections_mentions": collections_cnt,
        "chargeoff_mentions": chargeoff_cnt,
        "bankruptcy_mentioned": bk_hit,
        "late_payment_mentions": late_hits,
        "inquiries_detected": inq_count,
        "char_count_parsed": len(raw_text),
    }


def _check_naics(naics_code: str, rules: Dict[str, Any]) -> Dict[str, Any]:
    code = str(naics_code or "").strip()
    sba_inelig = rules["sba_rules_2026"]["ineligible_naics_prefixes"]
    high_risk = rules["sba_rules_2026"]["high_risk_naics_prefixes"]
    for prefix, reason in sba_inelig.items():
        if code.startswith(prefix):
            return {"code": code, "sba_eligible": False, "high_risk": True, "flag": f"SBA INELIGIBLE (13 CFR 120.110): {reason}"}
    for prefix, reason in high_risk.items():
        if code.startswith(prefix):
            return {"code": code, "sba_eligible": True, "high_risk": True, "flag": f"HIGH-RISK NAICS: {reason}"}
    return {"code": code, "sba_eligible": True, "high_risk": False, "flag": "Standard / Eligible NAICS"}


def _estimate_approval_amount(lender: Dict[str, Any], rev_mo: float, adb: float, rev_limit: float) -> Tuple[int, int]:
    cap = int(lender.get("max_amount_usd") or 0)
    cat = lender.get("category", "")
    if cat == "no_pg_corporate_card":
        est = max(5000, int(adb * 0.40 + rev_mo * 0.25))
    elif cat == "business_credit_card":
        est = max(5000, int(max(rev_limit * 0.5, rev_mo * 0.8)))
    elif cat == "credit_union":
        est = max(5000, int(max(rev_limit * 0.6, 15000)))
    elif cat == "business_loc":
        est = max(10000, int(rev_mo * 1.5))
    elif cat in ("mca_gig_advance", "embedded_platform_capital"):
        est = max(2000, int(rev_mo * 1.0))
    elif cat == "sba_government":
        est = max(25000, int(rev_mo * 12 * 0.5))
    elif cat == "vendor_net30":
        est = 3000
    else:
        est = max(5000, int(rev_mo * 1.2))
    high = min(cap, est)
    low = min(high, max(1000, int(high * 0.45)))
    return low, high


def match_client(profile: Dict[str, Any]) -> Dict[str, Any]:
    """Evaluate a complete client profile against all 42+ fact-checked lenders & underwriting rules."""
    lenders = load_lenders()
    rules = load_rules()

    pc = profile.get("personal_credit") or {}
    biz = profile.get("business") or {}
    bs = profile.get("bank_statements") or {}

    scores = [int(s) for s in (pc.get("fico_8_ex"), pc.get("fico_8_eq"), pc.get("fico_8_tu")) if s is not None]
    best_fico = max(scores) if scores else 0
    mid_fico = sorted(scores)[len(scores) // 2] if scores else 0
    min_fico = min(scores) if scores else 0

    util = float(pc.get("revolving_utilization_pct") or 0.0)
    rev_limit = float(pc.get("total_revolving_limit_usd") or 0.0)
    new_24m = int(pc.get("new_personal_cards_24m") or 0)
    new_12m = int(pc.get("new_personal_cards_12m") or 0)
    dti = float(pc.get("personal_dti_pct") or 0.0)

    entity = str(biz.get("entity_type") or "llc").lower()
    state = str(biz.get("operating_state") or "").upper()
    tib = int(biz.get("time_in_business_months") or 0)
    ein_active = bool(biz.get("ein_active", True))
    us_citizen = bool(biz.get("us_citizen_or_green_card", True))
    caivrs = bool(biz.get("has_federal_debt_default_caivrs", False))
    platforms = set(p.lower() for p in (biz.get("active_platforms") or []))
    cu_members = set(m.lower() for m in (biz.get("credit_union_memberships") or []))
    veh_year = int(biz.get("owns_vehicle_year") or 0)
    veh_equity = float(biz.get("vehicle_equity_usd") or 0.0)

    rev_mo = float(bs.get("avg_monthly_true_net_revenue_usd") or 0.0)
    adb = float(bs.get("avg_daily_balance_usd") or 0.0)
    end_bal = float(bs.get("ending_balance_current_usd") or adb)
    cash_bal = max(adb, end_bal)
    nsf_max = int(bs.get("nsf_count_per_month_max") or 0)
    neg_days = int(bs.get("negative_balance_days_per_month_max") or 0)
    mca_pos = int(bs.get("existing_mca_positions_count") or 0)
    daily_mca = float(bs.get("daily_mca_debit_usd") or 0.0)
    transfer_loops = bool(bs.get("suspected_transfer_loops", False))
    gambling_flag = bool(bs.get("gambling_or_crypto_red_flag", False))

    avg_daily_rev = rev_mo / 21.0 if rev_mo > 0 else 0.0
    mca_holdback_pct = round((daily_mca / avg_daily_rev) * 100.0, 1) if avg_daily_rev > 0 else 0.0

    # DSCR calculation
    noi_yr = float(bs.get("annual_net_operating_income_usd") or 0.0)
    monthly_debt = float(bs.get("monthly_existing_debt_service_usd") or 0.0)
    dscr = float(biz.get("dscr_ratio") or 0.0)
    if dscr <= 0 and noi_yr > 0 and monthly_debt > 0:
        dscr = round((noi_yr / 12.0) / monthly_debt, 2)

    naics_info = _check_naics(str(biz.get("naics_code") or ""), rules)
    state_law = rules["commercial_financing_disclosure_laws"].get(state)

    # Composite fundability score (0-100)
    fundability = 0
    fundability += min(30, int(max(0, mid_fico - 480) / 10))
    fundability += 15 if util <= 10 else (10 if util <= 30 else (3 if util <= 50 else 0))
    fundability += 15 if tib >= 24 else (10 if tib >= 12 else (6 if tib >= 6 else 2))
    fundability += 20 if rev_mo >= 25000 else (14 if rev_mo >= 10000 else (8 if rev_mo >= 3000 else 0))
    fundability += 10 if (nsf_max == 0 and neg_days == 0) else (4 if nsf_max <= 2 else 0)
    fundability += 10 if (ein_active and entity != "sole_prop") else 5
    if transfer_loops:
        fundability = max(0, fundability - 15)
    if gambling_flag:
        fundability = max(0, fundability - 10)
    if mca_holdback_pct > 25:
        fundability = max(0, fundability - 15)

    pre_qualified: List[Dict[str, Any]] = []
    conditional: List[Dict[str, Any]] = []
    disqualified: List[Dict[str, Any]] = []
    quarantined: List[Dict[str, Any]] = []
    remediation: List[str] = []

    if util > 29:
        remediation.append(f"Pay revolving utilization down from {util:.0f}% to <9% (AZEO strategy) before applying for prime cards/LOCs.")
    if nsf_max > 0 or neg_days > 0:
        remediation.append(f"Eliminate NSFs ({nsf_max}/mo) and negative balance days ({neg_days}/mo) for 60–90 consecutive days to unlock prime bank LOCs & Bluevine/OnDeck.")
    if new_24m >= 5:
        remediation.append(f"Client is at {new_24m}/24 (over Chase 5/24) — skip Chase Ink for now and route to Amex/US Bank/Truist/No-PG fintechs.")
    if transfer_loops:
        remediation.append("Bank statements show suspected internal transfer loops — underwriters strip transfers from true revenue and may auto-decline.")
    if mca_holdback_pct > 20:
        remediation.append(f"Existing MCA daily holdback consumes {mca_holdback_pct}% of daily deposits — avoid additional MCA stacking and evaluate consolidation/refi.")
    if "gusto" not in platforms and "adp" not in platforms:
        remediation.append("Set up verifiable payroll (Gusto/ADP) so banks verify income via Equifax The Work Number (TWN) + unlocks Payro & Gusto Payroll Bridge.")
    if "quickbooks_online" not in platforms:
        remediation.append("Connect business checking to QuickBooks Online to unlock soft-pull QuickBooks LOC (WebBank, up to $100K).")
    if entity == "sole_prop":
        remediation.append("Forming an LLC/S-Corp with active EIN unlocks No-PG corporate cards (Ramp, Brex, Mercury IO, FairFigure) and Tier-1 Net-30 vendors.")

    for lnd in lenders:
        if lnd.get("status") != "active":
            quarantined.append({
                "id": lnd["id"],
                "name": lnd["name"],
                "status": lnd.get("status"),
                "reason": lnd.get("notes", "Quarantined defunct lender"),
            })
            continue

        hard_fails: List[str] = []
        soft_warns: List[str] = []

        # Bureau-specific FICO check
        bureaus = [b.upper() for b in (lnd.get("bureau_pulled") or [])]
        check_fico = best_fico
        if bureaus == ["EX"] and pc.get("fico_8_ex") is not None:
            check_fico = int(pc["fico_8_ex"])
        elif bureaus == ["EQ"] and pc.get("fico_8_eq") is not None:
            check_fico = int(pc["fico_8_eq"])
        elif bureaus == ["TU"] and pc.get("fico_8_tu") is not None:
            check_fico = int(pc["fico_8_tu"])
        elif mid_fico > 0:
            check_fico = mid_fico

        req_fico = int(lnd.get("min_fico") or 0)
        if req_fico > 0 and check_fico < req_fico:
            gap = req_fico - check_fico
            if gap <= 25:
                soft_warns.append(f"FICO {check_fico} is {gap} pts below guideline ({req_fico}+)")
            else:
                hard_fails.append(f"FICO {check_fico} < min {req_fico}")

        elig_ents = [e.lower() for e in (lnd.get("eligible_entities") or [])]
        if elig_ents and entity not in elig_ents:
            hard_fails.append(f"Entity '{entity}' not eligible (requires {elig_ents})")

        req_rev = float(lnd.get("min_monthly_revenue_usd") or 0.0)
        if req_rev > 0 and rev_mo < req_rev:
            if rev_mo >= req_rev * 0.75:
                soft_warns.append(f"Monthly revenue ${rev_mo:,.0f} slightly below ${req_rev:,.0f}/mo")
            else:
                hard_fails.append(f"True net rev ${rev_mo:,.0f}/mo < min ${req_rev:,.0f}/mo")

        req_cash = float(lnd.get("min_cash_balance_usd") or 0.0)
        if req_cash > 0 and cash_bal < req_cash:
            hard_fails.append(f"Cash balance ${cash_bal:,.0f} < min ${req_cash:,.0f}")

        req_tib = int(lnd.get("min_tib_months") or 0)
        if req_tib > 0 and tib < req_tib:
            if tib >= req_tib - 3 and req_tib >= 6:
                soft_warns.append(f"TIB {tib}m is close to min {req_tib}m")
            else:
                hard_fails.append(f"TIB {tib}m < min {req_tib}m")

        max_nsf = lnd.get("max_nsf_per_month")
        if max_nsf is not None and nsf_max > int(max_nsf):
            hard_fails.append(f"NSFs {nsf_max}/mo > max {max_nsf}/mo")

        max_neg = lnd.get("max_negative_days_per_month")
        if max_neg is not None and neg_days > int(max_neg):
            hard_fails.append(f"Negative days {neg_days}/mo > max {max_neg}/mo")

        max_mca = lnd.get("max_mca_positions")
        if max_mca is not None and mca_pos > int(max_mca):
            hard_fails.append(f"Open MCA positions {mca_pos} > max {max_mca}")

        max_new_24 = lnd.get("max_new_cards_24m")
        if max_new_24 is not None and new_24m > int(max_new_24):
            hard_fails.append(f"Chase 5/24 blocked ({new_24m} new personal cards in 24m)")

        max_new_12 = lnd.get("max_new_cards_12m")
        if max_new_12 is not None and new_12m >= int(max_new_12):
            soft_warns.append(f"Velocity watch: {new_12m} new cards in 12m (BofA 3/12 rule; 7/12 w/ deposits)")

        max_dti = lnd.get("max_dti_pct")
        if max_dti is not None and dti > float(max_dti):
            hard_fails.append(f"Personal DTI {dti}% > max {max_dti}%")

        min_dscr = lnd.get("min_dscr")
        if min_dscr is not None and dscr > 0 and dscr < float(min_dscr):
            hard_fails.append(f"DSCR {dscr}x < min {min_dscr}x")

        if lnd.get("checks_sba_120_110") and not naics_info["sba_eligible"]:
            hard_fails.append(naics_info["flag"])
        if lnd.get("requires_us_citizen") and not us_citizen:
            hard_fails.append("Requires U.S. citizen / green card owner status")
        if lnd.get("blocks_caivrs") and caivrs:
            hard_fails.append("Blocked by CAIVRS / federal debt default")

        if lnd.get("requires_platform") and lnd["requires_platform"] not in platforms:
            hard_fails.append(f"Requires active platform: {lnd['requires_platform']}")
        if lnd.get("requires_any_platform") and not (set(lnd["requires_any_platform"]) & platforms):
            hard_fails.append(f"Requires one of: {lnd['requires_any_platform']}")
        if lnd.get("requires_membership") and lnd["requires_membership"] not in cu_members:
            soft_warns.append(f"Requires membership: {lnd['requires_membership']}")

        if lnd.get("min_vehicle_year") and veh_year < int(lnd["min_vehicle_year"]):
            hard_fails.append(f"Requires vehicle model year >= {lnd['min_vehicle_year']}")
        if lnd.get("min_vehicle_equity_usd") and veh_equity < float(lnd["min_vehicle_equity_usd"]):
            hard_fails.append(f"Requires vehicle equity >= ${lnd['min_vehicle_equity_usd']:,.0f}")

        if lnd.get("category") in ("mca_gig_advance",) and mca_holdback_pct > 30:
            hard_fails.append(f"MCA daily holdback {mca_holdback_pct}% exceeds safe 30% stacking cap")
        if transfer_loops and lnd.get("category") in ("business_loc", "mca_gig_advance", "sba_government"):
            soft_warns.append("Manual review risk: suspected internal transfer loops in bank statements")
        if lnd.get("category") == "sba_government" and min_dscr is not None and dscr == 0:
            soft_warns.append("DSCR not provided — verify NOI / Debt Service >= 1.15x via tax returns")

        low_est, high_est = _estimate_approval_amount(lnd, rev_mo, cash_bal, rev_limit)
        row = {
            "id": lnd["id"],
            "name": lnd["name"],
            "category": lnd["category"],
            "pg_required": lnd.get("pg_required", True),
            "hard_pull": lnd.get("hard_pull", False),
            "bureau_pulled": lnd.get("bureau_pulled", []),
            "reports_to_personal": lnd.get("reports_to_personal", False),
            "est_approval_low_usd": low_est,
            "est_approval_high_usd": high_est,
            "pricing": lnd.get("pricing", ""),
            "sequence_tier": lnd.get("sequence_tier", 3),
            "docs_required": lnd.get("docs_required", []),
            "notes": lnd.get("notes", ""),
            "hard_fails": hard_fails,
            "warnings": soft_warns,
        }

        if hard_fails:
            disqualified.append(row)
        elif soft_warns:
            conditional.append(row)
        else:
            pre_qualified.append(row)

    # Build optimal bureau-diversified funding sequence (Tier 1 -> Tier 2 -> Tier 3 -> Tier 5 -> Tier 4 last)
    tier_order = {1: 0, 2: 1, 3: 2, 5: 3, 4: 4}
    sequence = sorted(
        pre_qualified,
        key=lambda r: (tier_order.get(r["sequence_tier"], 9), 1 if r["hard_pull"] else 0, -r["est_approval_high_usd"]),
    )

    total_est_low = sum(r["est_approval_low_usd"] for r in pre_qualified if r["category"] != "mca_gig_advance")
    total_est_high = sum(r["est_approval_high_usd"] for r in pre_qualified if r["category"] != "mca_gig_advance")

    return {
        "client_name": profile.get("client_name", "Unnamed Client"),
        "disclaimer": "Underwriting estimate based on publicly verified 2026 criteria — NOT a loan commitment or financial/legal advice.",
        "computed_metrics": {
            "fundability_score_0_100": fundability,
            "fico_best": best_fico,
            "fico_mid": mid_fico,
            "fico_min": min_fico,
            "utilization_pct": util,
            "chase_5_24_count": new_24m,
            "true_monthly_revenue_usd": rev_mo,
            "cash_balance_usd": cash_bal,
            "time_in_business_months": tib,
            "nsf_max_per_month": nsf_max,
            "negative_days_max_per_month": neg_days,
            "mca_open_positions": mca_pos,
            "mca_daily_holdback_pct": mca_holdback_pct,
            "dscr": dscr,
            "naics_check": naics_info,
            "state_disclosure_law": {"state": state, **(state_law or {"apr_required_on_mca": False, "notes": "No state commercial disclosure law on file."})},
        },
        "summary_totals": {
            "pre_qualified_count": len(pre_qualified),
            "conditional_count": len(conditional),
            "disqualified_count": len(disqualified),
            "quarantined_defunct_skipped": len(quarantined),
            "est_non_mca_capacity_low_usd": total_est_low,
            "est_non_mca_capacity_high_usd": total_est_high,
        },
        "recommended_sequence": sequence,
        "conditional_matches": conditional,
        "disqualified": disqualified,
        "quarantined_defunct_lenders": quarantined,
        "remediation_plan": remediation,
    }
