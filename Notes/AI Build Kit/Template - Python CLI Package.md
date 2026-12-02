---
created: 2026-12-01
updated: 2026-12-02
verified: 2026-12-01
tags: [buildkit, template, python, cli, typer, rich, uv, pypi, packaging]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete, build-checked skeleton for a Python command-line tool you can publish to PyPI and run with `uvx`: uv project with the `uv_build` backend, Typer 0.29 + Rich 15, src layout, pure core module, TOML config with platformdirs, stdout/stderr split, exit codes, `--json`, CliRunner tests, ruff + mypy strict, wheel build, trusted-publishing release workflow, CLAUDE.md and options for single-file executables."
use-when: ["starting a new Python command-line tool or developer utility", "an AI needs the fixed layout for a publishable Python CLI before adding commands", "packaging a Python script so others can install it with uvx, pipx or pip", "adding JSON output, config files, exit codes and tests to a Python CLI", "publishing a Python package to PyPI from GitHub Actions without API tokens"]
stack: [python, uv, typer, rich, platformdirs, pytest, ruff, mypy, pypi, github-actions]
level: beginner
---

# Template - Python CLI Package

> [!summary] TL;DR
> - **Versions (uv resolve, 2026-12-01):** `typer` `0.29.3` (pin the minor: `>=0.29,<0.30`), `rich` `15.0.0`, `platformdirs` `4.14.9`, build backend `uv_build>=0.13.2,<0.14`, dev: `pytest` `9.2.0`, `ruff` `0.17.6`, `mypy` `2.4.1`. Python ≥ 3.12.
> - **Build check (2026-12-01, Windows 11, Python 3.12.15, uv 0.13.2):** `ruff format` + `ruff check` clean, `mypy --strict` 0 issues (7 files), `pytest` **10 passed**, `uv build` produced a wheel and sdist, and `uvx --from dist/dirstat-0.1.0-py3-none-any.whl dirstat --version` printed `dirstat 0.1.0`. A missing folder exited with code 2. Release workflow **not run**.
> - **Fixed rules:** `src/` layout; pure `core.py` (no printing, no `sys.exit`); results to **stdout**, progress/warnings/errors to **stderr**; `--json` on every command that prints data; exit codes 0 / 1 / 2; config precedence defaults < file < env < flags.
> - **Also ran on Python 3.15.0 (2026-12-02):** a second CLI built from this template (`repocheck`, [[Examples Gallery]]) passed ruff, mypy strict, 15 pytest tests and `uv build`; pydantic 2.14.4 installed from wheels.
> - Typer 0.29 installs **without a separate `click` package** (it pulled `annotated-doc`, `pydantic`, `rich`, `shellingham` in the 2026-12-01 resolve). Click-era snippets that `import click` directly need `click` added explicitly — or better, stay inside Typer's API.
> - Sibling templates: [[Template - .NET CLI Tool]] (C#), [[Template - Python FastAPI Service]] (Python HTTP), [[Template - discord.py Bot]]. Recipes: [[Cookbook - Python Automation Recipes]]. Design rules: [[CLI Tools Build Guide]].

## Use this note when
- You're turning a Python script into a tool other people install (`uvx dirstat`, `pipx install dirstat`, `pip install dirstat`).
- An AI agent is about to "write a CLI in Python": give it this tree, the CLAUDE.md below and the rules, so it doesn't mix argparse, click and Typer or print errors to stdout.
- Read instead: C# for a Windows-only tool with a single-file exe → [[Template - .NET CLI Tool]]; one-off automation scripts → [[Cookbook - Python Automation Recipes]]; CLI UX conventions (help text, colours, prompts) → [[CLI Tools Build Guide]]; Python language choices → [[Python for Tools and Automation]].

## Decision guide

| If… | Then |
|---|---|
| Users have Python or `uv` (developers, data people) | Publish to PyPI; tell users `uvx yourtool` or `pipx install yourtool` |
| Users are non-technical Windows users | Ship a single-file exe (PyInstaller/Nuitka) via GitHub Releases or winget, or pick [[Template - .NET CLI Tool]] |
| A tiny one-file script for yourself | `uv run --script` with inline dependencies ([[Cookbook - Python Automation Recipes]]), no package |
| Many subcommands and plugins | Typer sub-apps (`app.add_typer(...)`) + entry-point plugin groups |
| Needs a full-screen terminal UI | Add Textual on top of this layout; keep `core.py` pure |
| Heavy dependencies (pandas, torch) | Make them optional extras (`dirstat[excel]`) so the base install stays fast |
| You need argparse (no deps at all) | Fine for stdlib-only tools; keep the same core/cli split and exit codes |

### Typer vs Click vs argparse

| | Typer 0.29 | Click | argparse |
|---|---|---|---|
| Style | Type hints + `Annotated` | Decorators | Imperative |
| Dependencies | Typer (+ Rich, shellingham) | Click | None (stdlib) |
| Help/completion | Rich help, completion for bash/zsh/fish/PowerShell | Completion via env var | Basic help, no completion |
| Testing | `typer.testing.CliRunner` | `click.testing.CliRunner` | Call `main(argv)` |
| Pick when | Default for new tools | Existing Click codebase | Zero-dependency requirement |

## File tree

Build-checked on 2026-12-01.

```text
dirstat/
├── pyproject.toml
├── uv.lock
├── README.md
├── LICENSE
├── .python-version              # 3.12
├── CLAUDE.md                     # agent rules (below)
├── .github/workflows/ci.yml      # not run
├── .github/workflows/release.yml # not run
├── src/dirstat/
│   ├── __init__.py              # __version__ + main()
│   ├── __main__.py              # python -m dirstat
│   ├── cli.py                   # Typer app: parse, call core, print, exit code
│   ├── config.py                # TOML config + platformdirs
│   └── core.py                  # pure logic, no I/O to the terminal
└── tests/
    ├── test_core.py
    └── test_cli.py
```

The example tool, `dirstat`, summarises a folder by file type and size. It is small on purpose: replace `core.py` with your own logic and keep the rest.

## Create, run, test, build

Ran on 2026-12-01.

```bash
uv init --package --name dirstat dirstat && cd dirstat
uv add "typer>=0.29,<0.30" "rich>=15" "platformdirs>=4"
uv add --dev "pytest>=9.2" "mypy>=2.4" "ruff>=0.17"
# replace pyproject.toml and copy the files below, then:
uv sync
uv run ruff format . && uv run ruff check .
uv run mypy
uv run pytest -q                       # 10 passed
uv run dirstat --version               # dirstat 0.1.0
uv run dirstat scan src --top 3
uv run dirstat scan src --json
uv build                               # dist/dirstat-0.1.0.tar.gz + .whl
uvx --from ./dist/dirstat-0.1.0-py3-none-any.whl dirstat --version
```

`uv init --package` creates the `src/` layout and a `[project.scripts]` entry; `uv sync` installs the project in editable mode so `uv run dirstat` works immediately.

## Files

### pyproject.toml

Build-checked on 2026-12-01.

```toml
[project]
name = "dirstat"
version = "0.1.0"
description = "Summarise a folder by file type and size"
readme = "README.md"
license = "MIT"
license-files = ["LICENSE"]
authors = [{ name = "Your Name" }]
requires-python = ">=3.12"
classifiers = [
    "Environment :: Console",
    "Operating System :: OS Independent",
    "Programming Language :: Python :: 3",
]
dependencies = [
    "platformdirs>=4",
    "rich>=15",
    "typer>=0.29,<0.30",
]

[project.urls]
Homepage = "https://github.com/your-org/dirstat"
Issues = "https://github.com/your-org/dirstat/issues"

[project.scripts]
dirstat = "dirstat:main"

[build-system]
requires = ["uv_build>=0.13.2,<0.14.0"]
build-backend = "uv_build"

[dependency-groups]
dev = [
    "mypy>=2.4",
    "pytest>=9.2",
    "ruff>=0.17",
]

[tool.pytest.ini_options]
testpaths = ["tests"]
addopts = ["-ra", "--strict-markers"]

[tool.ruff]
line-length = 110
target-version = "py312"

[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP", "S", "RUF", "PTH", "SIM"]
per-file-ignores = { "tests/*" = ["S101"] }

[tool.mypy]
strict = true
files = ["src", "tests"]
```

- `license = "MIT"` + `license-files` is the PEP 639 form; older `license = { text = "MIT" }` tables are deprecated by modern backends.
- Pin Typer's minor version: it is 0.x and minors can change behaviour.
- `uv_build` is uv's own backend (fast, pure-Python packages only). Use `hatchling` if you need build hooks, or `maturin`/`scikit-build-core` for compiled extensions.
- Ruff `PTH` enforces `pathlib`; `S` (bandit) flags `subprocess(shell=True)`, `assert` in app code and hard-coded secrets.

### src/dirstat/__init__.py

```python
"""dirstat: summarise a folder by file type and size."""

from importlib.metadata import PackageNotFoundError, version

try:
    __version__ = version("dirstat")
except PackageNotFoundError:  # running from a source checkout without install
    __version__ = "0.0.0"


def main() -> None:
    from dirstat.cli import app

    app()
```

The version lives only in `pyproject.toml`; the code reads it from the installed metadata. The lazy import keeps `import dirstat` cheap for library users.

### src/dirstat/__main__.py

```python
from dirstat import main

main()
```

### src/dirstat/core.py

```python
"""Pure logic: no printing, no sys.exit, no global state. Easy to test."""

from __future__ import annotations

import fnmatch
import os
from collections.abc import Iterable, Iterator
from dataclasses import dataclass, field
from pathlib import Path


@dataclass
class TypeStats:
    files: int = 0
    bytes: int = 0


@dataclass
class ScanResult:
    root: str
    files: int = 0
    bytes: int = 0
    skipped: int = 0
    by_type: dict[str, TypeStats] = field(default_factory=dict)

    def top(self, n: int) -> list[tuple[str, TypeStats]]:
        return sorted(self.by_type.items(), key=lambda kv: (-kv[1].bytes, kv[0]))[:n]

    def to_dict(self) -> dict[str, object]:
        return {
            "root": self.root,
            "files": self.files,
            "bytes": self.bytes,
            "skipped": self.skipped,
            "by_type": {k: {"files": v.files, "bytes": v.bytes} for k, v in sorted(self.by_type.items())},
        }


def iter_files(root: Path, ignore: Iterable[str], follow_symlinks: bool = False) -> Iterator[Path]:
    patterns = list(ignore)
    for dirpath, dirnames, filenames in os.walk(root, followlinks=follow_symlinks):
        dirnames[:] = sorted(d for d in dirnames if not any(fnmatch.fnmatch(d, p) for p in patterns))
        for name in sorted(filenames):
            if not any(fnmatch.fnmatch(name, p) for p in patterns):
                yield Path(dirpath) / name


def scan(root: Path, ignore: Iterable[str] = (), follow_symlinks: bool = False) -> ScanResult:
    if not root.is_dir():
        raise NotADirectoryError(str(root))
    result = ScanResult(root=str(root.resolve()))
    for path in iter_files(root, ignore, follow_symlinks):
        try:
            size = path.stat().st_size
        except OSError:  # deleted mid-scan, permission denied, broken link
            result.skipped += 1
            continue
        ext = path.suffix.lower() or "(none)"
        stats = result.by_type.setdefault(ext, TypeStats())
        stats.files += 1
        stats.bytes += size
        result.files += 1
        result.bytes += size
    return result


def human_size(n: int) -> str:
    size = float(n)
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if size < 1024 or unit == "TB":
            return f"{size:.0f} {unit}" if unit == "B" else f"{size:.1f} {unit}"
        size /= 1024
    raise AssertionError("unreachable")
```

Why: `os.walk` with in-place pruning of `dirnames` skips ignored folders without descending into them (a `node_modules` with 200,000 files costs nothing); sorted traversal makes output and tests deterministic; per-file `OSError` is counted, not fatal; symlinks aren't followed by default (avoids loops).

### src/dirstat/config.py

```python
"""Config: defaults < user config file < environment < command-line flags."""

from __future__ import annotations

import os
import tomllib
from dataclasses import dataclass, field
from pathlib import Path

from platformdirs import user_config_path

APP = "dirstat"


@dataclass
class Config:
    ignore: list[str] = field(default_factory=lambda: [".git", "node_modules", "__pycache__", ".venv"])
    top: int = 10


def default_config_file() -> Path:
    return user_config_path(APP, appauthor=False) / "config.toml"


def load(path: Path | None = None) -> Config:
    cfg = Config()
    file = path or Path(os.environ.get("DIRSTAT_CONFIG", default_config_file()))
    if file.is_file():
        data = tomllib.loads(file.read_text(encoding="utf-8"))
        if isinstance(data.get("ignore"), list):
            cfg.ignore = [str(x) for x in data["ignore"]]
        if isinstance(data.get("top"), int):
            cfg.top = data["top"]
    if env_top := os.environ.get("DIRSTAT_TOP"):
        cfg.top = int(env_top)
    return cfg
```

`platformdirs` gives the right per-OS location: `%LOCALAPPDATA%\dirstat` on Windows, `~/Library/Application Support/dirstat` on macOS, `~/.config/dirstat` on Linux (exact Windows path depends on `roaming`/`appauthor` options; run `dirstat config-path` to see it). `tomllib` is stdlib (read-only); use `tomli-w` if the tool writes config.

### src/dirstat/cli.py

```python
"""Command-line layer: parse, call core, print, choose the exit code."""

from __future__ import annotations

import json
import logging
from enum import IntEnum
from pathlib import Path
from typing import Annotated

import typer
from rich.console import Console
from rich.table import Table

from dirstat import __version__, config
from dirstat.core import human_size, scan


class Exit(IntEnum):
    OK = 0
    FAILURE = 1
    USAGE = 2  # Typer/Click already use 2 for bad arguments


app = typer.Typer(no_args_is_help=True, add_completion=True, help="Summarise a folder by file type and size.")
out = Console()  # results -> stdout
err = Console(stderr=True)  # progress, warnings, errors -> stderr
log = logging.getLogger("dirstat")


def _version(value: bool) -> None:
    if value:
        out.print(f"dirstat {__version__}")
        raise typer.Exit()


@app.callback()
def root(
    verbose: Annotated[int, typer.Option("--verbose", "-v", count=True, help="-v info, -vv debug")] = 0,
    version: Annotated[
        bool, typer.Option("--version", callback=_version, is_eager=True, help="Show version and exit")
    ] = False,
) -> None:
    level = logging.WARNING - 10 * min(verbose, 2)
    logging.basicConfig(level=level, format="%(levelname)s %(name)s: %(message)s")


@app.command("scan")
def scan_cmd(
    path: Annotated[
        Path, typer.Argument(help="Folder to scan", exists=True, file_okay=False, resolve_path=True)
    ],
    as_json: Annotated[bool, typer.Option("--json", help="Machine-readable output")] = False,
    top: Annotated[int | None, typer.Option(min=1, max=1000, help="Rows to show")] = None,
    ignore: Annotated[
        list[str] | None, typer.Option("--ignore", "-i", help="Glob to skip (repeatable)")
    ] = None,
    config_file: Annotated[Path | None, typer.Option("--config", help="Config file (TOML)")] = None,
) -> None:
    """Count files and bytes per extension."""
    cfg = config.load(config_file)
    patterns = cfg.ignore + (ignore or [])
    log.info("scanning %s ignoring %s", path, patterns)
    try:
        with err.status("Scanning…", spinner="dots"):
            result = scan(path, patterns)
    except OSError as e:
        err.print(f"[red]error:[/red] {e}")
        raise typer.Exit(Exit.FAILURE) from e

    if as_json:
        out.print_json(json.dumps(result.to_dict()))
        return
    table = Table(title=f"{result.files} files, {human_size(result.bytes)} in {result.root}")
    table.add_column("Type")
    table.add_column("Files", justify="right")
    table.add_column("Size", justify="right")
    for ext, stats in result.top(top or cfg.top):
        table.add_row(ext, str(stats.files), human_size(stats.bytes))
    out.print(table)
    if result.skipped:
        err.print(f"[yellow]warning:[/yellow] {result.skipped} files could not be read")


@app.command("config-path")
def config_path() -> None:
    """Print where the config file is read from."""
    out.print(str(config.default_config_file()))
```

Behaviour seen on 2026-12-01: `dirstat scan nope` printed a boxed "Invalid value for 'path': dir 'nope' does not exist." to the terminal and exited **2**; `--json` printed valid JSON only; the spinner went to stderr so `dirstat scan . --json > out.json` stays clean.

Rich honours `NO_COLOR` and drops styling when output isn't a terminal. When the table is printed to a narrow or non-TTY console, Rich wraps long titles (seen in the build check) — keep titles short or put the path in a caption.

### tests/test_core.py

Ran on 2026-12-01.

```python
from pathlib import Path

import pytest

from dirstat.core import human_size, scan


def make_tree(root: Path) -> None:
    (root / "a.txt").write_text("hello", encoding="utf-8")
    (root / "b.TXT").write_text("hi", encoding="utf-8")
    (root / "img.png").write_bytes(b"\x89PNG" + b"0" * 96)
    (root / "node_modules").mkdir()
    (root / "node_modules" / "big.js").write_bytes(b"x" * 10_000)
    (root / "README").write_text("r", encoding="utf-8")


def test_scan_groups_by_lowercase_extension_and_ignores(tmp_path: Path) -> None:
    make_tree(tmp_path)
    r = scan(tmp_path, ignore=["node_modules"])
    assert r.files == 4
    assert r.by_type[".txt"].files == 2
    assert r.by_type[".txt"].bytes == 7
    assert "(none)" in r.by_type
    assert ".js" not in r.by_type
    assert r.top(1)[0][0] == ".png"


def test_scan_rejects_file(tmp_path: Path) -> None:
    f = tmp_path / "x.txt"
    f.write_text("x", encoding="utf-8")
    with pytest.raises(NotADirectoryError):
        scan(f)


@pytest.mark.parametrize(
    ("n", "s"), [(0, "0 B"), (1023, "1023 B"), (1024, "1.0 KB"), (5 * 1024**3, "5.0 GB")]
)
def test_human_size(n: int, s: str) -> None:
    assert human_size(n) == s
```

### tests/test_cli.py

Ran on 2026-12-01.

```python
import json
from pathlib import Path

import pytest
from typer.testing import CliRunner

from dirstat.cli import app

runner = CliRunner()


@pytest.fixture(autouse=True)
def isolated_config(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DIRSTAT_CONFIG", str(tmp_path / "missing.toml"))
    monkeypatch.delenv("DIRSTAT_TOP", raising=False)


def test_json_output_is_parseable(tmp_path: Path) -> None:
    (tmp_path / "a.py").write_text("print(1)\n", encoding="utf-8")
    result = runner.invoke(app, ["scan", str(tmp_path), "--json"])
    assert result.exit_code == 0, result.output
    data = json.loads(result.stdout)
    assert data["files"] == 1
    assert data["by_type"][".py"]["files"] == 1


def test_missing_folder_is_usage_error(tmp_path: Path) -> None:
    result = runner.invoke(app, ["scan", str(tmp_path / "nope")])
    assert result.exit_code == 2


def test_config_file_ignores(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    cfg = tmp_path / "c.toml"
    cfg.write_text('ignore = ["*.log"]\ntop = 3\n', encoding="utf-8")
    data_dir = tmp_path / "d"
    data_dir.mkdir()
    (data_dir / "x.log").write_text("x", encoding="utf-8")
    (data_dir / "y.md").write_text("y", encoding="utf-8")
    result = runner.invoke(app, ["scan", str(data_dir), "--json", "--config", str(cfg)])
    assert result.exit_code == 0
    assert set(json.loads(result.stdout)["by_type"]) == {".md"}


def test_version_flag() -> None:
    result = runner.invoke(app, ["--version"])
    assert result.exit_code == 0
    assert result.stdout.startswith("dirstat ")
```

The autouse fixture stops a developer's real config file from leaking into tests. `result.stdout` (not `result.output`) is used for JSON so stderr messages can't corrupt the parse.

### CLAUDE.md

Not run — check before use. Adapt from [[CLAUDE.md and AGENTS.md Templates per Project Type]].

```markdown
# dirstat — Python CLI

## Commands
- Install: `uv sync`
- Check everything: `uv run ruff format --check . && uv run ruff check . && uv run mypy && uv run pytest -q`
- Run: `uv run dirstat --help`
- Build: `uv build`

## Rules
- Python 3.12+. Typer pinned to one minor. No new dependency without saying why; heavy ones go in optional extras.
- `core.py` (and any new logic modules) never print, read env vars, or call sys.exit. The CLI layer does that.
- Results go to stdout; progress, warnings and errors go to stderr (`err` console).
- Every command that prints data has `--json`. JSON output is stable: add fields, never rename or remove without a major version.
- Exit codes: 0 success, 1 runtime failure, 2 usage error. Never exit 0 after an error.
- Paths via pathlib; files opened with explicit `encoding="utf-8"`.
- Every new command gets CliRunner tests: happy path, --json parse, bad input exit code.
- Version lives only in pyproject.toml.
```

### .github/workflows/ci.yml

Not run — check before use.

```yaml
name: ci
on: [push, pull_request]
permissions:
  contents: read
jobs:
  test:
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest, macos-latest]
        python: ["3.12", "3.13", "3.14"]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v7
        with:
          version: "0.13.2"
          python-version: ${{ matrix.python }}
      - run: uv sync --locked
      - run: uv run ruff format --check . && uv run ruff check .
      - run: uv run mypy
      - run: uv run pytest -q
```

A three-OS matrix matters for CLIs: path separators, console encodings and line endings break on Windows first.

### .github/workflows/release.yml (PyPI trusted publishing)

Not run — check before use.

```yaml
name: release
on:
  push:
    tags: ["v*"]
permissions:
  contents: read
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v7
        with:
          version: "0.13.2"
      - run: uv build
      - uses: actions/upload-artifact@v5
        with:
          name: dist
          path: dist/
  publish:
    needs: build
    runs-on: ubuntu-latest
    environment: pypi            # add required reviewers on this environment
    permissions:
      id-token: write            # OIDC token for trusted publishing; no API token stored
    steps:
      - uses: actions/download-artifact@v5
        with:
          name: dist
          path: dist/
      - uses: pypa/gh-action-pypi-publish@release/v1
```

Set up once on PyPI: project → Publishing → add a trusted publisher (owner, repo, workflow file `release.yml`, environment `pypi`). For a brand-new name, add a "pending publisher" before the first release. The publish action also generates and uploads attestations by default (**unverified** for the current action version). Test on TestPyPI first with `repository-url: https://test.pypi.org/legacy/`.

## Distribution options

| Channel | Users run | Good for | Watch out |
|---|---|---|---|
| PyPI + `uvx` | `uvx dirstat scan .` | Developers; no install step | Needs `uv` |
| PyPI + `pipx` | `pipx install dirstat` | Developers who use pipx | Python must be installed |
| PyPI + `pip` | `pip install dirstat` | Libraries with a CLI | Pollutes the user's environment; recommend uvx/pipx |
| Single-file exe (PyInstaller / Nuitka) | `dirstat.exe` | Non-technical Windows users | 15–60 MB; antivirus false positives; sign it ([[Code Signing and SmartScreen]]) |
| winget / Scoop / Homebrew | `winget install …` | Discoverability | Manifests per release; see [[Errors and Fixes - Git, CI and Windows Packaging]] |
| Docker image | `docker run …` | CI pipelines | Paths and mounts confuse users |

PyInstaller one-file build (not run — check before use):

```bash
uv add --dev pyinstaller
uv run pyinstaller --onefile --name dirstat --console src/dirstat/__main__.py
# dist/dirstat.exe ; test on a clean VM, then sign before publishing
```

## Long-running commands: progress, Ctrl+C and partial output

Not run — check before use.

```python
import os
import tempfile
from pathlib import Path

from rich.progress import Progress


def write_atomically(target: Path, text: str) -> None:
    """Write to a temp file in the same folder, then rename: Ctrl+C never leaves half a file."""
    fd, tmp = tempfile.mkstemp(dir=target.parent, prefix=f".{target.name}.", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as f:
            f.write(text)
        Path(tmp).replace(target)
    except BaseException:  # includes KeyboardInterrupt
        Path(tmp).unlink(missing_ok=True)
        raise


def process_all(paths: list[Path]) -> None:
    with Progress(console=err, transient=True) as progress:  # stderr, disappears when done
        task = progress.add_task("Processing", total=len(paths))
        for p in paths:
            ...  # work
            progress.advance(task)
```

- Progress bars and spinners go to **stderr** and switch themselves off when stderr isn't a terminal (CI logs stay readable).
- Catch `KeyboardInterrupt` only to clean up, then let it propagate; Typer prints "Aborted!" and exits non-zero.
- For commands that take minutes, print a one-line summary at the end (files processed, skipped, time taken) so piped runs still tell the user what happened.

## Shell completion

Typer adds `--install-completion` and `--show-completion` when `add_completion=True` (bash, zsh, fish, PowerShell). Document it in the README. For `uvx` users, completion needs a stable command on PATH, so recommend `uv tool install dirstat` for frequent users.

## How to grow it

| Add | How |
|---|---|
| Subcommand groups (`dirstat cache clear`) | `cache_app = typer.Typer(); app.add_typer(cache_app, name="cache")` |
| Progress bars for long work | `rich.progress.Progress` on the `err` console |
| HTTP calls | `httpx` client with timeouts and retries ([[Cookbook - Python Automation Recipes]]) |
| Secrets (API tokens) | `keyring` (OS credential store), env var fallback; never in the config file |
| Interactive prompts | `typer.prompt` / `typer.confirm`, but always offer a non-interactive flag (`--yes`) for CI |
| Parallel work | `concurrent.futures.ThreadPoolExecutor` for I/O; keep output ordered |
| Plugins | Entry points group `dirstat.plugins`, loaded with `importlib.metadata.entry_points` |
| Self-update notice | Check PyPI JSON once a day, cache the result, print to stderr, never block |
| AI features | `anthropic` SDK; key from env or keyring ([[Claude API from Python]]) |

## Worked example 1: an AI commit-message CLI

**Tool:** `commitmsg` — reads `git diff --staged`, asks Claude for a Conventional Commit message, prints it (or commits with `--apply`).

1. Start from this template; `core.py` gets `staged_diff() -> str` (runs `git diff --staged --no-color` with `subprocess.run([...], check=True, capture_output=True, text=True, encoding="utf-8")`, never `shell=True`) and `build_prompt(diff, style) -> str`.
2. `ai.py` holds one function calling `claude-haiku-5-5` at effort `low` with `messages.parse` returning `{type, scope, subject, body}`; it validates `subject` ≤ 72 chars in code.
3. CLI flags: `--apply` (runs `git commit -F -` with the message on stdin), `--json`, `--max-diff-kb 200` (refuse huge diffs with exit 1 and a hint), `--dry-run`.
4. Key: `ANTHROPIC_API_KEY` env var or `keyring.get_password("commitmsg", "anthropic")`; a `commitmsg auth` command stores it in the OS keychain. Never written to config.
5. Exit codes: 0 printed/committed, 1 API or git failure, 2 nothing staged or bad flags.
6. Tests: `core` with fixture diffs; the AI call faked via `httpx2.MockTransport` as in [[Claude API from Python]]; CLI tests assert `--json` parses and `--apply` isn't run when `--dry-run` is set.
7. **Done when:** `uvx commitmsg` works on a fresh machine with only `ANTHROPIC_API_KEY` set, a 2 MB diff is refused politely, and no network call happens in the test suite.

## Worked example 2: an asset-audit CLI for a Roblox or indie game repo

**Tool:** `assetcheck` — scans a game repo (Rojo project or Godot project), reports oversized textures, unreferenced files and naming-rule violations; runs in CI.

1. `core.py`: walk the tree (reuse `iter_files`), read image sizes with Pillow (optional extra `assetcheck[images]`), apply rules from `assetcheck.toml` in the repo (`max_texture_px = 1024`, `name_pattern = "^[a-z0-9_]+$"`).
2. Output: a Rich table for humans; `--json` and `--format github` (GitHub Actions annotations: `::warning file=...,line=1::message`) for CI.
3. Exit code 1 when any rule at severity `error` fails, 0 otherwise; `--warn-only` forces 0.
4. Config precedence: built-in defaults < repo `assetcheck.toml` < CLI flags.
5. CI step: `uvx assetcheck@0.4.0 . --format github` (pin the version in CI).
6. **Done when:** a PR that adds a 4096 px texture gets an inline warning, and the tool runs in < 2 s on a 20,000-file repo (measure with `hyperfine`). Related: [[Template - Roblox Rojo Project]], [[Template - Godot 4 Project]], [[Performance Budgets and Measurement Recipes]].

## What great looks like
- [ ] `uvx yourtool --help` works on Windows, macOS and Linux from a clean machine.
- [ ] Every data-printing command has `--json`; JSON goes to stdout only and is covered by a test that parses it.
- [ ] Errors print a one-line cause and a hint to stderr; exit codes are 0/1/2 and documented in `--help` or README.
- [ ] `core` modules are pure and unit-tested; CLI tests use `CliRunner` with isolated config and env.
- [ ] `ruff`, `mypy --strict` and tests pass in CI on three OSes.
- [ ] Version only in `pyproject.toml`; `--version` reads installed metadata.
- [ ] Config file location shown by a command; secrets in the OS keychain, never in config.
- [ ] Release by tag with trusted publishing (no long-lived PyPI token), TestPyPI dry run done once.
- [ ] Long operations show progress on stderr and respond to Ctrl+C without a traceback.
- [ ] README has install (uvx/pipx), examples, exit codes and completion instructions.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Mixing argparse, Click and Typer in one tool | Two parsers, inconsistent help | Typer only (or argparse only) |
| `print()` for errors and progress | Corrupts piped stdout and `--json` | `err` console (stderr) |
| `sys.exit(0)` after catching an exception | CI thinks it passed | Exit 1 on failure |
| Logic inside command functions | Untestable without the CLI | Pure `core.py` |
| `open(path)` without `encoding` | Breaks on Windows code pages | `encoding="utf-8"` everywhere |
| Flat layout (`dirstat/` at the root) | Tests import the source tree, not the installed package | `src/` layout |
| `setup.py` + `requirements.txt` | Legacy; no lockfile | `pyproject.toml` + `uv.lock` |
| Unpinned `typer` | 0.x minors can break | `>=0.29,<0.30` |
| `import click` in a Typer 0.29 project | Click isn't installed as a dependency any more (2026-12-01 resolve) | Use Typer's API, or add `click` explicitly |
| Storing API tokens in `config.toml` | Leaks via dotfile repos and backups | `keyring` |
| PyPI API token in GitHub secrets | Long-lived credential to steal | Trusted publishing (OIDC) |
| Tests that read the developer's real config | Pass on one machine, fail in CI | Autouse fixture setting env to a temp path |

## Pitfalls
- **Windows console encoding:** old consoles may raise `UnicodeEncodeError` on `…` or emoji. Rich handles most cases; for plain `print`, set `PYTHONIOENCODING=utf-8` in docs or avoid non-ASCII in critical output.
- **Entry point name collisions:** a script name like `test` or `scan` will clash with other tools on PATH. Use your project name.
- **`uvx` caches:** `uvx dirstat` may run a cached older version; `uvx dirstat@latest` or `uvx --refresh` forces a fresh resolve.
- **Startup time:** importing heavy libraries at module top makes `--help` slow. Import them inside the command that needs them.
- **Ctrl+C:** Typer/Click print "Aborted!" and exit 1 on `KeyboardInterrupt`; make sure partially written files are cleaned up (write to a temp file, then rename).
- **Globs on Windows:** the shell doesn't expand `*.txt` for you in cmd/PowerShell the way bash does; accept folders and do your own globbing.
- **Ruff `S105` on status enums** (seen 2026-12-02): `class Status(StrEnum): PASS = "pass"` is flagged as a hard-coded password. Add `# noqa: S105` on that line rather than turning the rule off.
- **Calling the app from a script** (screenshots, docs): `app(args, standalone_mode=False)` returns the `typer.Exit` code instead of calling `sys.exit`, so read the return value.
- **Terminal screenshots for docs:** swap `cli.out` for `Console(record=True, force_terminal=True, color_system="truecolor")`, run the app in-process, then `console.save_svg(...)`. Rich's SVG has only a `viewBox` (no width/height), so set the size before screenshotting it with Playwright or it stretches to the viewport. Keep the spinner on a separate, non-recording `err` console. Worked example: `repocheck` in [[Examples Gallery]].

## FAQ
**Why `uv_build` instead of hatchling?** It needs no configuration for a pure-Python `src/` package and is maintained with uv. Switch to hatchling if you need build hooks or dynamic versions from git tags (`hatch-vcs`).

**Can I keep supporting Python 3.10?** Yes: lower `requires-python`, replace `tomllib` with `tomli` on < 3.11, and add 3.10 to the CI matrix. The SDK-heavy notes in this vault assume 3.12+.

**How do I make the CLI also usable as a library?** Keep `core.py` public and documented; don't import Typer/Rich in it. Library users `from dirstat.core import scan`.

**Should JSON output include colours or Rich markup?** No. `out.print_json` produces plain JSON when stdout isn't a terminal; tests should parse it.

## Unverified / changes fast
- Typer 0.29's dependency set (no `click` dependency observed in the 2026-12-01 resolve) — check `uv tree` after upgrading.
- `uv_build` version range must track your uv version; the `<0.14` cap will need bumping.
- GitHub Action majors (`actions/checkout@v7`, `setup-uv@v7`, `upload/download-artifact@v5`) and `pypa/gh-action-pypi-publish` attestation defaults.
- Python 3.14 in CI matrices (released 2025-10; check runner availability).

## Real-world references
- `uv`, `ruff` and `httpie` CLIs (packaging and UX), Typer and Rich repos — see [[Reference Repos - Developer Tools, Editors and AI Apps]].
- Python Packaging User Guide (pyproject metadata, PEP 639 licences, trusted publishing) — see [[Official Documentation Directory]].
- clig.dev guidelines summarised in [[CLI Tools Build Guide]].

## Sources
- Build check 2026-12-01 (Windows 11, Python 3.12.15, uv 0.13.2): `uv init --package`, resolve of typer 0.29.3 / rich 15.0.0 / platformdirs 4.14.9 / pytest 9.2.0 / mypy 2.4.1 / ruff 0.17.6; ruff, mypy strict and 10 tests passed; `uv build` and `uvx --from` the wheel ran.
- PyPI index checks on 2026-12-01 for typer, rich and hatchling (1.33.0).
- PyPI trusted publishing and `pypa/gh-action-pypi-publish` usage from their documentation (not re-fetched on 2026-12-01).

## Related
- [[Template - .NET CLI Tool]] · [[Template - Python FastAPI Service]] · [[Template - discord.py Bot]] · [[AI Build Kit MOC]]
- [[CLI Tools Build Guide]] · [[Cookbook - Python Automation Recipes]] · [[Python for Tools and Automation]]
- [[Coding Conventions - CSharp, TypeScript and Luau]] · [[Dependency and Supply-Chain Hygiene]] · [[Release Readiness Checklist - Any App]]
- [[Claude API from Python]] · [[Document Extraction Pipelines - PDFs, Receipts and Forms]]
- [[Template - Rust CLI Tool]] — when the tool must be one fast native binary
