#!/usr/bin/env python3
"""
Deterministic OMNI-HUB extractor for App de Estudio (generar-plan-estudio skill).
Reads omni_hub.db (read-only), exports per-topic dossiers (slides text, AI explanations,
exam questions, medical pearls, study notes), and automatically flags scanned/low-text
PDF pages whose rendered slide JPGs require multimodal vision inspection.
"""

from __future__ import annotations

import argparse
import json
import os
import sqlite3
import sys
import unicodedata
from pathlib import Path
from typing import Any

DEFAULT_DB = Path(
    r"C:\Users\diego\Desktop\REPOSITORIO\PROYECTOS_EN_DESARROLLO\OMNI_HUB\backend\storage\omni_hub.db"
)
DEFAULT_SLIDES_DIR = Path(
    r"C:\Users\diego\Desktop\REPOSITORIO\PROYECTOS_EN_DESARROLLO\OMNI_HUB\backend\storage\uploads\slides"
)


def norm(text: str) -> str:
    return "".join(
        c for c in unicodedata.normalize("NFKD", text.lower()) if not unicodedata.combining(c)
    )


def safe_json_loads(raw: str | None, fallback: Any) -> Any:
    if not raw:
        return fallback
    try:
        return json.loads(raw)
    except Exception:
        return fallback


def list_subjects(conn: sqlite3.Connection) -> None:
    rows = conn.execute(
        """
        SELECT s.id, s.name, s.course, s.specialty, s.semester,
               (SELECT COUNT(*) FROM topics t WHERE t.subject_id = s.id) AS topic_count,
               (SELECT COUNT(*) FROM exam_questions q WHERE q.subject_id = s.id) AS q_count
        FROM subjects s
        ORDER BY s.id
        """
    ).fetchall()
    print(json.dumps([dict(r) for r in rows], ensure_ascii=False, indent=2))


def find_subject(conn: sqlite3.Connection, query: str) -> sqlite3.Row:
    rows = conn.execute("SELECT * FROM subjects ORDER BY id").fetchall()
    q = norm(query)
    aliases = {
        "pg2": "patologia general 2",
        "dpg2": "patologia general 2",
        "dpg 2": "patologia general 2",
        "pg 2": "patologia general 2",
        "pg1": "patologia general y propedeutica",
        "farma": "farmacologia",
        "radio": "diagnostico por imagen",
    }
    target = aliases.get(q, q)

    exact = [r for r in rows if norm(r["name"]) == target]
    if exact:
        return exact[0]
    partial = [r for r in rows if target in norm(r["name"])]
    if partial:
        return partial[0]

    names = [f"{r['id']}: {r['name']}" for r in rows]
    raise SystemExit(f"Subject '{query}' not found. Available: {names}")


