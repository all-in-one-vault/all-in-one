---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, go]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Go 1.27 for a C# developer: when Go beats C#/Rust/Node for licence servers, CLIs and small services, setup on Windows, a syntax cheat sheet against C#, errors, concurrency, the standard library, packages, testing, cross-compiling, small signed binaries and common compiler errors."
use-when: ["building a licence or update server", "writing a single-binary CLI or dev tool", "writing a small sync service or Discord bot", "deciding between Go, C#, Rust and Node for a backend helper", "cross-compiling a tool for Windows, macOS and Linux"]
stack: [go, windows, cli, http]
level: intermediate
verified: 2026-11-27
---

# Go for Tools and CLIs

Go is a small, boring language in the best sense: fast compiles, one static binary, a great standard library for networking, and almost no build configuration. For this vault it's the **"small server or CLI that just runs anywhere"** option next to C#. It isn't a desktop-UI language (see [[Language Picker for App Makers]]).

> [!summary] TL;DR
> - **Go 1.27 (released 2026-08-19)** added generic methods, `encoding/json/v2` in the standard library, a `uuid` package, ML-DSA post-quantum signatures and cheaper small allocations.
> - Pick Go for **licence/update servers, CLIs you hand to other people, sync services and bots** when a 10 MB static binary with no runtime is worth more than C#'s ecosystem.
> - Stay in C# for Windows desktop apps and anything sharing code with them. Pick Rust when memory-safety-without-GC in a security core matters more than build speed.
> - Errors are values (`if err != nil`), wrap with `%w`, check with `errors.Is`/`errors.As`.
> - Build release binaries with `-trimpath -ldflags "-s -w"`, sign them on Windows, and expect some antivirus false positives on unsigned Go executables.
> - Use `go test -race`, table tests and built-in fuzzing from day one.

## Use this note when

- You need a backend helper (licence check, update feed, telemetry sink) that's cheap to host and trivial to deploy.
- You want a cross-platform CLI with no installer and no runtime.
- You're weighing Go against C#, Rust or Node for a small service.

Read instead: [[CLI Tools Build Guide]] for CLI UX in general, [[ASP.NET Core Minimal API Zero to Deployed]] if the server should stay in C#, [[Node and TypeScript APIs with Hono and Fastify]] for TS backends, [[Rust for App Developers]] for Rust, and [[Choosing a Backend as a Solo Dev]] for the bigger backend picture.

## When Go fits (and when it doesn't)

| Job | Go? | Why / alternative |
|---|---|---|
| Licence activation / update-manifest server | **Yes** | `net/http` + `encoding/json` + SQLite, one binary in a tiny container. C# minimal API is equally good if you'd rather share DTOs with the app |
| Cross-platform CLI for users or other devs | **Yes** | Cross-compiles from one machine with `GOOS`/`GOARCH`. C# native AOT is the in-house alternative (needs per-OS builds) |
| Discord bot / webhook relay | Yes | Good libraries (discordgo, **unverified** current status) and cheap memory use. See [[Discord Bots Build Guide]] |
| Small file-sync or backup agent | Yes | Goroutines + `fsnotify` (package name from general knowledge) |
| Dev tooling (codegen, asset pipelines) | Maybe | Python or a C# file-based app may be faster to write. Go wins if others must run it with zero setup |
| Windows tray / desktop utility | **No** | Use C# (WPF/WinUI). Go's Windows UI options are thin |
| Desktop app with web UI | Maybe | **Wails** (v2 stable, v3 in beta per the picker note) is the Go equivalent of Tauri |
| Crypto core for a security app (encryptor, authenticator) | Rarely | Go has good crypto in std, but the GC means secrets can linger in memory. Rust or careful C# is better (see [[Crypto Libraries - Don't Roll Your Own]]) |
| Roblox | No | Luau only |

## Versions and what's new

| Version | Date | Highlights |
|---|---|---|
| **Go 1.27** | 2026-08-19 | Generic **methods**. Promoted field names allowed in struct composite literals. Better function type inference. `encoding/json/v2` in std. New `uuid` package. ML-DSA post-quantum signatures. Experimental portable SIMD package. Cheaper small-object allocation. Goroutine leak profile is GA (it was an experiment in 1.26). New `go fix` modernizers (`atomictypes`, `embedlit`, `slicesbackward`, `unsafefuncs`). `go doc pkg@version`. `go mod tidy` merges duplicate `require` blocks for `go 1.27` modules |
| Go 1.26 | 2026-02 (**unverified** exact date) | Goroutine leak profile as an experiment. Other details not checked |
| Go 1.22 | 2024-02 | Per-iteration loop variables (the classic closure-capture bug is gone). `net/http` routing patterns with methods and wildcards (`"GET /items/{id}"`). `for i := range 10` |
| Go 1.21 | 2023-08 | `log/slog`, `slices`, `maps`, `min`/`max`/`clear` built-ins, toolchain directive in `go.mod` |

Go releases twice a year (February and August) and supports the two most recent releases. The Go 1 compatibility promise means old code keeps compiling.

## Setup on Windows

Not run — check before use.

```powershell
winget install --id GoLang.Go                  # ID from general knowledge; confirm with winget search golang
go version
go env GOPATH GOMODCACHE                        # module cache, usually %USERPROFILE%\go\pkg\mod

mkdir licsrv; cd licsrv
go mod init github.com/you/licsrv               # module path; doesn't need to exist online
go get github.com/spf13/cobra@latest            # add a dependency (writes go.mod/go.sum)
go mod tidy                                     # add missing, remove unused
go run ./cmd/licsrv
go build -o bin/licsrv.exe ./cmd/licsrv
go test ./...
go vet ./...
go fix ./...                                    # apply modernizers (1.27 adds four new ones)
```

