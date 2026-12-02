---
created: 2026-12-02
updated: 2026-12-02
tags: [examples, python, cli]
source: claude-chat
cssclasses: [sec-buildkit]
type: example
summary: "Example project: repocheck, a Python 3.15 Typer + Rich CLI that scores a project folder (README, licence, tests, CI, lockfile, exposed secrets, big files) with --json and CI exit codes."
use-when: ["you want a finished reference for a Python CLI", "checking how the CLI notes turn into real code"]
---

# repocheck — project health checker (example)

`repocheck check <folder>` looks at a project and tells you what's missing before you share it: README, licence, `.gitignore`, tests, CI workflow, lockfile, **secret files that aren't git-ignored**, very large files, and a TODO/FIXME count. It prints a scored report with the fixes to do next, or `--json` for scripts. Part of the [[Examples Gallery]].

![repocheck on a messy project](screenshots/example-cli-check-fail.png)

| A tidy project | `--help` |
|---|---|
| ![repocheck on a tidy project, all checks pass](screenshots/example-cli-check-pass.png) | ![repocheck help screen](screenshots/example-cli-help.png) |

The SVGs next to the PNGs are Rich's own `save_svg` output.

## Vault notes it follows
- [[Template - Python CLI Package]] — `src/` layout, pure `core.py`, `cli.py` with `out`/`err` consoles, config precedence (defaults < file < env < flags) via `platformdirs`, exit codes 0/1/2, `--json`, `--version`, CliRunner tests with an isolated config, ruff + mypy strict, `uv_build`.
- [[Terminal and TUI Interface Design]] — outcome line first (symbol + name + key number), symbols always paired with words with ASCII fallbacks, ANSI semantic colours (green/yellow/red/cyan) so the user's theme applies, dim for secondary text, "Fix next" list, spinner on stderr, plain JSON on stdout.
- [[CLI Tools Build Guide]] and the CLI list in [[Premium UI Polish Pass - Checklist per Platform]] — help with examples first, `--strict` for CI, errors say what/why/fix.

## Run it
```bash
uv sync                                   # Python 3.12+; built and tested on 3.15.0
uv run repocheck check .                  # human report (exit 1 if any check fails)
uv run repocheck check ../app --json      # machine-readable
uv run repocheck check . --strict         # warnings fail too (for CI)
uv run repocheck list-checks
uv run ruff format --check . && uv run ruff check . && uv run mypy && uv run pytest -q
uv build && uvx --from ./dist/repocheck-0.1.0-py3-none-any.whl repocheck --version
uv run --with playwright==1.64.0 python scripts/capture.py   # re-make the screenshots
```
Config (optional): `repocheck config-path` shows where `config.toml` is read from; keys `ignore = [...]`, `max_file_mb = 5`. Env: `REPOCHECK_CONFIG`, `REPOCHECK_MAX_FILE_MB`.

## Tested on 2026-12-02
Windows 11, CPython 3.15.0, uv 0.13.2, Typer 0.29.3, Rich 15.0.0 (pydantic 2.14.4 installed fine from wheels on 3.15).
- `ruff format --check` and `ruff check` clean; `mypy --strict` 0 issues in 7 files; **`pytest` 15 passed**.
- `uv build` made a wheel and sdist; `uvx --from` the wheel printed `repocheck 0.1.0`.
- Real runs: a messy sample (exit 1, score 50, `.env` and `keys/deploy.pem` flagged), a tidy sample (exit 0, score 100), a missing folder (boxed usage error, exit 2), and `--json` on [[landing-waitlist/README|the landing example]] (valid JSON).
- Screenshots: `scripts/capture.py` runs the real Typer app in-process with `Console(record=True)`, saves SVG, then Playwright (Python) screenshots each SVG.
- **Not tested:** macOS/Linux, `NO_COLOR` in a real terminal, shell completion install, the `.gitignore` matcher against git's own rules (it's simplified: no negation patterns).
