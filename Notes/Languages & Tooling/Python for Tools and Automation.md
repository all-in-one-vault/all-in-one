---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, python]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Python 3.14/3.15 as the scripting sidekick for a C# developer: uv for versions, projects, scripts and tools, a typing and idiom cheat sheet, ruff/pytest setup, common errors on Windows, and how (and whether) to package or publish Python."
use-when: ["writing a release, asset or data script in Python", "setting up a Python project or one-file script with uv", "fixing a ModuleNotFoundError, venv or encoding problem on Windows", "deciding whether to ship a Python app and how to freeze it", "publishing a Python package to PyPI"]
stack: [python, uv, ruff, pytest, pyinstaller]
level: intermediate
verified: 2026-11-28
---

# Python for Tools and Automation

Python is the **sidekick**: release scripts, asset pipelines, data crunching, scraping your own store dashboards, batch work on Roblox assets, local AI experiments. Shipping a *paid* Windows app in Python is possible but painful (see the PyInstaller section). C# file-based apps (`dotnet run script.cs`, see [[Modern CSharp Cheat Sheet]]) now compete for the "quick script" job too.

> [!summary] TL;DR
> - Current: **Python 3.15.0 (2026-10-09/10)** with explicit `lazy` imports, a built-in sampling profiler, `frozendict` and UTF-8 as the default encoding. **3.14 (2025-10-07)** added t-strings and officially supported free-threaded builds. Target `>=3.12` for scripts unless you need something newer.
> - Use **uv** for everything: Python installs, projects, lockfiles, one-file PEP 723 scripts and tools (`uvx`). Commit `uv.lock`; use `uv sync --locked` in CI.
> - Lint and format with **ruff**, type-check with pyright (or mypy / Astral's ty), test with **pytest**.
> - Python is excellent for *building your products* and risky as *the product*: frozen exes are slow to start and often flagged by antivirus.
> - If you must freeze: PyInstaller **onedir**, `--windowed`, signed, built on Windows, hidden imports declared. Or ask whether it should just be C#.

## Use this note when

- You need a script for releases, assets, data or AI experiments.
- You're setting up uv, ruff and pytest for a tools repo.
- A Python install or import is broken on Windows.

Read instead: shell-level automation → [[Terminal and PowerShell Productivity]]; when a script should become an app → [[Automation Scripts and When to Graduate]]; local models → [[Local and On-Device Models on Windows]]; picking a language → [[Language Picker for App Makers]].

## Current state

- **Python 3.15.0** was released on **9–10 Oct 2026** (forum announcement dated 2026-10-10; the planned 2026-10-01 date slipped) (5,643 commits from 1,012 contributors per python.org). It enables frame pointers by default (PEP 831), which helps profilers. Headline features, from the release page and What's New:
  - **Explicit lazy imports (PEP 810):** `lazy import heavy_module` defers loading until first use. Big win for CLI start-up time.
  - **`profiling` package (PEP 799)** with **Tachyon**, a statistical sampling profiler that can attach to a running process without restarting it.
  - **`frozendict` (PEP 814)** immutable mapping built-in, and **`sentinel` (PEP 661)** for unique sentinel values.
  - Typing: **PEP 728** (typed extra items in `TypedDict`), **PEP 747** (`TypeForm`).
  - **UTF-8 mode by default (PEP 686)**: `open()` without `encoding=` now uses UTF-8 instead of the Windows ANSI code page. This fixes a classic Windows bug but can change behaviour of old scripts.
  - Windows 64-bit installers use the faster **tail-calling interpreter**.
- **Python 3.14** (7 Oct 2025): **template strings / t-strings (PEP 750)** (`t"..."` returns a `Template` with static and interpolated parts, useful for safe SQL/HTML building), **free-threaded build officially supported (PEP 779)** but still opt-in, **deferred annotation evaluation (PEP 649)**, and multiple interpreters in the standard library (`concurrent.interpreters`, from memory).
- **uv** (from Astral) is the tool to use for Python versions, virtual environments, dependencies and tools. It replaces pyenv + pip + venv + pipx + pip-tools for most work. The newest version found was **0.13.6 (2026-10-26)** (approximate; run `uv self update`). **0.12.22 fixed a Windows wheel-installation path traversal** (GHSA-2cv4-cqwr-gwf7), so don't run anything older. Since uv 0.9.x the default Python it installs is 3.14, and free-threaded 3.14+ interpreters can be selected without extra flags; add `+gil` (for example `--python 3.14+gil`) to insist on a GIL build.

## Install on Windows

Not run — check before use.

```powershell
winget install --id astral-sh.uv          # ID from memory; or: powershell -c "irm https://astral.sh/uv/install.ps1 | iex"
uv python install 3.15                    # uv-managed Python, no python.org installer needed
uv python list
```

Avoid the Microsoft Store Python and the `python.exe` "App execution alias" stub that opens the Store. Turn the alias off in **Settings → Apps → Advanced app settings → App execution aliases** if `python` behaves strangely. With uv you rarely type `python` directly anyway: use `uv run`.

## uv cheat sheet (commands from uv's features page)

| Job | Command |
|---|---|
| Install / list / pin Python | `uv python install 3.15` · `uv python list` · `uv python pin 3.15` |
| New project | `uv init mytool` → `pyproject.toml`, `.python-version` |
| New packaged project (src layout, buildable) | `uv init --package mytool` · library: `uv init --lib mylib` |
| Add / remove a dependency | `uv add httpx rich` · `uv remove rich` · dev-only: `uv add --dev ruff pytest` |
| Lock + install | `uv lock` · `uv sync` |
| CI install that fails if the lock is stale | `uv sync --locked` (or `--frozen` to skip checking) |
| Upgrade one package | `uv lock --upgrade-package httpx` |
| Run inside the project env | `uv run python -m mytool` · `uv run pytest` |
| Show dependency tree | `uv tree` · outdated: `uv tree --outdated` |
| Build / publish a package | `uv build` · `uv publish` |
| Run a tool once (like `npx`) | `uvx ruff check .` (same as `uv tool run`) |
| Install a tool globally | `uv tool install ruff` · `uv tool list` · `uv tool update-shell` |
| Upgrade all tools | `uv tool upgrade --all` |
| pip-compatible mode | `uv venv` · `uv pip install -r requirements.txt` · `uv pip compile` |
| Export for other tools | `uv export --format requirements-txt > requirements.txt` |
| Housekeeping | `uv cache clean` · `uv cache prune` · `uv self update` |

### Workspaces (several packages, one lock)

Not run — check before use.

```toml
# pyproject.toml at the repo root
[tool.uv.workspace]
members = ["packages/*"]

# packages/release-tool/pyproject.toml can depend on a sibling:
[project]
dependencies = ["asset-core"]

[tool.uv.sources]
asset-core = { workspace = true }
```

`uv run --package release-tool release` runs one member. One `uv.lock` at the root covers all of them.

### Single-file scripts with inline dependencies (PEP 723)

The best format for one-off tools. There's no venv to manage.

Not run — check before use.

```python
# /// script
# requires-python = ">=3.12"
# dependencies = ["httpx", "rich"]
# ///
import httpx
from rich import print

r = httpx.get("https://api.github.com/repos/OWNER/REPO/releases/latest", timeout=10)
r.raise_for_status()
print(f"[green]{r.json()['tag_name']}[/]")
```

Not run — check before use.

```powershell
uv add --script check_release.py httpx   # edits the header block for you
uv run check_release.py                  # uv creates a cached env automatically
uv lock --script check_release.py        # optional: pin exact versions next to the script
```

Add `[tool.uv] exclude-newer = "2026-11-01T00:00:00Z"` inside the script block to freeze resolution to a date, so the script behaves the same next year (field from uv docs as remembered, **unverified**).

## Project layout for a tools repo

Not run — check before use.

```text
tools/
  pyproject.toml          # [project], [dependency-groups], [tool.ruff], [tool.pytest.ini_options]
  uv.lock                 # committed
  .python-version         # e.g. 3.14
  src/devtools/
    __init__.py
    __main__.py           # python -m devtools
    release.py
    assets.py
  tests/
    test_release.py
```

Not run — check before use.

```toml
[project]
name = "devtools"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = ["httpx>=0.27", "rich", "pillow"]

[project.scripts]
release = "devtools.release:main"     # `uv run release` after uv sync

[dependency-groups]
dev = ["pytest", "ruff", "pyright"]

[build-system]
requires = ["uv_build"]               # uv's own build backend; hatchling also fine
build-backend = "uv_build"

[tool.ruff]
line-length = 110
target-version = "py312"

[tool.ruff.lint]
select = ["E", "F", "I", "UP", "B", "SIM", "PTH", "S"]   # S = bandit security rules

[tool.pytest.ini_options]
testpaths = ["tests"]
addopts = "-q --strict-markers"
```

The **src layout** stops tests from importing the un-installed folder by accident. `uv_build` as backend is from uv docs as remembered (**unverified** name); `hatchling` is the safe alternative.

## Good Python jobs for an app maker

| Job | Libraries (versions not checked) |
|---|---|
| Release helper: bump version, write changelog, hash files, upload | `pathlib`, `hashlib`, `subprocess`, `httpx` |
| Asset pipeline: resize icons, build `.ico`, store screenshots | `Pillow` |
| Roblox: batch-rename or convert assets, generate Luau data tables from CSV | `csv`, `json`, plain string templating |
| Watch a folder and rebuild | `watchdog` |
| Quick CLI | `argparse` (stdlib) or `typer` |
| Pretty terminal output | `rich` |
| Data analysis on sales/analytics exports | `pandas` or `polars`, `matplotlib` |
| Lint + format | `ruff` (`uvx ruff check --fix .` · `uvx ruff format .`) |
| Browser automation / scraping your own dashboards | `playwright` |
| Windows automation | `pywin32`, `pywinauto`, `comtypes` |
| Excel reports | `openpyxl` |
| Calling Claude or other LLMs | the official `anthropic` SDK (see [[Building with AI]]) |
| Local models | `llama-cpp-python`, `onnxruntime` (see [[Local and On-Device Models on Windows]]) |
| Config / settings | `pydantic-settings`, `tomllib` (stdlib, read-only TOML) |

## Syntax and typing cheat sheet

| Idiom | Example |
|---|---|
| f-string with format spec | `f"{size / 1024:,.1f} KB"` · debug: `f"{level=}"` |
| t-string (3.14+) | `t"SELECT * FROM games WHERE name = {name}"` → a `Template`, not a `str` |
| Walrus | `if (m := RE.search(line)) is not None: ...` |
| Match statement | `match cmd: case ["build", target]: ... case _: ...` |
| Dataclass | `@dataclass(frozen=True, slots=True) class Habit: name: str; streak: int = 0` |
| Comprehensions | `{h.name: h for h in habits if h.streak > 7}` |
| Path handling | `Path(__file__).parent / "assets" / "icon.png"` |
| Context managers | `with open(p, encoding="utf-8") as f:` |
| Unpack | `first, *rest = items` |
| Type hints (modern) | `def load(path: Path) -> list[Habit] \| None:` |
| Type alias (3.12+) | `type Json = dict[str, "Json"] \| list["Json"] \| str \| int \| float \| bool \| None` |
| Generics (3.12+) | `def first[T](xs: list[T]) -> T \| None:` |
| `TypedDict` | `class Entry(TypedDict): id: str; url: str` |
| `Protocol` | Structural interface, like a TS type |
| `Literal` | `mode: Literal["fast", "safe"]` |
| `Self` | Return type for fluent methods |
| Enum | `class Level(StrEnum): LOW = "low"; HIGH = "high"` |
| Lazy import (3.15) | `lazy import pandas` at module top |

Type checkers: **pyright** (fast, strict, what Pylance uses), **mypy** (the original), **ty** from Astral (very fast, newer; maturity **unverified**). Run one in CI for anything over ~200 lines.

## Testing with pytest

Not run — check before use.

```python
# tests/test_release.py
import pytest
from devtools.release import bump_version, sha256_lines

@pytest.mark.parametrize(("old", "part", "new"), [
    ("1.4.0", "patch", "1.4.1"),
    ("1.4.9", "minor", "1.5.0"),
    ("1.9.9", "major", "2.0.0"),
])
def test_bump(old, part, new):
    assert bump_version(old, part) == new

def test_hash_file(tmp_path):
    f = tmp_path / "a.zip"
    f.write_bytes(b"abc")
    assert sha256_lines([f])[0].endswith("  a.zip")
```

Run with `uv run pytest`, `uv run pytest -k bump -x` (filter, stop on first failure), `uv run pytest --cov=devtools` with `pytest-cov`. Useful fixtures built in: `tmp_path`, `monkeypatch` (env vars, functions), `capsys` (captured output). Use `respx` or `pytest-httpx` to fake `httpx` calls (names from memory).

## Packaging an app: PyInstaller pitfalls

PyInstaller bundles your script, the interpreter and the dependencies.

| Pitfall | What happens | Mitigation |
|---|---|---|
| **onefile startup cost** | `--onefile` extracts everything to a temporary `_MEIxxxxxx` folder on **every launch**, so it starts slower than onedir | Ship **onedir** (the default) inside an installer |
| Leftover temp folders | If the app crashes or is killed, `_MEIxxxxxx` stays behind and uses disk space | Use onedir |
| **Antivirus false positives** | PyInstaller executables are regularly flagged. Maintainers say there's little they can do beyond reporting each case and signing the exe | Sign the exe, submit false positives (see [[Antivirus False Positives]] and [[Code Signing and SmartScreen]]), or build the product in C# |
| Not a cross-compiler | The output matches the OS, Python version and bitness it was built on | Build on Windows x64 (a CI Windows runner) |
| Hidden imports | Dynamic imports (`importlib.import_module`, `__import__` with variables) aren't detected | `--hidden-import name`, edit the `.spec` file, or write a hook |
| Data files missing at runtime | Relative paths break inside the bundle | Declare data files in the `.spec`. At runtime, resolve paths the way the "Run-time Information" docs page describes (usually `sys._MEIPASS` when frozen. The detail is from memory, so check it) |
| Console window flashes | The default bootloader opens a console | `--windowed` (or a `.pyw` entry script) |
| Running onefile as admin | The docs warn against it on Windows | Don't require elevation, or use onedir |
| Lazy imports (3.15) | A `lazy import` may not be seen by the analyser (**unverified**) | Test the frozen build; add `--hidden-import` |

Build through uv without adding PyInstaller to your app's dependencies:

Not run — check before use.

```powershell
uv run --with pyinstaller pyinstaller --onedir --windowed --name MyTool src/mytool/__main__.py
```

Alternatives people use: **Nuitka** (compiles to C; one blog says it gets fewer AV hits, which is anecdotal), **Briefcase** (BeeWare; builds MSI installers with a proper app layout), or wrapping a Python *backend* as a sidecar process for a C#/Tauri UI. If you're paying for code signing anyway, ask whether the product should just be C#.

| Option | Start-up | AV risk | Effort | Best for |
|---|---|---|---|---|
| PyInstaller onedir + installer | OK | Medium–high | Low | Internal tools, free tools |
| Nuitka standalone | Fast | Lower (anecdotal) | Medium (needs a C compiler) | Performance-sensitive tools |
| Briefcase MSI | OK | Medium | Medium | A "real" installed app |
| Python sidecar + C#/Tauri UI | Depends | Medium | High | Using Python ML libraries behind a native UI |
| Rewrite in C# | Fast | Low once signed | High once | Anything you sell |

## Publishing to PyPI

1. `uv build` → `dist/*.whl` and `dist/*.tar.gz`.
2. Test on TestPyPI first: `uv publish --publish-url https://test.pypi.org/legacy/`.
3. Use **trusted publishing**: register the GitHub repo/workflow as a trusted publisher on PyPI, then publish from GitHub Actions with OIDC (`permissions: id-token: write`). No API token stored anywhere.
4. Version numbers can never be reused on PyPI, even after deleting a release.

## Common errors on Windows and fixes

| Error / symptom | Cause | Fix |
|---|---|---|
| `ModuleNotFoundError: No module named 'x'` | Installed into a different interpreter or venv | Use `uv add x` + `uv run`. Check `uv run python -c "import sys; print(sys.executable)"` |
| `ModuleNotFoundError` for your own package in tests | Flat layout or not installed | src layout + `uv sync` (installs the project in editable mode) |
| `python` opens the Microsoft Store | App execution alias | Turn the alias off or use `uv run` |
| `UnicodeDecodeError: 'charmap' codec` | Pre-3.15 default ANSI encoding | Always pass `encoding="utf-8"`, or `PYTHONUTF8=1`; 3.15 defaults to UTF-8 |
| Garbled Unicode in console output | Old console code page | Windows Terminal + UTF-8; `PYTHONIOENCODING=utf-8` |
| `PermissionError: [WinError 32]` file in use | Antivirus, OneDrive, or an open handle | Close files with `with`, retry with backoff, avoid synced folders |
| Paths with backslashes break | `"C:\new\test"` has `\n`, `\t` escapes | Use `Path`, raw strings `r"C:\new"` or forward slashes |
| `FileNotFoundError` for long paths | 260-char MAX_PATH limit | Enable long paths (a system setting, decide yourself) or shorten paths |
| `error: Microsoft Visual C++ 14.0 or greater is required` | Package has no wheel for your Python, so it builds from source | Use a Python version that has wheels, or install the C++ build tools |
| Script works in terminal, fails in Task Scheduler | Different working directory and env | Use absolute paths from `Path(__file__)`, set the "Start in" folder |
| `subprocess` can't find `git`/`dotnet` | PATH differs | `shutil.which("git")` and pass the full path |

## Habits that keep scripts maintainable

- One `pyproject.toml` per tools repo, `uv.lock` committed.
- `ruff` on save. Type hints plus `pyright` or `mypy` for anything over ~200 lines.
- Use `pathlib.Path` instead of string paths. Windows paths with spaces then just work.
- `subprocess.run([...], check=True)` with an argument list. Never `shell=True` with user input.
- Read secrets from environment variables or Windows Credential Manager (`keyring`), never from the repo.
- Use `logging` (or `rich.logging`) instead of `print` for anything that runs unattended.
- Put a `main()` function behind `if __name__ == "__main__":` so modules import without side effects.

## Performance tips

- Measure first: `python -m cProfile -o out.prof script.py`, then view with `snakeviz` or similar. On 3.15, use the new `profiling` sampling profiler to attach to a long-running process (exact CLI from the 3.15 docs, **unverified**).
- Start-up time matters for CLIs: `lazy import` (3.15) for heavy modules, or import inside the function that needs them. Check with `python -X importtime`.
- Use the right library: `polars` or `pandas` for tables, NumPy for arrays. A pure-Python loop over a million rows is the slow path.
- CPU-bound parallel work: `concurrent.futures.ProcessPoolExecutor`, or the free-threaded build (3.14+) with threads if your libraries support it.
- I/O-bound work (many HTTP calls): `httpx.AsyncClient` + `asyncio.gather`, or a thread pool.
- Cache expensive pure functions with `functools.cache`.

## Decision guide

| If the job is… | Use |
|---|---|
| A one-off script with one or two packages | PEP 723 script + `uv run` |
| A set of release/asset tools you'll keep | uv project with src layout and tests |
| Windows-only machine setup or file shuffling | PowerShell may be simpler |
| A tool that must start instantly and be shared as one exe | C# native AOT, Go or Rust instead |
| Data analysis on exports | Python (polars/pandas) in a notebook or script |
| A paid desktop app | Not Python, unless the value is a Python-only library |

## Quick reference

| Task | Command |
|---|---|
| Run a script with deps | `uv run script.py` |
| Run a tool once | `uvx ruff check --fix .` |
| Format | `uvx ruff format .` |
| Type-check | `uv run pyright` |
| Tests | `uv run pytest -x` |
| Locked CI install | `uv sync --locked` |
| Python version in use | `uv run python -VV` |
| Profile imports | `uv run python -X importtime -m mytool` |

## Checklist

- [ ] `requires-python` set; `.python-version` and `uv.lock` committed.
- [ ] ruff + a type checker + pytest in CI with `uv sync --locked`.
- [ ] Every `open()` has `encoding="utf-8"` (until you require 3.15).
- [ ] No secrets in scripts; `subprocess` without `shell=True`.
- [ ] uv is at least 0.12.22.

## Worked example

**Goal:** one release-prep script shared by a Windows screenshot tool and a Roblox simulator game repo. It hashes the release files into `SHA256SUMS.txt` (the update feed and the download page both quote it), writes a small `manifest.json`, and turns a designer-friendly `items.csv` into a strict Luau module for Rojo. It uses only the standard library, so it runs anywhere uv or Python 3.12+ exists.

### Step 1: the script (PEP 723 header, no dependencies)

Ran with Python 3.15.0 and pytest 9.2.0 via `uv run` (uv 0.13.2) on 2026-11-28: the 4 tests in Step 2 passed.

```python
# /// script
# requires-python = ">=3.12"
# dependencies = []
# ///
"""Prepare release artefacts: SHA256SUMS, a JSON manifest, and a Luau data module from a CSV."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import sys
from dataclasses import dataclass, asdict
from pathlib import Path

SEMVER = re.compile(r"^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$")
LUAU_IDENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")


@dataclass(frozen=True, slots=True)
class Artefact:
    name: str
    size: int
    sha256: str


def sha256_file(path: Path, chunk: int = 1 << 20) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        while block := f.read(chunk):
            h.update(block)
    return h.hexdigest()


def collect(dist: Path) -> list[Artefact]:
    files = sorted(p for p in dist.iterdir() if p.is_file() and p.suffix in {".zip", ".exe", ".msi", ".msix"})
    if not files:
        raise SystemExit(f"no release files in {dist}")
    return [Artefact(p.name, p.stat().st_size, sha256_file(p)) for p in files]


def luau_string(s: str) -> str:
    # Escape for a double-quoted Luau string literal.
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n") + '"'


def csv_to_luau(csv_path: Path) -> str:
    rows = list(csv.DictReader(csv_path.open(encoding="utf-8", newline="")))
    lines = ["--!strict", "-- Generated by release_prep.py. Do not edit by hand.", "", "local Items = {"]
    for i, row in enumerate(rows, start=2):  # header is line 1
        item_id = row["id"].strip()
        if not LUAU_IDENT.match(item_id):
            raise SystemExit(f"{csv_path}:{i}: id {item_id!r} is not a valid Luau identifier")
        price = int(row["price"])
        if price < 0:
            raise SystemExit(f"{csv_path}:{i}: negative price")
        lines.append(f"\t{item_id} = {{ name = {luau_string(row['name'])}, price = {price} }},")
    lines += ["}", "", "return table.freeze(Items)", ""]
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("version")
    ap.add_argument("--dist", type=Path, default=Path("dist"))
    ap.add_argument("--items", type=Path, help="CSV with id,name,price columns")
    ap.add_argument("--luau-out", type=Path, default=Path("src/shared/Items.luau"))
    args = ap.parse_args(argv)

    if not SEMVER.match(args.version):
        ap.error(f"version {args.version!r} is not semver (1.2.3)")

    arts = collect(args.dist)
    sums = "".join(f"{a.sha256}  {a.name}\n" for a in arts)
    (args.dist / "SHA256SUMS.txt").write_text(sums, encoding="utf-8", newline="\n")
    manifest = {"version": args.version, "files": [asdict(a) for a in arts]}
    (args.dist / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"hashed {len(arts)} file(s) for {args.version}")

    if args.items:
        args.luau_out.parent.mkdir(parents=True, exist_ok=True)
        args.luau_out.write_text(csv_to_luau(args.items), encoding="utf-8", newline="\n")
        print(f"wrote {args.luau_out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

Choices worth copying: `encoding="utf-8"` and `newline="\n"` everywhere (so output is identical on Windows and CI, and Git doesn't flag line-ending churn), validation that fails with the file name and line number, `main(argv)` so tests can call it without a subprocess, and `table.freeze` in the generated Luau so game code can't mutate the catalogue.

### Step 2: tests

Ran with Python 3.15.0 and pytest 9.2.0 on 2026-11-28 with earlier example names (`4 passed in 0.08s`); only names changed since, so re-run before use.

```python
import pytest

import release_prep as rp


def test_hashes_and_manifest(tmp_path):
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "ScreenSnip-1.4.0-win-x64.zip").write_bytes(b"abc")
    (dist / "notes.txt").write_text("ignored", encoding="utf-8")
    assert rp.main(["1.4.0", "--dist", str(dist)]) == 0
    sums = (dist / "SHA256SUMS.txt").read_text(encoding="utf-8")
    # sha256("abc") is a well-known test vector
    assert sums == "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  ScreenSnip-1.4.0-win-x64.zip\n"


