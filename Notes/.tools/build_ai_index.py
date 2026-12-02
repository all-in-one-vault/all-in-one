"""Build the AI index for the All-in-One vault.

Reads the frontmatter of every note and writes:
  - AI Index.md      one line per note (title, summary, use-when), grouped by section
  - ai-index.json    the same data for scripts and AI tools

Run from the vault folder:  python "Notes/.tools/build_ai_index.py"
No third-party packages needed.
"""
from __future__ import annotations

import json
import re
import sys
from datetime import date
from pathlib import Path

VAULT = Path(__file__).resolve().parents[2]
SKIP_DIRS = {".obsidian", ".trash", ".tools", "Attachments", "Archive", "node_modules", ".venv", "dist", "build", "claude-skill"}
SKIP_FILES = {"AI Index.md", "CLAUDE.md"}


def parse_value(raw: str):
    raw = raw.strip()
    if not raw:
        return ""
    if raw.startswith("[") and raw.endswith("]"):
        inner = raw[1:-1].strip()
        if not inner:
            return []
        items = re.findall(r'\s*(?:"([^"]*)"|\'([^\']*)\'|([^,]+?))\s*(?:,|$)', inner)
        return [next(p for p in m if p).strip() for m in items if any(m)]
    if (raw[0] == raw[-1]) and raw[0] in "\"'":
        return raw[1:-1]
    return raw


def read_frontmatter(text: str) -> dict:
    if not text.startswith("---"):
        return {}
    end = text.find("\n---", 3)
    if end == -1:
        return {}
    block = text[3:end].strip("\n")
    data: dict = {}
    key = None
    for line in block.splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        m = re.match(r"^([A-Za-z0-9_-]+):\s*(.*)$", line)
        if m:
            key = m.group(1)
            val = re.sub(r"\s+#.*$", "", m.group(2)) if not m.group(2).strip().startswith(("\"", "'")) else m.group(2)
            data[key] = parse_value(val)
        elif key and line.lstrip().startswith("- "):
            if not isinstance(data.get(key), list):
                data[key] = []
            data[key].append(parse_value(line.lstrip()[2:]))
    return data


def first_tldr(text: str) -> str:
    m = re.search(r"> \[!summary\][^\n]*\n((?:>.*\n?)+)", text)
    if not m:
        return ""
    lines = [l.lstrip("> ").strip() for l in m.group(1).splitlines()]
    bullets = [l.lstrip("-* ").strip() for l in lines if l.strip()]
    return bullets[0] if bullets else ""


def section_of(path: Path) -> str:
    rel = path.relative_to(VAULT)
    parts = rel.parts
    if parts[0] == "Notes" and len(parts) > 2:
        return parts[1]
    if parts[0] == "Notes":
        return "Hubs"
    return parts[0] if len(parts) > 1 else "Vault root"


def main() -> int:
    notes = []
    for p in sorted(VAULT.rglob("*.md")):
        rel = p.relative_to(VAULT)
        if any(part in SKIP_DIRS for part in rel.parts) or p.name in SKIP_FILES:
            continue
        # Starters/ and Examples/ hold code projects; only their index notes are vault notes.
        if (rel.parts[0] == "Starters" and p.name != "Starters Index.md") or (rel.parts[0] == "Examples" and p.name != "Examples Gallery.md"):
            continue
        text = p.read_text(encoding="utf-8", errors="replace")
        fm = read_frontmatter(text)
        words = len(re.sub(r"^---.*?\n---", "", text, flags=re.S).split())
        use_when = fm.get("use-when", [])
        if isinstance(use_when, str):
            use_when = [use_when] if use_when else []
        notes.append({
            "title": p.stem,
            "path": rel.as_posix(),
            "section": section_of(p),
            "type": fm.get("type", ""),
            "summary": fm.get("summary", "") or first_tldr(text),
            "use_when": use_when,
            "stack": fm.get("stack", []) if isinstance(fm.get("stack", []), list) else [fm.get("stack")],
            "level": fm.get("level", ""),
            "tags": fm.get("tags", []) if isinstance(fm.get("tags", []), list) else [fm.get("tags")],
            "verified": str(fm.get("verified", "")),
            "updated": str(fm.get("updated", "")),
            "words": words,
        })

    (VAULT / "ai-index.json").write_text(
        json.dumps({"generated": date.today().isoformat(), "count": len(notes), "notes": notes},
                   ensure_ascii=False, indent=1),
        encoding="utf-8")

    order = ["Hubs", "Vault root"]
    sections = sorted({n["section"] for n in notes}, key=lambda s: (s not in order, order.index(s) if s in order else 0, s))
    total_words = sum(n["words"] for n in notes)
    missing = [n for n in notes if not n["summary"]]
    out = [
        "---",
        f"created: 2026-11-27",
        f"updated: {date.today().isoformat()}",
        "tags: [vault, index]",
        "source: claude-chat",
        "type: reference",
        'summary: "One line per note in the vault: title, what it gives you, and when to read it. Generated from frontmatter."',
        'use-when: ["finding the right note before building something", "checking what the vault covers"]',
        "---",
        "",
        "# AI Index",
        "",
        "> [!summary] How to use this index",
        "> - Start with [[AI Reference Guide]] for reading paths by build type; use this page to find anything else.",
        "> - Each line: **note** — summary · *use when …*",
        f"> - {len(notes)} notes, about {total_words:,} words. Generated by `Notes/.tools/build_ai_index.py` — don't edit by hand.",
        "> - The same data is in `ai-index.json` at the vault root for scripts.",
        "",
    ]
    for sec in sections:
        group = [n for n in notes if n["section"] == sec]
        group.sort(key=lambda n: (n["type"] != "moc", n["title"].lower()))
        out.append(f"## {sec} ({len(group)})")
        out.append("")
        for n in group:
            line = f"- **[[{n['title']}]]**"
            if n["summary"]:
                line += f" — {n['summary']}"
            if n["use_when"]:
                line += " · *use when " + "; ".join(n["use_when"][:3]) + "*"
            out.append(line)
        out.append("")
    if missing:
        out.append(f"## Notes without a summary yet ({len(missing)})")
        out.append("")
        out.extend(f"- [[{n['title']}]]" for n in missing)
        out.append("")
    (VAULT / "AI Index.md").write_text("\n".join(out), encoding="utf-8")
    print(f"Indexed {len(notes)} notes ({total_words:,} words); {len(missing)} without summary.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
