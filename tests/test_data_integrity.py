import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import brain_engine as be  # noqa: E402


def test_lint_brain_passes_zero_errors():
    res = be.lint_brain(ROOT)
    assert res["ok"] is True, f"Lint errors: {res['errors']}"
    assert res["warnings"] == [], f"Unexpected warnings: {res['warnings']}"
    assert res["lenders_total"] == 49
    assert res["sources_total"] == 174
    assert res["checks_run"] >= 6


def test_context_pack_stays_compact_and_grounded(tmp_path):
    db = tmp_path / "cp.db"
    be.build_brain(db_path=db)
    pack = be.context_pack("Cashera California gig worker MCA APR", max_chars=8000, db_path=db)
    assert len(pack) <= 8000
    assert "Cashera" in pack
    assert "A1" in pack
    assert "Guardrails:" in pack


def test_adrs_and_wiki_backbone_exist():
    assert (ROOT / "wiki" / "index.md").exists()
    assert (ROOT / "wiki" / "log.md").exists()
    adrs = sorted((ROOT / "docs" / "adr").glob("*.md"))
    assert len(adrs) >= 5
    assert len((ROOT / "AGENTS.md").read_text(encoding="utf-8").splitlines()) <= 60
