"""
Funding & Underwriting Agent Brain Engine (SQLite WAL + FTS5 BM25)
==================================================================
Indexes and searches:
  - 1,666 Credit Plug YouTube videos (100% channel catalog + 126 deep descriptions/chapters + 113 links)
  - 42+ fact-checked lenders (active / rebranded / defunct quarantined)
  - 45+ underwriting glossary terms
  - Fact-check audit log (SBA 2026 SBSS sunset, SOP 50 10 8.1, CA/NY disclosures, FCRA/CROA myths)
  - Data-points schema & master dossier
  - 4 executable SKILL.md workflows
"""

from __future__ import annotations

from contextlib import contextmanager
import datetime as dt
import json
import re
import sqlite3
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional

BRAIN_DIR = Path(__file__).resolve().parent
DATA_DIR = BRAIN_DIR / "data"
DEFAULT_DB_PATH = BRAIN_DIR / "funding_brain.db"
MANIFEST_PATH = BRAIN_DIR / "funding_brain_manifest.json"
CORPUS_PATH = DATA_DIR / "corpus_compact.json"

WIKI_DIR = BRAIN_DIR / "wiki"
ADR_DIR = BRAIN_DIR / "docs" / "adr"
DOC_FILES = [
    ("glossary", WIKI_DIR / "glossary.md"),
    ("fact_check", WIKI_DIR / "fact-check-audit.md"),
    ("dossier", WIKI_DIR / "credit-plug-dossier.md"),
    ("schema", WIKI_DIR / "data-points-schema.md"),
    ("recent_2026", WIKI_DIR / "recent-2026-corpus.md"),
    ("rj_playbook", WIKI_DIR / "approval-playbook.md"),
    ("rj_directory", WIKI_DIR / "knowledge-directory.md"),
    ("rj_research_agent", WIKI_DIR / "research-agent-spec.md"),
    ("wiki_index", WIKI_DIR / "index.md"),
    ("wiki_log", WIKI_DIR / "log.md"),
]
SOURCE_REGISTRY_PATH = DATA_DIR / "rj_source_registry.json"


@contextmanager
def get_conn(db_path: Optional[Path] = None) -> Iterator[sqlite3.Connection]:
    target = db_path or DEFAULT_DB_PATH
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def _fts_q(raw: str) -> str:
    tokens = re.findall(r"[A-Za-z0-9_/-]+", raw.lower())
    stop = {"the", "a", "an", "is", "are", "to", "for", "of", "in", "on", "with", "and", "or", "how", "do", "i", "my", "can", "get", "what", "about"}
    clean = [t.strip("/-") for t in tokens if len(t.strip("/-")) >= 2 and t.strip("/-") not in stop]
    if not clean:
        clean = [t.strip("/-") for t in tokens if t.strip("/-")]
    return " OR ".join(f'"{t}"' for t in clean[:12]) if clean else '""'


