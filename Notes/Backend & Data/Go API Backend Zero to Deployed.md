---
created: 2026-12-01
updated: 2026-12-01
tags: [software, backend, go, golang, api, postgres, pgx, sqlc, docker]
source: claude-chat
cssclasses: [sec-backend]
type: walkthrough
summary: "A complete Go 1.27 HTTP API from empty folder to production: standard-library routing (method + path patterns), project layout, validated config, pgx v5 pool + sqlc + goose migrations, RFC 9457 errors, OIDC/JWT verification, per-user rate limits, keyset paging, idempotency keys, webhook signature checks, a Postgres skip-locked worker, slog JSON logs and OpenTelemetry, graceful shutdown, tests with httptest and Testcontainers, a distroless Dockerfile and deploy options; plus a Discord interactions endpoint example."
use-when: ["building a backend API in Go", "choosing Go over .NET, Node or Python for a small service", "setting up pgx, sqlc and migrations in Go", "writing a Go service that is safe to run on several instances", "deploying a single static Go binary in a tiny container", "receiving Discord interactions or webhooks in Go"]
stack: [go, net-http, pgx, sqlc, goose, postgres, docker, opentelemetry, slog]
level: intermediate
verified: 2026-12-01
---

# Go API Backend Zero to Deployed

> [!summary] TL;DR
> - **Go 1.27** (released 2026-08-19) is current; 1.28 is due around February 2027. The standard library's `net/http.ServeMux` has method and wildcard patterns (`"GET /v1/items/{id}"`) since 1.22, so **no router framework is required**. Chi or Echo are fine if you want middleware ecosystems.
> - Data layer: **pgx v5** (`pgxpool`) + **sqlc** (type-safe Go generated from SQL) + **goose** or **Atlas** migrations. No ORM needed; GORM/ent only if you want one.
> - Ship a **single static binary** in a distroless or `scratch` image (~15–25 MB). Startup in milliseconds, memory 20–60 MB idle.
> - Production basics: **`log/slog` JSON logs**, `http.Server` timeouts, graceful shutdown on SIGTERM, `context` deadlines on every DB call, RFC 9457 problem+json errors, per-user rate limits, idempotency keys on POSTs that charge or create.
> - Background work: a **Postgres `FOR UPDATE SKIP LOCKED` worker** in the same binary (or **River**, a Go Postgres job queue) — no Redis needed.
> - Tests: `httptest` for handlers, **Testcontainers for Go** for real Postgres, `go test -race` in CI, `govulncheck` for dependencies.

## Use this note when
- Starting a backend API, webhook receiver, licence server, game-backend helper or bot backend in Go.
- You want a small, fast, low-memory service on a cheap VPS or scale-to-zero platform.
- Wrong note? Picking a language at all: [[Choosing a Backend as a Solo Dev]]. The same walkthrough in other stacks: [[ASP.NET Core Minimal API Zero to Deployed]], [[Python FastAPI Backend Zero to Deployed]], [[Node and TypeScript APIs with Hono and Fastify]]. Go for CLIs: [[Go for Tools and CLIs]]. Deploy platforms in depth: [[Deploying Backends Docker PaaS and VPS]].

## Why Go (and why not)

| Strength | Detail |
|---|---|
| Deploy | One static binary, cross-compiles with `GOOS/GOARCH`, tiny images |
| Performance | Fast enough for nearly any indie backend; low and predictable memory |
| Concurrency | Goroutines and channels; every request already runs in its own goroutine |
| Standard library | HTTP server, TLS, JSON, crypto, `slog`, `testing`, `embed` — few dependencies |
| Stability | Go 1 compatibility promise; code from years ago still compiles |
| Tooling | `go fmt`, `go vet`, `go test -race`, `govulncheck`, `go fix` modernizers built in |

| Weakness | Mitigation |
|---|---|
| Verbose error handling | Small helpers; accept it — explicit errors are easy to audit |
| No ORM-style migrations from models | sqlc + SQL migrations (most teams find this a plus) |
| Smaller ecosystem for SaaS glue than Node/.NET (payments SDKs exist: Stripe Go is official) | Check SDK availability before choosing (Paddle/Polar Go SDKs — check) |
| Generics came late; generic methods only in 1.27 | Use them sparingly |

Pick Go when the service is mostly I/O and SQL, you want a tiny deploy, or you're writing infrastructure-ish pieces (proxies, ingest, licence checks, game helpers). Pick .NET/Node/Python when you need a big framework (Identity, admin UIs, ML libraries) or the team already knows it.

## Project layout

```text
licence-api/
  cmd/api/main.go                 # wiring: config, pool, server, worker, shutdown
  internal/
    config/config.go              # env parsing + validation
    httpapi/                      # handlers, middleware, routes, errors
      routes.go
      middleware.go
      problems.go
      licences.go
      webhooks.go
    auth/oidc.go                  # JWT verification
    store/                        # sqlc output + hand-written tx helpers
      queries/*.sql
      db.go (generated), models.go (generated), licences.sql.go (generated)
    jobs/worker.go                # skip-locked worker
  migrations/                     # goose SQL migrations
    00001_init.sql
  sqlc.yaml
  Dockerfile
  compose.yaml
  go.mod
```

`internal/` stops other modules importing your packages. Keep `main.go` as the only place that knows about every package (the composition root). See [[Composition Roots and Dependency Injection Design]].

## Step 1: module and dependencies

Not run — check before use. Versions: check `go list -m -versions` for each module.

```bash
mkdir licence-api && cd licence-api
go mod init example.com/licence-api
go get github.com/jackc/pgx/v5@latest
go get github.com/pressly/goose/v3@latest
go get github.com/coreos/go-oidc/v3@latest
go get golang.org/x/time/rate@latest
go get github.com/google/uuid@latest
go get go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp@latest
go install github.com/sqlc-dev/sqlc/cmd/sqlc@latest
go install golang.org/x/vuln/cmd/govulncheck@latest
```

`go.mod` first lines:

```text
module example.com/licence-api

go 1.27
```

Declaring `go 1.27` opts into 1.27 language features and behaviours (e.g. tidy merging duplicate require blocks, goroutine labels in tracebacks).

## Step 2: config with validation

