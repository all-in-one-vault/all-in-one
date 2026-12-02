---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [buildkit, template, python, fastapi, api, uv, pytest, docker]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Minimal production-shaped FastAPI 0.165 service skeleton (uv, Python 3.12+): app factory with lifespan, typed pydantic-settings that fail fast, request-ID and security headers, RFC 9457 problem+json errors, an owner-scoped example router with extra='forbid' models, httpx ASGI tests, ruff + mypy strict, plus CLAUDE.md, Dockerfile and CI. Build-checked on 2026-12-01; the full database/auth/jobs build lives in the FastAPI walkthrough note."
use-when: ["starting a new Python HTTP service or API", "an AI needs the fixed scaffolding for a FastAPI project before adding features", "adding problem+json errors, request IDs and settings validation to FastAPI", "testing FastAPI with httpx without a running server", "a small internal API, bot backend or AI proxy in Python"]
stack: [python, fastapi, pydantic, uv, pytest, httpx, ruff, mypy, docker]
level: beginner
---

# Template - Python FastAPI Service

> [!summary] TL;DR
> - **This is the skeleton; the full build is [[Python FastAPI Backend Zero to Deployed]].** That note adds SQLAlchemy 2.1 async + Alembic, cookie sessions with Argon2id, JWT/JWKS verification, rate limits, webhooks and a job queue, all run on 2026-12-01. Do not duplicate it: start here, then lift its modules in.
> - **Versions (uv resolve, 2026-12-01):** `fastapi` `0.165.0` (pin the minor: `>=0.165,<0.166`), `starlette` `1.10.0`, `pydantic` `2.14.4`, `pydantic-settings` `2.16.x`, `uvicorn` `0.55.0`, `httpx` `0.29.0`, `pytest` `9.2.0`, `ruff` `0.17.6`, `mypy` `2.4.1` with the pydantic plugin.
> - **Build check (2026-12-01, Python 3.12.15, uv 0.13.2):** `ruff check` clean, `mypy --strict` 0 issues (6 files), `pytest` **4 passed**, and `uvicorn app.main:app` served `/healthz` (200) and a 401 as `application/problem+json` with a request ID. Dockerfile and CI **not run**.
> - **Fixed rules:** app factory (`create_app()`), settings validated at import, every error is problem+json, input models `extra="forbid"`, owner filter on every read, docs off in production.
> - Sibling templates: [[Template - ASP.NET Core API]] (C#), [[Template - Next.js SaaS App]] (TS full-stack), [[Template - discord.py Bot]] (Python bot).

## Use this note when
- You need a Python API up in minutes with the boring-but-critical parts (config, errors, IDs, tests, CI) already right.
- An AI is about to "add a FastAPI backend": hand it this file tree and the CLAUDE.md below so it does not invent its own layout.
- Read instead: choosing Python vs C# vs Node → [[Choosing a Backend as a Solo Dev]]; full database/auth build → [[Python FastAPI Backend Zero to Deployed]]; Python scripts and CLIs → [[Cookbook - Python Automation Recipes]] and [[Python for Tools and Automation]]; API hardening → [[API Security Hardening Checklist]].

## Decision guide

| If… | Then |
|---|---|
| CRUD API with a database, auth, background jobs | Start here, then follow [[Python FastAPI Backend Zero to Deployed]] steps 3–8 |
| Internal tool, webhook receiver, AI proxy, bot backend | This skeleton is usually enough; add `httpx.AsyncClient` in lifespan |
| Server-rendered pages and an admin | Django is a better fit (see [[Admin Back-Office]]) |
| Heavy CPU work per request | Push it to a worker/queue; FastAPI's event loop must stay free |
| One process must handle >1k req/s | Several Uvicorn workers behind a proxy; measure first ([[Load and Soak Testing for Backends]]) |
| Clients are your own browser app | Cookie sessions (walkthrough §5), not API keys in JS |

## File tree

Build-checked on 2026-12-01.

```text
svc/
├── pyproject.toml
├── uv.lock
├── .env.example
├── CLAUDE.md               # agent rules (below)
├── Dockerfile              # not run
├── .github/workflows/ci.yml  # not run
├── app/
│   ├── __init__.py
│   ├── config.py           # pydantic-settings, cached
│   ├── errors.py           # RFC 9457 problem+json handlers
│   ├── main.py             # create_app(), lifespan, middleware, health
│   └── routers/
│       ├── __init__.py
│       └── items.py        # example owner-scoped resource
└── tests/
    ├── conftest.py
    └── test_api.py
```

## Create, run, test

Ran on 2026-12-01.

```bash
uv init --app --name svc svc && cd svc
uv add "fastapi>=0.165,<0.166" "uvicorn[standard]>=0.55" "pydantic-settings>=2.16"
uv add --dev "pytest>=9.2" "pytest-asyncio>=1.5" "httpx>=0.29" "ruff>=0.17" "mypy>=2.4"
# replace pyproject.toml with the one below, copy the files, then:
uv sync
uv run ruff format . && uv run ruff check .
uv run mypy
uv run pytest -q                                  # 4 passed
APP_API_KEY=dev-key uv run uvicorn app.main:app --reload
```

## Files

### pyproject.toml

```toml
[project]
name = "svc"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = [
    "fastapi>=0.165,<0.166",
    "pydantic-settings>=2.16",
    "uvicorn[standard]>=0.55",
]

[dependency-groups]
dev = [
    "httpx>=0.29",
    "mypy>=2.4",
    "pytest>=9.2",
    "pytest-asyncio>=1.5",
    "ruff>=0.17",
]

[tool.uv]
package = false

[tool.pytest.ini_options]
asyncio_mode = "auto"
asyncio_default_fixture_loop_scope = "function"
testpaths = ["tests"]
pythonpath = ["."]

[tool.ruff]
line-length = 100
target-version = "py312"

[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP", "ASYNC", "S", "RUF"]
per-file-ignores = { "tests/*" = ["S101"] }

[tool.mypy]
strict = true
plugins = ["pydantic.mypy"]
files = ["app"]
```

`package = false` tells uv this is an application, not a library to build. Ruff's `S` (bandit) rules catch `assert` in app code, hard-coded passwords and `subprocess` with `shell=True`.

### app/config.py

```python
from functools import lru_cache

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="APP_", extra="ignore")

    env: str = "development"
    api_key: SecretStr  # required: the app refuses to start without it
    cors_origins: list[str] = []
    log_level: str = "INFO"


@lru_cache
def get_settings() -> Settings:
    return Settings()  # api_key comes from the environment
```

### app/errors.py

```python
"""RFC 9457 problem details for every error the API returns."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

log = logging.getLogger("app.errors")
PROBLEM = "application/problem+json"


def problem(status: int, title: str, request: Request, **extra: object) -> JSONResponse:
    body = {
        "type": "about:blank",
        "title": title,
        "status": status,
        "instance": request.url.path,
        "requestId": getattr(request.state, "request_id", None),
        **extra,
    }
    return JSONResponse(body, status_code=status, media_type=PROBLEM)


def install(app: FastAPI) -> None:
    @app.exception_handler(StarletteHTTPException)
    async def http_error(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        return problem(exc.status_code, str(exc.detail), request)

    @app.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
        errors = [{"loc": list(e["loc"]), "msg": e["msg"], "type": e["type"]} for e in exc.errors()]
        return problem(422, "Validation failed", request, errors=errors)

    @app.exception_handler(Exception)
    async def unhandled(request: Request, exc: Exception) -> JSONResponse:
        log.exception("Unhandled error on %s", request.url.path)
        return problem(500, "Internal Server Error", request)
```

Registering on Starlette's `HTTPException` (not only FastAPI's) also catches router 404s and 405s. Validation errors deliberately leave out `input` so request bodies (which may hold secrets) are not echoed.