Editor: VS Code with the Go extension (`golang.go`, which installs `gopls`), or GoLand (paid for commercial work, check JetBrains terms like Rider's in [[Editors and IDE Setup]]).

### Multi-module work: workspaces

Not run — check before use.

```powershell
go work init ./licsrv ./shared                  # go.work lets local modules see each other
go work use ./cli
```

Don't commit `go.work` unless the whole repo is meant to build that way. CI should build each module with its own `go.mod`.

## Project layout

Not run — check before use.

```text
licsrv/
  go.mod  go.sum
  cmd/licsrv/main.go        # thin: parse flags, wire dependencies, start
  internal/license/         # domain logic; "internal" can't be imported by other modules
  internal/store/           # SQLite access
  internal/httpapi/         # handlers
  testdata/                 # fixtures (ignored by the go tool for package discovery)
```

Keep it flat until it hurts. Packages are directories, and names are short and lowercase (`license`, not `licenseService`).

## Syntax cheat sheet for a C# brain

| C# | Go |
|---|---|
| `namespace X;` + `class` | `package x` + `struct` + functions |
| `public` / `private` | **Capitalised** name = exported, lowercase = package-private |
| `var x = 5;` | `x := 5` (inside functions) or `var x int = 5` |
| `int`, `long`, `double` | `int` (64-bit on x64), `int64`, `float64`, `byte`, `rune` (code point) |
| `string` (UTF-16) | `string` (immutable UTF-8 bytes). `len(s)` counts **bytes**. `for _, r := range s` iterates runes |
| `List<T>` | slice `[]T`. `append(xs, x)` |
| `Dictionary<K,V>` | `map[K]V` (must be made: `m := map[string]int{}`) |
| `class` with methods | `type Profile struct{...}` + `func (p *Profile) Apply() error` |
| `interface` (explicit) | `interface` (**implicit**: any type with the methods satisfies it) |
| `null` | `nil` for pointers, slices, maps, interfaces, channels, funcs |
| Exceptions | Returned `error` values. `panic` only for bugs |
| `using` / `finally` | `defer f.Close()` (runs when the function returns) |
| `Task` / `async`/`await` | goroutines (`go f()`) + channels / `sync.WaitGroup` / `errgroup` |
| `CancellationToken` | `context.Context` (first parameter by convention) |
| `lock` | `sync.Mutex` (`mu.Lock(); defer mu.Unlock()`) |
| `foreach` | `for i, x := range xs` |
| `switch` expression | `switch` statement (no fall-through by default) |
| Generics `T Max<T>(T a, T b) where T : IComparable<T>` | `func Max[T cmp.Ordered](a, b T) T` |
| Extension/instance generic methods | **Go 1.27**: methods can now have their own type parameters |
| Attributes | Struct tags: `` `json:"name,omitempty"` `` |
| NuGet | Go modules (`go get`), proxy at proxy.golang.org, checksums in `go.sum` |

### A taste of the language

Not run — check before use.

```go
package license

import (
	"context"
	"errors"
	"fmt"
	"time"
)

var ErrExpired = errors.New("license expired") // sentinel error

type License struct {
	Key       string    `json:"key"`
	Email     string    `json:"email"`
	ExpiresAt time.Time `json:"expiresAt"`
	Seats     int       `json:"seats"`
}

// Store is satisfied implicitly by any type with this method.
type Store interface {
	Get(ctx context.Context, key string) (License, error)
}

type Service struct {
	store Store
	now   func() time.Time // injectable clock for tests
}

func NewService(s Store) *Service { return &Service{store: s, now: time.Now} }

func (s *Service) Validate(ctx context.Context, key string) (License, error) {
	lic, err := s.store.Get(ctx, key)
	if err != nil {
		return License{}, fmt.Errorf("validate %q: %w", key, err) // wrap, keep the cause
	}
	if s.now().After(lic.ExpiresAt) {
		return lic, ErrExpired
	}
	return lic, nil
}
```

Caller side:

Not run — check before use.

```go
lic, err := svc.Validate(ctx, key)
switch {
case errors.Is(err, ErrExpired):
	http.Error(w, "expired", http.StatusPaymentRequired)
	return
case err != nil:
	slog.Error("validate failed", "err", err)
	http.Error(w, "internal error", http.StatusInternalServerError)
	return
}
```

## Errors

| Pattern | Code |
|---|---|
| Create | `errors.New("msg")` or `fmt.Errorf("ctx: %v", x)` |
| Wrap (keep the cause) | `fmt.Errorf("loading %s: %w", path, err)` |
| Check a sentinel | `errors.Is(err, os.ErrNotExist)` |
| Get a typed error | `var pe *fs.PathError; if errors.As(err, &pe) { ... }` |
| Combine several | `errors.Join(err1, err2)` |
| Custom type | `type NotFoundError struct{ Key string }` + `func (e *NotFoundError) Error() string` |
| Panics | Only for programmer bugs. `recover()` in HTTP middleware so one bad request can't kill the server |

## Concurrency

Not run — check before use.

```go
// Check many licence keys in parallel, stop on the first error, respect cancellation.
import "golang.org/x/sync/errgroup"

func ValidateAll(ctx context.Context, svc *Service, keys []string) ([]License, error) {
	g, ctx := errgroup.WithContext(ctx)
	g.SetLimit(8) // at most 8 at once
	out := make([]License, len(keys))
	for i, k := range keys { // Go 1.22+: i and k are per-iteration, safe to capture
		g.Go(func() error {
			lic, err := svc.Validate(ctx, k)
			if err != nil {
				return err
			}
			out[i] = lic
			return nil
		})
	}
	return out, g.Wait()
}
```

| Tool | Use |
|---|---|
| `go f()` | Start a goroutine (cheap: a few KB of stack) |
| `chan T`, `make(chan T, n)` | Communicate between goroutines. Close from the sender only |
| `select { case v := <-ch: ... case <-ctx.Done(): ... }` | Wait on several channels, with cancellation |
| `sync.WaitGroup` | Wait for a group to finish (`wg.Go(func(){...})` exists in newer versions, **unverified** version) |
| `errgroup` | WaitGroup + first error + context cancellation |
| `sync.Mutex`, `sync.RWMutex`, `sync/atomic` | Shared state |
| `context.WithTimeout(ctx, 5*time.Second)` | Deadlines for HTTP calls and DB queries |
| `time.NewTicker` | Periodic work (stop it with `defer t.Stop()`) |

## Standard library highlights

| Package | What for |
|---|---|
| `net/http` | Server and client. Since 1.22: `mux.HandleFunc("GET /v1/licenses/{key}", h)` and `r.PathValue("key")` |
| `encoding/json` and **`encoding/json/v2`** (1.27) | JSON. v2 is faster and stricter. Check its options before switching an existing API |
| `log/slog` | Structured logging (`slog.New(slog.NewJSONHandler(os.Stdout, nil))`) |
| `embed` | Bundle files into the binary: `//go:embed static/*` above a `var static embed.FS` |
| `database/sql` | DB access (with a driver) |
| `crypto/ed25519`, `crypto/sha256`, `crypto/rand` | Signing update manifests and licence files. 1.27 adds ML-DSA |
| `uuid` (1.27) | Generate and parse UUIDs without a third-party package |
| `flag` | Simple CLIs |
| `os/exec` | Run processes (argument list, no shell) |
| `testing`, `testing/fstest`, `net/http/httptest` | Tests, fake file systems, fake HTTP servers |
| `slices`, `maps`, `cmp` | Generic helpers (`slices.SortFunc`, `slices.Contains`) |

### A minimal licence API

Not run — check before use.

```go
package main

import (
	"encoding/json"
	"log/slog"
	"net/http"
	"os"
	"time"
)

func main() {
	log := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	mux := http.NewServeMux()

	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusNoContent)
	})

	mux.HandleFunc("POST /v1/activate", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Key       string `json:"key"`
			MachineID string `json:"machineId"`
		}
		r.Body = http.MaxBytesReader(w, r.Body, 4<<10) // 4 KB cap
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Key == "" {
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		// TODO: look up key, check seats, record machine, return a signed token
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"ok": true})
	})

	srv := &http.Server{
		Addr:              ":" + envOr("PORT", "8080"),
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second, // always set timeouts on public servers
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      10 * time.Second,
	}
	log.Info("listening", "addr", srv.Addr)
	if err := srv.ListenAndServe(); err != nil {
		log.Error("server stopped", "err", err)
		os.Exit(1)
	}
}

func envOr(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}
```

Licence-key design (signing, offline checks, abuse limits) is in [[Licensing and Anti-Piracy]] and [[Keys, Cost Control and Abuse Prevention for Paid Apps]]. Hardening is in [[API Security Hardening Checklist]]. Hosting is in [[Deploying Backends Docker PaaS and VPS]].

## Recommended packages

Versions weren't checked. Let `go get pkg@latest` pick, then pin through `go.sum`.

| Need | Package | Notes |
|---|---|---|
| CLI with subcommands | `github.com/spf13/cobra` | Used by kubectl, gh, Hugo. `flag` is enough for one-command tools |
| Terminal UI | `github.com/charmbracelet/bubbletea` + `lipgloss`, `huh` (forms) | Elm-style TUI framework |
| HTTP router extras | `github.com/go-chi/chi/v5` | Optional since 1.22's routing patterns. Middleware is the main reason |
| SQL to typed Go | `sqlc` (code generator) | Write SQL, get type-safe functions |
| SQLite without cgo | `modernc.org/sqlite` | Pure Go, so cross-compiling stays easy. `mattn/go-sqlite3` needs cgo + a C compiler |
| Postgres | `github.com/jackc/pgx/v5` | |
| Config | std `os.Getenv` + `flag`, or `github.com/knadh/koanf` | Avoid heavy config frameworks |
| Testing helpers | std `testing`, optional `github.com/google/go-cmp` | `go-cmp` gives readable diffs |
| Errgroup, semaphore | `golang.org/x/sync` | Maintained by the Go team |
| Windows APIs | `golang.org/x/sys/windows` | Services, registry, DPAPI-ish calls |
| Windows service | `golang.org/x/sys/windows/svc` | Run a sync agent as a service |
| Desktop GUI with web UI | Wails | v2 stable, v3 beta (v3.0.0 release **unverified**) |
| Releases | GoReleaser | Builds, archives, checksums, GitHub release, optional signing hooks |

## Testing

Not run — check before use.

```go
package license

import (
	"context"
	"errors"
	"testing"
	"time"
)

type fakeStore map[string]License

func (f fakeStore) Get(_ context.Context, k string) (License, error) {
	if l, ok := f[k]; ok {
		return l, nil
	}
	return License{}, errors.New("not found")
}

func TestValidate(t *testing.T) {
	now := time.Date(2026, 11, 27, 12, 0, 0, 0, time.UTC)
	store := fakeStore{
		"OK-1":  {Key: "OK-1", ExpiresAt: now.Add(24 * time.Hour)},
		"OLD-1": {Key: "OLD-1", ExpiresAt: now.Add(-time.Hour)},
	}
	tests := []struct {
		name    string
		key     string
		wantErr error
	}{
		{"valid", "OK-1", nil},
		{"expired", "OLD-1", ErrExpired},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			svc := &Service{store: store, now: func() time.Time { return now }}
			_, err := svc.Validate(context.Background(), tt.key)
			if !errors.Is(err, tt.wantErr) {
				t.Fatalf("got %v, want %v", err, tt.wantErr)
			}
		})
	}
}

func FuzzParseKey(f *testing.F) {
	f.Add("ABCD-EFGH-IJKL")
	f.Fuzz(func(t *testing.T, s string) {
		_, _ = ParseKey(s) // must never panic
	})
}

func BenchmarkParseKey(b *testing.B) {
	for b.Loop() { // newer form; older code uses for i := 0; i < b.N; i++ (b.Loop version unverified)
		_, _ = ParseKey("ABCD-EFGH-IJKL")
	}
}
```

| Command | Does |
|---|---|
| `go test ./...` | All tests |
| `go test -run TestValidate/expired ./internal/license` | One subtest |
| `go test -race ./...` | Data-race detector (needs cgo on Windows, so a C compiler such as the one from MSYS2/LLVM-mingw. **Unverified** for current toolchains; it runs fine in Linux CI) |
| `go test -cover ./...` / `-coverprofile=c.out` + `go tool cover -html=c.out` | Coverage |
| `go test -fuzz=FuzzParseKey -fuzztime=30s` | Fuzz for 30 s. Failing inputs land in `testdata/fuzz/` |
| `go test -bench=. -benchmem` | Benchmarks with allocation counts |
| `go vet ./...` | Catches suspicious code (printf args, copied locks) |
| `staticcheck ./...` | Extra linter (install from honnef.co/go/tools) |

More on fuzzing in [[Property-Based Testing and Fuzzing]].

## Building, cross-compiling and releasing

Not run — check before use.

```powershell
# Small, reproducible release build for Windows
go build -trimpath -ldflags "-s -w -X main.version=1.4.0" -o dist/licsrv.exe ./cmd/licsrv

# Cross-compile from Windows (pure-Go code only; cgo needs a cross C compiler)
$env:CGO_ENABLED = "0"
$env:GOOS = "linux";   $env:GOARCH = "amd64"; go build -trimpath -ldflags "-s -w" -o dist/licsrv-linux-amd64 ./cmd/licsrv
$env:GOOS = "darwin";  $env:GOARCH = "arm64"; go build -trimpath -ldflags "-s -w" -o dist/licsrv-darwin-arm64 ./cmd/licsrv
$env:GOOS = "windows"; $env:GOARCH = "arm64"; go build -trimpath -ldflags "-s -w" -o dist/licsrv-win-arm64.exe ./cmd/licsrv
Remove-Item Env:GOOS, Env:GOARCH, Env:CGO_ENABLED

# GUI-subsystem exe (no console window) for a Windows helper
go build -ldflags "-H windowsgui -s -w" -o dist/helper.exe ./cmd/helper

# GoReleaser (all targets, archives, checksums, GitHub release)
goreleaser release --clean          # needs .goreleaser.yaml and a GITHUB_TOKEN in CI
goreleaser release --snapshot --clean   # local dry run
```

| Flag | Effect |
|---|---|
| `-trimpath` | Removes your local paths from the binary (privacy and reproducibility) |
| `-ldflags "-s -w"` | Strips the symbol table and DWARF debug info: smaller, but no symbols for debuggers |
| `-X main.version=1.4.0` | Sets a string variable at link time (version stamping) |
| `-H windowsgui` | Windows GUI subsystem, so no console flashes up |
| `CGO_ENABLED=0` | Fully static, easy cross-compiling. Requires pure-Go dependencies |

A hello-world HTTP server is roughly 5–10 MB stripped (rough figure, **unverified**). Containers can use `FROM scratch` or a distroless base plus the binary.

### Windows specifics

- **Sign every exe you ship** (see [[Code Signing and SmartScreen]]). Unsigned Go binaries are a known source of **antivirus false positives**, because malware authors use Go too. Submit false positives (see [[Antivirus False Positives]]). Stripping symbols doesn't change this much, so signing and reputation are the real fix.
- Use `-H windowsgui` for tray-less background helpers, and log to `%LOCALAPPDATA%\YourApp\logs`.
- Paths: use `filepath.Join` (OS separators), not `path.Join` (always `/`).
- Line endings: `bufio.Scanner` strips `\n` but leaves `\r` from Windows files. Use `strings.TrimRight(line, "\r")`.
- Run as a Windows service with `golang.org/x/sys/windows/svc`.

## Common compiler errors and fixes

| Error | Meaning | Fix |
|---|---|---|
| `declared and not used: x` | Unused local variable (it's an error, not a warning) | Use it, delete it, or assign to `_` |
| `"fmt" imported and not used` | Unused import | Remove it. `gopls`/`goimports` does this on save |
| `cannot use x (variable of type int) as int64 value` | No implicit numeric conversions | Convert: `int64(x)` |
| `cannot use p (variable of type Profile) as Applier value: Profile does not implement Applier (method Apply has pointer receiver)` | Methods on `*Profile` don't belong to `Profile` values | Pass `&p` |
| `assignment to entry in nil map` (runtime panic) | Map declared but never made | `m := map[string]int{}` or `make(map[string]int)` |
| `invalid memory address or nil pointer dereference` (panic) | Using a nil pointer, often an ignored `err` | Check `err` before using the value |
| `missing return` | A branch doesn't return | Add a final `return` |
| `x declared and not used` inside `if v, err := f(); err != nil` | Shadowing hides the outer variable | Declare outside, then `v, err = f()` |
| `all goroutines are asleep - deadlock!` | Unbuffered channel send/receive with no partner | Buffer the channel, start the receiver first, or close the channel |
| `import cycle not allowed` | Two packages import each other | Move shared types to a third package or use an interface |
| Loop variable captured by goroutines (pre-1.22 code) | All goroutines saw the last value | Fixed by per-iteration loop variables in Go 1.22+ (needs `go 1.22` or later in `go.mod`) |

## Decision guide

| If you need... | Pick |
|---|---|
| A server that shares DTOs and validation with your C# app | C# (ASP.NET Core minimal API) |
| The smallest-effort cross-platform CLI binary | Go |
| A CLI that must also be a library for Rust/C# via a C ABI | Rust (Go's `c-shared` mode works but brings its runtime along) |
| A JS/TS team or a frontend-heavy app | Node/Bun with Hono (see [[JavaScript Runtimes - Node, Bun and Deno]]) |
| A desktop GUI | C# on Windows. Wails if you want Go + web UI |
| Native C++ library access | C++ or Rust (see [[C++ for Apps - CMake, vcpkg and When to Use It]]) |

## Quick reference

| Task | Command |
|---|---|
| New module | `go mod init github.com/you/tool` |
| Add / upgrade dep | `go get pkg@latest` · `go get -u ./...` |
| Clean deps | `go mod tidy` |
| Why is a dep here | `go mod why -m pkg` |
| Run | `go run ./cmd/tool` |
| Build | `go build -trimpath -ldflags "-s -w" ./cmd/tool` |
| Test / race / fuzz | `go test ./...` · `go test -race ./...` · `go test -fuzz=Fuzz -fuzztime=30s` |
| Lint | `go vet ./...` · `staticcheck ./...` |
| Docs | `go doc net/http.ServeMux` · `go doc pkg@v1.2.3` (1.27) |
| Modernise code | `go fix ./...` |
| Install a tool | `go install honnef.co/go/tools/cmd/staticcheck@latest` |
| Vulnerability scan | `govulncheck ./...` (install from golang.org/x/vuln) |

## Checklist

- [ ] `go.mod` has `go 1.27` (or your minimum) and `go.sum` is committed
- [ ] `go vet`, `staticcheck` and `go test -race` pass in CI
- [ ] HTTP servers set `ReadHeaderTimeout`, read/write timeouts and body size limits
- [ ] Every `err` is checked or explicitly ignored with `_` and a comment
- [ ] Release built with `-trimpath -ldflags "-s -w"` and a version stamp
- [ ] Windows binaries signed, checksums published
- [ ] `govulncheck ./...` clean before each release

## Worked example

**Goal:** finish the `POST /v1/activate` TODO above for the licence server of a paid Windows app (say, a screenshot tool). The server checks the key and seat count in SQLite, records the machine, and returns an **Ed25519-signed token** the C# app can verify offline with the public key baked into the app. The licensing rules themselves come from [[Licensing and Anti-Piracy]] and [[Licence Server and Activation Backend]].

### Step 1: module and dependencies

Not run — check before use.

```powershell
mkdir licsrv; cd licsrv
go mod init example.com/licsrv          # placeholder module path
go get modernc.org/sqlite@latest        # pure-Go SQLite, keeps CGO_ENABLED=0 cross-builds working
go mod tidy
```

Generate the signing key once, offline, and keep the private half out of the repo (an environment variable or a secret file mounted by the host). Never commit it.

Not run — check before use.

```go
// cmd/keygen/main.go: prints a new key pair as base64. Run once, store the private key as a secret.
package main

import (
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"fmt"
)

func main() {
	pub, priv, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		panic(err)
	}
	fmt.Println("PUBLIC (embed in app):", base64.StdEncoding.EncodeToString(pub))
	fmt.Println("PRIVATE (secret store):", base64.StdEncoding.EncodeToString(priv.Seed()))
}
```

### Step 2: schema and store

Not run — check before use.

```go
// internal/store/store.go
package store

import (
	"context"
	"database/sql"
	"errors"

	_ "modernc.org/sqlite" // registers driver "sqlite"
)

var (
	ErrUnknownKey = errors.New("unknown key")
	ErrNoSeats    = errors.New("no seats left")
)

const schema = `
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS licenses (
  key        TEXT PRIMARY KEY,
  seats      INTEGER NOT NULL,
  expires_at TEXT NOT NULL              -- RFC 3339 UTC
);
CREATE TABLE IF NOT EXISTS activations (
  key        TEXT NOT NULL REFERENCES licenses(key),
  machine_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  PRIMARY KEY (key, machine_id)
);`

type Store struct{ db *sql.DB }

func Open(path string) (*Store, error) {
	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1) // SQLite: one writer; avoids "database is locked"
	if _, err := db.Exec(schema); err != nil {
		return nil, err
	}
	return &Store{db: db}, nil
}

// Activate records machineID for key if a seat is free. Re-activating the same machine is free.
func (s *Store) Activate(ctx context.Context, key, machineID string) (expiresAt string, err error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return "", err
	}
	defer tx.Rollback() // no-op after Commit

	var seats int
	if err := tx.QueryRowContext(ctx, `SELECT seats, expires_at FROM licenses WHERE key = ?`, key).
		Scan(&seats, &expiresAt); errors.Is(err, sql.ErrNoRows) {
		return "", ErrUnknownKey
	} else if err != nil {
		return "", err
	}

	var used int
	var already bool
	if err := tx.QueryRowContext(ctx,
		`SELECT COUNT(*), COALESCE(SUM(machine_id = ?), 0) > 0 FROM activations WHERE key = ?`,
		machineID, key).Scan(&used, &already); err != nil {
		return "", err
	}
	if !already {
		if used >= seats {
			return "", ErrNoSeats
		}
		if _, err := tx.ExecContext(ctx,
			`INSERT INTO activations(key, machine_id) VALUES (?, ?)`, key, machineID); err != nil {
			return "", err
		}
	}
	return expiresAt, tx.Commit()
}
```

### Step 3: the signed token and the handler

The token is `base64url(payload) + "." + base64url(signature)`. The payload is plain JSON, so the C# app can read it after checking the signature.

Not run — check before use.

```go
// internal/httpapi/activate.go
package httpapi

import (
	"crypto/ed25519"
	"encoding/base64"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"time"

	"example.com/licsrv/internal/store"
)

type API struct {
	Store *store.Store
	Key   ed25519.PrivateKey
	Log   *slog.Logger
	Now   func() time.Time
}

type tokenPayload struct {
	Key       string `json:"key"`
	MachineID string `json:"mid"`
	ExpiresAt string `json:"exp"`
	IssuedAt  string `json:"iat"`
}

func (a *API) Activate(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Key       string `json:"key"`
		MachineID string `json:"machineId"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 4<<10)
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || len(req.Key) < 10 || len(req.MachineID) != 64 {
		http.Error(w, "bad request", http.StatusBadRequest)
		return
	}
	exp, err := a.Store.Activate(r.Context(), req.Key, req.MachineID)
	switch {
	case errors.Is(err, store.ErrUnknownKey):
		http.Error(w, "unknown key", http.StatusNotFound)
		return
	case errors.Is(err, store.ErrNoSeats):
		http.Error(w, "no seats left", http.StatusConflict)
		return
	case err != nil:
		a.Log.Error("activate", "err", err) // never log the full key
		http.Error(w, "internal error", http.StatusInternalServerError)
		return
	}

	payload, _ := json.Marshal(tokenPayload{req.Key, req.MachineID, exp, a.Now().UTC().Format(time.RFC3339)})
	sig := ed25519.Sign(a.Key, payload)
	b64 := base64.RawURLEncoding
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]string{"token": b64.EncodeToString(payload) + "." + b64.EncodeToString(sig)})
}
```

Register it with `mux.HandleFunc("POST /v1/activate", api.Activate)`, put a rate limiter in front (per IP and per key; see [[Keys, Cost Control and Abuse Prevention for Paid Apps]]), and load the private key with `ed25519.NewKeyFromSeed(seed)` from an env var such as `LICSRV_SIGNING_SEED` (placeholder name).

### Step 4: an end-to-end test with httptest

Not run — check before use.

```go
func TestActivateSeatLimit(t *testing.T) {
	st, err := store.Open(filepath.Join(t.TempDir(), "t.db"))
	if err != nil {
		t.Fatal(err)
	}
	// seed: one licence with 1 seat (helper not shown: an INSERT into licenses)
	seedLicense(t, st, "TEST-KEY-0001", 1, "2027-12-31T00:00:00Z")

	_, priv, _ := ed25519.GenerateKey(nil) // nil = crypto/rand
	api := &httpapi.API{Store: st, Key: priv, Log: slog.New(slog.DiscardHandler), Now: time.Now}
	srv := httptest.NewServer(http.HandlerFunc(api.Activate))
	defer srv.Close()

	post := func(mid string) int {
		body := fmt.Sprintf(`{"key":"TEST-KEY-0001","machineId":"%s"}`, strings.Repeat(mid, 64))
		resp, err := http.Post(srv.URL, "application/json", strings.NewReader(body))
		if err != nil {
			t.Fatal(err)
		}
		resp.Body.Close()
		return resp.StatusCode
	}
	if got := post("a"); got != 200 { t.Fatalf("first machine: %d", got) }
	if got := post("a"); got != 200 { t.Fatalf("same machine again: %d", got) }
	if got := post("b"); got != 409 { t.Fatalf("second machine: want 409, got %d", got) }
}
```

`slog.DiscardHandler` is a newer addition to `log/slog` (Go 1.24, from memory, **unverified**); on older toolchains use `slog.New(slog.NewTextHandler(io.Discard, nil))`.

### Step 5: verify the token in the C# app

Not run — check before use.

```csharp
// .NET 10: System.Security.Cryptography has no built-in Ed25519 in all versions;
// NSec or BouncyCastle are the usual packages (check current .NET support before choosing).
static bool VerifyToken(string token, byte[] publicKey, out string payloadJson)
{
    payloadJson = "";
    var parts = token.Split('.');
    if (parts.Length != 2) return false;
    byte[] payload = Base64Url.DecodeFromChars(parts[0]);   // System.Buffers.Text.Base64Url (.NET 9+)
    byte[] sig = Base64Url.DecodeFromChars(parts[1]);
    var alg = NSec.Cryptography.SignatureAlgorithm.Ed25519;
    var key = NSec.Cryptography.PublicKey.Import(alg, publicKey, NSec.Cryptography.KeyBlobFormat.RawPublicKey);
    if (!alg.Verify(key, payload, sig)) return false;
    payloadJson = System.Text.Encoding.UTF8.GetString(payload);
    return true;
}
```

Whether .NET 10 ships Ed25519 in the box is **unverified** here; check [[Crypto Libraries - Don't Roll Your Own]] before picking a package.

### Step 6: build and ship

Not run — check before use.

```powershell
$env:CGO_ENABLED = "0"; $env:GOOS = "linux"; $env:GOARCH = "amd64"
go build -trimpath -ldflags "-s -w -X main.version=1.0.0" -o dist/licsrv ./cmd/licsrv
Remove-Item Env:GOOS, Env:GOARCH, Env:CGO_ENABLED
govulncheck ./...
```

Deploy the Linux binary in a distroless container or as a systemd service ([[Deploying Backends Docker PaaS and VPS]]) and back up the SQLite file ([[Backups and Disaster Recovery]]).

## What great looks like

A Go module meets the bar when:

- [ ] `go.mod` has a current `go` line (and `toolchain` if needed), `go.sum` is committed, and `go mod tidy` produces no diff in CI.
- [ ] `gofmt -l .` is empty, `go vet ./...` and `golangci-lint run` (with `errcheck`, `staticcheck`, `govet`, `revive` or similar) pass.
- [ ] `go test -race ./...` passes; table tests cover edge cases; fuzz targets exist for parsers.
- [ ] Every blocking call takes a `context.Context` as its **first parameter**, and `main` builds the root context from `signal.NotifyContext` so Ctrl+C/SIGTERM shut down cleanly.
- [ ] Errors are wrapped with `%w` and context (`fmt.Errorf("load config %s: %w", path, err)`), checked with `errors.Is/As`, and never ignored silently.
- [ ] Logging is `log/slog` with structured fields; no `fmt.Println` debugging left behind.
- [ ] HTTP clients and servers have explicit timeouts; servers use `ReadHeaderTimeout` at minimum.
- [ ] Releases are reproducible (`-trimpath`, version injected with `-ldflags -X`), signed on Windows, with checksums.

## Idiomatic vs AI-typical Go

| AI-typical | Idiomatic | Why |
|---|---|---|
| `interface UserRepository` declared next to its only implementation | Return concrete structs; declare small interfaces where they're *consumed* | Go interfaces are satisfied implicitly |
| Getters `GetName()` | `Name()` | Effective Go naming |
| `panic(err)` in library code | Return the error | Panics are for programmer bugs |
| `err != nil { return err }` with no context | `return fmt.Errorf("open %s: %w", path, err)` | Error messages read like a trail |
| `log.Fatal` deep inside packages | Return errors to `main`; only `main` exits | Testable, defers run |
| `ioutil.ReadFile` | `os.ReadFile` | `ioutil` is deprecated |
| `interface{}` | `any` | Alias since 1.18 |
| Hand-written `Contains`/`Max` helpers | `slices.Contains`, `slices.Max`, `maps.Keys`, built-in `min`/`max` | Standard library since 1.21 |
| Goroutine per item with no limit | `errgroup.Group` with `SetLimit(n)` | Bounded concurrency, first error cancels |
| `time.Sleep` polling loops | `time.Ticker` + `select` on `ctx.Done()` | Cancellable |
| Struct of booleans for options | Functional options or a config struct with zero-value defaults | Readable call sites |
| `encoding/json` v1 tags assumed in new code on 1.27 | `encoding/json/v2` where its stricter defaults help (check the 1.27 notes) | Fewer silent decoding surprises |

## Common AI mistakes with Go tooling

| Mistake | Fix |
|---|---|
| `GOPATH`-style instructions (`go get` to install binaries, code under `$GOPATH/src`) | Modules everywhere; `go install pkg@version` for tools |
| Adding `cobra` + `viper` for a three-flag tool | `flag` package or a small library; add cobra only for nested subcommands |
| Loop variable capture "fixes" (`v := v`) | Not needed since Go 1.22 (per-iteration loop variables) |
| `CGO_ENABLED=1` dependencies (mattn/go-sqlite3) in a cross-compiled CLI | Pure-Go alternatives (`modernc.org/sqlite`) or per-OS CI builds |
| `http.ListenAndServe(":8080", nil)` in production code | `http.Server{ReadHeaderTimeout: 5 * time.Second, …}` with graceful `Shutdown(ctx)` |

## Second worked example - a cross-platform CLI with clean shutdown and GoReleaser

**Goal:** `bulkdl`, a CLI that downloads a list of URLs concurrently (max 4 at once), shows progress on stderr, stops cleanly on Ctrl+C (removing partial files), and ships for Windows, macOS and Linux from one tag. This rotates away from the licence-server example above; CLI conventions are in [[CLI Tools Build Guide]].

Not run — check before use.

```go
// main.go
package main