```go
// internal/config/config.go — Not run — check before use.
package config

import (
	"errors"
	"fmt"
	"os"
	"strconv"
	"time"
)

type Config struct {
	Addr            string
	DatabaseURL     string
	OIDCIssuer      string
	OIDCAudience    string
	WebhookSecret   string
	ShutdownTimeout time.Duration
	Env             string // "dev" | "prod"
	MaxDBConns      int32
}

func Load() (Config, error) {
	c := Config{
		Addr:            getenv("ADDR", ":8080"),
		DatabaseURL:     os.Getenv("DATABASE_URL"),
		OIDCIssuer:      os.Getenv("OIDC_ISSUER"),
		OIDCAudience:    os.Getenv("OIDC_AUDIENCE"),
		WebhookSecret:   os.Getenv("WEBHOOK_SECRET"),
		ShutdownTimeout: 20 * time.Second,
		Env:             getenv("APP_ENV", "dev"),
		MaxDBConns:      10,
	}
	if v := os.Getenv("DB_MAX_CONNS"); v != "" {
		n, err := strconv.Atoi(v)
		if err != nil || n < 1 || n > 200 {
			return c, fmt.Errorf("DB_MAX_CONNS invalid: %q", v)
		}
		c.MaxDBConns = int32(n)
	}
	var errs []error
	if c.DatabaseURL == "" {
		errs = append(errs, errors.New("DATABASE_URL is required"))
	}
	if c.Env == "prod" {
		if c.OIDCIssuer == "" || c.OIDCAudience == "" {
			errs = append(errs, errors.New("OIDC_ISSUER and OIDC_AUDIENCE are required in prod"))
		}
		if len(c.WebhookSecret) < 32 {
			errs = append(errs, errors.New("WEBHOOK_SECRET must be at least 32 chars in prod"))
		}
	}
	return c, errors.Join(errs...)
}

func getenv(k, def string) string {
	if v, ok := os.LookupEnv(k); ok {
		return v
	}
	return def
}
```

Secrets come from the platform's secret store or a mounted file, never from the repo. Fail fast at startup if config is wrong.

## Step 3: schema and migrations (goose)

```sql
-- migrations/00001_init.sql — Not run — check before use.
-- +goose Up
create table customers (
  id          uuid primary key,
  subject     text not null unique,         -- OIDC "sub"
  email       text not null,
  created_at  timestamptz not null default now()
);

create table licences (
  id            uuid primary key,
  customer_id   uuid not null references customers(id),
  product       text not null,
  key_hash      bytea not null unique,      -- store a hash, show the key once
  status        text not null default 'active' check (status in ('active','revoked','expired')),
  max_devices   int  not null default 3 check (max_devices between 1 and 100),
  expires_at    timestamptz,
  created_at    timestamptz not null default now()
);
create index licences_customer_created_idx on licences (customer_id, created_at desc, id desc);

create table activations (
  licence_id   uuid not null references licences(id) on delete cascade,
  device_id    text not null,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (licence_id, device_id)
);

create table idempotency_keys (
  customer_id uuid not null,
  key         text not null,
  request_hash bytea not null,
  status      int,
  response    jsonb,
  created_at  timestamptz not null default now(),
  primary key (customer_id, key)
);

create table jobs (
  id          bigserial primary key,
  kind        text not null,
  payload     jsonb not null,
  run_at      timestamptz not null default now(),
  attempts    int not null default 0,
  max_attempts int not null default 10,
  last_error  text,
  locked_at   timestamptz,
  done_at     timestamptz
);
create index jobs_ready_idx on jobs (run_at) where done_at is null;

create table webhook_events (
  provider    text not null,
  event_id    text not null,
  received_at timestamptz not null default now(),
  primary key (provider, event_id)
);

-- +goose Down
drop table webhook_events, jobs, idempotency_keys, activations, licences, customers;
```

Run migrations as a **separate step** before the new version starts (a one-off container, a CI job, or `goose up` in a release command), not in every replica's startup. Embedding migrations is fine: `//go:embed migrations/*.sql` and `goose.SetBaseFS`. Zero-downtime rules (expand → migrate → contract): [[Schema Design Indexes and Migrations]].

## Step 4: queries with sqlc

```yaml
# sqlc.yaml
version: "2"
sql:
  - engine: "postgresql"
    queries: "internal/store/queries"
    schema: "migrations"
    gen:
      go:
        package: "store"
        out: "internal/store"
        sql_package: "pgx/v5"
        emit_json_tags: true
        emit_pointers_for_null_types: true
        overrides:
          - db_type: "uuid"
            go_type: "github.com/google/uuid.UUID"
          - db_type: "timestamptz"
            go_type: "time.Time"
```

```sql
-- internal/store/queries/licences.sql — Not run — check before use.

-- name: UpsertCustomer :one
insert into customers (id, subject, email)
values ($1, $2, $3)
on conflict (subject) do update set email = excluded.email
returning *;

-- name: ListLicences :many
select id, product, status, max_devices, expires_at, created_at
from licences
where customer_id = sqlc.arg(customer_id)
  and (sqlc.narg(cursor_created)::timestamptz is null
       or (created_at, id) < (sqlc.narg(cursor_created)::timestamptz, sqlc.narg(cursor_id)::uuid))
order by created_at desc, id desc
limit sqlc.arg(page_size);

-- name: GetLicenceForCustomer :one
select * from licences where id = $1 and customer_id = $2;

-- name: CountActivations :one
select count(*) from activations where licence_id = $1;

-- name: LockLicence :one
select * from licences where id = $1 and customer_id = $2 for update;

-- name: InsertActivation :exec
insert into activations (licence_id, device_id) values ($1, $2)
on conflict (licence_id, device_id) do update set last_seen_at = now();

-- name: EnqueueJob :exec
insert into jobs (kind, payload, run_at) values ($1, $2, coalesce(sqlc.narg(run_at)::timestamptz, now()));

-- name: InsertWebhookEvent :execrows
insert into webhook_events (provider, event_id) values ($1, $2) on conflict do nothing;
```

`sqlc generate` writes `Queries` with typed methods (`q.ListLicences(ctx, store.ListLicencesParams{...})`). Every query is checked against the schema at generate time — typos in column names fail the build, not production. Run `sqlc vet` / `sqlc diff` in CI.

## Step 5: the pool

```go
// internal/store/pool.go — Not run — check before use.
package store

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

func NewPool(ctx context.Context, url string, maxConns int32) (*pgxpool.Pool, error) {
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, fmt.Errorf("parse db url: %w", err)
	}
	cfg.MaxConns = maxConns                 // instances × MaxConns < max_connections - headroom
	cfg.MinConns = 1
	cfg.MaxConnLifetime = 30 * time.Minute  // rotate connections (failovers, DNS changes)
	cfg.MaxConnIdleTime = 5 * time.Minute
	cfg.HealthCheckPeriod = 30 * time.Second
	cfg.ConnConfig.RuntimeParams["application_name"] = "licence-api"
	cfg.ConnConfig.RuntimeParams["statement_timeout"] = "5000" // ms; long queries die instead of piling up
	// Behind PgBouncer in transaction mode on an old version, use simple protocol:
	// cfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol

	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, err
	}
	pingCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	if err := pool.Ping(pingCtx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("db ping: %w", err)
	}
	return pool, nil
}

// InTx runs fn in a transaction with sqlc Queries bound to it.
func InTx(ctx context.Context, pool *pgxpool.Pool, fn func(q *Queries) error) error {
	return pgx.BeginFunc(ctx, pool, func(tx pgx.Tx) error { return fn(New(tx)) })
}
```