def build_brain(db_path: Optional[Path] = None) -> Dict[str, Any]:
    target = db_path or DEFAULT_DB_PATH
    corpus = json.loads(CORPUS_PATH.read_text(encoding="utf-8"))
    lender_data = json.loads((DATA_DIR / "lender_matrix.json").read_text(encoding="utf-8"))

    deep_map = {v["video_id"]: v for v in corpus.get("deep_metadata", [])}
    stats = {
        "built_at": dt.datetime.now(dt.timezone.utc).isoformat(),
        "videos": 0,
        "deep_videos": len(deep_map),
        "extracted_links": len(corpus.get("extracted_links", [])),
        "lenders_total": 0,
        "lenders_active": 0,
        "lenders_defunct_quarantined": 0,
        "knowledge_sections": 0,
        "curated_sources": 0,
        "skills": 0,
    }

    with get_conn(target) as conn:
        conn.executescript(
            """
            DROP TABLE IF EXISTS videos;
            DROP TABLE IF EXISTS videos_fts;
            DROP TABLE IF EXISTS lenders;
            DROP TABLE IF EXISTS lenders_fts;
            DROP TABLE IF EXISTS knowledge;
            DROP TABLE IF EXISTS knowledge_fts;
            DROP TABLE IF EXISTS skills;
            DROP TABLE IF EXISTS skills_fts;
            DROP TABLE IF EXISTS sources;
            DROP TABLE IF EXISTS sources_fts;

            CREATE TABLE videos (
                video_id TEXT PRIMARY KEY,
                tab TEXT,
                title TEXT,
                url TEXT,
                upload_date TEXT,
                views INTEGER,
                duration_seconds INTEGER,
                description TEXT,
                chapters_json TEXT,
                links_json TEXT
            );
            CREATE VIRTUAL TABLE videos_fts USING fts5(video_id UNINDEXED, title, description, chapters_text);

            CREATE TABLE lenders (
                id TEXT PRIMARY KEY,
                name TEXT,
                category TEXT,
                status TEXT,
                min_fico INTEGER,
                min_monthly_revenue_usd REAL,
                min_tib_months INTEGER,
                max_amount_usd REAL,
                pg_required INTEGER,
                payload_json TEXT
            );
            CREATE VIRTUAL TABLE lenders_fts USING fts5(id UNINDEXED, name, category, status, notes, docs);

            CREATE TABLE knowledge (
                item_id TEXT PRIMARY KEY,
                kind TEXT,
                title TEXT,
                source_path TEXT,
                body TEXT
            );
            CREATE VIRTUAL TABLE knowledge_fts USING fts5(item_id UNINDEXED, kind, title, body);

            CREATE TABLE skills (
                name TEXT PRIMARY KEY,
                description TEXT,
                file_path TEXT,
                body TEXT
            );
            CREATE VIRTUAL TABLE skills_fts USING fts5(name, description, body);

            CREATE TABLE sources (
                id TEXT PRIMARY KEY,
                category TEXT,
                name TEXT,
                format TEXT,
                source_type TEXT,
                evidence_tier TEXT,
                url TEXT,
                focus TEXT,
                retrieved_on TEXT,
                verification TEXT,
                claim_validation TEXT
            );
            CREATE VIRTUAL TABLE sources_fts USING fts5(id UNINDEXED, name, category, source_type, evidence_tier, focus);
            """
        )

        # Videos (all 1,666 + deep metadata merged)
        for v in corpus.get("all_videos", []):
            vid = v["video_id"]
            dm = deep_map.get(vid, {})
            title = dm.get("title") or v.get("title") or vid
            desc = dm.get("description") or ""
            chapters = dm.get("chapters") or []
            links = dm.get("extracted_links") or []
            conn.execute(
                "INSERT OR REPLACE INTO videos VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    vid, v.get("tab", "videos"), title, v.get("url", f"https://www.youtube.com/watch?v={vid}"),
                    dm.get("upload_date", ""), int(dm.get("view_count") or v.get("views") or 0),
                    int(dm.get("duration_seconds") or v.get("duration_seconds") or 0),
                    desc, json.dumps(chapters), json.dumps(links),
                ),
            )
            ch_txt = " | ".join(c.get("title", "") for c in chapters)
            conn.execute(
                "INSERT INTO videos_fts (video_id, title, description, chapters_text) VALUES (?, ?, ?, ?)",
                (vid, title, desc, ch_txt),
            )
            stats["videos"] += 1

        # Lenders
        for lnd in lender_data.get("lenders", []):
            st = lnd.get("status", "active")
            conn.execute(
                "INSERT OR REPLACE INTO lenders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    lnd["id"], lnd["name"], lnd.get("category", ""), st,
                    int(lnd.get("min_fico") or 0), float(lnd.get("min_monthly_revenue_usd") or 0),
                    int(lnd.get("min_tib_months") or 0), float(lnd.get("max_amount_usd") or 0),
                    1 if lnd.get("pg_required", True) else 0, json.dumps(lnd),
                ),
            )
            docs = " ".join(lnd.get("docs_required") or [])
            conn.execute(
                "INSERT INTO lenders_fts (id, name, category, status, notes, docs) VALUES (?, ?, ?, ?, ?, ?)",
                (lnd["id"], lnd["name"], lnd.get("category", ""), st, lnd.get("notes", ""), docs),
            )
            stats["lenders_total"] += 1
            if st == "active":
                stats["lenders_active"] += 1
            else:
                stats["lenders_defunct_quarantined"] += 1

        # Markdown Knowledge (Glossary, Fact Check Log, Dossier, Schema)
        for kind, path in DOC_FILES:
            if not path.exists():
                continue
            raw = path.read_text(encoding="utf-8")
            parts = re.split(r"(?m)^##\s+", raw)
            for idx, part in enumerate(parts[1:], 1):
                lines = part.strip().splitlines()
                if not lines:
                    continue
                heading = lines[0].strip()
                body = "\n".join(lines[1:]).strip()
                iid = f"{kind}:{idx:02d}"
                conn.execute(
                    "INSERT OR REPLACE INTO knowledge VALUES (?, ?, ?, ?, ?)",
                    (iid, kind, heading, path.name, body),
                )
                conn.execute(
                    "INSERT INTO knowledge_fts (item_id, kind, title, body) VALUES (?, ?, ?, ?)",
                    (iid, kind, heading, body),
                )
                stats["knowledge_sections"] += 1

        # ADRs (docs/adr/*.md)
        if ADR_DIR.exists():
            for adr_path in sorted(ADR_DIR.glob("*.md")):
                raw = adr_path.read_text(encoding="utf-8")
                title = raw.splitlines()[0].lstrip("# ").strip() if raw.strip() else adr_path.stem
                iid = f"adr:{adr_path.stem}"
                conn.execute(
                    "INSERT OR REPLACE INTO knowledge VALUES (?, ?, ?, ?, ?)",
                    (iid, "adr", title, f"docs/adr/{adr_path.name}", raw),
                )
                conn.execute(
                    "INSERT INTO knowledge_fts (item_id, kind, title, body) VALUES (?, ?, ?, ?)",
                    (iid, "adr", title, raw),
                )
                stats["knowledge_sections"] += 1

        # Skills
        skills_dir = BRAIN_DIR / "skills"
        if skills_dir.exists():
            for sp in sorted(skills_dir.glob("*/SKILL.md")):
                raw = sp.read_text(encoding="utf-8")
                name = sp.parent.name
                desc = ""
                body = raw
                fm = re.match(r"^---\s*\n(.*?)\n---\s*\n(.*)$", raw, flags=re.S)
                if fm:
                    hdr, body = fm.group(1), fm.group(2).strip()
                    nm = re.search(r"^name:\s*(.+)$", hdr, flags=re.M)
                    dm = re.search(r"^description:\s*(.+)$", hdr, flags=re.M)
                    if nm:
                        name = nm.group(1).strip()
                    if dm:
                        desc = dm.group(1).strip()
                conn.execute(
                    "INSERT OR REPLACE INTO skills VALUES (?, ?, ?, ?)",
                    (name, desc, sp.relative_to(BRAIN_DIR).as_posix(), body),
                )
                conn.execute(
                    "INSERT INTO skills_fts (name, description, body) VALUES (?, ?, ?)",
                    (name, desc, body),
                )
                stats["skills"] += 1

        # Curated RJ Credit Approval Source Registry (174 records, Tiers A1-D)
        if SOURCE_REGISTRY_PATH.exists():
            reg = json.loads(SOURCE_REGISTRY_PATH.read_text(encoding="utf-8"))
            for s in reg.get("sources", []):
                conn.execute(
                    "INSERT OR REPLACE INTO sources VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (
                        s.get("id", ""), s.get("category", ""), s.get("name", ""), s.get("format", ""),
                        s.get("source_type", ""), s.get("evidence_tier", ""), s.get("url", ""),
                        s.get("focus", ""), s.get("retrieved_on", ""), s.get("verification", ""),
                        s.get("claim_validation", ""),
                    ),
                )
                conn.execute(
                    "INSERT INTO sources_fts (id, name, category, source_type, evidence_tier, focus) VALUES (?, ?, ?, ?, ?, ?)",
                    (
                        s.get("id", ""), s.get("name", ""), s.get("category", ""),
                        s.get("source_type", ""), s.get("evidence_tier", ""), s.get("focus", ""),
                    ),
                )
                stats["curated_sources"] += 1

    MANIFEST_PATH.write_text(json.dumps({"name": "Credit Plug & RJ Credit Approval Intelligence Brain", "version": "2.0.0", "stats": stats}, indent=2), encoding="utf-8")
    return stats