import (
	"bufio"
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"path"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"golang.org/x/sync/errgroup"
)

var version = "dev" // set by -ldflags "-X main.version=1.2.3"

func main() {
	if err := run(os.Args[1:]); err != nil {
		if errors.Is(err, context.Canceled) {
			os.Exit(130) // conventional exit code for Ctrl+C
		}
		fmt.Fprintln(os.Stderr, "bulkdl:", err)
		os.Exit(1)
	}
}

func run(args []string) error {
	fs := flag.NewFlagSet("bulkdl", flag.ContinueOnError)
	outDir := fs.String("out", ".", "output folder")
	jobs := fs.Int("jobs", 4, "parallel downloads")
	showVersion := fs.Bool("version", false, "print version")
	if err := fs.Parse(args); err != nil {
		return err
	}
	if *showVersion {
		fmt.Println(version)
		return nil
	}
	if fs.NArg() != 1 {
		return errors.New("usage: bulkdl [-out dir] [-jobs n] urls.txt")
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	urls, err := readLines(fs.Arg(0))
	if err != nil {
		return err
	}
	client := &http.Client{Timeout: 5 * time.Minute}
	log := slog.New(slog.NewTextHandler(os.Stderr, nil))

	g, ctx := errgroup.WithContext(ctx)
	g.SetLimit(*jobs)
	for _, u := range urls {
		g.Go(func() error { // per-iteration u since Go 1.22
			dest := filepath.Join(*outDir, path.Base(u))
			if err := download(ctx, client, u, dest); err != nil {
				return fmt.Errorf("%s: %w", u, err)
			}
			log.Info("done", "url", u, "file", dest)
			return nil
		})
	}
	return g.Wait()
}

func download(ctx context.Context, c *http.Client, url, dest string) (err error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return err
	}
	resp, err := c.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("HTTP %d", resp.StatusCode)
	}

	tmp := dest + ".part"
	f, err := os.Create(tmp)
	if err != nil {
		return err
	}
	defer func() { // remove partial file on any failure, including cancellation
		if err != nil {
			f.Close()
			os.Remove(tmp)
		}
	}()
	if _, err = io.Copy(f, resp.Body); err != nil {
		return err
	}
	if err = f.Close(); err != nil {
		return err
	}
	return os.Rename(tmp, dest)
}