Pool sizing, PgBouncer modes and read replicas: [[Read Replicas, Connection Pooling and Multi-Region Postgres]].

## Step 6: errors as RFC 9457 problem+json

```go
// internal/httpapi/problems.go — Not run — check before use.
package httpapi

import (
	"encoding/json"
	"errors"
	"net/http"
)

type Problem struct {
	Type     string            `json:"type,omitempty"`
	Title    string            `json:"title"`
	Status   int               `json:"status"`
	Detail   string            `json:"detail,omitempty"`
	Instance string            `json:"instance,omitempty"`
	Errors   map[string]string `json:"errors,omitempty"`
	TraceID  string            `json:"traceId,omitempty"`
}

func (p *Problem) Error() string { return p.Title }

var (
	ErrNotFound     = &Problem{Title: "Not found", Status: http.StatusNotFound}
	ErrUnauthorized = &Problem{Title: "Unauthorized", Status: http.StatusUnauthorized}
	ErrForbidden    = &Problem{Title: "Forbidden", Status: http.StatusForbidden}
	ErrConflict     = &Problem{Title: "Conflict", Status: http.StatusConflict}
	ErrTooMany      = &Problem{Title: "Too many requests", Status: http.StatusTooManyRequests}
)

func Invalid(fields map[string]string) *Problem {
	return &Problem{Title: "Validation failed", Status: http.StatusUnprocessableEntity, Errors: fields}
}

// handlerFunc lets handlers return errors instead of writing them.
type handlerFunc func(w http.ResponseWriter, r *http.Request) error

func (a *API) wrap(h handlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		err := h(w, r)
		if err == nil {
			return
		}
		var p *Problem
		if !errors.As(err, &p) {
			a.log.ErrorContext(r.Context(), "unhandled error", "err", err, "path", r.URL.Path)
			p = &Problem{Title: "Internal server error", Status: http.StatusInternalServerError}
		}
		cp := *p
		cp.Instance = r.URL.Path
		cp.TraceID = traceID(r.Context())
		writeJSON(w, cp.Status, cp, "application/problem+json")
	}
}

func writeJSON(w http.ResponseWriter, status int, v any, contentType ...string) {
	ct := "application/json"
	if len(contentType) > 0 {
		ct = contentType[0]
	}
	w.Header().Set("Content-Type", ct)
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func decodeJSON(r *http.Request, v any, maxBytes int64) error {
	r.Body = http.MaxBytesReader(nil, r.Body, maxBytes)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields() // blocks mass-assignment style surprises
	if err := dec.Decode(v); err != nil {
		return &Problem{Title: "Malformed JSON", Status: http.StatusBadRequest, Detail: err.Error()}
	}
	if dec.More() {
		return &Problem{Title: "Malformed JSON", Status: http.StatusBadRequest, Detail: "single JSON object expected"}
	}
	return nil
}
```

Go 1.27 also ships **`encoding/json/v2`** (no longer behind `GOEXPERIMENT`), with stricter defaults and better performance. `encoding/json` (v1) remains supported; migrate deliberately and test edge cases (case-insensitive field matching and nil-slice encoding differ).

## Step 7: authentication (OIDC access tokens)

```go
// internal/auth/oidc.go — Not run — check before use.
package auth

import (
	"context"
	"errors"
	"net/http"
	"strings"

	"github.com/coreos/go-oidc/v3/oidc"
)

type Principal struct {
	Subject string
	Email   string
	Scopes  []string
}

type ctxKey struct{}

type Verifier struct{ v *oidc.IDTokenVerifier }

func NewVerifier(ctx context.Context, issuer, audience string) (*Verifier, error) {
	p, err := oidc.NewProvider(ctx, issuer) // fetches discovery + JWKS, caches and rotates keys
	if err != nil {
		return nil, err
	}
	return &Verifier{v: p.Verifier(&oidc.Config{ClientID: audience})}, nil
}

func (v *Verifier) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		if !ok || raw == "" {
			http.Error(w, `{"title":"Unauthorized","status":401}`, http.StatusUnauthorized)
			return
		}
		tok, err := v.v.Verify(r.Context(), raw) // checks signature, iss, aud, exp
		if err != nil {
			w.Header().Set("WWW-Authenticate", `Bearer error="invalid_token"`)
			http.Error(w, `{"title":"Unauthorized","status":401}`, http.StatusUnauthorized)
			return
		}
		var claims struct {
			Email string `json:"email"`
			Scope string `json:"scope"`
		}
		_ = tok.Claims(&claims)
		ctx := context.WithValue(r.Context(), ctxKey{}, Principal{Subject: tok.Subject, Email: claims.Email, Scopes: strings.Fields(claims.Scope)})
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func From(ctx context.Context) (Principal, error) {
	p, ok := ctx.Value(ctxKey{}).(Principal)
	if !ok {
		return Principal{}, errors.New("no principal")
	}
	return p, nil
}
```

Notes:
- `go-oidc`'s verifier is designed for ID tokens; many providers issue JWT access tokens with the API as `aud`, which this verifies fine. If your provider's access tokens are opaque or use a different `typ`, use a JWT library (`github.com/lestrrat-go/jwx/v3` or `github.com/golang-jwt/jwt/v5` + JWKS cache) and check `typ: at+jwt` (RFC 9068). See [[Auth Protocols OAuth OIDC JWT and Passkeys]] and [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]].
- For browser apps on the same site, prefer server sessions with HttpOnly cookies; bearer tokens suit desktop apps, CLIs and mobile.

## Step 8: middleware

