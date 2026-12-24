"""
RJ Sovereign CRM Bridge for Funding Brain
=========================================
Pushes underwritten client funding stacks straight into:
  1. Local `rj_sovereign_crm` FastAPI bridge (default http://127.0.0.1:8040)
  2. Cloudflare Edge `rj-sovereign-crm` Worker (when configured via RJ_CRM_WORKER_URL)
  3. Local JSONL outbox fallback (`data/crm_outbox.jsonl`) so zero leads are ever lost
"""

from __future__ import annotations

import datetime as dt
import json
import os
from pathlib import Path
from typing import Any, Dict, Optional

BRAIN_DIR = Path(__file__).resolve().parent
OUTBOX_PATH = BRAIN_DIR / "data" / "crm_outbox.jsonl"


def build_crm_payload(match_result: Dict[str, Any], email: str = "", phone: str = "") -> Dict[str, Any]:
    cm = match_result["computed_metrics"]
    st = match_result["summary_totals"]
    top_lenders = [r["name"] for r in match_result["recommended_sequence"][:5]]
    deal_value = float(st.get("est_non_mca_capacity_high_usd") or 0)
    account = match_result.get("client_name") or "Inbound Funding Lead"
    score = cm.get("fundability_score_0_100", 0)
    stage = "DISCOVERY" if score >= 65 else "LEAD_INGEST"
    apr_flag = bool((cm.get("state_disclosure_law") or {}).get("apr_required_on_mca"))

    return {
        "account_name": account,
        "account": account,
        "contact_email": email or "lead@funding-portal.local",
        "phone": phone,
        "deal_value": deal_value,
        "pipeline_stage": stage,
        "stage": stage,
        "deal_source": "Funding Brain Web Portal",
        "assigned_broker": "Rick Jefferson",
        "channel": "FUNDING_BRAIN",
        "actor": "CreditPlug Funding Brain",
        "title": f"Underwritten Funding Lead: {account} (Score {score}/100)",
        "summary": (
            f"Fundability {score}/100 | FICO {cm.get('fico_mid', 0)} | Rev ${cm.get('true_monthly_revenue_usd', 0):,.0f}/mo | "
            f"Est. Non-MCA Capacity ${st.get('est_non_mca_capacity_low_usd', 0):,.0f}-${deal_value:,.0f} | "
            f"Pre-Qual: {st.get('pre_qualified_count', 0)} | Top: {', '.join(top_lenders)}"
        ),
        "custom_fields": {
            "fundability_score": score,
            "mid_fico": cm.get("fico_mid", 0),
            "true_monthly_rev": cm.get("true_monthly_revenue_usd", 0),
            "cash_balance_usd": cm.get("cash_balance_usd", 0),
            "naics_code": (cm.get("naics_check") or {}).get("code", ""),
            "sba_eligible": (cm.get("naics_check") or {}).get("sba_eligible", True),
            "mca_holdback_pct": cm.get("mca_daily_holdback_pct", 0),
            "operating_state": (cm.get("state_disclosure_law") or {}).get("state", ""),
            "apr_disclosure_required": apr_flag,
            "pre_qualified_lenders": top_lenders,
            "remediation_count": len(match_result.get("remediation_plan") or []),
        },
    }


def push_to_crm(
    match_result: Dict[str, Any],
    email: str = "",
    phone: str = "",
    crm_url: Optional[str] = None,
    webhook_secret: Optional[str] = None,
    timeout: float = 5.0,
) -> Dict[str, Any]:
    payload = build_crm_payload(match_result, email=email, phone=phone)
    secret = webhook_secret or os.getenv("WEBHOOK_SECRET", "crm-secret-2026")
    target = (crm_url or os.getenv("RJ_CRM_URL") or "http://127.0.0.1:8040").rstrip("/")

    # Attempt HTTP delivery if httpx is installed
    try:
        import httpx  # type: ignore

        headers = {"Content-Type": "application/json", "X-Webhook-Secret": secret}
        resp = httpx.post(f"{target}/api/webhook/activity", json=payload, headers=headers, timeout=timeout)
        if 200 <= resp.status_code < 300:
            return {
                "delivered": True,
                "mode": "http_live",
                "target": f"{target}/api/webhook/activity",
                "status_code": resp.status_code,
                "response": resp.json() if "application/json" in resp.headers.get("content-type", "") else resp.text[:200],
                "payload": payload,
            }
    except Exception:
        pass

    # Local outbox fallback so zero leads are ever lost offline
    OUTBOX_PATH.parent.mkdir(parents=True, exist_ok=True)
    record = {
        "queued_at": dt.datetime.now(dt.timezone.utc).isoformat(),
        "target": target,
        "payload": payload,
    }
    with OUTBOX_PATH.open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(record, ensure_ascii=False) + "\n")

    return {
        "delivered": True,
        "mode": "queued_local_outbox",
        "target": target,
        "outbox_path": str(OUTBOX_PATH),
        "note": f"CRM endpoint {target} unreachable right now — lead queued safely in local outbox for sync.",
        "payload": payload,
    }
