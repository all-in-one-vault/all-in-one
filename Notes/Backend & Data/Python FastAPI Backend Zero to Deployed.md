---
created: 2026-12-01
updated: 2026-12-01
tags: [software, backend, python, fastapi]
source: claude-chat
cssclasses: [sec-backend]
type: walkthrough
summary: "A complete Python 3.13+ FastAPI backend built step by step and actually tested: uv project layout, pydantic-settings config, SQLAlchemy 2.1 async + Alembic migrations, cookie sessions with Argon2id, OIDC/JWT verification, owner-scoped queries and keyset paging, rate limiting, RFC 9457 errors, Stripe-style webhook verification with dedupe, a Postgres job queue, pytest + httpx tests, Docker, deploy and observability, plus a discord.py bot + dashboard API worked example."
use-when: ["starting a new Python backend or API with FastAPI", "porting the ASP.NET Core walkthrough to Python", "setting up SQLAlchemy 2 async with Alembic migrations", "adding sessions, JWT verification, rate limits or webhooks to FastAPI", "testing a FastAPI app with pytest and httpx", "backing a discord.py bot or a mobile app with a Python API"]
stack: [python, fastapi, pydantic, sqlalchemy, alembic, postgres, uv, pytest, docker]
level: intermediate
verified: 2026-12-01
---

# Python FastAPI Backend Zero to Deployed

> [!summary] TL;DR
> - Stack on 2026-12-01 (versions from PyPI that day): **Python 3.13+**, **FastAPI 0.165**, **Pydantic 2.14**, **pydantic-settings 2.16**, **SQLAlchemy 2.1 (async) + asyncpg 0.32**, **Alembic 1.20**, **Uvicorn 0.55**, **uv** for packaging, **pytest 9 + pytest-asyncio 1.5 + httpx 0.29** for tests.
> - The core project in this note was **run on 2026-12-01**: 8 pytest tests passed on Python 3.15.0 against SQLite (aiosqlite), Alembic autogenerate → upgrade → `alembic check` passed, and Uvicorn served the health and 401/ProblemDetails responses. **Postgres-only paths (asyncpg, `SKIP LOCKED`) and Docker were not run** (no Docker on the test machine).
> - Rules that matter more than the framework: **owner filter in every query**, `extra="forbid"` on input models, **raw body before parsing webhooks**, **one durable job queue**, **migrations as a release step**, **never block the event loop** with sync libraries.
> - Sessions for your own web app (HttpOnly `__Host-` cookie, hashed token in the DB); **JWT verification against JWKS** for tokens from an IdP or for mobile/desktop clients.
> - The C# twin of this note is [[ASP.NET Core Minimal API Zero to Deployed]]; the TypeScript twin is [[Node and TypeScript APIs with Hono and Fastify]].

## Use this note when
- You are writing a new HTTP API in Python: a SaaS backend, a mobile app API, a Discord bot dashboard, an AI feature proxy or an internal tool.
- You want a known-good FastAPI layout with database, migrations, auth, jobs and tests wired correctly, not just a hello-world.
- You are moving an existing Flask/Django-REST or C#/Node service to FastAPI and want the production checklist.
- Wrong note? Choosing the language at all: [[Choosing a Backend as a Solo Dev]]. Python scripting and CLIs (not servers): [[Python for Tools and Automation]]. Django with its admin for a back-office: [[Admin Back-Office]]. Hosting choices: [[Deploying Backends Docker PaaS and VPS]].

## What you'll build

A notes API with accounts, which stands in for any "users own records" product (journal, habit tracker, bot settings, saved game builds):

| Piece | Choice | Why |
|---|---|---|
| Web framework | FastAPI | Typed request/response models, dependency injection, OpenAPI for free, async |
| Validation | Pydantic v2 models with `extra="forbid"` | Rejects unknown fields (mass assignment), fast (Rust core) |
| Config | pydantic-settings | Typed env vars, fails fast on bad config |
| Database | PostgreSQL 18 (19 released 2026-11-19) via SQLAlchemy 2.1 async + asyncpg | Mature ORM + Core, async, great Alembic support |
| Migrations | Alembic (async template) | Autogenerate, reviewed SQL, release-step upgrades |
| Auth | Server-side sessions (cookie) + optional OIDC JWT verification | Revocable sessions for web; standard tokens for apps |
| Passwords | pwdlib with Argon2id | Current recommended hashing; rehash on parameter change |
| Jobs | Postgres table with `FOR UPDATE SKIP LOCKED` (or Procrastinate / arq) | Durable, transactional, no new infra |
| Errors | RFC 9457 `application/problem+json` with a trace ID | Stable machine-readable errors |
| Tests | pytest + pytest-asyncio + httpx `ASGITransport` | In-process, fast, real HTTP semantics |
| Packaging | uv + `pyproject.toml` + `uv.lock` | Fast, reproducible installs |
| Run | Uvicorn behind Caddy/a PaaS proxy, in a non-root container | Standard ASGI deployment |

## Versions (checked on PyPI, 2026-12-01)

| Package | Version | Requires Python | Notes |
|---|---|---|---|
| fastapi | 0.165.0 | ≥ 3.11 | Still 0.x: minor versions can contain breaking changes — pin `>=0.165,<0.166` and upgrade deliberately |
| pydantic | 2.14.4 | ≥ 3.10 | v2 API only (`model_config`, `model_dump`, `field_validator`) |
| pydantic-settings | 2.16.3 | ≥ 3.11 | |
| sqlalchemy | 2.1.9 | ≥ 3.11 | 2.x style (`select()`, `Mapped[]`), async extension |
| asyncpg | 0.32.0 | ≥ 3.9 | Postgres driver for async SQLAlchemy |
| psycopg | 3.3.9 | ≥ 3.10 | Alternative driver (sync + async) |
| alembic | 1.20.1 | ≥ 3.10 | |
| uvicorn | 0.55.0 | ≥ 3.11 | `uvicorn[standard]` adds uvloop/httptools on Linux |
| httpx | 0.29.0 | ≥ 3.10 | Test client and outbound HTTP |
| pytest / pytest-asyncio | 9.2.0 / 1.5.0 | ≥ 3.10 | |
| pwdlib | 0.4.2 | | Argon2 via `pwdlib[argon2]` |
| pyjwt | 2.15.1 | ≥ 3.9 | `pyjwt[crypto]` for RS256/ES256 |
| structlog | 26.1.0 | ≥ 3.10 | JSON logs |
| procrastinate / arq | 3.12.0 / 0.28.0 | | Job queue libraries (Postgres / Redis) |
| stripe | 17.1.0 | ≥ 3.9 | Official SDK |
| sentry-sdk | 3.0.2 | | |
| opentelemetry-distro / -instrumentation-fastapi | 0.66b2 | | Still beta-numbered |
| sqlmodel | 0.0.50 | | Pydantic + SQLAlchemy wrapper (see "SQLModel or SQLAlchemy?") |
| ruff / mypy | 0.17.6 / 2.4.1 | | Lint/format and type checks |

Python itself: 3.15 was released in October 2026 and worked for every package above on the test machine (Windows wheels existed). For production images, **3.13 or 3.14** is the conservative choice until all your dependencies publish 3.15 wheels for Linux.

## 1. Create the project

Ran on 2026-12-01 (uv 0.13.2).
```bash
uv init notes-api && cd notes-api
uv add "fastapi>=0.165,<0.166" "uvicorn[standard]>=0.55" "pydantic[email]>=2.14" "pydantic-settings>=2.16" \
       "sqlalchemy[asyncio]>=2.1" "asyncpg>=0.32" "alembic>=1.20" "pwdlib[argon2]>=0.4" "pyjwt[crypto]>=2.15" \
       "structlog>=26.1" "httpx>=0.29"
uv add --dev "pytest>=9.2" "pytest-asyncio>=1.5" "aiosqlite>=0.22" "ruff>=0.17" "mypy>=2.4"
```

Layout (feature routers, one place for config, DB, security and jobs):

```text
notes-api/
  pyproject.toml          # deps + pytest + ruff config
  uv.lock                 # committed
  alembic.ini
  migrations/             # alembic env.py + versions/
  app/
    __init__.py
    main.py               # create_app(): middleware, error handlers, health, routers
    config.py             # pydantic-settings
    db.py                 # engine, session dependency, Base
    models.py             # SQLAlchemy models
    security.py           # password hashing, sessions, current_user
    ratelimit.py
    jobs.py               # durable queue + worker loop
    routers/
      auth.py  notes.py  webhooks.py
  tests/
    conftest.py  test_api.py
```

`pyproject.toml` test and lint settings used in the run:

Ran on 2026-12-01.
```toml
[tool.pytest.ini_options]
pythonpath = ["."]
asyncio_mode = "auto"
asyncio_default_fixture_loop_scope = "session"
asyncio_default_test_loop_scope = "session"

[tool.ruff]
line-length = 120
```