def test_bad_version_rejected(tmp_path):
    with pytest.raises(SystemExit):
        rp.main(["1.4", "--dist", str(tmp_path)])


def test_csv_to_luau(tmp_path):
    csv_file = tmp_path / "items.csv"
    csv_file.write_text('id,name,price\nSpeedCoil,"Speed ""Coil""",250\n', encoding="utf-8")
    out = rp.csv_to_luau(csv_file)
    assert 'SpeedCoil = { name = "Speed \\"Coil\\"", price = 250 },' in out
    assert out.startswith("--!strict")


def test_csv_bad_identifier(tmp_path):
    csv_file = tmp_path / "items.csv"
    csv_file.write_text("id,name,price\n2Fast,Two,10\n", encoding="utf-8")
    with pytest.raises(SystemExit, match="not a valid Luau identifier"):
        rp.csv_to_luau(csv_file)
```

### Step 3: run it

Not run — check before use.

```powershell
uv run --with pytest pytest -q                       # tests (pytest isn't a script dependency)
uv run tools/release_prep.py 1.4.0 --dist dist
uv run tools/release_prep.py 1.4.0 --dist dist --items data/items.csv --luau-out src/shared/Items.luau
Get-FileHash dist\ScreenSnip-1.4.0-win-x64.zip -Algorithm SHA256   # spot-check against SHA256SUMS.txt
```

### Step 4: call it from CI

Not run — check before use.

```yaml
# .github/workflows/release.yml (excerpt, after the build step has filled dist/)
- uses: astral-sh/setup-uv@v7          # action major version from memory; check the marketplace page
- run: |
    $version = "${{ github.ref_name }}".TrimStart('v')   # tag v1.4.0 -> 1.4.0
    uv run tools/release_prep.py $version --dist dist
  shell: pwsh
