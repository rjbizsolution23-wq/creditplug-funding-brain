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

DOC_FILES = [
    ("glossary", BRAIN_DIR / "glossary.md"),
    ("fact_check", BRAIN_DIR / "FACT_CHECK_AUDIT_LOG.md"),
    ("dossier", BRAIN_DIR / "CREDIT_PLUG_MASTER_DOSSIER_2026.md"),
    ("schema", BRAIN_DIR / "DATA_POINTS_AND_INPUT_SCHEMA.md"),
]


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

    MANIFEST_PATH.write_text(json.dumps({"name": "Credit Plug & Verified Funding Underwriting Brain", "version": "1.0.0", "stats": stats}, indent=2), encoding="utf-8")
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
    return {
        "query": query,
        "matching_lenders": lenders,
        "fact_checks_and_knowledge": knowledge,
        "matching_videos": videos,
        "recommended_skills": skills,
    }


def get_stats(db_path: Optional[Path] = None) -> Dict[str, Any]:
    target = db_path or DEFAULT_DB_PATH
    if not target.exists():
        return build_brain(target)
    with get_conn(target) as conn:
        return {
            "videos": conn.execute("SELECT COUNT(*) FROM videos").fetchone()[0],
            "lenders_active": conn.execute("SELECT COUNT(*) FROM lenders WHERE status='active'").fetchone()[0],
            "lenders_defunct_quarantined": conn.execute("SELECT COUNT(*) FROM lenders WHERE status!='active'").fetchone()[0],
            "knowledge_sections": conn.execute("SELECT COUNT(*) FROM knowledge").fetchone()[0],
            "skills": conn.execute("SELECT COUNT(*) FROM skills").fetchone()[0],
        }