## 2. Configuration

Every setting comes from environment variables with an `APP_` prefix; secrets are `SecretStr` so they don't print in logs or tracebacks.

Ran on 2026-12-01 (as part of the test suite).
```python
from functools import lru_cache

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """All config comes from environment variables (or a .env file in development)."""

    model_config = SettingsConfigDict(env_file=".env", env_prefix="APP_", extra="ignore")

    env: str = "development"
    database_url: str = "postgresql+asyncpg://app:app@localhost:5432/app"
    session_days: int = Field(default=30, ge=1, le=90)
    stripe_webhook_secret: SecretStr = SecretStr("whsec_dev_only")
    cors_origins: list[str] = ["http://localhost:5173"]
    rate_limit_per_minute: int = 60

    @property
    def is_production(self) -> bool:
        return self.env == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
```

In production, set `APP_ENV=production`, `APP_DATABASE_URL=postgresql+asyncpg://...`, `APP_STRIPE_WEBHOOK_SECRET=...` through the platform's secret store. A missing or malformed value raises a `ValidationError` at start-up, which is what you want.

## 3. Database: engine, session dependency, models

Ran on 2026-12-01 (SQLite via aiosqlite; the Postgres pool arguments were not exercised).
```python
from collections.abc import AsyncIterator
from datetime import UTC, datetime

from sqlalchemy import MetaData, func
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

# Stable constraint names so Alembic migrations are predictable
NAMING = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING)


class TimestampMixin:
    # Python-side default (microsecond precision, UTC) so keyset cursors compare reliably on every backend;
    # server_default covers rows inserted by raw SQL.
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(UTC).replace(tzinfo=None),
                                                 server_default=func.now())


engine: AsyncEngine | None = None
SessionLocal: async_sessionmaker[AsyncSession] | None = None


def init_engine(url: str) -> AsyncEngine:
    global engine, SessionLocal
    pool = {} if url.startswith("sqlite") else {"pool_size": 10, "max_overflow": 5}
    engine = create_async_engine(url, pool_pre_ping=True, **pool)
    SessionLocal = async_sessionmaker(engine, expire_on_commit=False)
    return engine


async def get_db() -> AsyncIterator[AsyncSession]:
    assert SessionLocal is not None, "init_engine() not called"
    async with SessionLocal() as session:
        yield session
```

Ran on 2026-12-01.
```python
import uuid
from datetime import datetime

from sqlalchemy import ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base, TimestampMixin


class User(TimestampMixin, Base):
    __tablename__ = "users"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(320), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    plan: Mapped[str] = mapped_column(String(20), default="free")


class Session(TimestampMixin, Base):
    __tablename__ = "sessions"
    id_hash: Mapped[str] = mapped_column(String(64), primary_key=True)  # sha256 of the cookie token
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expires_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None]


class Note(TimestampMixin, Base):
    __tablename__ = "notes"
    # Matches the list query: owner filter, then keyset order (created_at desc, id desc)
    __table_args__ = (Index("ix_notes_user_created", "user_id", "created_at", "id"),)
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(Text, default="")


class WebhookEvent(TimestampMixin, Base):
    __tablename__ = "webhook_events"
    id: Mapped[str] = mapped_column(String(255), primary_key=True)  # provider event id = dedupe key
    source: Mapped[str] = mapped_column(String(20))
    type: Mapped[str] = mapped_column(String(100))
    processed_at: Mapped[datetime | None]


class Job(TimestampMixin, Base):
    __tablename__ = "jobs"
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    kind: Mapped[str] = mapped_column(String(50))
    payload: Mapped[str] = mapped_column(Text)  # JSON with IDs only
    dedupe_key: Mapped[str | None] = mapped_column(String(255), unique=True)
    run_at: Mapped[datetime]
    attempts: Mapped[int] = mapped_column(default=0)
    max_attempts: Mapped[int] = mapped_column(default=8)
    locked_until: Mapped[datetime | None]
    done_at: Mapped[datetime | None]
    last_error: Mapped[str | None] = mapped_column(Text)
```

Notes on the model choices:
- **`created_at` has a Python-side default with microseconds.** The first test run used only `server_default=func.now()`, and keyset pagination returned the same page three times on SQLite: SQLite stored `YYYY-MM-DD HH:MM:SS` text (second precision, space separator) while the cursor compared against `isoformat()` text (`T` separator). A Python default gives one consistent format and microsecond ordering. On Postgres use `timestamptz` columns (`DateTime(timezone=True)`) and aware datetimes throughout; the naive-UTC style here keeps the demo portable to SQLite.
- **UUID primary keys** are generated in Python (`uuid.uuid4`). On Postgres 18+ you can use `server_default=text("uuidv7()")` for time-ordered keys, or generate v7 in Python (`uuid.uuid7()` exists from Python 3.14 per the 3.14 release notes; **verify**).
- **Naming convention** on `MetaData` makes Alembic constraint names stable across machines.
- **One composite index matching the list query** (`user_id, created_at, id`) instead of an index on every `created_at`.

### SQLModel or SQLAlchemy?

| | SQLAlchemy 2.1 + separate Pydantic models (this note) | SQLModel 0.0.50 |
|---|---|---|
| Models | ORM classes and API schemas are separate | One class can be both |
| Risk | More code | Easy to leak DB fields (password hashes) in responses, or accept fields you meant to protect, if you reuse the table model as the API model |
| Maturity | Very mature, 2.x stable | Still 0.0.x versioning |
| Verdict | Default for anything with auth or money | Fine for small CRUD tools if you still define separate `Create`/`Read` models |

## 4. Migrations with Alembic (async)

Ran on 2026-12-01: `alembic init -t async migrations`, then the env.py edits below, then autogenerate → upgrade → `alembic check` ("No new upgrade operations detected") on SQLite.
```python
# migrations/env.py — the lines added to the async template
from app import models  # noqa: F401  (registers tables on Base.metadata)
from app.config import get_settings
from app.db import Base

target_metadata = Base.metadata
config.set_main_option("sqlalchemy.url", get_settings().database_url)  # one source of truth: APP_DATABASE_URL

# ...and in do_run_migrations():
    context.configure(connection=connection, target_metadata=target_metadata, compare_type=True,
                      render_as_batch=connection.dialect.name == "sqlite")  # batch mode only for SQLite ALTERs
```

Also set `prepend_sys_path = .` in `alembic.ini` so `import app` works.

Ran on 2026-12-01.
```bash
uv run alembic revision --autogenerate -m "initial"   # READ the generated file before committing
uv run alembic upgrade head
uv run alembic check                                  # fails CI if models and migrations disagree
```

Rules (same as [[Schema Design Indexes and Migrations]]):
- **Read every autogenerated file.** Renames become drop + add; server defaults, enum changes and some constraint changes are missed or misread.
- **Run `alembic upgrade head` once per release**, as a separate step (PaaS "release command", a CI job, or a one-off container), never in every app instance's start-up.
- **Expand → migrate → contract** for breaking changes; `create index concurrently` inside `op.get_context().autocommit_block()`; `set lock_timeout = '5s'`.
- Add `uv run alembic check` to CI so a model change without a migration fails the build.

## 5. Security: passwords, sessions, current user

Ran on 2026-12-01.
```python
import hashlib
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import Depends, HTTPException, Request, Response, status
from pwdlib import PasswordHash
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from .config import Settings, get_settings
from .db import get_db
from .models import Session, User

password_hash = PasswordHash.recommended()  # Argon2id with the library's current parameters
COOKIE = "__Host-sid"


def utcnow() -> datetime:
    return datetime.now(UTC).replace(tzinfo=None)  # naive UTC; use timestamptz columns on Postgres in real schemas


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


async def create_session(db: AsyncSession, response: Response, user_id: uuid.UUID, settings: Settings) -> None:
    token = secrets.token_urlsafe(32)  # only the hash is stored
    db.add(Session(id_hash=_hash(token), user_id=user_id, expires_at=utcnow() + timedelta(days=settings.session_days)))
    await db.commit()
    response.set_cookie(COOKIE, token, max_age=settings.session_days * 86400,
                        httponly=True, secure=True, samesite="lax", path="/")


async def revoke_session(db: AsyncSession, request: Request, response: Response) -> None:
    token = request.cookies.get(COOKIE)
    if token:
        await db.execute(update(Session).where(Session.id_hash == _hash(token)).values(revoked_at=utcnow()))
        await db.commit()
    response.delete_cookie(COOKIE, path="/", secure=True, httponly=True, samesite="lax")


async def current_user(request: Request, db: Annotated[AsyncSession, Depends(get_db)]) -> User:
    token = request.cookies.get(COOKIE)
    if not token:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED)
    user = await db.scalar(
        select(User)
        .join(Session, Session.user_id == User.id)
        .where(Session.id_hash == _hash(token), Session.expires_at > utcnow(), Session.revoked_at.is_(None))
    )
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED)
    return user


CurrentUser = Annotated[User, Depends(current_user)]
Db = Annotated[AsyncSession, Depends(get_db)]
SettingsDep = Annotated[Settings, Depends(get_settings)]
```