- run: gh release upload "${{ github.ref_name }}" dist/SHA256SUMS.txt dist/manifest.json
  env: { GH_TOKEN: "${{ github.token }}" }
```

PowerShell only evaluates `.TrimStart()` in expression mode, which is why the version goes into a variable first; passing `"v1.4.0".TrimStart('v')` straight as a command argument does not strip anything. Signing happens **before** hashing, otherwise the hashes describe unsigned files ([[Code Signing and SmartScreen]]). The full pipeline is in [[Template - GitHub Actions Release Pipeline for a Windows App]].

### Step 5: when to graduate it

When the script grows a second command (say, `release_prep.py icons` using Pillow), move it into the `tools/` uv project from "Project layout" above with `[project.scripts]` entries, keep the tests, and let `uv.lock` pin Pillow. If it starts needing a UI or must ship to users, re-read [[Automation Scripts and When to Graduate]].

## What great looks like

A Python tool or service is production-grade when:

- [ ] It's a **uv project** (or a PEP 723 script) with `requires-python` set, `uv.lock` committed and CI running `uv sync --locked`.
- [ ] `ruff check` and `ruff format --check` pass, and a type checker (pyright/mypy/ty) runs in CI with no `# type: ignore` lacking a reason.
- [ ] The entry point is `def main(argv: list[str] | None = None) -> int` called via `raise SystemExit(main())`, so tests can call it and exit codes are deliberate.
- [ ] Every network call has a **timeout**, retries are bounded with backoff, and errors are caught at the edge with a clear message and non-zero exit.
- [ ] Files are opened with explicit `encoding="utf-8"` (still needed for 3.12–3.14 users) and paths use `pathlib`.
- [ ] Output goes through `logging` (configured once in `main`), with user-facing results on stdout and diagnostics on stderr.
- [ ] Secrets come from environment variables or `keyring`, never from files in the repo, and are never logged.
- [ ] pytest covers the logic, uses `tmp_path` for files and mocks only the network.

