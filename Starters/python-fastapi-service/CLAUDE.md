# svc — FastAPI service

## Commands
- Install: `uv sync`
- Check everything: `uv run ruff format --check . && uv run ruff check . && uv run mypy && uv run pytest -q`
- Run: `uv run uvicorn app.main:app --reload`

## Rules
- Python 3.12+, FastAPI pinned to one minor. Do not add a dependency without saying why.
- Routes are `async def` and never call blocking libraries (requests, time.sleep, sync DB drivers).
- Input models use `ConfigDict(extra="forbid")`; responses use explicit `...Out` models.
- Every query that reads user data filters by owner. Another owner's id returns 404.
- Errors are `HTTPException` or domain errors mapped in `app/errors.py`; never return ad-hoc error dicts.
- Settings only via `app/config.py`. No `os.environ` reads elsewhere. No secrets in code or tests.
- Every new route gets tests: happy path, validation failure, other-owner 404, unauthenticated 401.
- Database work follows Notes/Backend & Data/Python FastAPI Backend Zero to Deployed.md.