def ask_brain(query: str, limit: int = 6, db_path: Optional[Path] = None) -> Dict[str, Any]:
    target = db_path or DEFAULT_DB_PATH
    if not target.exists():
        build_brain(target)
    fq = _fts_q(query)
    with get_conn(target) as conn:
        lenders = [
            json.loads(r["payload_json"])
            for r in conn.execute(
                """
                SELECT l.payload_json, bm25(lenders_fts) AS rank
                FROM lenders_fts JOIN lenders l ON l.id = lenders_fts.id
                WHERE lenders_fts MATCH ? ORDER BY rank LIMIT ?
                """,
                (fq, limit),
            ).fetchall()
        ]
        knowledge = [
            dict(r)
            for r in conn.execute(
                """
                SELECT k.item_id, k.kind, k.title, k.source_path, substr(k.body, 1, 900) AS snippet, bm25(knowledge_fts) AS rank
                FROM knowledge_fts JOIN knowledge k ON k.item_id = knowledge_fts.item_id
                WHERE knowledge_fts MATCH ? ORDER BY rank LIMIT ?
                """,
                (fq, limit),
            ).fetchall()
        ]
        videos = [
            dict(r)
            for r in conn.execute(
                """
                SELECT v.video_id, v.title, v.url, v.upload_date, v.views, substr(v.description, 1, 350) AS desc_preview, bm25(videos_fts) AS rank
                FROM videos_fts JOIN videos v ON v.video_id = videos_fts.video_id
                WHERE videos_fts MATCH ? ORDER BY rank LIMIT ?
                """,
                (fq, limit),
            ).fetchall()
        ]
        skills = [
            dict(r)
            for r in conn.execute(
                """
                SELECT s.name, s.description, s.file_path, bm25(skills_fts) AS rank
                FROM skills_fts JOIN skills s ON s.name = skills_fts.name
                WHERE skills_fts MATCH ? ORDER BY rank LIMIT 3
                """,
                (fq,),
            ).fetchall()
        ]
        sources = [
            dict(r)
            for r in conn.execute(
                """
                SELECT sr.id, sr.name, sr.category, sr.format, sr.source_type, sr.evidence_tier, sr.url, sr.focus, sr.retrieved_on, bm25(sources_fts) AS rank
                FROM sources_fts JOIN sources sr ON sr.id = sources_fts.id
                WHERE sources_fts MATCH ? ORDER BY rank LIMIT ?
                """,
                (fq, limit),
            ).fetchall()
        ]
    return {
        "query": query,
        "matching_lenders": lenders,
        "fact_checks_and_knowledge": knowledge,
        "matching_sources": sources,
        "matching_videos": videos,
        "recommended_skills": skills,
    }