## Idiomatic vs AI-typical Python

| AI-typical | Idiomatic (3.12+) | Why |
|---|---|---|
| `from typing import List, Dict, Optional` | `list[str]`, `dict[str, int]`, `str \| None` | Built-in generics since 3.9, `\|` since 3.10 |
| `os.path.join(os.path.dirname(__file__), "data")` | `Path(__file__).parent / "data"` | Clearer, cross-platform |
| `requests.get(url)` | `httpx.get(url, timeout=10)` (or `requests` with `timeout=`) | No timeout = a hung script forever |
| `except Exception: pass` | Catch the specific exception; log and re-raise or exit non-zero | Silent failure |
| `def add(item, items=[])` | `def add(item, items: list | None = None)` | Mutable default shared across calls |
| `subprocess.run(f"git tag {name}", shell=True)` | `subprocess.run(["git", "tag", name], check=True)` | Injection and quoting bugs |
| `print()` for diagnostics | `logging.getLogger(__name__)` | Levels, timestamps, can be silenced |
| `pip install -r requirements.txt` instructions | `uv sync` / `uv run` | Reproducible, locked |
| `if len(items) == 0:` | `if not items:` | Idiomatic truthiness |
| Manual index loops `for i in range(len(xs))` | `for x in xs`, `enumerate`, `zip(strict=True)` | Fewer off-by-one bugs |
| `class Config: def __init__(self, a, b): self.a = a ...` | `@dataclass(frozen=True, slots=True)` or Pydantic for parsed input | Less boilerplate, immutability |
| `asyncio.gather(*tasks)` with no error handling | `async with asyncio.TaskGroup() as tg:` (3.11+) | Cancels siblings on failure, no orphan tasks |
| String-formatted SQL | Parameters: `cur.execute("... WHERE id = ?", (id,))` | Injection |
| `json.load(open(p))` | `json.loads(p.read_text(encoding="utf-8"))` | File handle closed, encoding explicit |