### app/routers/items.py

```python
"""Example resource. Replace the in-memory dict with the SQLAlchemy repository from the
FastAPI walkthrough note; keep the owner filter on every query."""

import secrets
from datetime import UTC, datetime
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field

from app.config import Settings, get_settings

router = APIRouter(prefix="/v1/items", tags=["items"])


class ItemIn(BaseModel):
    model_config = ConfigDict(extra="forbid")  # unknown fields are a 422, not silently stored

    name: str = Field(min_length=1, max_length=120)
    quantity: int = Field(default=1, ge=0, le=10_000)


class ItemOut(BaseModel):
    id: UUID
    name: str
    quantity: int
    created_at: datetime


_items: dict[str, dict[UUID, ItemOut]] = {}


def require_caller(
    settings: Annotated[Settings, Depends(get_settings)],
    x_api_key: Annotated[str, Header()] = "",
    x_user_id: Annotated[str, Header(max_length=64)] = "",
) -> str:
    expected = settings.api_key.get_secret_value()
    if not x_api_key or not secrets.compare_digest(x_api_key, expected):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing or invalid API key")
    if not x_user_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "X-User-Id header required")
    return x_user_id


Caller = Annotated[str, Depends(require_caller)]


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_item(body: ItemIn, owner: Caller) -> ItemOut:
    item = ItemOut(id=uuid4(), created_at=datetime.now(UTC), **body.model_dump())
    _items.setdefault(owner, {})[item.id] = item
    return item


@router.get("")
async def list_items(owner: Caller) -> list[ItemOut]:
    return sorted(_items.get(owner, {}).values(), key=lambda i: i.created_at)


@router.get("/{item_id}")
async def get_item(item_id: UUID, owner: Caller) -> ItemOut:
    item = _items.get(owner, {}).get(item_id)
    if item is None:  # another owner's id is a 404, never a 403 (do not confirm it exists)
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Item not found")
    return item
```

