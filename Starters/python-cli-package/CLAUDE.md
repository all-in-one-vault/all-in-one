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