## Common AI mistakes with Python tooling

| Mistake | Fix |
|---|---|
| Suggesting `python -m venv` + `pip` + `pip-tools` + `pyenv` in a uv repo | `uv venv`/`uv sync`/`uv python install`; one tool |
| `setup.py` for a new package | `pyproject.toml` with a build backend (`uv_build`, hatchling) |
| Black + isort + flake8 configs | `ruff format` + `ruff check` (with `I` rules for imports) |
| Using `asyncio.get_event_loop()` in new code | `asyncio.run(main())`; `TaskGroup` inside |
| Writing a 3.14 t-string or 3.15 `lazy import` in a script that declares `>=3.12` | Raise `requires-python` or avoid the feature |
| `datetime.utcnow()` | `datetime.now(UTC)` (`from datetime import UTC`); `utcnow` is deprecated and returns a naive datetime |
| Pinning exact versions in a library's `dependencies` | Ranges in libraries, exact pins only via the lockfile in apps |
| `if __name__ == "__main__": main()` with `sys.exit` scattered inside functions | Return exit codes from `main`, raise exceptions elsewhere |

## Debugging recipes

| Need | Recipe |
|---|---|
| Stop at a line | `breakpoint()` (honours `PYTHONBREAKPOINT=0` to disable) |
| Post-mortem after a crash | `python -m pdb -c continue script.py`, or `uv run python -m pdb ...` |
| VS Code / attach to a running process | `debugpy` (`python -m debugpy --listen 127.0.0.1:5678 --wait-for-client app.py`) and an attach config |
| Hang with no output | `py-spy dump --pid <pid>`, or `faulthandler.dump_traceback_later(30)` at start-up |
| Hidden warnings and resource leaks | `python -X dev script.py` (dev mode: warnings, debug asyncio, unclosed-file warnings) |
| Asyncio task never finishes | `PYTHONASYNCIODEBUG=1` and log `asyncio.all_tasks()` |
| Import-time slowness | `python -X importtime script.py 2> imports.log` (then consider `lazy import` on 3.15) |

