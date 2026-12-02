"""Freshness checker: find package versions mentioned in the notes that are behind the latest release.

Run from the vault folder (needs internet; standard library only):
    python "Notes/.tools/check_versions.py"            -> writes Notes/.tools/version-report.md and prints a summary
    python "Notes/.tools/check_versions.py" --major    -> only list mentions that are a whole major version behind

How it works: for each tracked package it asks the registry (npm, PyPI, NuGet, crates.io) for the latest stable
version, then scans every note for mentions such as `discord.js 14.25`, `discord.js@14.25.1`, `"discord.js": "^14.25.1"`
or `discord.py 2.6`. A mention is "behind" when its major (or minor) number is lower than the latest.
Notes often mention old versions on purpose (migration guides, history), so treat the report as a review list,
not an error list. Add packages to TRACKED as the vault grows.
"""
from __future__ import annotations

import json
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

VAULT = Path(__file__).resolve().parents[2]
SKIP = {".obsidian", ".trash", ".tools", "Daily", "Archive", "Inbox", "Projects", "node_modules", "AI Index.md"}
UA = {"User-Agent": "all-in-one-vault-version-check/1.0 (+https://github.com)"}

TRACKED = {
    "npm": ["discord.js", "typescript", "vite", "next", "astro", "react", "tailwindcss", "vitest", "@playwright/test",
            "hono", "zod", "prisma", "drizzle-orm", "phaser", "svelte", "@sveltejs/kit", "electron", "@tauri-apps/api",
            "expo", "react-native", "@anthropic-ai/sdk", "eslint", "typescript-eslint", "prettier", "@biomejs/biome",
            "pnpm", "wrangler", "fastify", "@discordjs/voice", "@modelcontextprotocol/sdk", "obsidian"],
    "pypi": ["discord.py", "fastapi", "pydantic", "sqlalchemy", "anthropic", "pytest", "typer", "rich", "ruff",
             "PySide6", "uvicorn", "alembic", "textual", "httpx"],
    "nuget": ["xunit.v3", "Microsoft.WindowsAppSDK", "Avalonia", "Velopack", "Polly", "QuestPDF", "WPF-UI",
              "Microsoft.Web.WebView2", "CommunityToolkit.Mvvm", "Verify.XunitV3"],
    "crates": ["clap", "tauri", "serde", "tokio", "ratatui"],
}


def get_json(url: str):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode("utf-8"))


def vtuple(v: str) -> tuple[int, ...]:
    return tuple(int(x) for x in re.findall(r"\d+", v)[:3])


def latest(registry: str, name: str) -> str | None:
    try:
        if registry == "npm":
            return get_json(f"https://registry.npmjs.org/{name.replace('/', '%2F')}/latest")["version"]
        if registry == "pypi":
            return get_json(f"https://pypi.org/pypi/{name}/json")["info"]["version"]
        if registry == "nuget":
            vs = get_json(f"https://api.nuget.org/v3-flatcontainer/{name.lower()}/index.json")["versions"]
            stable = [v for v in vs if "-" not in v]
            return max(stable, key=vtuple) if stable else None
        if registry == "crates":
            return get_json(f"https://crates.io/api/v1/crates/{name}")["crate"]["max_stable_version"]
    except Exception:
        return None
    return None


def pattern(name: str) -> re.Pattern:
    n = re.escape(name)
    # name@1.2.3 | name 1.2.3 | name v1.2 | "name": "^1.2.3" | name = "1.2" (Cargo) | Include="name" Version="1.2.3"
    return re.compile(
        rf'(?<![\w@/.-]){n}(?:@|\s+v?|"\s*:\s*"[\^~]?|\s*=\s*"[\^~=]?|"\s+Version="?)(\d+\.\d+(?:\.\d+)?)\b',
        re.IGNORECASE)


def main() -> int:
    major_only = "--major" in sys.argv
    jobs = [(reg, name) for reg, names in TRACKED.items() for name in names]
    with ThreadPoolExecutor(max_workers=8) as ex:
        latest_map = dict(zip(jobs, ex.map(lambda j: latest(*j), jobs)))
    notes = [p for p in VAULT.rglob("*.md") if not any(s in p.parts for s in SKIP)]
    texts = {p: p.read_text(encoding="utf-8", errors="ignore") for p in notes}
    rows, unknown = [], []
    for (reg, name), lv in latest_map.items():
        if not lv:
            unknown.append(f"{name} ({reg})")
            continue
        lt = vtuple(lv)
        pat = pattern(name)
        for p, t in texts.items():
            for m in pat.finditer(t):
                mv = vtuple(m.group(1))
                if not mv or len(mv) < 2:
                    continue
                behind_major = mv[0] < lt[0]
                behind_minor = mv[0] == lt[0] and len(lt) > 1 and mv[1] < lt[1]
                if behind_major or (behind_minor and not major_only):
                    line = t.count("\n", 0, m.start()) + 1
                    rows.append((name, reg, lv, m.group(1), "MAJOR" if behind_major else "minor", p.relative_to(VAULT).as_posix(), line))
    rows.sort(key=lambda r: (r[4] != "MAJOR", r[0], r[5], r[6]))
    out = [f"# Version freshness report ({date.today().isoformat()})", "",
           f"Checked {len(jobs) - len(unknown)} packages against their registries and scanned {len(notes)} notes.",
           "Old versions can be intentional (migration notes, history). Review each, then update the note and its `verified:` date.", "",
           "| Package | Latest | Mentioned | Behind | Note | Line |", "|---|---|---|---|---|---|"]
    out += [f"| {n} ({r}) | {lv} | {mv} | {b} | {path} | {ln} |" for n, r, lv, mv, b, path, ln in rows]
    if unknown:
        out += ["", "Could not look up: " + ", ".join(unknown)]
    report = VAULT / "Notes" / ".tools" / "version-report.md"
    report.write_text("\n".join(out) + "\n", encoding="utf-8")
    majors = sum(1 for r in rows if r[4] == "MAJOR")
    print(f"{len(rows)} mentions behind ({majors} a major version behind) across {len({r[5] for r in rows})} notes.")
    print(f"Latest versions: " + ", ".join(f"{n} {v}" for (_, n), v in latest_map.items() if v))
    print(f"Report: {report.relative_to(VAULT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