def get_stats(db_path: Optional[Path] = None) -> Dict[str, Any]:
    target = db_path or DEFAULT_DB_PATH
    if not target.exists():
        return build_brain(target)
    with get_conn(target) as conn:
        try:
            curated = conn.execute("SELECT COUNT(*) FROM sources").fetchone()[0]
        except Exception:
            curated = 0
        return {
            "videos": conn.execute("SELECT COUNT(*) FROM videos").fetchone()[0],
            "lenders_active": conn.execute("SELECT COUNT(*) FROM lenders WHERE status='active'").fetchone()[0],
            "lenders_defunct_quarantined": conn.execute("SELECT COUNT(*) FROM lenders WHERE status!='active'").fetchone()[0],
            "knowledge_sections": conn.execute("SELECT COUNT(*) FROM knowledge").fetchone()[0],
            "curated_sources": curated,
            "skills": conn.execute("SELECT COUNT(*) FROM skills").fetchone()[0],
        }


def context_pack(task: str, max_chars: int = 10000, db_path: Optional[Path] = None) -> str:
    """Return a tight Smart-Zone Markdown context pack (<~2.5K tokens) for any funding/underwriting task."""
    res = ask_brain(task, limit=5, db_path=db_path)
    lines = [
        f"# Funding Brain Context Pack — {task}",
        "> Guardrails: No defunct lenders (Sable, BlockFi, SeedFi, TomoCredit, Summa, LightStream). "
        "Evidence hierarchy: A1 official written > A2/B/C/D. Separate bureau + score model. "
        "SBA SBSS sunset Mar 1, 2026; SOP 50 10 8.1 Oct 1, 2026; CA/NY APR disclosure on MCAs.",
        "",
    ]
    if res["recommended_skills"]:
        lines.append("## Recommended Skill(s)")
        for s in res["recommended_skills"]:
            lines.append(f"- `{s['name']}` (`{s['file_path']}`): {s['description']}")
        lines.append("")
    if res["matching_lenders"]:
        lines.append("## Matching Lenders")
        for lnd in res["matching_lenders"]:
            tag = "ACTIVE" if lnd.get("status") == "active" else f"QUARANTINED:{lnd.get('status')}"
            lines.append(
                f"- **{lnd['name']}** [{tag}] · min FICO {lnd.get('min_fico', 0)} · "
                f"min rev ${lnd.get('min_monthly_revenue_usd', 0):,.0f}/mo · max ${lnd.get('max_amount_usd', 0):,.0f} · "
                f"{'PG' if lnd.get('pg_required', True) else 'No-PG'}"
            )
        lines.append("")
    if res["matching_sources"]:
        lines.append("## Curated Sources (Evidence Tiers A1–D)")
        for sr in res["matching_sources"]:
            lines.append(f"- `[{sr['evidence_tier']}]` **{sr['name']}** ({sr['source_type']}) — {sr['url']} · {sr['focus']}")
        lines.append("")
    if res["fact_checks_and_knowledge"]:
        lines.append("## Relevant Wiki / ADR Snippets")
        for k in res["fact_checks_and_knowledge"][:4]:
            snip = " ".join(str(k.get("snippet", "")).split())[:360]
            lines.append(f"- **[{k['kind']}] {k['title']}** (`{k['source_path']}`): {snip}")
        lines.append("")
    if res["matching_videos"]:
        lines.append("## Relevant @creditplug Videos")
        for v in res["matching_videos"][:4]:
            lines.append(f"- [{v['title']}]({v['url']})")
    out = "\n".join(lines)
    return out[:max_chars]