Why this shape:
- **Opaque session token in an HttpOnly `__Host-` cookie; only its SHA-256 is stored.** A database leak doesn't leak usable sessions; sign-out and "sign out everywhere" are single `UPDATE`s.
- **`Secure` cookies need HTTPS.** The tests use `base_url="https://test"` for that reason; in local development run behind HTTPS (Caddy, `mkcert`) or relax `secure` only when `APP_ENV=development`.
- **CSRF:** `SameSite=Lax` blocks cross-site POSTs from other sites in modern browsers; for extra safety on cookie-authenticated state changes, also check the `Origin` header against your allowed origins or add a CSRF token. Pure bearer-token APIs (mobile, desktop) don't need CSRF protection.
- **Argon2id via pwdlib** with `verify_and_update`, so hashes are upgraded when parameters change.

## 6. Routers

### Auth

Ran on 2026-12-01.
```python
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from ..models import User
from ..ratelimit import rate_limit
from ..security import CurrentUser, Db, SettingsDep, create_session, password_hash, revoke_session

router = APIRouter(prefix="/v1/auth", tags=["auth"])
auth_limit = rate_limit("auth", per_minute=10)


class Credentials(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)


class Me(BaseModel):
    id: str
    email: str
    plan: str


# A real hash to compare against when the email doesn't exist, so timing doesn't reveal which emails are registered
_DUMMY_HASH = password_hash.hash("not-a-real-password-0000")


@router.post("/register", status_code=201, dependencies=[Depends(auth_limit)])
async def register(body: Credentials, response: Response, db: Db, settings: SettingsDep) -> Me:
    user = User(email=body.email.lower(), password_hash=password_hash.hash(body.password))
    db.add(user)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        # Production: send an email instead and return the same response as success, to avoid account enumeration
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")
    await create_session(db, response, user.id, settings)
    return Me(id=str(user.id), email=user.email, plan=user.plan)


@router.post("/login", dependencies=[Depends(auth_limit)])
async def login(body: Credentials, response: Response, db: Db, settings: SettingsDep) -> Me:
    user = await db.scalar(select(User).where(User.email == body.email.lower()))
    valid, new_hash = password_hash.verify_and_update(body.password, user.password_hash if user else _DUMMY_HASH)
    if not user or not valid:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    if new_hash:  # parameters upgraded since this hash was made
        user.password_hash = new_hash
        await db.commit()
    await create_session(db, response, user.id, settings)
    return Me(id=str(user.id), email=user.email, plan=user.plan)


@router.post("/logout", status_code=204)
async def logout(request: Request, response: Response, db: Db) -> None:
    await revoke_session(db, request, response)


@router.get("/me")
async def me(user: CurrentUser) -> Me:
    return Me(id=str(user.id), email=user.email, plan=user.plan)
```

The dummy-hash comparison keeps login timing similar whether or not the email exists. The 409 on duplicate registration is simple but reveals that an email is registered; production sign-up flows usually send a "you already have an account" email and return the same response as a new sign-up (see [[Transactional Email for Apps]]).

### Notes: owner-scoped queries, strict input, keyset pagination

Ran on 2026-12-01.
```python
import base64
import uuid
from datetime import datetime

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import and_, or_, select

from ..models import Note
from ..security import CurrentUser, Db

router = APIRouter(prefix="/v1/notes", tags=["notes"])


class NoteIn(BaseModel):
    model_config = ConfigDict(extra="forbid")  # {"title": "x", "user_id": "..."} -> 422 (mass assignment blocked)
    title: str = Field(min_length=1, max_length=200)
    body: str = Field(default="", max_length=20_000)


class NoteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    title: str
    body: str
    created_at: datetime


class Page(BaseModel):
    items: list[NoteOut]
    next_cursor: str | None


def _encode(n: Note) -> str:
    return base64.urlsafe_b64encode(f"{n.created_at.isoformat()}|{n.id}".encode()).decode()


def _decode(cursor: str) -> tuple[datetime, uuid.UUID]:
    try:
        ts, nid = base64.urlsafe_b64decode(cursor.encode()).decode().split("|")
        return datetime.fromisoformat(ts), uuid.UUID(nid)
    except ValueError:  # bad base64, bad UTF-8, wrong shape, bad date or UUID all raise ValueError subclasses
        raise HTTPException(400, "Invalid cursor") from None


@router.post("", status_code=201)
async def create_note(body: NoteIn, user: CurrentUser, db: Db) -> NoteOut:
    note = Note(user_id=user.id, **body.model_dump())
    db.add(note)
    await db.commit()
    await db.refresh(note)
    return NoteOut.model_validate(note)


@router.get("")
async def list_notes(user: CurrentUser, db: Db, limit: int = Query(20, ge=1, le=100), cursor: str | None = None) -> Page:
    q = select(Note).where(Note.user_id == user.id)  # owner filter on every query
    if cursor:
        ts, nid = _decode(cursor)
        q = q.where(or_(Note.created_at < ts, and_(Note.created_at == ts, Note.id < nid)))  # keyset pagination
    rows = list(await db.scalars(q.order_by(Note.created_at.desc(), Note.id.desc()).limit(limit + 1)))
    items = rows[:limit]
    return Page(items=[NoteOut.model_validate(n) for n in items],
                next_cursor=_encode(items[-1]) if len(rows) > limit else None)


@router.get("/{note_id}")
async def get_note(note_id: uuid.UUID, user: CurrentUser, db: Db) -> NoteOut:
    note = await db.scalar(select(Note).where(Note.id == note_id, Note.user_id == user.id))
    if note is None:
        raise HTTPException(404)  # same answer for "not yours" and "doesn't exist"
    return NoteOut.model_validate(note)


@router.delete("/{note_id}", status_code=204)
async def delete_note(note_id: uuid.UUID, user: CurrentUser, db: Db) -> None:
    note = await db.scalar(select(Note).where(Note.id == note_id, Note.user_id == user.id))
    if note is None:
        raise HTTPException(404)
    await db.delete(note)
    await db.commit()
```

Every query includes `Note.user_id == user.id`, and "not yours" returns 404 exactly like "doesn't exist" (OWASP API1, see [[API Security Hardening Checklist]]). Response models are separate classes, so ORM-only fields never leak.

### Rate limiting

Ran on 2026-12-01.
```python
import time
from collections import defaultdict

from fastapi import HTTPException, Request


class FixedWindowLimiter:
    """Per-process limiter. With several instances, swap the dict for Valkey/Redis INCR + EXPIRE."""

    def __init__(self, limit: int, window_s: int = 60) -> None:
        self.limit, self.window = limit, window_s
        self.counts: dict[tuple[str, int], int] = defaultdict(int)

    def hit(self, key: str) -> tuple[bool, int]:
        bucket = int(time.time() // self.window)
        if len(self.counts) > 100_000:  # drop old buckets so memory stays bounded
            self.counts = defaultdict(int, {k: v for k, v in self.counts.items() if k[1] == bucket})
        self.counts[(key, bucket)] += 1
        retry_after = self.window - int(time.time() % self.window)
        return self.counts[(key, bucket)] <= self.limit, retry_after


def rate_limit(name: str, per_minute: int):
    limiter = FixedWindowLimiter(per_minute)

    async def dependency(request: Request) -> None:
        # Behind a proxy, run uvicorn with --proxy-headers and --forwarded-allow-ips=<proxy IP> so this is the real client
        client = request.client.host if request.client else "unknown"
        ok, retry_after = limiter.hit(f"{name}:{client}")
        if not ok:
            raise HTTPException(429, "Too many requests", headers={"Retry-After": str(retry_after)})

    dependency.limiter = limiter  # type: ignore[attr-defined]  # exposed for tests
    return dependency
```

This per-process limiter is right for one instance. With several instances use a shared counter (Valkey/Redis `INCR` + `EXPIRE`, or `slowapi` with a Redis storage URI), and keep coarse limits at the edge (Cloudflare rules). Partition by user ID as well as IP for authenticated endpoints.

### Webhooks: raw body, signature, dedupe, enqueue