```go
// internal/httpapi/middleware.go — Not run — check before use.
package httpapi

import (
	"log/slog"
	"net"
	"net/http"
	"runtime/debug"
	"sync"
	"time"

	"golang.org/x/time/rate"
)

type statusRecorder struct {
	http.ResponseWriter
	status int
	bytes  int
}

func (s *statusRecorder) WriteHeader(code int) { s.status = code; s.ResponseWriter.WriteHeader(code) }
func (s *statusRecorder) Write(b []byte) (int, error) {
	if s.status == 0 {
		s.status = 200
	}
	n, err := s.ResponseWriter.Write(b)
	s.bytes += n
	return n, err
}
func (s *statusRecorder) Unwrap() http.ResponseWriter { return s.ResponseWriter } // keeps http.ResponseController working

func Logging(log *slog.Logger) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			start := time.Now()
			rec := &statusRecorder{ResponseWriter: w}
			next.ServeHTTP(rec, r)
			log.InfoContext(r.Context(), "http",
				"method", r.Method, "route", r.Pattern, "status", rec.status,
				"bytes", rec.bytes, "ms", time.Since(start).Milliseconds())
		})
	}
}

func Recover(log *slog.Logger) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			defer func() {
				if v := recover(); v != nil {
					if v == http.ErrAbortHandler {
						panic(v)
					}
					log.ErrorContext(r.Context(), "panic", "value", v, "stack", string(debug.Stack()))
					writeJSON(w, 500, Problem{Title: "Internal server error", Status: 500}, "application/problem+json")
				}
			}()
			next.ServeHTTP(w, r)
		})
	}
}

func SecurityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("Cache-Control", "no-store")
		next.ServeHTTP(w, r)
	})
}

// KeyedLimiter: token bucket per key (user id or IP). In-memory: fine for one instance.
// With several instances, use Postgres/Valkey-backed limits or the edge (Cloudflare) for IP limits.
type KeyedLimiter struct {
	mu    sync.Mutex
	m     map[string]*entry
	r     rate.Limit
	burst int
}
type entry struct {
	l    *rate.Limiter
	seen time.Time
}

func NewKeyedLimiter(perSec float64, burst int) *KeyedLimiter {
	k := &KeyedLimiter{m: map[string]*entry{}, r: rate.Limit(perSec), burst: burst}
	go func() {
		for range time.Tick(time.Minute) {
			k.mu.Lock()
			for key, e := range k.m {
				if time.Since(e.seen) > 10*time.Minute {
					delete(k.m, key)
				}
			}
			k.mu.Unlock()
		}
	}()
	return k
}

func (k *KeyedLimiter) Allow(key string) bool {
	k.mu.Lock()
	e, ok := k.m[key]
	if !ok {
		e = &entry{l: rate.NewLimiter(k.r, k.burst)}
		k.m[key] = e
	}
	e.seen = time.Now()
	k.mu.Unlock()
	return e.l.Allow()
}

func clientIP(r *http.Request) string {
	// Only trust X-Forwarded-For / CF-Connecting-IP when you are behind a known proxy.
	host, _, _ := net.SplitHostPort(r.RemoteAddr)
	return host
}
```

`r.Pattern` (Go 1.23+) gives the matched route pattern, so logs and metrics group by route instead of by raw path (no cardinality explosion from ids).

## Step 9: handlers and routes

```go
// internal/httpapi/routes.go — Not run — check before use.
package httpapi

import (
	"log/slog"
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"
	"go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp"

	"example.com/licence-api/internal/auth"
	"example.com/licence-api/internal/store"
)

type API struct {
	log      *slog.Logger
	pool     *pgxpool.Pool
	q        *store.Queries
	verifier *auth.Verifier
	userRL   *KeyedLimiter
	ipRL     *KeyedLimiter
	hookKey  []byte
}

func New(log *slog.Logger, pool *pgxpool.Pool, v *auth.Verifier, hookKey []byte) *API {
	return &API{
		log: log, pool: pool, q: store.New(pool), verifier: v, hookKey: hookKey,
		userRL: NewKeyedLimiter(5, 20),  // 5 req/s, burst 20 per user
		ipRL:   NewKeyedLimiter(2, 10),  // public endpoints
	}
}

func (a *API) Routes() http.Handler {
	mux := http.NewServeMux()

	// Public
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(204) })
	mux.HandleFunc("GET /readyz", a.wrap(a.ready))
	mux.Handle("POST /v1/webhooks/payments", a.publicLimit(a.wrap(a.paymentsWebhook)))

	// Authenticated
	authed := http.NewServeMux()
	authed.HandleFunc("GET /v1/licences", a.wrap(a.listLicences))
	authed.HandleFunc("GET /v1/licences/{id}", a.wrap(a.getLicence))
	authed.HandleFunc("POST /v1/licences/{id}/activations", a.wrap(a.activate))
	mux.Handle("/v1/", a.verifier.Middleware(a.userLimit(authed)))

	var h http.Handler = mux
	h = SecurityHeaders(h)
	h = Logging(a.log)(h)
	h = Recover(a.log)(h)
	h = otelhttp.NewHandler(h, "http", otelhttp.WithSpanNameFormatter(func(_ string, r *http.Request) string {
		return r.Method + " " + r.Pattern
	}))
	return h
}

func (a *API) userLimit(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p, _ := auth.From(r.Context())
		if !a.userRL.Allow("u:" + p.Subject) {
			w.Header().Set("Retry-After", "1")
			writeJSON(w, 429, ErrTooMany, "application/problem+json")
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (a *API) publicLimit(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !a.ipRL.Allow("ip:" + clientIP(r)) {
			writeJSON(w, 429, ErrTooMany, "application/problem+json")
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (a *API) ready(w http.ResponseWriter, r *http.Request) error {
	if err := a.pool.Ping(r.Context()); err != nil {
		return &Problem{Title: "Database unavailable", Status: 503}
	}
	w.WriteHeader(204)
	return nil
}
```

Mounting `authed` under `"/v1/"` works because the inner mux sees the full path. Pattern precedence: the most specific pattern wins; conflicting patterns panic at registration (good — you find out at startup).

```go
// internal/httpapi/licences.go — Not run — check before use.
package httpapi

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"example.com/licence-api/internal/auth"
	"example.com/licence-api/internal/store"
)

type cursor struct {
	T  time.Time `json:"t"`
	ID uuid.UUID `json:"i"`
}

func (a *API) customer(ctx context.Context) (store.Customer, error) {
	p, err := auth.From(ctx)
	if err != nil {
		return store.Customer{}, ErrUnauthorized
	}
	// Upsert on first call; cache in memory for a minute if this becomes hot.
	return a.q.UpsertCustomer(ctx, store.UpsertCustomerParams{ID: uuid.New(), Subject: p.Subject, Email: p.Email})
}

func (a *API) listLicences(w http.ResponseWriter, r *http.Request) error {
	ctx, cancel := context.WithTimeout(r.Context(), 3*time.Second)
	defer cancel()
	c, err := a.customer(ctx)
	if err != nil {
		return err
	}
	size := 25
	if v := r.URL.Query().Get("limit"); v != "" {
		n, err := strconv.Atoi(v)
		if err != nil || n < 1 || n > 100 {
			return Invalid(map[string]string{"limit": "1-100"})
		}
		size = n
	}
	params := store.ListLicencesParams{CustomerID: c.ID, PageSize: int32(size + 1)}
	if raw := r.URL.Query().Get("cursor"); raw != "" {
		var cur cursor
		b, err := base64.RawURLEncoding.DecodeString(raw)
		if err != nil || json.Unmarshal(b, &cur) != nil {
			return Invalid(map[string]string{"cursor": "invalid"})
		}
		params.CursorCreated, params.CursorID = &cur.T, &cur.ID
	}
	rows, err := a.q.ListLicences(ctx, params)
	if err != nil {
		return err
	}
	var next *string
	if len(rows) > size {
		last := rows[size-1]
		b, _ := json.Marshal(cursor{T: last.CreatedAt, ID: last.ID})
		s := base64.RawURLEncoding.EncodeToString(b)
		next, rows = &s, rows[:size]
	}
	writeJSON(w, 200, map[string]any{"items": rows, "nextCursor": next})
	return nil
}

func (a *API) getLicence(w http.ResponseWriter, r *http.Request) error {
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		return ErrNotFound
	}
	c, err := a.customer(r.Context())
	if err != nil {
		return err
	}
	l, err := a.q.GetLicenceForCustomer(r.Context(), store.GetLicenceForCustomerParams{ID: id, CustomerID: c.ID})
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrNotFound // same response for "not yours" and "doesn't exist" (no BOLA oracle)
	}
	if err != nil {
		return err
	}
	writeJSON(w, 200, l)
	return nil
}

type activateReq struct {
	DeviceID string `json:"deviceId"`
}

func (a *API) activate(w http.ResponseWriter, r *http.Request) error {
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		return ErrNotFound
	}
	var body activateReq
	if err := decodeJSON(r, &body, 4<<10); err != nil {
		return err
	}
	if l := len(body.DeviceID); l < 8 || l > 128 {
		return Invalid(map[string]string{"deviceId": "8-128 characters"})
	}
	c, err := a.customer(r.Context())
	if err != nil {
		return err
	}
	// Race-proof "max N devices": lock the licence row, count, insert, in one transaction.
	err = store.InTx(r.Context(), a.pool, func(q *store.Queries) error {
		l, err := q.LockLicence(r.Context(), store.LockLicenceParams{ID: id, CustomerID: c.ID})
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		if err != nil {
			return err
		}
		if l.Status != "active" {
			return &Problem{Title: "Licence not active", Status: 409}
		}
		n, err := q.CountActivations(r.Context(), id)
		if err != nil {
			return err
		}
		if n >= int64(l.MaxDevices) {
			return &Problem{Title: "Device limit reached", Status: 409, Detail: "Deactivate another device first"}
		}
		return q.InsertActivation(r.Context(), store.InsertActivationParams{LicenceID: id, DeviceID: body.DeviceID})
	})
	if err != nil {
		return err
	}
	writeJSON(w, 201, map[string]string{"status": "activated"})
	return nil
}
```