def lint_brain(brain_dir: Optional[Path] = None) -> Dict[str, Any]:
    """Deterministic repository, schema, wiki-link & compliance linter (ADR-002)."""
    root = brain_dir or BRAIN_DIR
    errors: List[str] = []
    warnings: List[str] = []
    checks = 0

    # 1. AGENTS.md line budget (<60 lines, ADR-001)
    checks += 1
    agents_md = root / "AGENTS.md"
    if not agents_md.exists():
        errors.append("Missing AGENTS.md")
    else:
        nlines = len(agents_md.read_text(encoding="utf-8").splitlines())
        if nlines > 60:
            errors.append(f"AGENTS.md exceeds 60-line Smart-Zone limit ({nlines} lines)")

    # 2. Lender matrix integrity + defunct quarantine
    checks += 1
    lenders = json.loads((root / "data" / "lender_matrix.json").read_text(encoding="utf-8"))["lenders"]
    l_ids = [l["id"] for l in lenders]
    if len(l_ids) != len(set(l_ids)):
        errors.append("Duplicate lender IDs in data/lender_matrix.json")
    defunct_banned = {"sable", "blockfi", "seedfi", "tomocredit", "summa", "lightstream"}
    for lnd in lenders:
        if lnd.get("status") == "active" and any(b in lnd.get("name", "").lower() for b in defunct_banned):
            errors.append(f"Quarantined defunct brand marked active: {lnd['name']}")

    # 3. 174-Source Registry integrity & A1 HTTPS rule
    checks += 1
    reg = json.loads((root / "data" / "rj_source_registry.json").read_text(encoding="utf-8"))
    sources = reg.get("sources", [])
    s_ids = [s.get("id") for s in sources]
    if len(s_ids) != len(set(s_ids)):
        errors.append("Duplicate source IDs in data/rj_source_registry.json")
    valid_tiers = {"A1", "A2", "B", "C", "D"}
    for s in sources:
        t = s.get("evidence_tier")
        if t not in valid_tiers:
            errors.append(f"Invalid evidence_tier '{t}' on {s.get('id')}")
        if t == "A1" and not str(s.get("url", "")).startswith("https://"):
            errors.append(f"A1 source missing https:// URL: {s.get('id')}")

    # 4. wiki/index.md broken link check
    checks += 1
    idx = root / "wiki" / "index.md"
    if not idx.exists():
        errors.append("Missing wiki/index.md")
    else:
        for link in re.findall(r"\]\(([^)]+)\)", idx.read_text(encoding="utf-8")):
            if link.startswith(("http://", "https://", "#")):
                continue
            target = (idx.parent / link).resolve()
            if not target.exists():
                errors.append(f"Broken link in wiki/index.md: {link}")

    # 5. SKILL.md frontmatter check
    checks += 1
    for sp in sorted((root / "skills").glob("*/SKILL.md")):
        txt = sp.read_text(encoding="utf-8")
        if not (txt.startswith("---") and "name:" in txt[:400] and "description:" in txt[:600]):
            errors.append(f"Missing YAML frontmatter in {sp.relative_to(root)}")

    # 6. No stray loose reference .md files in root
    checks += 1
    allowed_root_md = {"AGENTS.md", "README.md"}
    for md in root.glob("*.md"):
        if md.name not in allowed_root_md:
            warnings.append(f"Loose root markdown file (consider moving to wiki/): {md.name}")

    return {
        "ok": len(errors) == 0,
        "checks_run": checks,
        "lenders_total": len(lenders),
        "sources_total": len(sources),
        "errors": errors,
        "warnings": warnings,
    }
