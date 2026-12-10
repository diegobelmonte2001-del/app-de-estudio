#!/usr/bin/env python3
"""
Deterministic StudyPlan assembler & quality auditor for App de Estudio.
Combines per-topic JSON files + mock exams + plan metadata into study-plans/<slug>.json,
enforces strict ID uniqueness, reference integrity, and MIR/10 pedagogical thresholds,
and runs `npm run validate:plans` as the final Zod v4 gate.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SLUG_RE = re.compile(r"^[a-z0-9-]+$")


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def check_unique(seen: set[str], value: str, kind: str, errors: list[str]) -> None:
    if not value or not isinstance(value, str):
        errors.append(f"Empty or invalid {kind} id: {value!r}")
        return
    if value in seen:
        errors.append(f"Duplicate {kind} id: '{value}'")
    seen.add(value)


def audit_plan(plan: dict[str, Any], strict: bool) -> list[str]:
    errors: list[str] = []

    slug = plan.get("slug", "")
    if not SLUG_RE.match(slug):
        errors.append(f"Invalid slug '{slug}' (must match ^[a-z0-9-]+$)")

    source_ids = {s["id"] for s in plan.get("sources", []) if isinstance(s, dict) and s.get("id")}
    mock_exams = plan.get("mockExams", [])
    mock_ids = set()
    seen_q_ids: set[str] = set()
    seen_card_ids: set[str] = set()
    seen_step_ids: set[str] = set()
    seen_section_ids: set[str] = set()
    seen_check_ids: set[str] = set()
    seen_topic_ids: set[str] = set()

    for m in mock_exams:
        mid = m.get("id", "")
        check_unique(mock_ids, mid, "mockExam", errors)
        qs = m.get("questions", [])
        if strict and len(qs) < 10:
            errors.append(f"MockExam '{mid}' has only {len(qs)} questions (strict min: 10)")
        for q in qs:
            check_unique(seen_q_ids, q.get("id", ""), "question", errors)
            opts = q.get("options", [])
            ci = q.get("correctIndex", -1)
            if not isinstance(ci, int) or ci < 0 or ci >= len(opts):
                errors.append(f"Question '{q.get('id')}' in mock '{mid}' has out-of-range correctIndex={ci}")

    topics = plan.get("topics", [])
    if not topics:
        errors.append("Plan has 0 topics")

    for t in topics:
        tid = t.get("id", "")
        check_unique(seen_topic_ids, tid, "topic", errors)
        for sid in t.get("sourceIds", []):
            if source_ids and sid not in source_ids:
                errors.append(f"Topic '{tid}' references unknown sourceId '{sid}'")

        steps = t.get("steps", [])
        if strict and not steps:
            errors.append(f"Topic '{tid}' has 0 steps")

        has_smart_text = False
        has_flashcards = False
        has_quiz = False

        for st in steps:
            check_unique(seen_step_ids, st.get("id", ""), "step", errors)
            stype = st.get("type")
            content = st.get("content") or {}

            if stype == "smart_text":
                has_smart_text = True
                sections = content.get("sections", [])
                total_md = sum(len((sec.get("markdown") or "").strip()) for sec in sections)
                if strict and len(sections) < 3:
                    errors.append(f"Topic '{tid}' smart_text '{st.get('id')}' has < 3 sections ({len(sections)})")
                if strict and total_md < 1200:
                    errors.append(f"Topic '{tid}' smart_text '{st.get('id')}' has shallow markdown ({total_md} chars < 1200)")
                for sec in sections:
                    check_unique(seen_section_ids, sec.get("id", ""), "section", errors)
                    ic = sec.get("inlineCheck")
                    if ic:
                        check_unique(seen_check_ids, ic.get("id", ""), "inlineCheck", errors)
                        opts = ic.get("options", [])
                        ci = ic.get("correctIndex", -1)
                        if not isinstance(ci, int) or ci < 0 or ci >= len(opts):
                            errors.append(f"InlineCheck '{ic.get('id')}' has out-of-range correctIndex={ci}")

            elif stype == "flashcards":
                has_flashcards = True
                cards = content.get("cards", [])
                if strict and len(cards) < 6:
                    errors.append(f"Topic '{tid}' flashcards '{st.get('id')}' has < 6 cards ({len(cards)})")
                for c in cards:
                    check_unique(seen_card_ids, c.get("id", ""), "flashcard", errors)

            elif stype == "quiz":
                has_quiz = True
                qs = content.get("questions", [])
                if strict and len(qs) < 5:
                    errors.append(f"Topic '{tid}' quiz '{st.get('id')}' has < 5 questions ({len(qs)})")
                for q in qs:
                    check_unique(seen_q_ids, q.get("id", ""), "question", errors)
                    opts = q.get("options", [])
                    ci = q.get("correctIndex", -1)
                    if not isinstance(ci, int) or ci < 0 or ci >= len(opts):
                        errors.append(f"Quiz question '{q.get('id')}' has out-of-range correctIndex={ci}")
                    if strict and len((q.get("explanation") or "").strip()) < 20:
                        errors.append(f"Quiz question '{q.get('id')}' has overly short explanation")

            elif stype == "mock_exam":
                ref = st.get("mockExamId")
                if ref not in mock_ids:
                    errors.append(f"Step '{st.get('id')}' references missing mockExamId '{ref}'")

            elif stype == "interactive_lab":
                lab_path = content.get("labPath", "")
                if not isinstance(lab_path, str) or not lab_path.startswith("/labs/") or not lab_path.endswith(".html"):
                    errors.append(f"InteractiveLab '{st.get('id')}' has invalid labPath '{lab_path}'")
                else:
                    disk_path = Path.cwd() / "public" / lab_path.lstrip("/")
                    if not disk_path.exists():
                        errors.append(f"InteractiveLab '{st.get('id')}' missing file on disk: {disk_path}")

        if strict:
            if not has_smart_text:
                errors.append(f"Topic '{tid}' missing smart_text step")
            if not has_flashcards:
                errors.append(f"Topic '{tid}' missing flashcards step")
            if not has_quiz:
                errors.append(f"Topic '{tid}' missing quiz step")

    # Verify mockExam topicIds exist
    for m in mock_exams:
        for tid in m.get("topicIds", []):
            if tid not in seen_topic_ids:
                errors.append(f"MockExam '{m.get('id')}' references unknown topicId '{tid}'")

    return errors


def main() -> None:
    parser = argparse.ArgumentParser(description="Assemble and audit a StudyPlan JSON.")
    parser.add_argument("--meta", type=Path, required=True, help="Plan metadata JSON (id, slug, title, subject, sources, etc.)")
    parser.add_argument("--topics-dir", type=Path, required=True, help="Directory containing topic_*.json files")
    parser.add_argument("--mocks", type=Path, required=False, help="JSON file containing mockExams array")
    parser.add_argument("--out", type=Path, required=True, help="Output path (study-plans/<slug>.json)")
    parser.add_argument("--strict-quality", action="store_true", help="Enforce MIR/10 pedagogical depth thresholds")
    parser.add_argument("--skip-npm-validate", action="store_true")
    parser.add_argument("--workspace", type=Path, default=Path.cwd())
    args = parser.parse_args()

    meta = load_json(args.meta)
    topic_files = sorted(args.topics_dir.glob("topic_*.json"))
    if not topic_files:
        raise SystemExit(f"No topic_*.json files found in {args.topics_dir}")

    topics: list[dict[str, Any]] = []
    for tf in topic_files:
        data = load_json(tf)
        if isinstance(data, list):
            topics.extend(data)
        else:
            topics.append(data)

    topics.sort(key=lambda t: int(t.get("order", 999)))
    # Normalize contiguous 1..N order
    for idx, t in enumerate(topics, start=1):
        t["order"] = idx

    mock_exams = load_json(args.mocks) if args.mocks and args.mocks.exists() else []
    if isinstance(mock_exams, dict) and "mockExams" in mock_exams:
        mock_exams = mock_exams["mockExams"]

    now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    plan = {
        "id": meta.get("id") or f"plan-{meta['slug']}",
        "slug": meta["slug"],
        "title": meta["title"],
        "subject": meta["subject"],
        "description": meta.get("description", ""),
        "language": meta.get("language", "es"),
        "totalPages": int(meta.get("totalPages", 0)),
        "targetGrade": float(meta.get("targetGrade", 9)),
        "examDate": meta.get("examDate", None),
        "createdAt": meta.get("createdAt") or now_iso,
        "updatedAt": now_iso,
        "sources": meta.get("sources", []),
        "topics": topics,
        "mockExams": mock_exams,
        "curatedResources": meta.get("curatedResources", []),
    }

    errors = audit_plan(plan, strict=args.strict_quality)
    if errors:
        print("AUDIT FAILED:", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        raise SystemExit(1)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(plan, ensure_ascii=False, indent=2), encoding="utf-8")

    total_steps = sum(len(t.get("steps", [])) for t in topics)
    total_cards = sum(
        len(st["content"]["cards"])
        for t in topics
        for st in t.get("steps", [])
        if st.get("type") == "flashcards"
    )
    total_quiz_qs = sum(
        len(st["content"]["questions"])
        for t in topics
        for st in t.get("steps", [])
        if st.get("type") == "quiz"
    )
    total_mock_qs = sum(len(m.get("questions", [])) for m in mock_exams)

    print(
        json.dumps(
            {
                "status": "assembled",
                "out": str(args.out),
                "topics": len(topics),
                "steps": total_steps,
                "flashcards": total_cards,
                "quiz_questions": total_quiz_qs,
                "mock_exams": len(mock_exams),
                "mock_questions": total_mock_qs,
            },
            ensure_ascii=False,
            indent=2,
        )
    )

    if not args.skip_npm_validate:
        cmd = "npm run validate:plans"
        res = subprocess.run(cmd, cwd=args.workspace, shell=True)
        if res.returncode != 0:
            raise SystemExit(res.returncode)


if __name__ == "__main__":
    main()