The insert uses `on conflict do update`, so re-activating the same device is idempotent. A full licence design (signed offline tokens, refresh, revocation) is in [[Licence Server and Activation Backend]].

## Step 10: webhooks with signature check and dedupe

```go
// internal/httpapi/webhooks.go — Not run — check before use. Generic HMAC-SHA256 scheme; Stripe/Paddle have their own header formats.
package httpapi

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"strconv"
	"time"

	"example.com/licence-api/internal/store"
)

func (a *API) paymentsWebhook(w http.ResponseWriter, r *http.Request) error {
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 256<<10))
	if err != nil {
		return &Problem{Title: "Body too large", Status: 413}
	}
	ts := r.Header.Get("Webhook-Timestamp")
	sig := r.Header.Get("Webhook-Signature") // hex(HMAC(secret, ts + "." + body))
	sec, err := strconv.ParseInt(ts, 10, 64)
	if err != nil || time.Since(time.Unix(sec, 0)).Abs() > 5*time.Minute {
		return &Problem{Title: "Stale or missing timestamp", Status: 400}
	}
	mac := hmac.New(sha256.New, a.hookKey)
	mac.Write([]byte(ts + "."))
	mac.Write(body)
	want := mac.Sum(nil)
	got, err := hex.DecodeString(sig)
	if err != nil || !hmac.Equal(want, got) {
		return &Problem{Title: "Bad signature", Status: 401}
	}

	var evt struct {
		ID   string          `json:"id"`
		Type string          `json:"type"`
		Data json.RawMessage `json:"data"`
	}
	if err := json.Unmarshal(body, &evt); err != nil || evt.ID == "" {
		return &Problem{Title: "Malformed event", Status: 400}
	}

	// Dedupe + enqueue in one transaction; process asynchronously; answer fast.
	err = store.InTx(r.Context(), a.pool, func(q *store.Queries) error {
		n, err := q.InsertWebhookEvent(r.Context(), store.InsertWebhookEventParams{Provider: "payments", EventID: evt.ID})
		if err != nil || n == 0 {
			return err // n == 0: already seen, fall through to 200
		}
		return q.EnqueueJob(r.Context(), store.EnqueueJobParams{Kind: "payments." + evt.Type, Payload: body})
	})
	if err != nil {
		return err
	}
	w.WriteHeader(200)
	return nil
}
```

Rules: verify against the **raw bytes**, compare with `hmac.Equal`, reject old timestamps, dedupe by event id, and **re-fetch the object from the provider** inside the job rather than trusting the payload. Official SDKs (`github.com/stripe/stripe-go` `webhook.ConstructEvent`) do the verification for you. See [[Webhooks Receiving and Sending Reliably]].

## Step 11: background worker (skip locked)

```go
// internal/jobs/worker.go — Not run — check before use.
package jobs

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"math"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Handler func(ctx context.Context, payload []byte) error

type Worker struct {
	Pool     *pgxpool.Pool
	Log      *slog.Logger
	Handlers map[string]Handler
	Poll     time.Duration
}

func (w *Worker) Run(ctx context.Context) {
	t := time.NewTicker(w.Poll)
	defer t.Stop()
	for {
		for {
			did, err := w.one(ctx)
			if err != nil {
				w.Log.Error("job loop", "err", err)
			}
			if !did || ctx.Err() != nil {
				break
			}
		}
		select {
		case <-ctx.Done():
			return
		case <-t.C:
		}
	}
}

func (w *Worker) one(ctx context.Context) (bool, error) {
	var (
		id       int64
		kind     string
		payload  []byte
		attempts int
		max      int
	)
	err := pgx.BeginFunc(ctx, w.Pool, func(tx pgx.Tx) error {
		row := tx.QueryRow(ctx, `
			select id, kind, payload, attempts, max_attempts
			from jobs
			where done_at is null and run_at <= now() and attempts < max_attempts
			order by run_at
			for update skip locked
			limit 1`)
		if err := row.Scan(&id, &kind, &payload, &attempts, &max); err != nil {
			return err
		}
		h, ok := w.Handlers[kind]
		var runErr error
		if !ok {
			runErr = fmt.Errorf("no handler for %q", kind)
		} else {
			jctx, cancel := context.WithTimeout(ctx, 60*time.Second)
			runErr = safeRun(jctx, h, payload)
			cancel()
		}
		if runErr == nil {
			_, err := tx.Exec(ctx, `update jobs set done_at = now(), attempts = attempts + 1 where id = $1`, id)
			return err
		}
		backoff := time.Duration(math.Min(math.Pow(2, float64(attempts))*5, 3600)) * time.Second
		_, err := tx.Exec(ctx, `update jobs set attempts = attempts + 1, last_error = $2, run_at = now() + $3::interval where id = $1`,
			id, runErr.Error(), fmt.Sprintf("%d seconds", int(backoff.Seconds())))
		w.Log.Warn("job failed", "id", id, "kind", kind, "attempt", attempts+1, "err", runErr)
		return err
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return false, nil
	}
	return err == nil, err
}

func safeRun(ctx context.Context, h Handler, p []byte) (err error) {
	defer func() {
		if v := recover(); v != nil {
			err = fmt.Errorf("panic: %v", v)
		}
	}()
	return h(ctx, p)
}
```