Ran on 2026-12-01 (tests sign payloads locally; no call to Stripe was made).
```python
import hashlib
import hmac
import json
import time

from fastapi import APIRouter, Request, Response
from sqlalchemy import select

from ..jobs import enqueue, job
from ..models import User, WebhookEvent
from ..security import Db, SettingsDep, utcnow

router = APIRouter(prefix="/v1/webhooks", tags=["webhooks"])


def verify_stripe_signature(raw: bytes, header: str, secret: str, tolerance: int = 300, now: float | None = None) -> bool:
    """Stripe-Signature: t=<unix>,v1=<hex>[,v1=...][,other entries]. Signed payload = f"{t}.{raw body}".
    In production prefer the official SDK (stripe.Webhook.construct_event); this shows what it does."""
    parts = [p.split("=", 1) for p in header.split(",") if "=" in p]
    ts = next((v for k, v in parts if k == "t"), None)
    sigs = [v for k, v in parts if k == "v1"]  # ignore v0 and unknown/debug entries
    if not ts or not ts.isdigit() or not sigs:
        return False
    expected = hmac.new(secret.encode(), f"{ts}.".encode() + raw, hashlib.sha256).hexdigest()
    if not any(hmac.compare_digest(expected, s) for s in sigs):
        return False
    return abs((now or time.time()) - int(ts)) <= tolerance


@router.post("/stripe")
async def stripe_webhook(request: Request, db: Db, settings: SettingsDep) -> Response:
    raw = await request.body()  # raw bytes: never parse before verifying
    if len(raw) > 512_000:
        return Response(status_code=413)
    if not verify_stripe_signature(raw, request.headers.get("stripe-signature", ""),
                                   settings.stripe_webhook_secret.get_secret_value()):
        return Response(status_code=400)
    event = json.loads(raw)
    if await db.get(WebhookEvent, event["id"]) is None:  # dedupe on event id
        db.add(WebhookEvent(id=event["id"], source="stripe", type=event["type"]))
        await enqueue(db, "stripe_event", {"id": event["id"]}, dedupe_key=f"stripe:{event['id']}")
        await db.commit()  # dedupe row + job commit together
    return Response(status_code=200)  # unknown event types also get 2xx


@job("stripe_event")
async def handle_stripe_event(db, payload: dict) -> None:
    # Real code: re-fetch the event and its objects from Stripe with the SDK, then recompute entitlements.
    # Demo: read the stored type and an email from a fixture-friendly lookup.
    evt = await db.get(WebhookEvent, payload["id"])
    if evt and evt.type == "checkout.session.completed" and evt.processed_at is None:
        user = await db.scalar(select(User).order_by(User.created_at).limit(1))
        if user:
            user.plan = "pro"
        evt.processed_at = utcnow()
        await db.commit()
```

The hand-written verifier shows exactly what Stripe's SDK does (`t` and `v1` entries, `{t}.{body}` HMAC-SHA256, constant-time compare, 5-minute tolerance, ignore `v0` and unknown entries). In production call `stripe.Webhook.construct_event(raw, sig_header, secret)` from the official SDK (stripe 17.1.0 on PyPI) and, in the worker, **re-fetch** the objects from Stripe before changing access. Full pattern, retries and reconciliation: [[Webhooks Receiving and Sending Reliably]] and [[Payments Backend Deep Dive - Stripe Paddle and Polar]].

## 7. Background jobs

Ran on 2026-12-01 on SQLite (the `with_for_update(skip_locked=True)` branch only activates on Postgres and was **not run**).
```python
"""A durable job queue in the app's own database (Postgres: FOR UPDATE SKIP LOCKED)."""
import asyncio
import json
import logging
from collections.abc import Awaitable, Callable
from datetime import timedelta

from sqlalchemy import select, update
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from .models import Job
from .security import utcnow

log = logging.getLogger("jobs")
Handler = Callable[[AsyncSession, dict], Awaitable[None]]
HANDLERS: dict[str, Handler] = {}


def job(kind: str):
    def register(fn: Handler) -> Handler:
        HANDLERS[kind] = fn
        return fn
    return register


async def enqueue(db: AsyncSession, kind: str, payload: dict, dedupe_key: str | None = None) -> None:
    """Call inside the same transaction as the business write; commit together."""
    ins = pg_insert if db.bind.dialect.name == "postgresql" else sqlite_insert
    stmt = ins(Job).values(kind=kind, payload=json.dumps(payload), dedupe_key=dedupe_key, run_at=utcnow())
    await db.execute(stmt.on_conflict_do_nothing(index_elements=["dedupe_key"]))


async def run_once(sessionmaker: async_sessionmaker[AsyncSession], batch: int = 10) -> int:
    """Claim up to `batch` due jobs and run them. Returns the number processed."""
    async with sessionmaker() as db:
        q = (select(Job).where(Job.done_at.is_(None), Job.run_at <= utcnow(), Job.attempts < Job.max_attempts,
                               (Job.locked_until.is_(None)) | (Job.locked_until < utcnow()))
             .order_by(Job.run_at).limit(batch))
        if db.bind.dialect.name == "postgresql":
            q = q.with_for_update(skip_locked=True)  # concurrent workers skip each other's rows
        jobs = list(await db.scalars(q))
        for j in jobs:
            j.locked_until, j.attempts = utcnow() + timedelta(minutes=5), j.attempts + 1
        await db.commit()

    for j in jobs:
        async with sessionmaker() as db:
            try:
                await HANDLERS[j.kind](db, json.loads(j.payload))
                await db.execute(update(Job).where(Job.id == j.id).values(done_at=utcnow(), locked_until=None))
            except Exception as exc:  # retry with exponential backoff; dead-letter once attempts hit max
                await db.rollback()
                log.exception("job failed", extra={"job_id": j.id, "kind": j.kind, "attempt": j.attempts})
                await db.execute(update(Job).where(Job.id == j.id).values(
                    locked_until=None, last_error=str(exc)[:2000],
                    run_at=utcnow() + timedelta(seconds=30 * 2 ** j.attempts)))
            await db.commit()
    return len(jobs)


async def worker_loop(sessionmaker: async_sessionmaker[AsyncSession], stop: asyncio.Event) -> None:
    while not stop.is_set():
        processed = await run_once(sessionmaker)
        if processed == 0:
            try:
                await asyncio.wait_for(stop.wait(), timeout=2)
            except TimeoutError:
                pass
```

Run the worker as a **separate process** from the same image (`python -m app.worker`), so web deploys and worker deploys are independent:

Not run — check before use.
```python
# app/worker.py
import asyncio, signal
from . import db as dbmod
from .config import get_settings
from .jobs import worker_loop
from .routers import webhooks  # noqa: F401  (imports register @job handlers)

async def main() -> None:
    dbmod.init_engine(get_settings().database_url)
    stop = asyncio.Event()
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGTERM, signal.SIGINT):
        try:
            loop.add_signal_handler(sig, stop.set)      # not available on Windows event loops; fine in Linux containers
        except NotImplementedError:
            pass
    await worker_loop(dbmod.SessionLocal, stop)
    await dbmod.engine.dispose()

if __name__ == "__main__":
    asyncio.run(main())
```

When to use a library instead:

| Library | Backend | Pick when |
|---|---|---|
| Hand-rolled table (above) | Postgres | Few job kinds, want full control and transactional enqueue |
| **Procrastinate** 3.12 | Postgres | Want retries, periodic tasks, queueing locks and a CLI without new infra |
| **arq** 0.28 | Redis/Valkey | Already running Redis; high throughput async jobs |
| Celery / Dramatiq / Taskiq | Redis or RabbitMQ | Large worker fleets, complex routing |
| `BackgroundTasks` (FastAPI built-in) | In-process | Only for work you can lose (cache warm-up); **never** for emails, payments or licences |

More on job rules (idempotency, dead letters, heartbeats): [[Background Jobs and Queues]].

## 8. The app: middleware, errors, health