## Second worked example - an async uptime checker for a SaaS status page

**Goal:** a CLI run every five minutes by CI or cron that checks a list of HTTPS endpoints concurrently (at most 10 at once), retries transient failures twice with backoff, writes a JSON report for the status page and exits non-zero when anything is down. This rotates away from the Roblox code-generator example above. It uses `httpx` (async) and is tested with `respx`.

Not run — check before use.

```python
# uptime.py
# /// script
# requires-python = ">=3.12"
# dependencies = ["httpx>=0.28"]
# ///
"""Check endpoints concurrently and write a status report."""
from __future__ import annotations

import argparse
import asyncio
import json
import logging
import time
from dataclasses import asdict, dataclass
from datetime import UTC, datetime
from pathlib import Path

import httpx

log = logging.getLogger("uptime")


@dataclass(frozen=True, slots=True)
class Result:
    url: str
    ok: bool
    status: int | None
    ms: int
    error: str | None = None


async def check(client: httpx.AsyncClient, url: str, sem: asyncio.Semaphore, retries: int = 2) -> Result:
    async with sem:
        for attempt in range(retries + 1):
            start = time.perf_counter()
            try:
                r = await client.get(url)
                ms = round((time.perf_counter() - start) * 1000)
                if r.status_code < 500:
                    return Result(url, r.status_code < 400, r.status_code, ms)
                error = f"HTTP {r.status_code}"
            except httpx.TransportError as e:          # DNS, connect, read timeouts
                ms = round((time.perf_counter() - start) * 1000)
                error = type(e).__name__
            if attempt < retries:
                await asyncio.sleep(0.5 * 2**attempt)   # 0.5 s, 1 s
        log.warning("down: %s (%s)", url, error)
        return Result(url, False, None, ms, error)


async def run(urls: list[str], concurrency: int) -> list[Result]:
    sem = asyncio.Semaphore(concurrency)
    timeout = httpx.Timeout(10.0, connect=5.0)
    headers = {"user-agent": "uptime-checker/1.0"}
    async with httpx.AsyncClient(timeout=timeout, headers=headers, follow_redirects=True) as client:
        async with asyncio.TaskGroup() as tg:
            tasks = [tg.create_task(check(client, u, sem)) for u in urls]
    return [t.result() for t in tasks]


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("urls_file", type=Path, help="text file, one URL per line")
    p.add_argument("--out", type=Path, default=Path("status.json"))
    p.add_argument("--concurrency", type=int, default=10)
    args = p.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")

    urls = [line.strip() for line in args.urls_file.read_text(encoding="utf-8").splitlines()
            if line.strip() and not line.startswith("#")]
    results = asyncio.run(run(urls, args.concurrency))

    report = {"checked_at": datetime.now(UTC).isoformat(), "results": [asdict(r) for r in results]}
    args.out.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8", newline="\n")
    down = [r for r in results if not r.ok]
    print(f"{len(results) - len(down)}/{len(results)} up")
    return 1 if down else 0


if __name__ == "__main__":
    raise SystemExit(main())
```