This holds the row lock for the job's duration (simple, at-least-once). Handlers must be **idempotent**. For long jobs, switch to a lease (`locked_at` + visibility timeout) or use **River** (`github.com/riverqueue/river`), which adds retries, scheduling, uniqueness, a UI and transactional enqueue with pgx. Several instances can run this worker safely — `skip locked` hands each job to one worker. More patterns: [[Background Jobs and Queues]].

## Step 12: main with graceful shutdown

```go
// cmd/api/main.go — Not run — check before use.
package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"example.com/licence-api/internal/auth"
	"example.com/licence-api/internal/config"
	"example.com/licence-api/internal/httpapi"
	"example.com/licence-api/internal/jobs"
	"example.com/licence-api/internal/store"
)

func main() {
	log := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	slog.SetDefault(log)
	if err := run(log); err != nil {
		log.Error("fatal", "err", err)
		os.Exit(1)
	}
}

func run(log *slog.Logger) error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	pool, err := store.NewPool(ctx, cfg.DatabaseURL, cfg.MaxDBConns)
	if err != nil {
		return err
	}
	defer pool.Close()

	verifier, err := auth.NewVerifier(ctx, cfg.OIDCIssuer, cfg.OIDCAudience)
	if err != nil {
		return err
	}

	api := httpapi.New(log, pool, verifier, []byte(cfg.WebhookSecret))
	srv := &http.Server{
		Addr:              cfg.Addr,
		Handler:           api.Routes(),
		ReadHeaderTimeout: 5 * time.Second,  // slowloris protection
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       120 * time.Second,
		MaxHeaderBytes:    32 << 10,
		ErrorLog:          slog.NewLogLogger(log.Handler(), slog.LevelWarn),
	}

	workerCtx, cancelWorker := context.WithCancel(context.Background())
	workerDone := make(chan struct{})
	go func() {
		defer close(workerDone)
		(&jobs.Worker{Pool: pool, Log: log, Poll: 2 * time.Second, Handlers: jobs.Registry(pool, log)}).Run(workerCtx)
	}()

	errCh := make(chan error, 1)
	go func() {
		log.Info("listening", "addr", cfg.Addr)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			errCh <- err
		}
	}()

	select {
	case err := <-errCh:
		return err
	case <-ctx.Done():
		log.Info("shutting down")
	}

	shutCtx, cancel := context.WithTimeout(context.Background(), cfg.ShutdownTimeout)
	defer cancel()
	err = srv.Shutdown(shutCtx) // stop accepting, finish in-flight requests
	cancelWorker()
	select {
	case <-workerDone:
	case <-shutCtx.Done():
		log.Warn("worker did not stop in time")
	}
	return err
}
```

`jobs.Registry` returns the `map[string]Handler` (e.g. `"payments.checkout.completed"` → grant licence, send email). Platforms send SIGTERM then wait (Fly ~5 s default `kill_timeout`, Kubernetes 30 s, ACA configurable) — keep `ShutdownTimeout` below the platform's grace period.

## Step 13: observability

- **Logs**: `slog` JSON to stdout with `trace_id`; never log tokens, keys or full webhook bodies. Add request-scoped attributes through `slog.With` in middleware.
- **Traces/metrics**: OpenTelemetry Go SDK + `otelhttp` (above) + `otelpgx` or pgx tracer for DB spans; export OTLP to a Collector or a vendor. Configure entirely from `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_SERVICE_NAME` env vars.
- **Runtime**: `runtime/metrics` and `net/http/pprof` on a **separate, private port** (never on the public mux). Go 1.27 adds goroutine leak profiles — useful when goroutine counts creep.
- **Health**: `/healthz` (process alive, no dependencies) for liveness; `/readyz` (DB ping) for readiness/load balancer.
- Alerts and SLOs: [[Observability Logs Metrics Traces and Uptime]].

```go
// traceID helper used in problems.go — Not run — check before use.
package httpapi

import (
	"context"

	"go.opentelemetry.io/otel/trace"
)

func traceID(ctx context.Context) string {
	sc := trace.SpanContextFromContext(ctx)
	if sc.HasTraceID() {
		return sc.TraceID().String()
	}
	return ""
}
```

## Step 14: tests

```go
// internal/httpapi/licences_test.go — Not run — check before use.
package httpapi_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/testcontainers/testcontainers-go/modules/postgres"
)

func TestActivate_DeviceLimit(t *testing.T) {
	if testing.Short() {
		t.Skip("integration")
	}
	ctx := context.Background()
	pg, err := postgres.Run(ctx, "postgres:18-alpine",
		postgres.WithDatabase("test"), postgres.WithUsername("test"), postgres.WithPassword("test"),
		postgres.BasicWaitStrategies())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = pg.Terminate(ctx) })
	dsn, _ := pg.ConnectionString(ctx, "sslmode=disable")

	api, seed := newTestAPI(t, dsn) // helper: runs goose migrations, fake verifier that trusts a test header
	licID := seed.LicenceWithMaxDevices(t, "sub-1", 1)
	srv := httptest.NewServer(api.Routes())
	t.Cleanup(srv.Close)

	post := func(device string) int {
		req, _ := http.NewRequest("POST", srv.URL+"/v1/licences/"+licID+"/activations",
			strings.NewReader(`{"deviceId":"`+device+`"}`))
		req.Header.Set("Authorization", "Bearer test:sub-1")
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		return res.StatusCode
	}
	if got := post("device-aaaa"); got != 201 {
		t.Fatalf("first activation: %d", got)
	}
	if got := post("device-aaaa"); got != 201 {
		t.Fatalf("same device again should be idempotent: %d", got)
	}
	if got := post("device-bbbb"); got != 409 {
		t.Fatalf("second device should hit limit: %d", got)
	}
}

func TestGetLicence_OtherCustomerIs404(t *testing.T) {
	// BOLA test: customer B asks for customer A's licence id → 404, never 200 or 403.
}
```

CI:

```yaml
# .github/workflows/ci.yml — Not run — check before use.
name: ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-go@v5
        with: { go-version: "1.27.x" }
      - run: go vet ./...
      - run: go install github.com/sqlc-dev/sqlc/cmd/sqlc@latest && sqlc diff
      - run: go test -race -count=1 ./...
      - run: go install golang.org/x/vuln/cmd/govulncheck@latest && govulncheck ./...
```

Check current major versions of the GitHub Actions before use. Testing strategy in depth: [[Integration Tests with SQLite and Testcontainers]] and [[Testing TypeScript, Python and Rust Code]].

## Step 15: Dockerfile