func readLines(p string) ([]string, error) {
	f, err := os.Open(p)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	var out []string
	s := bufio.NewScanner(f)
	for s.Scan() {
		if line := strings.TrimSpace(s.Text()); line != "" && !strings.HasPrefix(line, "#") {
			out = append(out, line)
		}
	}
	return out, s.Err()
}
```

```yaml
# .goreleaser.yaml (excerpt; GoReleaser v2 schema from memory)
version: 2
builds:
  - env: [CGO_ENABLED=0]
    goos: [windows, darwin, linux]
    goarch: [amd64, arm64]
    flags: [-trimpath]
    ldflags: ["-s -w -X main.version={{.Version}}"]
archives:
  - formats: [zip]          # field name changed across v2 minors; check `goreleaser check`
checksum:
  name_template: "checksums.txt"
```

Points worth copying: `run` returns errors so `main` alone decides exit codes; `signal.NotifyContext` + `errgroup.WithContext` means Ctrl+C cancels every in-flight request and the deferred cleanup removes `.part` files; `flag.NewFlagSet` with `ContinueOnError` keeps `run` testable; the version is injected at build time. Windows binaries still need signing ([[Code Signing and SmartScreen]]) — GoReleaser can call `signtool` via a `signs` hook, or sign in a separate CI step.

## Pitfalls

| Mistake | Fix |
|---|---|
| Ignoring errors with `_` everywhere | Handle or wrap every error. Linters (`errcheck` in golangci-lint) catch this |
| Writing to a nil map | Always `make` maps |
| Goroutine leaks (blocked forever on a channel) | Pass `ctx`, `select` on `ctx.Done()`. Use the 1.27 goroutine leak profile |
| Sharing a map between goroutines without a lock | `sync.Mutex` or `sync.Map`. `-race` finds it |
| No timeouts on `http.Client` | `&http.Client{Timeout: 10 * time.Second}`. The default client has none |
| Using cgo SQLite and then failing to cross-compile | Use `modernc.org/sqlite` or build per-OS in CI |
| Treating `len(s)` as character count | It's bytes. Use `utf8.RuneCountInString` |
| Overusing interfaces "like C#" | Accept interfaces, return structs. Define interfaces where they're used, small |
| Shipping unsigned exes | Sign them, or expect SmartScreen and antivirus friction |
| Big `init()` functions with side effects | Do setup explicitly in `main` |
| `database is locked` with SQLite under load | `db.SetMaxOpenConns(1)` for writes, WAL mode, and short transactions |
| Comparing secrets with `==` | `subtle.ConstantTimeCompare` (crypto/subtle) for API keys and HMACs |
| Logging full licence keys | Log a prefix or a hash; logs leak more often than databases |
| `v := v` loop-variable copies or goroutine-capture bugs from old answers | Go 1.22+ gives each iteration its own variable; remove the copies |
| `http.ListenAndServe` with no timeouts | `http.Server` with `ReadHeaderTimeout` and graceful `Shutdown` |
| Unbounded goroutines for a list of jobs | `errgroup` with `SetLimit` |

## FAQ

**Go or ASP.NET Core for the licence server?**
If you want to share DTOs, validation and crypto code with the C# app, stay in C# ([[ASP.NET Core Minimal API Zero to Deployed]], [[Template - ASP.NET Core API]]). Pick Go when you want a single small Linux binary with almost no runtime tuning and you're happy to define the API contract twice.

**Which Go version should `go.mod` say?**
The oldest version you test with, for example `go 1.27`. Since Go 1.21 the `toolchain` line lets the go command download a newer toolchain automatically; set `GOTOOLCHAIN=local` in CI if you want to forbid that.

**Do I need a web framework?**
No for most small APIs: `net/http` routing patterns (1.22+) cover methods and path parameters. Add `chi` only for its middleware set.

**How do I make Go errors useful in logs?**
Wrap with context at each layer (`fmt.Errorf("activate %s: %w", id, err)`), log once at the top with `slog`, and use `errors.Is`/`errors.As` to branch. Don't log and return the same error at every level.

**Why does Windows Defender flag my Go exe?**
Unsigned Go binaries look like a lot of Go malware to heuristics. Sign them, ship from a stable publisher name, and report false positives ([[Code Signing and SmartScreen]], [[Antivirus False Positives]]).

**Can Go call the same Win32 APIs as a C# desktop app?**
Yes through `golang.org/x/sys/windows` and `syscall.NewLazyDLL`, but for UI apps C# is the better home. Use Go for the server side and CLIs.

**`encoding/json` or `encoding/json/v2`?**
Keep v1 for existing endpoints until you've read the 1.27 migration notes; v2 is stricter about things like duplicate keys and case-insensitive matching (details **unverified** here). New internal tools can start on v2.

**How do I release for three OSes from my Windows PC?**
Keep `CGO_ENABLED=0` and pure-Go dependencies, then use GoReleaser or a loop over `GOOS`/`GOARCH`. Sign the Windows build and notarise the macOS one ([[macOS and Linux Packaging Basics]]).
**How should a Go CLI handle Ctrl+C?**
Create the root context with `signal.NotifyContext(ctx, os.Interrupt, syscall.SIGTERM)`, pass it to every blocking call, clean up partial work in `defer`, and exit 130 on cancellation. See the second worked example.

**cobra or the standard `flag` package?**
`flag` for single-command tools with a handful of options. cobra (or a lighter alternative) when you need nested subcommands, shell completions and generated docs.

## Unverified / changes fast

- Go 1.26 release date and contents, `wg.Go` and `b.Loop()` introduction versions: not checked.
- winget ID `GoLang.Go`, binary size figures, and `-race` needing cgo on Windows: from general knowledge.
- Wails v3 stable status (the picker note saw only a mirror listing v3.0.0).
- Third-party package status (cobra, bubbletea, chi, discordgo, modernc sqlite, koanf): not re-checked in 2026-11.
- The details of `encoding/json/v2` behaviour differences versus v1: check the release notes before migrating.
- No extra web searches were possible for this note on 2026-11-27 (session search limit). Go 1.27 facts come from search results summarising the official notes.
- Worked example: `slog.DiscardHandler` version, Ed25519 support in .NET 10 without a package, and the NSec API calls are from memory (**unverified**). No newer Go release than 1.27 was expected by 2026-11-28 (next is due 2027-02 on the usual cadence).
- Added 2026-12-01: the GoReleaser v2 `archives.formats` field name, and whether `encoding/json/v2` defaults suit every use, are from memory (**unverified**). Per-iteration loop variables (Go 1.22), `slices`/`maps`/`min`/`max` (1.21) and `signal.NotifyContext` (1.16) are long-standing.

## Real-world references

- [[Reference Repos - Backends and APIs]]: server codebases to compare structure, middleware and deployment against.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: GitHub CLI (`gh`) and Charm's Bubble Tea, Gum and Lip Gloss as model Go CLIs.
- [[Official Documentation Directory]]: where the Go and hosting docs live.
- [[Secure Coding Quick Checks by Stack]]: server-side checks before the licence API goes public.
- [[Template - .NET CLI Tool]]: the C# alternative if the CLI should share code with the app.
- Go documentation hub, Effective Go and the language spec: https://go.dev/doc/ , https://go.dev/doc/effective_go , https://go.dev/ref/spec
- Standard library reference: https://pkg.go.dev/std

## Sources

- https://go.dev/blog/go1.27 — Go 1.27 release date 2026-08-19 (checked 2026-11 via search results)
- https://go.dev/doc/go1.27 — generic methods, json/v2, uuid, ML-DSA, SIMD experiment, goroutine leak profile GA, go fix modernizers, go doc package@version, go mod tidy change (checked 2026-11 via search results)
- https://www.infoworld.com/article/4214999/go-1-27-brings-support-for-generic-methods.html — press summary of 1.27 (checked 2026-11)
- https://phoronix.com/news/Go-1.27 — press summary of 1.27 (checked 2026-11)
- https://docs-preview.wails.io/status/ — Wails v2 stable, v3 beta (checked for the picker note, 2026-11)
- https://go.dev/doc/devel/release — release cadence and support policy (general knowledge, not re-opened 2026-11)
- https://go.dev/doc/effective_go — naming, errors, interfaces (not re-fetched 2026-12-01)
- https://go.dev/blog/loopvar-preview — per-iteration loop variables in Go 1.22 (not re-fetched 2026-12-01)
- https://goreleaser.com/customization/ — GoReleaser configuration (doc home, not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Language Picker for App Makers]] — where Go sits next to C#, Rust, TS
- [[CLI Tools Build Guide]] — CLI UX, distribution
- [[Choosing a Backend as a Solo Dev]]
- [[Deploying Backends Docker PaaS and VPS]]
- [[Licensing and Anti-Piracy]] — what the licence server must do
- [[API Security Hardening Checklist]]
- [[Code Signing and SmartScreen]] and [[Antivirus False Positives]]
- [[Rust for App Developers]] — the other single-binary option
- [[JavaScript Runtimes - Node, Bun and Deno]]
- [[Property-Based Testing and Fuzzing]]
- [[Regex and Text Processing Cheat Sheet]] — Go's RE2 limits
- [[CLI Tools Build Guide]]
