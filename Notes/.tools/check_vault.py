"""Checks a copy of the All-in-One vault before changes reach the shared version (run by GitHub Actions).

Fails on: notes whose frontmatter is broken, likely secrets (keys, tokens), personal notes committed from
My Notes, large or executable files. Warns (doesn't fail) on notes missing a summary.
Run from the vault folder:  python "Notes/.tools/check_vault.py"
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

VAULT = Path(__file__).resolve().parents[2]
SKIP = {".git", ".obsidian", ".trash", "node_modules", ".venv", "venv", "dist", "build", "bin", "obj", "target"}
SECRETS = re.compile(r"(-----BEGIN [A-Z ]*PRIVATE KEY-----|\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{24,}|\bghp_[A-Za-z0-9]{36}\b"
                     r"|\bgithub_pat_[A-Za-z0-9_]{40,}|\bxox[baprs]-[A-Za-z0-9-]{10,}|\bAKIA[0-9A-Z]{16}\b"
                     r"|\b[MN][A-Za-z\d]{23,25}\.[\w-]{6}\.[\w-]{27,}\b|\bAIza[0-9A-Za-z_-]{35}\b)")
BLOCKED_EXT = {".exe", ".dll", ".msi", ".scr", ".com", ".jar", ".so", ".dylib"}
MAX_BYTES = 5_000_000


def main() -> int:
    errors, warnings = [], []
    for p in VAULT.rglob("*"):
        rel = p.relative_to(VAULT)
        if any(part in SKIP for part in rel.parts) or not p.is_file():
            continue
        r = rel.as_posix()
        if rel.parts[0] == "My Notes" and rel.name != "My Notes.md":
            errors.append(f"{r}: personal notes in My Notes aren't shared; move it to a section folder")
        if p.suffix.lower() in BLOCKED_EXT:
            errors.append(f"{r}: compiled programs aren't accepted (share source code instead)")
        if p.stat().st_size > MAX_BYTES:
            errors.append(f"{r}: larger than 5 MB")
        if p.suffix.lower() not in {".md", ".py", ".js", ".ts", ".json", ".yml", ".yaml", ".toml", ".txt", ".css", ".lua", ".luau", ".canvas", ".html"}:
            continue
        try:
            text = p.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            errors.append(f"{r}: not UTF-8 text")
            continue
        m = SECRETS.search(text)
        if m:
            errors.append(f"{r}: looks like a key or token ({m.group(0)[:8]}...); remove it")
        if p.suffix == ".md" and rel.parts[0] == "Notes":
            if text.startswith("---"):
                end = text.find("\n---", 3)
                if end == -1:
                    errors.append(f"{r}: frontmatter starts with --- but never closes")
                elif "summary:" not in text[:end]:
                    warnings.append(f"{r}: no summary in frontmatter")
            else:
                warnings.append(f"{r}: no frontmatter")
    for w in warnings[:50]:
        print("warning:", w)
    if len(warnings) > 50:
        print(f"warning: ...and {len(warnings) - 50} more")
    for e in errors:
        print("ERROR:", e)
    print(f"{len(errors)} errors, {len(warnings)} warnings")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