```dockerfile
# Not run — check before use.
# syntax=docker/dockerfile:1
FROM golang:1.27 AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download
COPY . .
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w -X main.version=${VERSION:-dev}" -o /out/api ./cmd/api \
 && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/migrate ./cmd/migrate

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/api /api
COPY --from=build /out/migrate /migrate
USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/api"]
```

- `CGO_ENABLED=0` gives a static binary (pgx is pure Go). Distroless `static` includes CA certificates and tzdata-free minimal files; embed `time/tzdata` (`import _ "time/tzdata"`) if you format times in named zones.
- `cmd/migrate` is a tiny binary that runs `goose.Up` with embedded migrations; run it as a release step.
- Check for a newer distroless base (Debian 13 variants) before use.

```yaml
# compose.yaml (local dev) — Not run — check before use.
services:
  db:
    image: postgres:18
    environment: { POSTGRES_PASSWORD: dev, POSTGRES_DB: app }
    ports: ["5432:5432"]
    volumes: [pg:/var/lib/postgresql]
  api:
    build: .
    environment:
      DATABASE_URL: postgres://postgres:dev@db:5432/app?sslmode=disable
      APP_ENV: dev
    ports: ["8080:8080"]
    depends_on: [db]
volumes: { pg: {} }
```

The official `postgres:18` image moved the data directory default to a versioned path under `/var/lib/postgresql`; check the image docs for the right volume mount before upgrading from 17.

## Step 16: deploy

| Platform | Fit for Go | Notes |
|---|---|---|
| **VPS + Docker Compose + Caddy** | Excellent: one binary, tiny RAM | Cheapest steady cost; see [[Deploying Backends Docker PaaS and VPS]] |
| **Fly.io** | Excellent | `fly launch` detects Dockerfile; set `kill_timeout`; release command for migrations |
| **Google Cloud Run / Azure Container Apps** | Excellent: fast cold starts | Scale to zero; Postgres via managed service or pooler |
| **Railway / Render** | Good | Simple; check pricing |
| **AWS Lambda (custom runtime `provided.al2023`)** | OK | Use `aws-lambda-go`, or `aws-lambda-web-adapter` to keep `net/http` |
| **Cloudflare Workers** | Poor (Go → Wasm, limits) | Use TS for edge; Go on a container |

Go-live checklist (Go-specific): `ReadHeaderTimeout` set, `MaxBytesReader` on every body, pprof not public, `GOMAXPROCS` respects container CPU limits (Go 1.25+ reads cgroup CPU limits automatically), `GOMEMLIMIT` set to ~80–90% of the container memory limit, SIGTERM handled, migrations outside replicas.

## What great looks like
- [ ] Standard-library `ServeMux` patterns (or one router) with method-specific routes; conflicts fail at startup.
- [ ] Config parsed and validated at boot; missing secrets crash early with a clear message.
- [ ] Every handler has a context deadline; every DB call takes `ctx`.
- [ ] sqlc-generated queries checked in CI; migrations run once per deploy, not per replica.
- [ ] Pool size × instances fits `max_connections`; statement timeout set.
- [ ] RFC 9457 problem+json for all errors; no stack traces or SQL errors leak to clients.
- [ ] 404 (not 403) for other users' resources; BOLA tests exist.
- [ ] Bodies size-limited; JSON decoder rejects unknown fields.
- [ ] Webhooks: raw-body signature, timestamp window, dedupe table, async processing.
- [ ] Jobs idempotent; worker safe on N instances; backoff and max attempts.
- [ ] `slog` JSON logs with route pattern and trace id; pprof on a private port.
- [ ] Graceful shutdown within platform grace period; `/healthz` and `/readyz`.
- [ ] `go test -race`, `go vet`, `govulncheck` in CI; distroless non-root image under ~30 MB.

## Worked example: licence API for a paid Windows tray utility

The code above is that service. The desktop app (WPF/WinUI) signs in with OIDC + PKCE (loopback redirect), calls `POST /v1/licences/{id}/activations` with a hashed machine id, and caches a signed offline token. Purchases arrive from the payment provider webhook → job → `licences` insert → licence email job. Running cost on a small VPS with managed Postgres or Postgres in Compose: the Go process idles at ~25 MB RSS, so the box's RAM goes to Postgres. Related: [[Licence Server and Activation Backend]], [[Auth Protocols OAuth OIDC JWT and Passkeys]], [[Transactional Email for Apps]].

## Worked example 2: Discord interactions endpoint in Go (HTTP-only bot)

Discord can deliver slash commands to an HTTPS endpoint instead of a gateway WebSocket ("interactions endpoint URL"). Go suits this: fast cold start, low memory, scale to zero.

```go
// Not run — check before use. Discord signs requests with Ed25519: signature over timestamp + body.
package discord

import (
	"crypto/ed25519"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
)

type Interaction struct {
	Type    int             `json:"type"`
	ID      string          `json:"id"`
	Token   string          `json:"token"`
	GuildID string          `json:"guild_id"`
	Data    json.RawMessage `json:"data"`
}

func Handler(publicKeyHex string, onCommand func(Interaction) any) http.HandlerFunc {
	pub, _ := hex.DecodeString(publicKeyHex)
	return func(w http.ResponseWriter, r *http.Request) {
		body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 64<<10))
		if err != nil {
			http.Error(w, "too large", 413)
			return
		}
		sig, err := hex.DecodeString(r.Header.Get("X-Signature-Ed25519"))
		ts := r.Header.Get("X-Signature-Timestamp")
		if err != nil || len(pub) != ed25519.PublicKeySize || !ed25519.Verify(pub, append([]byte(ts), body...), sig) {
			http.Error(w, "invalid request signature", 401) // Discord tests this on setup
			return
		}
		var in Interaction
		if err := json.Unmarshal(body, &in); err != nil {
			http.Error(w, "bad json", 400)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		switch in.Type {
		case 1: // PING
			_, _ = w.Write([]byte(`{"type":1}`))
		case 2: // APPLICATION_COMMAND — must answer within 3 seconds
			_ = json.NewEncoder(w).Encode(onCommand(in))
		default:
			_, _ = w.Write([]byte(`{"type":4,"data":{"content":"Unsupported","flags":64}}`))
		}
	}
}
```

- Answer within **3 seconds**; for slow work reply with type 5 (deferred) and finish via a job that PATCHes the follow-up webhook with the interaction token (valid ~15 minutes).
- Persist per-guild settings in Postgres with the same pool/sqlc setup; guild id is the tenant key. See [[Discord Bot Architecture and Scaling]] and [[Multi-Tenant and Team Accounts]].
- Gateway features (presence, message events, voice) still need a WebSocket client (e.g. `github.com/bwmarrin/discordgo` or `github.com/disgoorg/disgo`).

## Common AI mistakes