The API key + `X-User-Id` pair models a **trusted server-to-server caller** (a bot or another backend acting for a user). It is not end-user auth: for browsers use sessions, for mobile/desktop use JWTs, both in the walkthrough note.

### app/main.py

```python
import logging
import uuid
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from app import errors
from app.config import get_settings
from app.routers import items


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()  # fail fast on bad config, before serving traffic
    logging.basicConfig(level=settings.log_level)
    # open DB pools / HTTP clients here and close them after the yield
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    is_prod = settings.env == "production"
    app = FastAPI(
        title="svc",
        version="0.1.0",
        lifespan=lifespan,
        docs_url=None if is_prod else "/docs",
        redoc_url=None,
        openapi_url=None if is_prod else "/openapi.json",
    )
    if settings.cors_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.cors_origins,
            allow_methods=["GET", "POST", "PATCH", "DELETE"],
            allow_headers=["content-type", "x-api-key", "x-user-id"],
        )

    @app.middleware("http")
    async def request_id(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        rid = request.headers.get("x-request-id") or str(uuid.uuid4())
        request.state.request_id = rid[:64]
        response = await call_next(request)
        response.headers["x-request-id"] = request.state.request_id
        response.headers["x-content-type-options"] = "nosniff"
        return response

    errors.install(app)
    app.include_router(items.router)

    @app.get("/healthz", include_in_schema=False)
    async def healthz() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
```

### tests/conftest.py

```python
import os

# app.main builds the app at import time, so the required setting must exist first.
os.environ.setdefault("APP_API_KEY", "test-key-not-secret")
```

### tests/test_api.py

```python
from collections.abc import AsyncIterator

import httpx
import pytest

from app.config import get_settings
from app.main import create_app

KEY = "test-key-not-secret"


@pytest.fixture
async def client(monkeypatch: pytest.MonkeyPatch) -> AsyncIterator[httpx.AsyncClient]:
    monkeypatch.setenv("APP_API_KEY", KEY)
    get_settings.cache_clear()
    app = create_app()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
    get_settings.cache_clear()


def auth(user: str) -> dict[str, str]:
    return {"x-api-key": KEY, "x-user-id": user}


async def test_health(client: httpx.AsyncClient) -> None:
    r = await client.get("/healthz")
    assert r.status_code == 200
    assert r.headers["x-request-id"]


async def test_rejects_missing_key_with_problem_json(client: httpx.AsyncClient) -> None:
    r = await client.get("/v1/items", headers={"x-user-id": "u1"})
    assert r.status_code == 401
    assert r.headers["content-type"].startswith("application/problem+json")
    assert r.json()["title"] == "Missing or invalid API key"


async def test_create_and_owner_isolation(client: httpx.AsyncClient) -> None:
    r = await client.post("/v1/items", json={"name": "Sword", "quantity": 2}, headers=auth("u1"))
    assert r.status_code == 201
    item_id = r.json()["id"]
    assert (await client.get(f"/v1/items/{item_id}", headers=auth("u1"))).status_code == 200
    assert (await client.get(f"/v1/items/{item_id}", headers=auth("u2"))).status_code == 404
    assert (await client.get("/v1/items", headers=auth("u2"))).json() == []


async def test_unknown_fields_are_rejected(client: httpx.AsyncClient) -> None:
    r = await client.post("/v1/items", json={"name": "x", "is_admin": True}, headers=auth("u1"))
    assert r.status_code == 422
    assert r.json()["errors"][0]["type"] == "extra_forbidden"
```

