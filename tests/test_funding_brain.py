import io
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import brain_engine as be
import crm_bridge as cb
import underwriting_engine as ue


def test_build_and_query_funding_brain(tmp_path):
    db = tmp_path / "test_funding.db"
    stats = be.build_brain(db_path=db)
    assert stats["videos"] == 1666
    assert stats["deep_videos"] >= 140
    assert stats["lenders_active"] >= 40
    assert stats["lenders_defunct_quarantined"] >= 5
    assert stats["skills"] == 4

    res = be.ask_brain("SBA SBSS sunset Cashera", limit=5, db_path=db)
    assert len(res["fact_checks_and_knowledge"]) >= 1
    assert len(res["matching_lenders"]) >= 1
    assert len(res["matching_videos"]) >= 1


def test_matcher_strong_client_and_defunct_quarantine():
    profile = json.loads((ROOT / "examples" / "sample_client_profile.json").read_text(encoding="utf-8"))
    res = ue.match_client(profile)
    pre_ids = {r["id"] for r in res["recommended_sequence"]}
    assert "ramp-card" in pre_ids
    assert "chase-ink" in pre_ids
    assert "bluevine-loc" in pre_ids
    assert "sba-7a" in pre_ids
    assert "quickbooks-loc" in pre_ids
    assert res["computed_metrics"]["state_disclosure_law"]["apr_required_on_mca"] is True
    quar_ids = {q["id"] for q in res["quarantined_defunct_lenders"]}
    assert "sable-defunct" in quar_ids
    assert not (pre_ids & quar_ids)


def test_matcher_blocks_sba_ineligible_and_chase_5_24():
    profile = {
        "client_name": "Passive Landlord LLC",
        "personal_credit": {"fico_8_ex": 720, "new_personal_cards_24m": 6},
        "business": {"entity_type": "llc", "operating_state": "NY", "time_in_business_months": 36, "naics_code": "531110"},
        "bank_statements": {"avg_monthly_true_net_revenue_usd": 20000, "nsf_count_per_month_max": 6, "negative_balance_days_per_month_max": 5},
    }
    res = ue.match_client(profile)
    disq_map = {r["id"]: r["hard_fails"] for r in res["disqualified"]}
    assert "sba-7a" in disq_map
    assert any("13 CFR 120.110" in f for f in disq_map["sba-7a"])
    assert "chase-ink" in disq_map
    assert any("5/24" in f for f in disq_map["chase-ink"])
    assert res["computed_metrics"]["state_disclosure_law"]["apr_required_on_mca"] is True


def test_bank_statement_parser_flags_red_flags():
    sample = """
    Business Checking Statement - Ending Balance: $1,240.50
    Average Daily Balance: $3,100.00
    Total Deposits: $18,500.00
    ACH Credit Stripe Transfer $4,200.00
    NSF Fee Returned Item -$35.00
    Overdraft Fee -$35.00
    ACH Debit OnDeck Capital Daily $185.00
    ACH Debit Kapitus LLC $120.00
    POS Debit DraftKings $250.00
    Transfer From Savings $2,000.00
    """
    parsed = ue.parse_bank_statement_text(sample)
    assert parsed["total_deposits_detected_usd"] == 18500.00
    assert parsed["avg_daily_balance_detected_usd"] == 3100.00
    assert parsed["nsf_overdraft_event_count"] >= 3
    assert parsed["mca_debit_event_count"] >= 2
    assert parsed["gambling_flag"] is True


def test_portal_server_endpoints_and_crm_outbox(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient
    import portal_server as ps

    monkeypatch.setattr(cb, "OUTBOX_PATH", tmp_path / "outbox.jsonl")
    client = TestClient(ps.app)

    r_home = client.get("/")
    assert r_home.status_code == 200
    assert "RJ Sovereign Funding" in r_home.text

    r_health = client.get("/health")
    assert r_health.status_code == 200
    assert r_health.json()["stats"]["lenders_active"] >= 40

    r_bank = client.post(
        "/api/parse-bank",
        files=[("files", ("jan.txt", b"Total Deposits: $25,000.00\nAverage Daily Balance: $12,000.00\nNSF Fee -$35.00", "text/plain"))],
    )
    assert r_bank.status_code == 200
    assert r_bank.json()["total_deposits_avg_usd"] == 25000.0
    assert r_bank.json()["nsf_total"] >= 1

    r_cred = client.post(
        "/api/parse-credit",
        files={"file": ("rpt.txt", b"Experian FICO 712\nEquifax 705\nTransUnion 718\nCredit Usage: 9%", "text/plain")},
    )
    assert r_cred.status_code == 200
    assert r_cred.json()["fico_8_ex"] == 712
    assert r_cred.json()["revolving_utilization_pct"] == 9.0

    profile = json.loads((ROOT / "examples" / "sample_client_profile.json").read_text(encoding="utf-8"))
    r_match = client.post("/api/match", json=profile)
    assert r_match.status_code == 200
    match_data = r_match.json()
    assert match_data["summary_totals"]["pre_qualified_count"] >= 30

    r_push = client.post(
        "/api/push-crm",
        json={"match_result": match_data, "email": "owner@apex.com", "crm_url": "http://127.0.0.1:19999"},
    )
    assert r_push.status_code == 200
    assert r_push.json()["delivered"] is True
    assert r_push.json()["mode"] == "queued_local_outbox"
    assert (tmp_path / "outbox.jsonl").exists()

    r_ask = client.get("/api/ask?q=Cashera")
    assert r_ask.status_code == 200
    assert len(r_ask.json()["matching_lenders"]) >= 1