| Mistake | Problem | Fix |
|---|---|---|
| `http.ListenAndServe(":8080", mux)` with default server | No timeouts → slowloris, hung connections | `http.Server` with `ReadHeaderTimeout` etc. |
| Pulling in gorilla/mux for method routing | Unneeded dependency (and old) | `ServeMux` patterns (Go 1.22+) |
| `db.Query` without `rows.Close()` / ignoring `rows.Err()` | Connection leaks | sqlc / `pgx.CollectRows`, always close |
| `context.Background()` inside handlers | Work continues after client leaves | Use `r.Context()` with timeouts |
| Global `*sql.DB` per request / new pool per request | Connection storms | One pool created in `main` |
| String-formatting SQL with user input | Injection | Parameters; whitelist identifiers |
| `json.NewDecoder(r.Body).Decode` with no size limit | Memory DoS | `MaxBytesReader` |
| Ignoring errors (`_ =`) on `tx.Commit` or writes | Silent data loss | Handle every error; `pgx.BeginFunc` |
| Goroutine per request "fire and forget" for emails | Lost on crash/deploy | Durable job table |
| pprof on the public mux (`import _ "net/http/pprof"` registers on DefaultServeMux) | Info leak, DoS | Separate private server; don't use DefaultServeMux publicly |
| Comparing signatures with `==` / `bytes.Equal` | Timing leak | `hmac.Equal` / `subtle.ConstantTimeCompare` |
| Using `math/rand` for tokens | Predictable | `crypto/rand` (`rand.Text()` since Go 1.24) |

## FAQ

**Chi, Echo, Gin or Fiber?** Standard library first. Chi is closest to stdlib (`http.Handler` everywhere). Gin/Echo add binding/validation helpers. Fiber uses fasthttp (not `net/http`), which breaks compatibility with much middleware — avoid unless you need its model.

**GORM or sqlc?** sqlc for most services: you write SQL, get typed Go, no runtime reflection. GORM/ent if you prefer model-first and accept their abstractions. Bun and sqlx are middle grounds.

**Validation library?** `go-playground/validator` struct tags are common; for small APIs explicit checks (as above) are clearer and produce better messages.

**Where do OpenAPI docs come from?** Either design-first (write `openapi.yaml`, generate server stubs with `oapi-codegen`, which supports stdlib `ServeMux`), or code-first with `huma` (generates OpenAPI 3.1 from Go types). Design-first fits public APIs. See [[Designing APIs and SDKs]].

**How do I hot-reload in development?** `air` or `watchexec -r go run ./cmd/api`.

**Generic methods in 1.27 — use them?** Sparingly, for small helpers (e.g. typed result wrappers). Keep public APIs simple.

## Pitfalls
- **Nil interface vs nil pointer**: returning a typed nil `*Problem` as `error` is non-nil. Return `nil` literally.
- **Loop variable capture** was fixed in Go 1.22 (per-iteration variables), but old code copied into a module declaring an older `go` version keeps the old semantics.
- **Time zones**: `time.Now()` in UTC on servers; store `timestamptz`; format in the user's zone at the edge.
- **JSON numbers** for money: use integer minor units (`int64`), never `float64`.
- **`http.Error` content type** is `text/plain`; use your problem writer for API errors.
- **pgx and PgBouncer**: older PgBouncer in transaction mode breaks pgx's cached prepared statements; PgBouncer 1.21+ supports protocol-level prepared statements (enabled by default from 1.25 with `max_prepared_statements=200`), or switch pgx to `QueryExecModeSimpleProtocol`/`Exec` mode.
- **Context cancellation inside transactions**: if the client disconnects, `r.Context()` cancels and the tx rolls back — usually what you want; for must-finish work, use a detached context with its own timeout (`context.WithoutCancel(ctx)`).

## Unverified / changes fast
- Go 1.27 release date 2026-08-19 and features (generic methods, `encoding/json/v2` without GOEXPERIMENT, a `uuid` package in the standard library, goroutine leak profiles) — from the Go blog via search on 2026-12-01; the stdlib `uuid` package path and API were **not checked**, so this note still uses `github.com/google/uuid`.
- Latest sqlc (v1.31.0 seen, May 2026 window) and pgx (5.9.x; a CVE-2026-41889 fix in the 5.9 line) — **check releases** and pin a patched pgx.
- go-oidc v3, Testcontainers for Go (`postgres.Run`, `BasicWaitStrategies`), River API names — **check current docs**.
- Distroless Debian 12 vs 13 image tags — **check**.
- Discord interaction response types, 3-second deadline and 15-minute token validity — long-standing but **re-check** Discord docs.
- Fly `kill_timeout` default — **check**.

## Real-world references
- Go's own `net/http` routing enhancements proposal and the Go blog post "Routing Enhancements for Go 1.22".
- sqlc used by many Go SaaS backends; River (riverqueue.com) as a Postgres-native Go job queue.
- Grafana, Tailscale, Cloudflare and Discord run significant Go services (public engineering blogs).
- Mat Ryer, "How I write HTTP services in Go after 13 years" — `run()` pattern, handler constructors.

## Sources
- go.dev/blog/go1.27 and go.dev/doc/go1.27 — Go 1.27 released 2026-08-19; generic methods, `encoding/json/v2`, uuid package, goroutine leak profiles; Go 1.28 expected February 2027; checked 2026-12-01 via search.
- pgbouncer.org changelog — prepared statements on by default in 1.25 (`max_prepared_statements` 200); 1.26.1 on 2026-10-14; checked 2026-12-01.
- sqlc GitHub releases / River PR mentioning sqlc v1.31.0 — checked 2026-12-01 (latest not confirmed).
- Debian tracker for golang-github-jackc-pgx-v5 — 5.9.2 and CVE-2026-41889 reference; checked 2026-12-01.
- RFC 9457 (Problem Details), RFC 9068 (JWT access tokens) — stable standards.
- Discord developer docs "Receiving and Responding to Interactions" — Ed25519 verification, PING/PONG; from prior vault research.

## Related
- [[Backend & Data MOC]] · [[Choosing a Backend as a Solo Dev]] · [[ASP.NET Core Minimal API Zero to Deployed]] · [[Python FastAPI Backend Zero to Deployed]] · [[Node and TypeScript APIs with Hono and Fastify]]
- [[Read Replicas, Connection Pooling and Multi-Region Postgres]] · [[Databases SQL Engines and NoSQL]] · [[Schema Design Indexes and Migrations]] · [[Background Jobs and Queues]] · [[Webhooks Receiving and Sending Reliably]]
- [[API Styles and Realtime]] · [[API Security Hardening Checklist]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[Licence Server and Activation Backend]]
- [[Deploying Backends Docker PaaS and VPS]] · [[Observability Logs Metrics Traces and Uptime]] · [[Backups and Disaster Recovery]]
- [[Go for Tools and CLIs]] · [[Discord Bot Architecture and Scaling]] · [[Integration Tests with SQLite and Testcontainers]] · [[Designing APIs and SDKs]]