`ASGITransport` does not run the lifespan; that is fine here because `create_app()` already validates settings. When lifespan opens a DB pool, wrap the app in `asgi-lifespan`'s `LifespanManager` or use `fastapi.testclient.TestClient` as a context manager (not run here).

### .env.example

Not run — check before use.

```dotenv
APP_ENV=development
APP_API_KEY=YOUR_LONG_RANDOM_KEY
APP_CORS_ORIGINS=["http://localhost:5173"]
APP_LOG_LEVEL=INFO
```

List settings are JSON in env vars with pydantic-settings.

### CLAUDE.md

Not run — check before use. Adapt from [[CLAUDE.md and AGENTS.md Templates per Project Type]].

```markdown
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
```

### Dockerfile

Not run — check before use. Fuller multi-stage version with migrations: walkthrough note §12.

```dockerfile
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
COPY --from=ghcr.io/astral-sh/uv:0.13.2 /uv /usr/local/bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev
COPY app ./app
RUN useradd --create-home api
USER api
EXPOSE 8000
CMD ["/app/.venv/bin/uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--forwarded-allow-ips", "*"]
```

Only use `--forwarded-allow-ips "*"` when the container is reachable solely through your reverse proxy.

### .github/workflows/ci.yml

Not run — check before use.

```yaml
name: ci
on: [push, pull_request]
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v7
        with:
          version: "0.13.2"
      - run: uv sync --locked
      - run: uv run ruff format --check . && uv run ruff check .
      - run: uv run mypy
      - run: uv run pytest -q
```

## How to grow it

| Add | Where to copy from |
|---|---|
| Postgres + SQLAlchemy async + Alembic | Walkthrough §3–4; keep `alembic check` in CI |
| Browser sessions with Argon2id | Walkthrough §5 |
| JWT from an IdP or mobile app | Walkthrough §10 |
| Rate limits | Walkthrough §6 (`ratelimit.py`); plus a proxy-level limit |
| Webhooks (Stripe-style) | Walkthrough §6 webhook router + [[Webhooks Receiving and Sending Reliably]] |
| Background jobs | Walkthrough §7 Postgres queue; [[Background Jobs and Queues]] |
| Outbound HTTP | One `httpx.AsyncClient` created in lifespan, stored on `app.state`, with timeouts |
| Tracing | Walkthrough §14 OpenTelemetry; [[Observability Logs Metrics Traces and Uptime]] |

### Outbound HTTP client in lifespan

Not run — check before use.

```python
@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    app.state.http = httpx.AsyncClient(
        timeout=httpx.Timeout(10.0, connect=3.0),
        limits=httpx.Limits(max_connections=50),
        headers={"user-agent": "svc/0.1"},
    )
    try:
        yield
    finally:
        await app.state.http.aclose()


def get_http(request: Request) -> httpx.AsyncClient:
    return request.app.state.http  # type: ignore[no-any-return]
```

## Worked example: AI-feature proxy for a mobile app

A mobile app must call an LLM API without shipping the provider key in the app.

1. Copy the skeleton. Replace `items.py` with `summaries.py`: `POST /v1/summaries` taking `{text: str (1..20_000 chars)}` with `extra="forbid"`.
2. Callers authenticate with a JWT from the app's identity provider (walkthrough §10), not the shared API key.
3. Add the outbound `httpx.AsyncClient` above; the provider key lives in `APP_PROVIDER_KEY` (`SecretStr`).
4. Per-user rate limit (for example 20/hour) and a per-day spend cap stored in the DB; over the limit returns 429 problem+json with `Retry-After`.
5. Time out provider calls at 30 s and map provider errors to 502 problem+json without echoing the provider's body.
6. Tests: mock the provider with `httpx.MockTransport`, assert 401 without token, 422 for empty text, 429 after the limit, 502 when the provider fails.
7. Done when: no provider key in the mobile build, logs hold request IDs but no prompt text, and the limit survives restarts.