def extract_topic_dossier(
    conn: sqlite3.Connection,
    topic: sqlite3.Row,
    slides_dir: Path,
    low_text_threshold: int,
) -> dict[str, Any]:
    docs = conn.execute(
        "SELECT * FROM documents WHERE topic_id = ? ORDER BY id", (topic["id"],)
    ).fetchall()

    dossier_docs: list[dict[str, Any]] = []
    all_questions: list[dict[str, Any]] = []
    all_pearls: list[dict[str, Any]] = []
    all_notes: list[dict[str, Any]] = []
    vision_slides: list[dict[str, Any]] = []
    total_pages = 0
    low_text_pages = 0

    for d in docs:
        pages = conn.execute(
            """
            SELECT page_number, text_content, ai_explanation, image_paths_json
            FROM document_pages
            WHERE document_id = ?
            ORDER BY page_number
            """,
            (d["id"],),
        ).fetchall()

        doc_pages: list[dict[str, Any]] = []
        for p in pages:
            total_pages += 1
            text = (p["text_content"] or "").strip()
            ai_exp = (p["ai_explanation"] or "").strip()
            slide_jpg = slides_dir / f"doc_{d['id']}_page_{p['page_number']}.jpg"
            has_slide = slide_jpg.exists()
            is_low_text = len(text) < low_text_threshold
            if is_low_text:
                low_text_pages += 1
                if has_slide:
                    vision_slides.append(
                        {
                            "document_id": d["id"],
                            "page_number": p["page_number"],
                            "text_length": len(text),
                            "slide_path": str(slide_jpg),
                        }
                    )
            doc_pages.append(
                {
                    "page_number": p["page_number"],
                    "text_content": text,
                    "ai_explanation": ai_exp or None,
                    "slide_path": str(slide_jpg) if has_slide else None,
                    "low_text": is_low_text,
                }
            )

        # Handle documents where document_pages has 0 rows but slides exist on disk
        if not pages and d["page_count"]:
            for pn in range(1, int(d["page_count"]) + 1):
                total_pages += 1
                low_text_pages += 1
                slide_jpg = slides_dir / f"doc_{d['id']}_page_{pn}.jpg"
                has_slide = slide_jpg.exists()
                if has_slide:
                    vision_slides.append(
                        {
                            "document_id": d["id"],
                            "page_number": pn,
                            "text_length": 0,
                            "slide_path": str(slide_jpg),
                        }
                    )
                doc_pages.append(
                    {
                        "page_number": pn,
                        "text_content": "",
                        "ai_explanation": None,
                        "slide_path": str(slide_jpg) if has_slide else None,
                        "low_text": True,
                    }
                )

        dossier_docs.append(
            {
                "document_id": d["id"],
                "title": d["title"],
                "filename": d["filename"],
                "page_count": d["page_count"] or len(doc_pages),
                "pages": doc_pages,
            }
        )

        qs = conn.execute(
            """
            SELECT id, question, options_json, correct_index, explanation,
                   citation_page, difficulty, is_mir_style
            FROM exam_questions
            WHERE document_id = ?
            ORDER BY id
            """,
            (d["id"],),
        ).fetchall()
        for q in qs:
            opts = safe_json_loads(q["options_json"], [])
            if isinstance(opts, list) and len(opts) >= 2:
                all_questions.append(
                    {
                        "omni_id": q["id"],
                        "document_id": d["id"],
                        "question": (q["question"] or "").strip(),
                        "options": [str(o).strip() for o in opts],
                        "correct_index": int(q["correct_index"]),
                        "explanation": (q["explanation"] or "").strip(),
                        "citation_page": q["citation_page"],
                        "difficulty": q["difficulty"],
                        "is_mir_style": bool(q["is_mir_style"]),
                    }
                )

        pearls = conn.execute(
            "SELECT id, type, title, content, citation FROM medical_pearls WHERE document_id = ? ORDER BY id",
            (d["id"],),
        ).fetchall()
        for m in pearls:
            all_pearls.append(dict(m))

        notes = conn.execute(
            "SELECT id, title, content_markdown FROM study_notes WHERE document_id = ? ORDER BY id",
            (d["id"],),
        ).fetchall()
        for n in notes:
            all_notes.append(dict(n))

    low_ratio = (low_text_pages / total_pages) if total_pages else 0.0
    requires_vision = low_ratio >= 0.30 and len(vision_slides) > 0

    return {
        "topic_id": topic["id"],
        "order_index": topic["order_index"],
        "title": topic["title"],
        "total_pages": total_pages,
        "low_text_pages": low_text_pages,
        "requires_vision": requires_vision,
        "vision_slides": vision_slides,
        "documents": dossier_docs,
        "medical_pearls": all_pearls,
        "study_notes": all_notes,
        "exam_questions_count": len(all_questions),
        "exam_questions": all_questions,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract OMNI-HUB topics into structured JSON dossiers.")
    parser.add_argument("--db", type=Path, default=DEFAULT_DB)
    parser.add_argument("--slides-dir", type=Path, default=DEFAULT_SLIDES_DIR)
    parser.add_argument("--list-subjects", action="store_true")
    parser.add_argument("--subject", type=str, help="Subject name or alias (e.g. 'PG2')")
    parser.add_argument("--order-min", type=int, default=None)
    parser.add_argument("--order-max", type=int, default=None)
    parser.add_argument("--include-order-zero", action="store_true", help="Include order_index=0 overview/summary doc")
    parser.add_argument("--topic-ids", type=str, default=None, help="Comma-separated explicit topic IDs")
    parser.add_argument("--low-text-threshold", type=int, default=150)
    parser.add_argument("--out-dir", type=Path, required=False)
    args = parser.parse_args()

    if not args.db.exists():
        raise SystemExit(f"OMNI-HUB DB not found at: {args.db}")

    conn = sqlite3.connect(f"file:{args.db}?mode=ro", uri=True)
    conn.row_factory = sqlite3.Row

    if args.list_subjects:
        list_subjects(conn)
        return

    if not args.subject or not args.out_dir:
        raise SystemExit("Provide --subject and --out-dir (or use --list-subjects).")

    subject = find_subject(conn, args.subject)
    topics = conn.execute(
        "SELECT * FROM topics WHERE subject_id = ? ORDER BY order_index, id",
        (subject["id"],),
    ).fetchall()

    selected: list[sqlite3.Row] = []
    explicit_ids = (
        {int(x.strip()) for x in args.topic_ids.split(",") if x.strip()}
        if args.topic_ids
        else None
    )

    for t in topics:
        oi = int(t["order_index"])
        if explicit_ids is not None:
            if t["id"] in explicit_ids:
                selected.append(t)
            continue
        if oi == 0:
            if args.include_order_zero:
                selected.append(t)
            continue
        if args.order_min is not None and oi < args.order_min:
            continue
        if args.order_max is not None and oi > args.order_max:
            continue
        selected.append(t)

    args.out_dir.mkdir(parents=True, exist_ok=True)
    manifest_topics: list[dict[str, Any]] = []
    overview_file: str | None = None

    for t in selected:
        dossier = extract_topic_dossier(conn, t, args.slides_dir, args.low_text_threshold)
        if int(t["order_index"]) == 0:
            fname = f"overview_topic_{t['id']}.json"
            overview_file = str(args.out_dir / fname)
        else:
            fname = f"topic_{int(t['order_index']):02d}_id_{t['id']}.json"
        out_path = args.out_dir / fname
        out_path.write_text(json.dumps(dossier, ensure_ascii=False, indent=2), encoding="utf-8")

        manifest_topics.append(
            {
                "order_index": int(t["order_index"]),
                "topic_id": int(t["id"]),
                "title": t["title"],
                "file": str(out_path),
                "total_pages": dossier["total_pages"],
                "low_text_pages": dossier["low_text_pages"],
                "requires_vision": dossier["requires_vision"],
                "vision_slides_count": len(dossier["vision_slides"]),
                "exam_questions_count": dossier["exam_questions_count"],
                "medical_pearls_count": len(dossier["medical_pearls"]),
                "ai_explanations_count": sum(
                    1
                    for d in dossier["documents"]
                    for p in d["pages"]
                    if p.get("ai_explanation")
                ),
            }
        )

    manifest = {
        "subject": dict(subject),
        "overview_file": overview_file,
        "topic_count": sum(1 for x in manifest_topics if x["order_index"] > 0),
        "total_pages": sum(x["total_pages"] for x in manifest_topics),
        "total_exam_questions": sum(x["exam_questions_count"] for x in manifest_topics),
        "vision_required_topics": [
            x["title"] for x in manifest_topics if x["requires_vision"]
        ],
        "topics": manifest_topics,
    }
    manifest_path = args.out_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    print(
        json.dumps(
            {
                "status": "ok",
                "manifest": str(manifest_path),
                "subject": subject["name"],
                "topic_count": manifest["topic_count"],
                "total_pages": manifest["total_pages"],
                "total_exam_questions": manifest["total_exam_questions"],
                "vision_required_topics": manifest["vision_required_topics"],
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