Ran on 2026-12-01 (also served by Uvicorn: `/healthz/ready` → `{"ok":true}`, unauthenticated `/v1/notes` → `401` problem+json with `traceId`).
```python
import logging
import uuid
from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import db as dbmod
from .config import get_settings
from .routers import auth, notes, webhooks

structlog.configure(processors=[
    structlog.contextvars.merge_contextvars,
    structlog.processors.add_log_level,
    structlog.processors.TimeStamper(fmt="iso", utc=True),
    structlog.processors.JSONRenderer(),
])
log = structlog.get_logger()


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    dbmod.init_engine(settings.database_url)
    log.info("startup", env=settings.env)
    yield
    assert dbmod.engine is not None
    await dbmod.engine.dispose()  # graceful shutdown: close pooled connections on SIGTERM


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="Notes API",
        version="1.0.0",
        lifespan=lifespan,
        docs_url=None if settings.is_production else "/docs",  # no public docs in production
        redoc_url=None,
        openapi_url=None if settings.is_production else "/openapi.json",
    )
    app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_credentials=True,
                       allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"], allow_headers=["Content-Type"])

    @app.middleware("http")
    async def request_context(request: Request, call_next):
        request_id = request.headers.get("x-request-id") or uuid.uuid4().hex
        structlog.contextvars.clear_contextvars()
        structlog.contextvars.bind_contextvars(request_id=request_id, path=request.url.path)
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Cache-Control"] = response.headers.get("Cache-Control", "no-store")
        return response

    def problem(status: int, title: str, request: Request, **extra) -> JSONResponse:
        body = {"type": "about:blank", "title": title, "status": status,
                "traceId": structlog.contextvars.get_contextvars().get("request_id"), **extra}
        return JSONResponse(body, status_code=status, media_type="application/problem+json")

    @app.exception_handler(StarletteHTTPException)
    async def http_error(request: Request, exc: StarletteHTTPException):
        resp = problem(exc.status_code, str(exc.detail), request)
        for k, v in (exc.headers or {}).items():
            resp.headers[k] = v
        return resp

    @app.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError):
        errors = [{"loc": e["loc"], "msg": e["msg"], "type": e["type"]} for e in exc.errors()]
        return problem(422, "Invalid request", request, errors=errors)

    @app.exception_handler(Exception)
    async def unhandled(request: Request, exc: Exception):
        logging.getLogger("app").exception("unhandled error")
        return problem(500, "Internal Server Error", request)  # no stack trace to the client

    @app.get("/healthz/live", include_in_schema=False)
    async def live():
        return {"ok": True}

    @app.get("/healthz/ready", include_in_schema=False)
    async def ready():
        assert dbmod.engine is not None
        async with dbmod.engine.connect() as conn:
            await conn.execute(text("select 1"))
        return {"ok": True}

    app.include_router(auth.router)
    app.include_router(notes.router)
    app.include_router(webhooks.router)
    return app


app = create_app()
```

Order and choices:
- **`lifespan`** creates the engine at start-up and disposes it on shutdown (Uvicorn handles SIGTERM, finishes in-flight requests within its graceful timeout, then runs the lifespan exit).
- **Docs off in production** (`docs_url=None`, `openapi_url=None`), or move them behind admin auth. Generate the OpenAPI file in CI instead (`app.openapi()` dumped to JSON) for client generation.
- **CORS** with an explicit origin list; never `allow_origins=["*"]` with `allow_credentials=True`.
- **Request ID** bound into structlog contextvars and returned as `X-Request-ID`; the same ID appears as `traceId` in error bodies so users can quote it.
- **Error handlers** convert every error to `application/problem+json`; unhandled exceptions log the stack trace server-side and return a generic 500.

## 9. Tests

Ran on 2026-12-01: `uv run pytest -q` → **8 passed in 1.4 s** (Python 3.15.0, SQLite).
```python
import os

os.environ["APP_DATABASE_URL"] = "sqlite+aiosqlite:///./test.db"  # CI against Postgres: point this at a service container
os.environ["APP_STRIPE_WEBHOOK_SECRET"] = "whsec_test_secret"

import httpx
import pytest

from app import db as dbmod
from app.db import Base
from app.main import create_app


@pytest.fixture
async def app():
    from app.routers.auth import auth_limit
    auth_limit.limiter.counts.clear()  # fresh rate-limit window per test
    application = create_app()
    async with application.router.lifespan_context(application):
        async with dbmod.engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
            await conn.run_sync(Base.metadata.create_all)
        yield application


def _client(app) -> httpx.AsyncClient:
    # https base URL so the Secure cookie is sent back
    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="https://test")


@pytest.fixture
async def client(app):
    async with _client(app) as c:
        yield c


@pytest.fixture
def make_client(app):
    return lambda: _client(app)


async def signup(c: httpx.AsyncClient, email: str) -> None:
    r = await c.post("/v1/auth/register", json={"email": email, "password": "correct horse battery"})
    assert r.status_code == 201, r.text
```

```python
import hashlib
import hmac
import json
import time

from app import db as dbmod
from app.jobs import run_once
from tests.conftest import signup


async def test_health(client):
    assert (await client.get("/healthz/ready")).json() == {"ok": True}


async def test_register_login_me_logout(client):
    await signup(client, "a@example.com")
    assert (await client.get("/v1/auth/me")).json()["email"] == "a@example.com"
    assert (await client.post("/v1/auth/logout")).status_code == 204
    assert (await client.get("/v1/auth/me")).status_code == 401
    r = await client.post("/v1/auth/login", json={"email": "a@example.com", "password": "wrong password!!"})
    assert r.status_code == 401
    assert r.headers["content-type"].startswith("application/problem+json")


async def test_bola_other_users_note_is_404(make_client):
    async with make_client() as alice, make_client() as bob:
        await signup(alice, "alice@example.com")
        await signup(bob, "bob@example.com")
        note = (await alice.post("/v1/notes", json={"title": "secret"})).json()
        assert (await bob.get(f"/v1/notes/{note['id']}")).status_code == 404
        assert (await bob.delete(f"/v1/notes/{note['id']}")).status_code == 404
        assert (await alice.get(f"/v1/notes/{note['id']}")).status_code == 200


async def test_mass_assignment_rejected(client):
    await signup(client, "m@example.com")
    r = await client.post("/v1/notes", json={"title": "x", "user_id": "00000000-0000-0000-0000-000000000000"})
    assert r.status_code == 422


async def test_keyset_pagination(client):
    await signup(client, "p@example.com")
    for i in range(5):
        await client.post("/v1/notes", json={"title": f"n{i}"})
    first = (await client.get("/v1/notes", params={"limit": 2})).json()
    second = (await client.get("/v1/notes", params={"limit": 2, "cursor": first["next_cursor"]})).json()
    third = (await client.get("/v1/notes", params={"limit": 2, "cursor": second["next_cursor"]})).json()
    ids = [n["id"] for page in (first, second, third) for n in page["items"]]
    assert len(ids) == 5 and len(set(ids)) == 5 and third["next_cursor"] is None


async def test_login_rate_limited(client):
    statuses = [(await client.post("/v1/auth/login", json={"email": "x@example.com", "password": "nope nope nope"})).status_code
                for _ in range(12)]
    assert statuses.count(429) >= 1


def _stripe_sig(body: bytes, secret: str, ts: int | None = None) -> str:
    ts = ts or int(time.time())
    sig = hmac.new(secret.encode(), f"{ts}.".encode() + body, hashlib.sha256).hexdigest()
    return f"t={ts},v1={sig},v0=ignored"


async def test_webhook_verifies_dedupes_and_processes_once(client):
    await signup(client, "buyer@example.com")
    body = json.dumps({"id": "evt_1", "type": "checkout.session.completed"}).encode()
    for _ in range(3):  # provider retries the same event
        r = await client.post("/v1/webhooks/stripe", content=body,
                              headers={"stripe-signature": _stripe_sig(body, "whsec_test_secret")})
        assert r.status_code == 200
    assert await run_once(dbmod.SessionLocal) == 1  # one job despite three deliveries
    assert (await client.get("/v1/auth/me")).json()["plan"] == "pro"


async def test_webhook_rejects_bad_and_old_signatures(client):
    body = b'{"id":"evt_2","type":"x"}'
    bad = await client.post("/v1/webhooks/stripe", content=body, headers={"stripe-signature": _stripe_sig(body, "wrong")})
    old = await client.post("/v1/webhooks/stripe", content=body,
                            headers={"stripe-signature": _stripe_sig(body, "whsec_test_secret", int(time.time()) - 600)})
    tampered = await client.post("/v1/webhooks/stripe", content=body + b" ",
                                 headers={"stripe-signature": _stripe_sig(body, "whsec_test_secret")})
    assert (bad.status_code, old.status_code, tampered.status_code) == (400, 400, 400)
```

What the suite proves: sessions work end to end, sign-out revokes, wrong passwords give problem+json 401s, **user B gets 404 on user A's note** (BOLA), unknown fields are rejected (mass assignment), keyset pagination returns every row once, the login rate limit triggers, and a webhook delivered three times creates **one** job and one plan change, while bad, old and tampered signatures are rejected.

**Postgres in CI.** SQLite tests are fast but miss Postgres behaviour (`SKIP LOCKED`, `timestamptz`, constraint error codes, RLS). Run the same suite against Postgres in CI:

Not run — check before use.
```yaml
# .github/workflows/ci.yml (fragment)
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:18
        env: { POSTGRES_USER: app, POSTGRES_PASSWORD: app, POSTGRES_DB: app }
        ports: ["5432:5432"]
        options: >-
          --health-cmd "pg_isready -U app" --health-interval 5s --health-timeout 5s --health-retries 10
    env:
      APP_DATABASE_URL: postgresql+asyncpg://app:app@localhost:5432/app
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v7
      - run: uv sync --locked
      - run: uv run ruff check . && uv run ruff format --check .
      - run: uv run alembic upgrade head && uv run alembic check
      - run: uv run pytest -q
```