```python
# test_uptime.py — run with: uv run --with pytest --with respx --with httpx pytest -q
import asyncio

import httpx
import respx

import uptime


@respx.mock
def test_retries_then_reports_down():
    route = respx.get("https://api.example.com/health").mock(return_value=httpx.Response(503))
    results = asyncio.run(uptime.run(["https://api.example.com/health"], concurrency=2))
    assert results[0].ok is False
    assert route.call_count == 3          # first try + 2 retries


@respx.mock
def test_main_writes_report_and_exit_code(tmp_path):
    respx.get("https://ok.example.com/").mock(return_value=httpx.Response(200))
    urls = tmp_path / "urls.txt"
    urls.write_text("https://ok.example.com/\n", encoding="utf-8")
    out = tmp_path / "status.json"
    assert uptime.main([str(urls), "--out", str(out)]) == 0
    assert '"ok": true' in out.read_text(encoding="utf-8")
```

Design points: `TaskGroup` (not bare `gather`) so a programming error cancels everything instead of leaving orphan tasks; a `Semaphore` caps concurrency so the checker can't DoS its own API; 4xx counts as "up but wrong" (`ok=False` for ≥400 without retry, since retrying a 404 won't help) while 5xx and transport errors are retried; the retry sleeps add real time to tests — for larger suites, make the backoff function injectable and pass zero.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Mixing global pip installs with uv projects | Use uv only; don't `pip install` into the system Python |
| Committing `.venv/` | It's in `.gitignore`; uv recreates it |
| Unpinned script dependencies breaking months later | `uv lock --script` or `exclude-newer` |
| Assuming the free-threaded build speeds everything up | It's opt-in; many C extensions still need the GIL build |
| Freezing with onefile for a product | onedir + installer, signed |
| Relying on 3.15 UTF-8 default while supporting 3.12 | Pass `encoding=` explicitly |
| Writing text files with Windows line endings into a repo | `write_text(..., newline="\n")` for generated files, plus `.gitattributes` rules |
| Hashing files before signing them | Sign first, then hash; the hash must match what users download |
| A "quick script" with no tests that the release depends on | Give it `main(argv)` and three pytest cases; it takes ten minutes |
| HTTP calls without a timeout | `httpx` has a 5 s default; `requests` has none. Always set one explicitly |
| `datetime.utcnow()` from old answers | `datetime.now(UTC)`; `utcnow` is deprecated and naive |
| `asyncio.gather` without error handling | `asyncio.TaskGroup` (3.11+) |
| `subprocess.run(..., shell=True)` with interpolated values | Pass a list and `check=True` |

## FAQ

**Python or PowerShell for a release script?**
PowerShell when the job is mostly calling Windows tools and moving files ([[Terminal and PowerShell Productivity]]). Python when there's parsing, data shaping or code generation (CSV to Luau, JSON manifests), or the script must also run on Linux CI.

**Do I still need `pip` or `venv`?**
Not with uv. `uv run script.py` builds a cached environment from the PEP 723 header, and `uv sync` handles projects; `uv pip` exists for old requirements files.

**Which Python should my scripts require?**
`requires-python = ">=3.12"` unless you use a 3.14/3.15 feature such as t-strings or `lazy import`. uv will fetch a matching interpreter, so the cost of a newer minimum is low on your own machines and CI.

**Is uv safe to depend on after the OpenAI news?**
Astral was reported (Simon Willison, 2026-07-25) to be joining OpenAI; uv remains open source (MIT/Apache) and kept shipping releases afterwards (0.13.x through November 2026). Pin the version in CI and keep a `uv export` requirements file if you want an exit path.

**How do I call the Claude API from a script without leaking the key?**
Read `ANTHROPIC_API_KEY` from the environment (or `keyring`), never from the file, and keep `.env` files out of Git. SDK usage is in [[Building with AI]].

**Can Python generate Roblox code safely?**
Yes for data modules: validate identifiers, escape strings and emit `--!strict` with `table.freeze` as in the worked example. Don't generate gameplay logic; keep that in Luau with its own tests ([[Luau Beyond Roblox - Lune and Standalone Tooling]] is the Luau-native alternative).