## What great looks like
- [ ] `uv sync --locked` reproduces the environment; `uv.lock` committed.
- [ ] Format, lint (with `S` rules), `mypy --strict` and tests run in CI and pass.
- [ ] App refuses to start with missing or invalid settings; no `os.environ` reads outside `config.py`.
- [ ] Every error response is `application/problem+json` with a `requestId`; 500s never leak stack traces.
- [ ] Input models forbid extra fields; response models are explicit, so internal fields never leak.
- [ ] Every route has tests for 2xx, 401/403, 422 and other-owner 404.
- [ ] No blocking calls in `async def` routes (check: `ruff` `ASYNC` rules clean).
- [ ] `/docs` and `/openapi.json` off in production, or behind auth.
- [ ] Health endpoint for the platform; graceful shutdown closes clients and pools.
- [ ] Container runs as a non-root user; secrets come from the platform, not the image.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `def` route calling `requests` / sync DB inside `async def` | Blocks the event loop; latency spikes for everyone | `httpx.AsyncClient`, async drivers, or plain `def` routes for sync code (run in a threadpool) |
| `fastapi>=0.100` unpinned | 0.x minors can break | Pin the minor, upgrade deliberately with tests |
| Returning ORM objects or dicts directly | Leaks fields like `password_hash` | Explicit response models |
| `@app.on_event("startup")` | Deprecated in favour of lifespan | `lifespan=` context manager |
| Global `Settings()` read in many modules | Hard to test, secrets scattered | One cached `get_settings()` injected with `Depends` |
| 403 for another user's record | Confirms the id exists | 404 |
| Catch-all `except Exception: return {"error": str(e)}` | Leaks internals, inconsistent shape | Central handlers in `errors.py` |
| `allow_origins=["*"]` with credentials | Browsers reject it, or worse, it is "fixed" by reflecting any origin | Explicit origin list from settings |
| Tests that hit a real server on a port | Slow and flaky | `httpx.ASGITransport` |
| Copying Flask patterns (`request.json`, global `g`) | Not how FastAPI works | Typed parameters and dependencies |

## Pitfalls
- **Import-time app creation needs settings.** Tests must set env before importing `app.main` (see `conftest.py`), or switch to a factory-only pattern with `uvicorn --factory app.main:create_app`.
- **`lru_cache` on settings survives between tests.** Call `get_settings.cache_clear()` when a test changes env.
- **Proxy headers.** Behind a proxy, without `--proxy-headers` the app sees the proxy's IP, which breaks rate limits and logs.
- **Pydantic v1 snippets** (`class Config`, `.dict()`, `orm_mode`) still appear in AI output; v2 uses `model_config`, `model_dump()`, `from_attributes`.
- **Large request bodies.** Set a body size limit at the proxy; FastAPI does not cap it by default.

## FAQ
**Why not put the whole walkthrough in the template?** The walkthrough is already a complete, run project; duplicating it would drift. This template fixes the shape and links to the full modules.

**Gunicorn or Uvicorn workers?** Modern Uvicorn has `--workers N`; one worker per container plus horizontal scaling is simplest on PaaS.

**Can this serve a discord.py bot dashboard?** Yes: run the bot ([[Template - discord.py Bot]]) and this API as two processes sharing the database. The walkthrough has a worked example.

**Sync or async SQLAlchemy?** Async when routes are async (this template). Sync SQLAlchemy is fine in plain `def` routes, which FastAPI runs in a threadpool.

## Unverified / changes fast
- FastAPI is 0.x; third-party trackers disagreed on the newest version on 2026-12-01 (uv resolved 0.165.0 that day). Re-check before pinning.
- `astral-sh/setup-uv` newer majors (v8–v10) seen on mirrors.
- Starlette 1.x APIs used by middleware and exception handlers.

## Sources
- Build check on 2026-12-01 (uv 0.13.2, Python 3.12.15): resolved fastapi 0.165.0, starlette 1.10.0, pydantic 2.14.4, uvicorn 0.55.0, httpx 0.29.0; ruff, mypy strict and 4 pytest tests passed; Uvicorn served health and a problem+json 401.
- [[Python FastAPI Backend Zero to Deployed]] (run 2026-12-01) for the database, auth, jobs, Docker and observability modules.
- RFC 9457 (Problem Details for HTTP APIs), see [[Standards, RFCs and Specs Every App Developer Meets]].
- FastAPI docs: lifespan events, dependencies, testing; pydantic-settings docs.

## Related
- [[Python FastAPI Backend Zero to Deployed]] · [[Template - ASP.NET Core API]] · [[Node and TypeScript APIs with Hono and Fastify]]
- [[API Security Hardening Checklist]] · [[Secure Coding Quick Checks by Stack]] · [[Deploying Backends Docker PaaS and VPS]]
- [[Template - discord.py Bot]] · [[Cookbook - Python Automation Recipes]] · [[AI Build Kit MOC]]