Make `conftest.py` respect an existing `APP_DATABASE_URL` (use `os.environ.setdefault`) so the same tests run on either backend; the demo hard-codes SQLite. `testcontainers` (4.15 on PyPI) is the alternative when you want each test session to start its own Postgres container. Action versions in the YAML are **unverified**.

## 10. Verifying OIDC/JWT tokens (mobile, desktop, third-party IdP)

Sessions suit your own web front end. Mobile and desktop clients, or users signed in through Auth0/Clerk/Supabase/Keycloak, send bearer tokens you verify against the issuer's JWKS.

Not run — check before use.
```python
# app/oidc.py — PyJWT with a cached JWKS client; plug in as a dependency on API routes
import jwt
from jwt import PyJWKClient
from fastapi import Depends, HTTPException, Request
from .config import get_settings

_jwks: PyJWKClient | None = None

def _client(issuer: str) -> PyJWKClient:
    global _jwks
    if _jwks is None:
        _jwks = PyJWKClient(f"{issuer.rstrip('/')}/.well-known/jwks.json", cache_keys=True)  # or read jwks_uri from discovery
    return _jwks

def bearer_identity(request: Request) -> dict:
    s = get_settings()
    auth = request.headers.get("authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(401)
    token = auth[7:]
    try:
        key = _client(s.oidc_issuer).get_signing_key_from_jwt(token).key
        claims = jwt.decode(token, key, algorithms=["RS256", "ES256"], audience=s.oidc_audience,
                            issuer=s.oidc_issuer, leeway=30, options={"require": ["exp", "iss", "aud", "sub"]})
    except jwt.PyJWTError:
        raise HTTPException(401) from None
    return {"issuer": claims["iss"], "subject": claims["sub"]}
```

Add `oidc_issuer` and `oidc_audience` to `Settings`. Then map `(issuer, subject)` to your own user row (unique constraint on the pair), never the email. Background and pitfalls: [[Auth Protocols OAuth OIDC JWT and Passkeys]] and [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]. Social login in a Python web app: `authlib` handles the OAuth2/OIDC code flow with PKCE and state for Starlette/FastAPI.

## 11. Async pitfalls specific to Python