**Should I ship a paid desktop app in Python?**
Rarely. Start-up time, antivirus flags and frozen-exe size all work against you; C# is the default for paid Windows apps here ([[Language Picker for App Makers]]).

**How do I make a script behave the same next year?**
Lock it (`uv lock --script`), or use `exclude-newer` in the script block, and pin the Python minor in `requires-python`. Stdlib-only scripts like the worked example avoid the problem altogether.
**`requests` or `httpx`?**
`httpx` for new code: sync and async APIs, HTTP/2 option, timeouts on by default, and `respx` for mocking. `requests` is fine in existing scripts if every call passes `timeout=`.

**How do I debug a Python script from VS Code on Windows?**
Install the Python and Python Debugger extensions, select the `.venv` interpreter uv created, and use a "Python Debugger: Current File" launch config. For a script started elsewhere, run it with `python -m debugpy --listen 127.0.0.1:5678 --wait-for-client` and attach.

## Unverified / changes fast
- **Nuitka's licence changed (checked on PyPI 2026-12-01):** Nuitka 4.x is listed as AGPL-3.0-or-later; older releases were Apache-2.0. Read the current LICENSE (and any exception covering compiled output) before shipping a commercial build made with it, or use PyInstaller instead.

- uv's latest version (0.13.6 seen) changes weekly; `uv_build` backend name and `exclude-newer` script syntax are from memory.
- Exact CLI of the 3.15 `profiling`/Tachyon profiler (**unverified**).
- How PyInstaller handles 3.15 `lazy import` (**unverified**).
- ty maturity, `concurrent.interpreters` module name (**unverified**).
- winget ID for uv (**unverified**).
- uv **0.13.7** dated 2026-11-03, seen only in a Renovate dependency PR quoting upstream notes (secondary). This machine had uv 0.13.2 (2026-10-19) on 2026-11-28; run `uv self update`.
- Astral joining OpenAI: reported by Simon Willison on 2026-07-25 citing the Astral blog; terms and any effect on uv licensing are **unverified** beyond that report.
- `astral-sh/setup-uv` action major version (**unverified**).
- Added 2026-12-01: python.org's forum announcement for 3.15.0 is dated **2026-10-10** (the final had been scheduled for 2026-10-01 and slipped because of lazy-import release blockers); the "9 Oct" date above may reflect a different time zone or the tag date. httpx's 5-second default timeout and the `respx` API are from memory (**unverified** for current versions).

## Real-world references

- [[Cookbook - Python Automation Recipes]]: ready recipes (file watching, HTTP, CSV/JSON, scheduled jobs) in the same style as this note.
- [[Data Formats and Serialisation Cheat Sheet]]: JSON, TOML, CSV quirks the scripts run into.
- [[Template - GitHub Actions Release Pipeline for a Windows App]]: where the release script slots into CI.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: simonw/llm as a well-built Python CLI to study.
- [[Official Documentation Directory]]: Python and Astral doc locations.
- Python documentation (library reference, What's New): https://docs.python.org/3/
- uv documentation: https://docs.astral.sh/uv/
- pytest documentation: https://docs.pytest.org/

## Sources

- https://python.org/downloads/release/python-3150/ — 3.15.0 release date, commit counts, highlights (checked 2026-11)
- https://docs.python.org/3/whatsnew/3.15.html — PEP 810, 799, 814, 661, 728, 747, 686, tail-calling interpreter (checked 2026-11)
- https://docs.python.org/3/whatsnew/3.14.html — t-strings, free-threaded support, deferred annotations (checked 2026-11)
- https://astral.sh/blog/python-3.14 — uv default Python 3.14, free-threaded selection, `+gil` (checked 2026-11)
- https://docs.astral.sh/uv/getting-started/features/ — uv commands (checked 2026-11)
- https://newreleases.io/project/github/astral-sh/uv/release/0.13.6 — uv 0.13.6 (checked 2026-11)
- https://codeberg.org/astrelion/gitmirror/issues/23 — uv 0.12.22 Windows path traversal fix reference (checked 2026-11)
- https://pyinstaller.org/en/stable/operating-mode.html — onefile vs onedir (checked 2026-11)
- https://discuss.python.org/t/pyinstaller-false-positive/43171 — AV false positives (checked 2026-11)
- https://dev.to/weisshufer/from-pyinstaller-to-nuitka-convert-python-to-exe-without-false-positives-19jf — Nuitka anecdote (checked 2026-11)
- https://codeberg.org/astrelion/spacerr/pulls/33 — uv 0.13.7 (2026-11-03) via a Renovate PR (secondary, checked 2026-11-28)
- https://simonwillison.net/tags/astral/ — report of Astral joining OpenAI, 2026-07-25 (checked 2026-11-28)
- Local run on 2026-11-28: Python 3.15.0, uv 0.13.2, pytest 9.2.0 — worked example tests passed
- https://discuss.python.org/t/python-3-15-0-final-is-here/109415 — 3.15.0 final announcement dated 2026-10-10 (search result 2026-12-01)
- https://www.python.org/downloads/release/python-3150rc3/ — rc3 notes on the postponed final (search result 2026-12-01)
- https://www.python-httpx.org/advanced/timeouts/ — httpx timeouts (doc home, not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Automation Scripts and When to Graduate]]
- [[Terminal and PowerShell Productivity]]
- [[Package Managers and Build Tools]]
- [[Antivirus False Positives]]
- [[Code Signing and SmartScreen]]
- [[Local and On-Device Models on Windows]]
- [[Building with AI]]
- [[Modern CSharp Cheat Sheet]]
- [[Profiling CPU and Memory]]