| Trap | Symptom | Fix |
|---|---|---|
| Sync library inside `async def` (`requests`, `boto3`, sync DB drivers, `time.sleep`, heavy CPU) | All requests stall while one waits | Async libraries (httpx, asyncpg), or `await asyncio.to_thread(fn, ...)`, or declare the route with plain `def` so FastAPI runs it in a thread pool |
| Lazy-loading relationships in async SQLAlchemy | `MissingGreenlet` error | Eager-load (`selectinload`), or query explicitly; keep `expire_on_commit=False` |
| One `AsyncSession` shared across tasks | Random state errors | One session per request (dependency) and per job |
| Creating an engine per request | Connection storms | One engine per process (lifespan) |
| `asyncio.create_task` fire-and-forget in a route | Lost work on restart, swallowed exceptions | Durable job queue |
| Several Uvicorn workers + in-memory state (rate limits, caches, WebSocket rooms) | Inconsistent behaviour | Shared store (Valkey/Postgres) or one worker per container and scale containers |
| `datetime.utcnow()` | Deprecated since 3.12, naive time | `datetime.now(UTC)` |
| PgBouncer transaction pooling + asyncpg prepared statements | "prepared statement does not exist" errors | `connect_args={"statement_cache_size": 0}` (and SQLAlchemy's `prepared_statement_cache_size=0` in the URL) or a pooler with prepared-statement support (**verify** for your versions) |

## 12. Docker

Not run — check before use (no Docker on the test machine).
```dockerfile
# Multi-stage build with uv; non-root; no build tools in the final image
FROM python:3.13-slim AS build
COPY --from=ghcr.io/astral-sh/uv:0.13.2 /uv /usr/local/bin/uv
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project
COPY . .
RUN uv sync --locked --no-dev

FROM python:3.13-slim
RUN useradd --create-home --uid 10001 app
WORKDIR /app
COPY --from=build --chown=app:app /app /app
ENV PATH="/app/.venv/bin:$PATH" PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
USER app
EXPOSE 8080
# exec form so SIGTERM reaches uvicorn; trust forwarded headers only from the proxy network
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080", "--proxy-headers", "--forwarded-allow-ips", "172.16.0.0/12", "--timeout-graceful-shutdown", "20"]
```

Not run — check before use.
```yaml
# compose.yaml — API, worker, Postgres, Caddy; only Caddy publishes ports
services:
  api:
    image: ghcr.io/example/notes-api:${API_TAG}
    env_file: .env.production            # APP_DATABASE_URL, APP_STRIPE_WEBHOOK_SECRET, APP_ENV=production ...
    depends_on: { db: { condition: service_healthy } }
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8080/healthz/ready')"]
      interval: 10s
    restart: unless-stopped
  worker:
    image: ghcr.io/example/notes-api:${API_TAG}
    command: ["python", "-m", "app.worker"]
    env_file: .env.production
    depends_on: { db: { condition: service_healthy } }
    restart: unless-stopped
  migrate:
    image: ghcr.io/example/notes-api:${API_TAG}
    command: ["alembic", "upgrade", "head"]
    env_file: .env.production
    profiles: ["release"]                # run explicitly: docker compose --profile release run --rm migrate
  db:
    image: postgres:18
    environment: { POSTGRES_USER: app, POSTGRES_PASSWORD_FILE: /run/secrets/pg_password, POSTGRES_DB: app }
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck: { test: ["CMD-SHELL", "pg_isready -U app"], interval: 5s }
    secrets: [pg_password]
  caddy:
    image: caddy:2
    ports: ["80:80", "443:443"]
    volumes: [./Caddyfile:/etc/caddy/Caddyfile, caddy_data:/data]
volumes: { pgdata: {}, caddy_data: {} }
secrets: { pg_password: { file: ./secrets/pg_password } }
```

The Postgres 18 image's data directory layout changed relative to older images (**check** the image docs for the recommended volume path before first use). Deploy steps, VPS hardening and PaaS recipes: [[Deploying Backends Docker PaaS and VPS]].

**Workers and processes:** one Uvicorn process per container and scale containers is simplest. On a single VM, `--workers N` (roughly one per CPU core) is fine as long as nothing important is in process memory.

## 13. Deploy

| Platform | Web command | Worker | Migrations |
|---|---|---|---|
| VPS + Compose | `CMD` above | `worker` service | `docker compose --profile release run --rm migrate` before `up -d api worker` |
| Fly.io | `[processes] app = "uvicorn ..."` | `worker = "python -m app.worker"` | `[deploy] release_command = "alembic upgrade head"` |
| Railway / Render | Start command | Separate "worker"/"background worker" service | Pre-deploy command |
| Azure Container Apps | Container app | Second container app (min replicas 1) | ACA Job |

Never use sleeping free tiers for the API or the worker. Exact config keys per platform: **check** their docs.

## 14. Observability

Not run — check before use.
```bash
uv add opentelemetry-distro opentelemetry-exporter-otlp opentelemetry-instrumentation-fastapi \
       opentelemetry-instrumentation-sqlalchemy opentelemetry-instrumentation-httpx sentry-sdk
# Zero-code instrumentation; endpoint/headers from OTEL_EXPORTER_OTLP_* env vars
OTEL_SERVICE_NAME=notes-api opentelemetry-instrument uvicorn app.main:app --host 0.0.0.0 --port 8080
```

Not run — check before use.
```python
# In create_app(), before routes: errors to Sentry with release tagging, no PII by default
import sentry_sdk
sentry_sdk.init(dsn=settings.sentry_dsn, environment=settings.env, release=settings.app_version,
                traces_sample_rate=0.1, send_default_pii=False)
```

Add `trace_id`/`span_id` to structlog events (see the processor in [[Observability Logs Metrics Traces and Uptime]]), alert on 5xx rate, p95 latency, failed jobs and webhook signature failures, and put an external uptime check on `/healthz/ready`. sentry-sdk 3.x changed some APIs from 2.x; check the migration guide if copying older snippets (**unverified** details).

## Decision guide

| If… | Then… |
|---|---|
| You need typed JSON APIs, async, OpenAPI | FastAPI (this note) |
| You need an admin UI, forms and auth in one box | Django (+ Django admin); add Django Ninja or DRF for APIs |
| The API is tiny and synchronous | Flask or plain FastAPI with `def` routes |
| Team prefers one model class for DB and API | SQLModel, with separate create/read models |
| Heavy relational work and migrations | SQLAlchemy 2.1 + Alembic |
| Jobs with money or licences | Postgres queue or Procrastinate; never `BackgroundTasks` |
| Already run Redis/Valkey and need throughput | arq |
| Web app with your own front end | Server sessions (this note) |
| Mobile/desktop clients or hosted IdP | JWT verification against JWKS |
| CPU-heavy work (image processing, ML inference) | Separate worker process/pool; don't run it on the event loop |

## Worked example — this note's project, start to finish

**Goal:** go from an empty folder to a tested notes API on a VPS in one sitting.

1. `uv init`, add the dependencies (step 1). Copy `config.py`, `db.py`, `models.py`, `security.py`, `ratelimit.py`, `jobs.py`, the three routers and `main.py`.
2. `uv run alembic init -t async migrations`; apply the env.py edits; `alembic revision --autogenerate -m initial`; read the file; `alembic upgrade head`.
3. `uv run pytest -q` — the eight tests above must pass. Add a test for each new route: happy path, validation failure, other-user 404.
4. `uv run uvicorn app.main:app --reload` locally; try `/docs`.
5. Build the image in CI, push with the git SHA tag, run the `migrate` profile, then `docker compose up -d api worker`.
6. Point an uptime monitor at `/healthz/ready`, set `APP_ENV=production`, confirm `/docs` returns 404, sign up through the real domain, and check that the session cookie has `Secure; HttpOnly; SameSite=Lax`.
7. Stripe test mode: `stripe listen --forward-to https://api.example.com/v1/webhooks/stripe` is for local only; in production register the endpoint in the Dashboard and set `APP_STRIPE_WEBHOOK_SECRET`. Trigger a test event and watch one job run.

## Second worked example — discord.py bot + FastAPI dashboard API

**Situation (example):** a community bot written with discord.py needs a web dashboard for server admins (per-guild settings), Stripe-paid premium per server, and reminders. Architecture background: [[Discord Bot Architecture and Scaling]]; bot UX: [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

**Processes (same repo, same image, different commands):**

| Process | Runs | Talks to |
|---|---|---|
| `bot` | discord.py `commands.Bot` / `AutoShardedBot` | Discord gateway; Postgres; Valkey pub/sub |
| `api` | FastAPI (this note's skeleton) | Browser; Discord OAuth2; Stripe webhooks; Postgres; Valkey pub/sub |
| `worker` | The job loop | Postgres; Discord REST (bot token) for reminder messages |

**Shared models** live in `core/` (SQLAlchemy models + business functions such as `update_guild_settings(db, guild_id, actor_id, patch)`), imported by both bot and API so validation and audit logging can't drift.

Not run — check before use.
```python
# core/models.py — guild-scoped tables (Discord snowflakes are 64-bit: BigInteger)
from datetime import datetime

from sqlalchemy import BigInteger, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.db import Base, TimestampMixin

class Guild(TimestampMixin, Base):
    __tablename__ = "guilds"
    guild_id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    locale: Mapped[str] = mapped_column(String(10), default="en-US")
    mod_log_channel_id: Mapped[int | None] = mapped_column(BigInteger)
    premium_until: Mapped[datetime | None]

class Reminder(TimestampMixin, Base):
    __tablename__ = "reminders"
    id: Mapped[int] = mapped_column(primary_key=True)
    guild_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("guilds.guild_id", ondelete="CASCADE"))
    channel_id: Mapped[int] = mapped_column(BigInteger)
    user_id: Mapped[int] = mapped_column(BigInteger)
    due_at: Mapped[datetime]
    text: Mapped[str] = mapped_column(Text)
    sent_at: Mapped[datetime | None]
```

Not run — check before use.
```python
# api/routers/guilds.py — dashboard writes: path guild ID + live permission check + strict DTO + pub/sub invalidation
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field

router = APIRouter(prefix="/v1/guilds", tags=["guilds"])
MANAGE_GUILD = 1 << 5        # Discord permission bit for Manage Server

class SettingsIn(BaseModel):
    model_config = ConfigDict(extra="forbid")          # premium_until etc. are not editable here
    locale: str = Field(pattern=r"^[a-z]{2}(-[A-Z]{2})?$")
    mod_log_channel_id: str | None = Field(default=None, pattern=r"^\d{17,20}$")   # strings in JSON: JS loses 64-bit precision

async def assert_can_manage(discord_user_id: int, guild_id: int) -> None:
    perms = await discord_member_permissions(guild_id, discord_user_id)   # bot REST call, cached ~30 s; None if bot not in guild
    if perms is None or not (perms & MANAGE_GUILD or perms & (1 << 3)):  # Manage Server or Administrator
        raise HTTPException(404)                                        # don't reveal which guilds exist

@router.put("/{guild_id}/settings")
async def put_settings(guild_id: int, body: SettingsIn, user: CurrentUser, db: Db, redis: Redis) -> dict:
    await assert_can_manage(user.discord_id, guild_id)
    await update_guild_settings(db, guild_id, actor_id=user.discord_id, patch=body.model_dump(exclude_unset=True))
    await redis.publish("guild-settings", str(guild_id))               # bot shards drop their cached copy
    return {"ok": True}
```

Not run — check before use.
```python
# bot/main.py — discord.py: subscribe to invalidations; read settings through a short TTL cache
import asyncio, discord
from discord.ext import commands
from redis.asyncio import Redis

intents = discord.Intents.default()                    # no privileged intents unless a feature needs them
bot = commands.AutoShardedBot(command_prefix=commands.when_mentioned, intents=intents)
settings_cache: dict[int, tuple[float, dict]] = {}

async def listen_for_invalidations(redis: Redis) -> None:
    pubsub = redis.pubsub()
    await pubsub.subscribe("guild-settings")
    async for msg in pubsub.listen():
        if msg["type"] == "message":
            settings_cache.pop(int(msg["data"]), None)

@bot.event
async def setup_hook() -> None:                         # discord.py 2.x hook for background tasks
    bot.loop.create_task(listen_for_invalidations(Redis.from_url("redis://cache:6379/0")))

@bot.tree.command(name="remind", description="Remind you later")
async def remind(interaction: discord.Interaction, minutes: int, text: str) -> None:
    async with SessionLocal() as db:
        db.add(Reminder(guild_id=interaction.guild_id, channel_id=interaction.channel_id,
                        user_id=interaction.user.id, due_at=utcnow() + timedelta(minutes=minutes), text=text[:500]))
        await db.commit()
    await interaction.response.send_message(f"OK, in {minutes} min.", ephemeral=True)   # answer within 3 s
```

**The rest of the flow:**
1. **Dashboard login:** Discord OAuth2 authorization code flow (scopes `identify guilds`, `state` + PKCE) handled by `authlib` or a small handler in the API; then this note's server-side session. Users table keyed by `discord_id` (BigInteger, unique).
2. **Premium:** Stripe Checkout with `metadata.guild_id`; the webhook route above enqueues; the job re-fetches the subscription and sets `guilds.premium_until` with a "newer than" guard ([[Webhooks Receiving and Sending Reliably]], second worked example).
3. **Reminders:** the worker claims due reminders with `SKIP LOCKED` and posts with Discord REST (`POST /channels/{id}/messages` with the bot token, via `httpx` with timeouts and 429 handling) so it doesn't depend on which shard owns the guild ([[Background Jobs and Queues]]).
4. **Tests:** `assert_can_manage` with permission fixtures; dashboard routes with httpx (other guild → 404, missing Manage Server → 404, unknown field → 422); the bot's command functions called with a fake `Interaction`.
5. **Privacy:** store IDs not usernames, no message content, purge a guild's data 30 days after the bot leaves ([[GDPR and Data Protection for Small Apps]]).

## Mobile app variant (short)

For an Expo/native app, swap cookie sessions for **bearer tokens**: either your IdP's access tokens verified with section 10, or your own short-lived access token (JWT, 15 min) plus a rotating refresh token stored hashed in the DB. Add `POST /v1/devices` for push tokens (APNs/FCM) and send pushes from the job queue. In-app purchase receipts are validated server-side (App Store Server API, Google Play Developer API) before granting anything; see [[Game Backends beyond Roblox]] and [[Auth Protocols OAuth OIDC JWT and Passkeys]].

## What great looks like

| Area | Acceptance check |
|---|---|
| Reproducible | `uv.lock` committed; CI uses `uv sync --locked`; image built only in CI and tagged with the git SHA |
| Config | All settings typed in `Settings`; app refuses to start with missing/invalid values; secrets are `SecretStr` |
| Validation | Every input model has `extra="forbid"` and length/range limits; query params bounded (`le=100`) |
| AuthZ | Every route requires auth unless on an explicit public list; every query on user data filters by owner/tenant; tests prove 404 for other users |
| Errors | All errors are problem+json with `traceId`; no stack traces or SQL in responses |
| Async hygiene | No sync I/O in `async def` routes (grep for `requests.`, `time.sleep`, `boto3` in async code); one engine per process |
| Data | Alembic migrations reviewed, `alembic check` in CI, applied once per release; Postgres used in CI |
| Jobs | Anything involving money, email or external APIs goes through the durable queue; handlers idempotent; dead letters alerted |
| Webhooks | Raw body verified, deduped, enqueued, 2xx fast; reconciliation job exists |
| Limits | Rate limits on auth and expensive routes; body size limited at the proxy |
| Ops | JSON logs with request IDs, OTel traces, Sentry, `/healthz/live` + `/healthz/ready`, graceful shutdown, non-root image |
| Quality gates | ruff (lint + format) and mypy (or pyright) pass in CI; tests cover happy path, validation, authz per route |

## Pitfalls
- **Returning ORM objects directly** (or SQLModel table models) leaks fields. Fix: response models.
- **`BackgroundTasks` for important work.** Lost on restart. Fix: durable queue.
- **`allow_origins=["*"]` with credentials.** Fix: explicit origins.
- **Validating webhooks after `await request.json()`.** Fix: `await request.body()` first.
- **Migrations at start-up** in every replica. Fix: release step.
- **SQLite-only test suites** missing Postgres behaviour. Fix: Postgres in CI.
- **String-typed timestamps compared across formats** (the pagination bug found while testing this note). Fix: one datetime representation; typed `timestamptz` on Postgres.
- **Forgetting `--proxy-headers`/`--forwarded-allow-ips`** behind a proxy: every client looks like the proxy, so rate limits hit everyone at once. Fix: trust only the proxy's address.
- **Pinning `fastapi` loosely** (`>=0.100`): 0.x minors can break. Fix: pin the minor, upgrade deliberately.

## Checklist
- [ ] `uv.lock` committed; `uv sync --locked` in CI and Docker
- [ ] `Settings` covers every env var; production values set via secret store
- [ ] Input models strict; response models separate
- [ ] Owner/tenant filter in every query; BOLA tests
- [ ] Sessions: `__Host-` cookie, hashed tokens, revocation, rate-limited login
- [ ] Alembic: autogenerate reviewed, `alembic check` in CI, release-step upgrade
- [ ] Worker process running the durable queue; dead-letter alert
- [ ] Webhooks verified on raw body, deduped, reconciled
- [ ] problem+json errors with `traceId`; docs disabled in production
- [ ] Non-root image, health checks, graceful shutdown, proxy headers configured
- [ ] Logs, traces, Sentry, uptime check; backups ([[Backups and Disaster Recovery]])

## Quick reference

| Task | Command / API |
|---|---|
| New project | `uv init`, `uv add ...`, `uv add --dev ...` |
| Run dev server | `uv run uvicorn app.main:app --reload` |
| Tests | `uv run pytest -q` |
| Lint / format | `uv run ruff check .` / `uv run ruff format .` |
| New migration | `uv run alembic revision --autogenerate -m "msg"` |
| Apply / check migrations | `uv run alembic upgrade head` / `uv run alembic check` |
| Strict model | `model_config = ConfigDict(extra="forbid")` |
| Dependency alias | `Db = Annotated[AsyncSession, Depends(get_db)]` |
| Async SQL | `await db.scalar(select(X).where(...))`, `await db.scalars(...)`, `await db.execute(update(X)...)` |
| Run blocking code | `await asyncio.to_thread(fn, *args)` |
| In-process test client | `httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="https://test")` |
| Lifespan in tests | `async with app.router.lifespan_context(app): ...` |

## FAQ

**FastAPI or Django in 2026?** FastAPI for JSON APIs with async and typed models; Django when you want the admin, ORM, auth and templates out of the box (great for back-offices and content sites). They can share a Postgres database if one owns the migrations.

**Is FastAPI fast enough?** For typical CRUD APIs, the database dominates. One Uvicorn process handles hundreds to low thousands of simple requests per second; scale with processes/containers. CPU-heavy endpoints should hand work to a worker.

**Why still 0.x?** FastAPI has kept 0.x versioning for years; treat minor bumps as potentially breaking, read the release notes, and pin.

**Pydantic v1 code I found online?** Translate: `class Config` → `model_config = ConfigDict(...)`, `.dict()` → `.model_dump()`, `@validator` → `@field_validator`, `orm_mode` → `from_attributes`.

**Sync or async routes?** Async when you use async libraries end to end (asyncpg, httpx). If a dependency is sync-only, write that route as plain `def` (FastAPI runs it in a thread pool) rather than calling sync code from `async def`.

**How do I share types with a TypeScript front end?** Export the OpenAPI document in CI and generate a client (`openapi-typescript`, Orval, Kiota). Keep `operation_id`s stable.

**Where do UK/EU/US privacy duties land in this code?** Data export (`GET /v1/me/export`), deletion (`DELETE /v1/me` → deletion job across DB, files, IdP), retention jobs and consent records — the same engineering for all three regimes. See [[GDPR and Data Protection for Small Apps]].

**Can this back a Roblox game?** Roblox server Scripts can call it via `HttpService` for web-visible features (leaderboards, cross-game data); keep Roblox DataStores as the primary game store. See [[Game Backends beyond Roblox]].

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `from pydantic import BaseSettings` (v1 import) | `from pydantic_settings import BaseSettings` |
| `Base = declarative_base()` and `session.query(...)` (1.x style) | `DeclarativeBase`, `Mapped[]`, `select()` |
| `create_engine` (sync) used from async routes | `create_async_engine` + `AsyncSession` |
| `@app.on_event("startup")` | `lifespan` context manager |
| `TestClient` with an async DB engine created on another event loop | httpx `AsyncClient` + `ASGITransport` inside the same loop, lifespan entered in the fixture |
| `jwt.decode(token, options={"verify_signature": False})` | Verify with JWKS, pinned algorithms, audience and issuer |
| `passlib` for password hashing | pwdlib (Argon2id) or argon2-cffi directly; passlib is unmaintained (**verify**) |
| Storing raw session tokens | Store a hash |
| One giant `main.py` | Routers per feature, core logic in services |
| `pip install` without a lockfile in Docker | `uv sync --locked` |

## Unverified / changes fast
- Everything in the versions table changes monthly; re-check PyPI before starting.
- Postgres code paths (asyncpg, `SKIP LOCKED`, pool settings), the Docker/Compose files and the CI YAML were **not run**.
- `uuid.uuid7()` availability in the Python standard library (3.14+ as remembered).
- Postgres 18 Docker image volume path change; GitHub Action versions; PaaS config keys.
- PgBouncer/asyncpg prepared-statement settings for current versions.
- sentry-sdk 3.x API changes; OpenTelemetry Python package names (still `0.x b` versions).
- discord.py API details used in the second example (`setup_hook`, `AutoShardedBot`, app commands) — check the current discord.py docs.
- Whether passlib is still unmaintained in late 2026.

## Real-world references
- [[Reference Repos - Backends and APIs]] — study real backends before copying patterns.
- [[Architecture Case Studies - Web, Backend and SaaS]] — how larger products structured their services.
- FastAPI docs — https://fastapi.tiangolo.com/
- SQLAlchemy 2.1 asyncio docs — https://docs.sqlalchemy.org/en/21/orm/extensions/asyncio.html
- Alembic docs — https://alembic.sqlalchemy.org/
- uv docs (Docker guide) — https://docs.astral.sh/uv/guides/integration/docker/
- pwdlib — https://frankie567.github.io/pwdlib/

## Sources
- PyPI JSON API (`https://pypi.org/pypi/<package>/json`) — all versions in the table, checked 2026-12-01.
- Local run, 2026-12-01: uv 0.13.2, Python 3.15.0 (Windows), FastAPI 0.165.0, Pydantic 2.14.4, SQLAlchemy 2.1.9, asyncpg 0.32.0 installed; `pytest` 8 passed; `alembic revision --autogenerate`, `upgrade head`, `check` passed on SQLite; Uvicorn served `/healthz/ready` and a problem+json 401; `ruff check` clean on `app/` and `tests/`.
- https://docs.stripe.com/webhooks — signature header format, tolerance, `v0`/debug entries (read 2026-12-01).

## Related
- [[Backend & Data MOC]] · [[Choosing a Backend as a Solo Dev]] · [[ASP.NET Core Minimal API Zero to Deployed]] · [[Node and TypeScript APIs with Hono and Fastify]]
- [[Schema Design Indexes and Migrations]] · [[Background Jobs and Queues]] · [[Webhooks Receiving and Sending Reliably]] · [[API Security Hardening Checklist]]
- [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[Deploying Backends Docker PaaS and VPS]] · [[Observability Logs Metrics Traces and Uptime]]
- [[Discord Bot Architecture and Scaling]] · [[Python for Tools and Automation]] · [[Test Runners per Language Compared]]
