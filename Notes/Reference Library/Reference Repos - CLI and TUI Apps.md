---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [reference-library, open-source, cli, tui, terminal, repos, rust, go, python, typescript]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "35 checked open-source CLI and terminal-UI repos to learn from beyond ripgrep, gh, Charm and Spectre.Console: argument parsers (clap, cobra, urfave/cli, kong, Typer, Click, commander, yargs, citty, oclif), prompt and TUI frameworks (Ratatui, Textual, Rich, Ink, Clack, Bubbles, Huh) and complete apps to study (fzf, btop, bottom, k9s, yazi, gitui, lazydocker, atuin, starship, zoxide, posting, harlequin, glow, delta, difftastic, eza, zellij, nushell, opencode, crush), with licences, last commit on 2026-12-01, folders to read, a UX rule table and two runnable-shape examples."
use-when: ["building a command-line tool or terminal UI and wanting a real, polished codebase to copy structure from", "choosing an argument parser or TUI framework in Rust, Go, Python or TypeScript", "designing --json output, exit codes, config files, shell completions, colours and TTY detection", "testing a TUI with snapshots", "checking whether code from a CLI project can go into a paid closed-source tool"]
stack: [rust, go, python, typescript, nodejs, ratatui, textual, ink, clap, cobra]
level: intermediate
---

# Reference Repos - CLI and TUI Apps

> [!summary] TL;DR
> - **Already covered:** ripgrep, bat, fd, GitHub CLI, Charm (Bubble Tea, Gum, Lip Gloss), Spectre.Console, lazygit, Helix, uv, Codex/Gemini CLI, Aider → [[Reference Repos - Developer Tools, Editors and AI Apps]]. This note adds frameworks per language and more complete apps.
> - **Nearly everything here is permissive.** MIT/Apache/ISC/BSD: Ratatui, Textual, Rich, Ink, clap (MIT OR Apache-2.0), cobra, oclif, commander, yargs, citty, Typer, Click, fzf, btop, k9s, yazi, gitui, atuin, starship (ISC), zoxide, posting, glow, delta, difftastic, lazydocker, bottom, harlequin, zellij, nushell, opencode. **Exceptions:** **eza is EUPL-1.2** (copyleft, compatible with GPL; don't paste into closed code), **Charm's Crush is FSL-1.1-MIT** (source-available; converts to MIT after two years; no competing use before then), and **Clack's licence is per package** (`packages/core/LICENSE`; GitHub shows no repo-level licence, npm lists MIT, **check**).
> - **Parser by language:** Rust → **clap** 4.6 (derive API); Go → **cobra** (noun-verb trees) or **kong** (struct tags); Python → **Typer** 0.29 (type hints) on **Click** 8.5; Node → **commander** 15 for small tools, **oclif** 6 for plugin-based multi-command CLIs, **citty** for tiny ESM tools.
> - **TUI by language:** Rust → **Ratatui** 0.30 (immediate mode); Python → **Textual** 8.2 (widgets + CSS) with **Rich** for plain output; Node → **Ink** 8 (React) or **Clack** for prompts; Go → Bubble Tea with **Bubbles** and **Huh** (forms).
> - **Best apps to read:** fuzzy finder engine → **fzf** `src/algo/`; system monitor → **btop** (C++) or **bottom** (Rust); async file manager with plugins → **yazi**; shell history with sync and encryption → **atuin** `crates/`; API client in a TUI → **posting** (Textual); data tool → **harlequin** (Textual SQL IDE).

## Use this note when
- You are about to build a CLI or TUI and want a polished, shipped codebase as a model.
- You need to choose a parser or TUI framework and want to see a big app built on it.
- You want concrete examples of `--json`, completions, config, colour and paging behaviour done well.

Read something else when:
- How to build and ship a CLI step by step → [[CLI Tools Build Guide]], [[Template - Rust CLI Tool]], [[Template - Python CLI Package]], [[Template - .NET CLI Tool]], [[Go for Tools and CLIs]].
- Terminal UI design rules → [[Terminal and TUI Interface Design]]; screenshots → [[Terminal and TUI App UI References]].
- Monitors specifically → [[System Monitors and Hardware Tools Build Guide]].
- Power-user shell setup → [[Terminal and PowerShell Productivity]].

## How an AI should use this note
- **Pick the framework from the language table**, then open one app built on it for structure.
- **Licence check:** almost all MIT/Apache, but eza (EUPL), Crush (FSL) and Clack (per-package) need a look.
- **Copy UX rules, not just code.** The UX rules table below lists behaviours users expect; each row names a repo that does it.
- **Versions:** parsers and TUI frameworks have breaking majors (Textual 8, Ink 8, commander 15, Ratatui 0.30 split into crates). Match the version you install.
- **Cite** as `owner/repo` + path + date checked (2026-12-01).

## Quick-pick table

| Need | Repo | Lang | Licence | Last commit |
|---|---|---|---|---|
| Argument parser (derive) | `clap-rs/clap` (4.6.10) | Rust | MIT OR Apache-2.0 | 2026-12-01 |
| Noun-verb command trees | `spf13/cobra` | Go | Apache-2.0 | 2026-07-11 |
| Simpler Go CLIs | `urfave/cli` | Go | MIT | 2026-11-10 |
| Struct-tag parser | `alecthomas/kong` | Go | MIT | 2026-11-28 |
| Type-hint CLIs | `fastapi/typer` (0.29.3) | Python | MIT | 2026-11-26 |
| Composable CLIs | `pallets/click` (8.5.1) | Python | BSD-3-Clause | 2026-11-16 |
| Node parser | `tj/commander.js` (15.1.0) | TS/JS | MIT | 2026-11-07 |
| Node parser (yargs style) | `yargs/yargs` | JS | MIT | 2026-11-17 |
| Tiny ESM CLI builder | `unjs/citty` (0.2.2) | TS | MIT | 2026-08-20 |
| Plugin-based multi-command framework | `oclif/oclif` (6.0.17) | TS | MIT | 2026-12-01 |
| Rust TUI | `ratatui/ratatui` (0.30.2) + `ratatui/templates` | Rust | MIT | 2026-11-30 |
| Python TUI | `Textualize/textual` (8.2.8) | Python | MIT | 2026-10-09 |
| Python rich output | `Textualize/rich` (15.0.0) | Python | MIT | 2026-11-07 |
| React for terminals | `vadimdemedes/ink` (8.0.0) | TS | MIT | 2026-11-24 |
| Prompts (Node) | `bombshell-dev/clack` (`@clack/prompts` 1.9.0) | TS | per package (npm: MIT) | 2026-11-30 |
| Bubble Tea components / forms | `charmbracelet/bubbles`, `charmbracelet/huh` | Go | MIT | 2026-12-01 / 2026-11-30 |
| Spinners | `sindresorhus/ora` | JS | MIT | 2026-10-31 |
| Shell scripting in JS | `google/zx` | JS | Apache-2.0 | 2026-11-05 |
| Fuzzy finder | `junegunn/fzf` | Go | MIT | 2026-12-01 |
| System monitor | `aristocratos/btop` | C++ | Apache-2.0 | 2026-11-28 |
| System monitor | `ClementTsang/bottom` | Rust | MIT | 2026-11-30 |
| Kubernetes TUI | `derailed/k9s` | Go | Apache-2.0 | 2026-12-01 |
| File manager | `sxyazi/yazi` | Rust | MIT | 2026-12-01 |
| Git TUI | `gitui-org/gitui` | Rust | MIT | 2026-10-06 |
| Docker TUI | `jesseduffield/lazydocker` | Go | MIT | 2026-11-15 |
| Shell history + sync | `atuinsh/atuin` | Rust | MIT | 2026-12-01 |
| Prompt | `starship/starship` | Rust | ISC | 2026-11-30 |
| Smarter cd | `ajeetdsouza/zoxide` | Rust | MIT | 2026-12-01 |
| API client TUI | `darrenburns/posting` | Python (Textual) | Apache-2.0 | 2026-10-15 |
| SQL IDE TUI | `tconbeer/harlequin` | Python (Textual) | MIT | 2026-11-25 |
| Markdown reader | `charmbracelet/glow` | Go | MIT | 2026-12-01 |
| Diff pager / structural diff | `dandavison/delta`, `Wilfred/difftastic` | Rust | MIT | 2026-11-30 / 2026-11-15 |
| `ls` replacement | `eza-community/eza` | Rust | **EUPL-1.2** | 2026-07-09 |
| Terminal workspace | `zellij-org/zellij` | Rust | MIT | 2026-11-30 |
| Structured-data shell | `nushell/nushell` | Rust | MIT | 2026-12-01 |
| AI coding agent TUI | `anomalyco/opencode` (was `sst/opencode`) | TS | MIT | 2026-12-01 |
| AI coding agent TUI | `charmbracelet/crush` | Go | **FSL-1.1-MIT** | 2026-12-01 |
| Install Python CLIs in isolation | `pypa/pipx` | Python | MIT | 2026-12-01 |

## Licence notes

| Licence | Closed paid CLI? | Notes |
|---|---|---|
| MIT, ISC, BSD-3, Apache-2.0 | Yes, keep notices | Rust crates often dual MIT OR Apache-2.0: pick one, keep its text |
| EUPL-1.2 (eza) | **No** for copied code | Copyleft; study only |
| FSL-1.1-MIT (Crush) | **No** for competing use during the two-year window | Each version becomes MIT two years after release, per the FSL model |
| Per-package (Clack) | Usually yes if each package is MIT | Read `packages/*/LICENSE` and npm metadata |

Static binaries (Rust, Go) bundle every dependency: ship a third-party notices file generated by `cargo about` / `go-licenses` or similar ([[Open Source, Closed Source and Licences]]).

## 1. Argument parsers and CLI frameworks

### clap — `clap-rs/clap`
- **Licence:** MIT OR Apache-2.0 (`Cargo.toml`) · crates.io 4.6.10 · **Last commit:** 2026-12-01.
- **Layout:** `clap_builder/`, `clap_derive/`, `clap_complete/` (completions for bash, zsh, fish, PowerShell, elvish), `clap_complete_nushell/`, `clap_mangen/` (man pages), `clap_lex/`, `examples/` (`git.rs` and `git-derive.rs` (subcommands), `pacman.rs` (short flags as subcommands), `cargo-example*.rs` (cargo plugins), `multicall-busybox.rs`, `repl.rs`, `tutorial_builder/`, `tutorial_derive/`, `typed-derive/`, each with a `.md` showing expected output).
- **Study:** derive API with doc comments as help text; completions and man pages generated at build time; the examples' `.md` files double as snapshot tests.

### cobra — `spf13/cobra`
- **Licence:** Apache-2.0 · **Last commit:** 2026-07-11.
- **Study:** command tree, persistent flags, `PreRun` hooks, completions; used by kubectl, gh and Hugo. Pair with `spf13/viper` for config (not checked here).

### kong and urfave/cli
- **kong** (MIT, 2026-11-28): define the CLI as a Go struct with tags; small and testable.
- **urfave/cli** (MIT, 2026-11-10): simpler, flag-first; good for single-command tools.

### Typer and Click
- **Typer** (MIT, 0.29.3): function signatures become commands; Rich-formatted help and errors; built on Click.
- **Click** (BSD-3, 8.5.1): groups, contexts, `CliRunner` for tests. Typer apps can use Click testing tools.

### commander, yargs, citty, oclif (Node)
- **commander** (MIT, 15.1.0): most common; small tools. **yargs** (MIT): middleware and rich parsing. **citty** (MIT, 0.2.2): tiny, ESM, lazy subcommands.
- **oclif** (MIT, 6.0.17, Salesforce): `src/commands/` and `templates/` scaffold multi-command CLIs with **plugins**, auto-generated READMEs (`readme-generator.ts`), and **tarball/installer builds** (`src/tarballs/`, `aws.ts` upload utilities). The reference for "a CLI that a company ships with plugins and auto-update".

## 2. TUI and prompt frameworks

### Ratatui — `ratatui/ratatui`
- **Licence:** MIT · crates.io 0.30.2 · **Last commit:** 2026-11-30.
- **Layout (checked):** split crates `ratatui-core/`, `ratatui-widgets/`, `ratatui-crossterm/`, `ratatui-termion/`, `ratatui-termwiz/`, `ratatui-termina/`, `ratatui-macros/`, `ratatui-calendar/`, plus the `ratatui/` facade; `examples/apps/` and `examples/concepts/`, `examples/vhs/` (VHS tapes for recorded demos); `ARCHITECTURE.md`, `BREAKING-CHANGES.md`.
- **Templates:** `ratatui/templates` (MIT, 2026-09-06) for `cargo generate` starters (simple, event-driven, component-based).
- **Study:** immediate-mode rendering (redraw the whole frame from state every tick), `TestBackend` for snapshot tests, `BREAKING-CHANGES.md` as a model for library upgrade notes.

### Textual and Rich — `Textualize/textual`, `Textualize/rich`
- **Licence:** MIT · PyPI textual 8.2.8, rich 15.0.0.
- **`examples/` (checked):** `calculator.py` + `.tcss`, `code_browser.py`, `dictionary.py`, `json_tree.py`, `markdown.py`, `five_by_five.py`, `sidebar.py`, `breakpoints.py`, `theme_sandbox.py`, `splash.py`.
- **Study:** widgets + CSS-like styling (`.tcss`), reactive attributes, workers for background tasks, command palette, themes, and `pilot` + snapshot testing (`pytest-textual-snapshot`). Rich for non-interactive output (tables, progress, tracebacks).

### Ink — `vadimdemedes/ink`
- **Licence:** MIT · npm 8.0.0 · **Last commit:** 2026-11-24.
- **`examples/` (checked):** `chat/`, `counter/`, `router/`, `scroll/`, `select-input/`, `table/`, `static/` (log lines above a live area), `subprocess-output/`, `terminal-resize/`, `alternate-screen/`, `aria/` (screen-reader support), `cursor-ime/`, `incremental-rendering/`, `render-throttle/`, `suspense/`, `use-focus/`, `use-input/`, `jest/`.
- **Study:** React components for terminal layout (Flexbox via Yoga), `<Static>` for completed output, focus management. Used by several AI coding CLIs.

### Clack — `bombshell-dev/clack`
- **Licence:** per package (`packages/core/LICENSE`; npm `@clack/prompts` 1.9.0 lists MIT, **check**) · **Last commit:** 2026-11-30.
- **Layout:** `packages/core/` (unstyled prompt primitives), `packages/prompts/` (styled prompts: `intro`, `text`, `select`, `multiselect`, `confirm`, `spinner`, `group`, `outro`), `examples/`.
- **Study:** a beautiful interactive setup wizard in a few lines; cancel handling (`isCancel`). Used by many `create-*` scaffolders.

### Bubbles and Huh (Go)
- **Bubbles** (MIT): list, table, text input, viewport, spinner, paginator for Bubble Tea. **Huh** (MIT): forms and prompts, usable standalone or inside Bubble Tea.

## 3. Complete apps to study

### fzf — `junegunn/fzf`
- **Licence:** MIT · **Last commit:** 2026-12-01 · Go.
- **`src/` (checked):** `algo/` (fuzzy matching and scoring, including a V1 greedy and V2 optimal algorithm), `tui/` (its own terminal layer), `matcher.go`, `merger.go`, `chunklist.go` (chunked item storage for millions of lines), `reader.go` (streaming input), `pattern.go` (extended search syntax), `tokenizer.go`, `server.go` (HTTP server for remote control), `tmux.go`, `zellij.go`, `history.go`, `cache.go`; `shell/` (key bindings and completion for bash/zsh/fish), `man/`.
- **Study:** **streaming + concurrent matching** that stays responsive with huge inputs; scoring explained in comments; integration with other tools through stdin/stdout. Algorithm background: [[Algorithms for App Developers - Search, Text and Diff]].

### btop and bottom (system monitors)
- **btop** (Apache-2.0, C++): `src/` with per-OS collectors (`linux/`, `osx/`, `freebsd/`, `openbsd/`, `netbsd/`) behind one interface, `btop_draw.cpp` (graphs with braille/block characters), `btop_theme.cpp` + `themes/`, `btop_menu.cpp`, `btop_config.cpp`. **Lesson:** platform collectors behind a shared data model; themes as data files.
- **bottom** (MIT, Rust): cross-platform including Windows; widget layout from config. Pair with [[System Monitors and Hardware Tools Build Guide]].

### yazi — `sxyazi/yazi`
- **Licence:** MIT (plus `LICENSE-ICONS`) · Rust · **Last commit:** 2026-12-01.
- **Layout (checked):** about 35 crates: `yazi-fm/` (app), `yazi-core/`, `yazi-scheduler/` (background tasks with progress), `yazi-plugin/` + `yazi-binding/` (Lua plugins), `yazi-adapter/` (image protocols: Kitty, iTerm2, Sixel), `yazi-watcher/`, `yazi-vfs/` + `yazi-sftp/`, `yazi-dds/` (data distribution between instances), `yazi-config/`, `yazi-widgets/`, `yazi-headless/`.
- **Study:** async I/O so the UI never blocks; a **task scheduler** with cancellation; Lua plugin API; image previews in terminals.

### atuin — `atuinsh/atuin`
- **Licence:** MIT · Rust · **Last commit:** 2026-12-01.
- **`crates/` (checked):** `atuin-client/`, `atuin-server/`, `atuin-history/`, `atuin-daemon/`, `atuin-dotfiles/`, `atuin-kv/`, `atuin-scripts/`, `atuin-ai/`, `atuin-common/`, `atuin-domain/`, `atuin-pty-proxy/`; `deny.toml` (cargo-deny licence/advisory checks), `k8s/`, `systemd/`.
- **Study:** **end-to-end encrypted sync** of local data to a server you can self-host, a client/server split in one workspace, and licence/advisory policy in CI with `cargo-deny`. Compare with [[Sync Engines for Local-First Apps - Server Side]].

### posting and harlequin (Textual apps)
- **posting** (Apache-2.0): `src/posting/` has `app.py`, `collection.py` (requests stored as YAML files, Git-friendly), `environments.py`, `variables.py`, `scripts.py` (pre/post request scripts), `themes.py`, `jump_overlay.py`/`jumper.py` (keyboard jump mode), `importing/` (import from other API clients), `widgets/`. **Lesson:** local files as the data store, vim-like navigation, themes.
- **harlequin** (MIT): SQL IDE with adapters per database as plugins; data table rendering for large result sets.

### Other apps worth a look
- **k9s** (Apache-2.0, Go): views over a live API with watch streams, skins, plugins, hotkeys config.
- **gitui** (MIT, Rust) and **lazydocker** (MIT, Go): async Git/Docker operations behind responsive panels.
- **starship** (ISC) and **zoxide** (MIT): shell integration via `init` scripts for many shells; config in TOML; very fast startup.
- **glow** (MIT): Markdown rendering in the terminal with a pager and file browser.
- **delta** and **difftastic** (MIT): pagers that improve Git output; difftastic parses code with tree-sitter.
- **zellij** (MIT): terminal multiplexer with WebAssembly plugins. **nushell** (MIT): pipelines of structured data.
- **opencode** (MIT, now `anomalyco/opencode`) and **Crush** (FSL-1.1-MIT): full TUI apps for AI coding agents; read opencode for copyable patterns, Crush for ideas only.

## UX rules table (what users expect, and who does it well)

| Rule | Why | Model repo |
|---|---|---|
| Plain, uncoloured output when stdout is not a TTY | Pipes and scripts | bat, gh `pkg/iostreams` |
| Respect `NO_COLOR` and `--color=auto|always|never` | Accessibility, logs | bat, fd, ripgrep |
| `--json` (or `--format json`) on list/show commands | Machine use, AI agents | gh, nushell, k9s output modes |
| Exit code 0 success, 1 failure, 2 usage error; documented | Scripts | clap (usage errors exit 2), posting (`exit_codes.py`) |
| Errors on stderr, data on stdout | Pipes | ripgrep, fzf |
| Shell completions generated, not hand-written | Discoverability | clap_complete, cobra |
| Config in the platform's config dir (XDG on Linux, `%APPDATA%` on Windows) | Predictability | starship, atuin, yazi |
| Interactive prompts skipped when not a TTY; flags for every prompt | CI use | gh `internal/prompter`, Clack + flags |
| Ctrl+C cancels cleanly and restores the terminal | Trust | Ratatui `restore`, Textual |
| Long work shows progress, can be cancelled | Responsiveness | yazi scheduler, Rich progress |
| Respect terminal width; no horizontal overflow | Small terminals | Ink `terminal-resize`, Textual breakpoints |
| A `--version` that prints version and commit | Support | starship, atuin |
| Help text with examples | Learnability | clap examples, gh |

## Pattern index: where to look for X

| You want to build… | Look at | Folder / file | Licence |
|---|---|---|---|
| Fast fuzzy matching on huge input | fzf | `src/algo/`, `src/matcher.go` | MIT |
| Completions and man pages | clap | `clap_complete/`, `clap_mangen/` | MIT/Apache |
| Plugin CLIs with installers | oclif | `src/tarballs/`, `templates/` | MIT |
| Panels over live data | k9s, btop | views; `btop_draw.cpp` | Apache-2.0 |
| Background tasks with progress | yazi | `yazi-scheduler/` | MIT |
| Lua plugins | yazi | `yazi-plugin/`, `yazi-binding/` | MIT |
| Encrypted sync to a server | atuin | `crates/atuin-client`, `atuin-server` | MIT |
| Request collections as files | posting | `collection.py` | Apache-2.0 |
| Keyboard jump overlay | posting | `jump_overlay.py`, `jumper.py` | Apache-2.0 |
| React-style TUI | Ink | `examples/` | MIT |
| Setup wizard prompts | Clack | `packages/prompts/` | MIT (check) |
| Snapshot-tested TUI | Textual; Ratatui | `pytest-textual-snapshot`; `TestBackend` | MIT |
| Shell integration (`init` scripts) | zoxide, starship | `templates/`/`src/init` | MIT/ISC |
| Licence policy in CI | atuin | `deny.toml` | MIT |

## How to use these references (quality bar)
- [ ] Licence checked; EUPL/FSL code not copied.
- [ ] Framework version matches what you install.
- [ ] The UX rules table is satisfied (TTY, NO_COLOR, JSON, exit codes, stderr).
- [ ] Terminal state is restored on panic/exception (raw mode off, cursor shown, alternate screen left).
- [ ] Works on Windows Terminal, macOS Terminal and a Linux terminal; tested at 80×24.
- [ ] Third-party notices generated for the binary.

## What great looks like (for a CLI/TUI built from these references)
- [ ] `tool --help` shows examples; `tool <cmd> --help` per subcommand.
- [ ] Every interactive choice has a flag; `--yes` for confirmations; non-TTY mode never blocks.
- [ ] `--json` output is stable and documented as an interface.
- [ ] Completions for bash, zsh, fish and PowerShell installed by the package or `tool completions <shell>`.
- [ ] Startup under 100 ms for simple commands (lazy-load heavy modules).
- [ ] Snapshot tests for help text and TUI screens.
- [ ] Installs via the platform's package managers (winget, Homebrew, cargo/pipx/npm) ([[CLI Tools Build Guide]]).

## Worked example: a log-viewer TUI for a game server host (Python, Textual)
**Goal:** operators tail logs from several servers, filter by level, and jump to errors.

1. **Framework:** Textual 8 (MIT); layout and keyboard model from `posting` (Apache-2.0) studied, jump overlay idea re-implemented.
2. **Filtering:** fuzzy filter inspired by fzf's scoring ([[Algorithms for App Developers - Search, Text and Diff]]); own code.
3. **Plain mode:** `logview --plain --json` prints filtered lines as JSON Lines when stdout is not a TTY.
4. **Tests:** Textual pilot tests for key bindings; snapshot tests for the main screen.
5. **Packaging:** `pipx install logview` ([[Template - Python CLI Package]]).

## Code: Textual app with a filterable table and a plain/JSON mode

Not run — check before use. Python 3.11+, `textual` 8.x, `typer` 0.29.x. Written for this note.

```python
# logview/app.py
from __future__ import annotations

import json
import sys
from dataclasses import dataclass, asdict
from pathlib import Path

import typer
from textual.app import App, ComposeResult
from textual.binding import Binding
from textual.widgets import DataTable, Footer, Header, Input


@dataclass(frozen=True)
class LogLine:
    level: str
    source: str
    message: str


def parse_lines(path: Path) -> list[LogLine]:
    out: list[LogLine] = []
    for raw in path.read_text(encoding="utf-8", errors="replace").splitlines():
        # expected: "LEVEL source: message"; anything else becomes INFO
        level, _, rest = raw.partition(" ")
        source, _, message = rest.partition(": ")
        if level not in {"DEBUG", "INFO", "WARN", "ERROR"}:
            level, source, message = "INFO", "-", raw
        out.append(LogLine(level, source or "-", message))
    return out


def matches(line: LogLine, query: str) -> bool:
    q = query.lower().strip()
    if not q:
        return True
    hay = f"{line.level} {line.source} {line.message}".lower()
    return all(part in hay for part in q.split())


class LogViewApp(App[None]):
    CSS = """
    Input { dock: top; }
    DataTable { height: 1fr; }
    """
    BINDINGS = [
        Binding("ctrl+f", "focus_filter", "Filter"),
        Binding("e", "next_error", "Next error"),
        Binding("q", "quit", "Quit"),
    ]

    def __init__(self, lines: list[LogLine]) -> None:
        super().__init__()
        self.lines = lines
        self.visible: list[LogLine] = lines

    def compose(self) -> ComposeResult:
        yield Header()
        yield Input(placeholder="filter: words must all match (e.g. 'error auth')", id="filter")
        yield DataTable(id="table", zebra_stripes=True, cursor_type="row")
        yield Footer()

    def on_mount(self) -> None:
        table = self.query_one(DataTable)
        table.add_columns("Level", "Source", "Message")
        self.refresh_table("")
        table.focus()

    def refresh_table(self, query: str) -> None:
        table = self.query_one(DataTable)
        table.clear()
        self.visible = [l for l in self.lines if matches(l, query)]
        for l in self.visible:
            table.add_row(l.level, l.source, l.message)
        self.sub_title = f"{len(self.visible)} of {len(self.lines)} lines"

    def on_input_changed(self, event: Input.Changed) -> None:
        self.refresh_table(event.value)

    def action_focus_filter(self) -> None:
        self.query_one(Input).focus()

    def action_next_error(self) -> None:
        table = self.query_one(DataTable)
        start = table.cursor_row + 1
        for i in range(start, len(self.visible)):
            if self.visible[i].level == "ERROR":
                table.move_cursor(row=i)
                return
        self.bell()


cli = typer.Typer(add_completion=True, help="View and filter server logs.")


@cli.command()
def main(
    path: Path = typer.Argument(..., exists=True, readable=True, help="Log file"),
    filter: str = typer.Option("", "--filter", "-f", help="Filter words"),
    plain: bool = typer.Option(False, "--plain", help="Print matching lines, no TUI"),
    as_json: bool = typer.Option(False, "--json", help="JSON Lines output (implies --plain)"),
) -> None:
    lines = parse_lines(path)
    if as_json or plain or not sys.stdout.isatty():
        for l in (l for l in lines if matches(l, filter)):
            if as_json:
                sys.stdout.write(json.dumps(asdict(l)) + "\n")
            else:
                sys.stdout.write(f"{l.level} {l.source}: {l.message}\n")
        raise typer.Exit(code=0)
    LogViewApp(lines).run()


if __name__ == "__main__":
    cli()
```

Check before use: `DataTable.move_cursor`, `Input.Changed` and `App.bell` names against Textual 8 docs; Textual's API changed across majors.

## Second worked example: a project scaffolder for a browser-extension starter (Node, Clack)
**Goal:** `npm create my-ext@latest` asks a few questions and writes a WXT project ([[Template - Chrome MV3 Extension]]).

1. **Prompts:** Clack (`@clack/prompts` 1.9.0); every question also has a flag (`--name`, `--framework`, `--yes`) so CI can run it non-interactively.
2. **Parser:** citty (MIT) for flags; tiny and ESM.
3. **Behaviour:** refuses to write into a non-empty folder without `--force`; prints next steps; exit code 1 on cancel.

Not run — check before use. Node 20+, `@clack/prompts` 1.x, `citty` 0.2.x.

```ts
#!/usr/bin/env node
// src/index.ts
import { defineCommand, runMain } from "citty";
import * as p from "@clack/prompts";
import { existsSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const main = defineCommand({
  meta: { name: "create-my-ext", version: "1.0.0", description: "Scaffold a browser extension" },
  args: {
    dir: { type: "positional", required: false, description: "Target folder" },
    framework: { type: "string", description: "react | svelte | vanilla" },
    yes: { type: "boolean", description: "Accept defaults, no prompts" },
    force: { type: "boolean", description: "Allow a non-empty folder" },
  },
  async run({ args }) {
    const interactive = process.stdout.isTTY && !args.yes;
    if (interactive) p.intro("create-my-ext");

    let dir = args.dir as string | undefined;
    if (!dir && interactive) {
      const answer = await p.text({ message: "Project folder?", placeholder: "my-extension", defaultValue: "my-extension" });
      if (p.isCancel(answer)) return cancel();
      dir = answer;
    }
    dir ??= "my-extension";

    let framework = args.framework as string | undefined;
    if (!framework && interactive) {
      const answer = await p.select({
        message: "UI framework?",
        options: [
          { value: "react", label: "React" },
          { value: "svelte", label: "Svelte" },
          { value: "vanilla", label: "No framework" },
        ],
      });
      if (p.isCancel(answer)) return cancel();
      framework = answer as string;
    }
    framework ??= "vanilla";
    if (!["react", "svelte", "vanilla"].includes(framework)) {
      console.error(`Unknown framework: ${framework}`);
      process.exitCode = 2; // usage error
      return;
    }

    const target = resolve(dir);
    if (existsSync(target) && readdirSync(target).length > 0 && !args.force) {
      console.error(`${target} is not empty (use --force)`);
      process.exitCode = 1;
      return;
    }

    const s = interactive ? p.spinner() : null;
    s?.start("Writing files");
    mkdirSync(join(target, "entrypoints"), { recursive: true });
    writeFileSync(
      join(target, "package.json"),
      JSON.stringify({ name: dir, private: true, type: "module", scripts: { dev: "wxt", build: "wxt build" } }, null, 2),
    );
    writeFileSync(join(target, "entrypoints", "background.ts"), "export default defineBackground(() => {});\n");
    s?.stop("Files written");

    const next = `cd ${dir}\nnpm install\nnpm run dev`;
    if (interactive) p.outro(`Done. Next:\n${next}`);
    else console.log(next);
  },
});

function cancel() {
  p.cancel("Cancelled");
  process.exitCode = 1;
}

runMain(main);
```

## Common AI mistakes when building CLIs and TUIs

| Mistake | Fix |
|---|---|
| Colours and spinners when piped | Detect TTY; honour `NO_COLOR` |
| Prompts with no flag equivalent | Every prompt gets a flag and `--yes` |
| Printing errors to stdout | stderr for errors and logs |
| Exit code 0 on failure | Non-zero, documented codes |
| Not restoring the terminal on panic | Use the framework's restore hooks (Ratatui `restore`, Textual handles it) |
| Copying eza code into a closed tool | EUPL: study only |
| Using Ratatui 0.2x examples with 0.30 crates | Check `BREAKING-CHANGES.md` |
| Blocking the UI thread on I/O | Workers/async (Textual workers, yazi scheduler) |
| Hand-written completions that drift | Generate from the parser |
| Loading heavy modules at startup | Lazy imports; measure startup |

## FAQ
**Rust, Go, Python or Node for a new CLI?** Single static binary and speed → Rust or Go. Fast iteration and data work → Python (with pipx/uv for install). Shipping alongside a JS project → Node. See [[CLI Tools Build Guide]].

**Ratatui or Bubble Tea?** Same idea (redraw from state) in different languages; choose by language.

**Textual or Rich?** Rich for output (tables, progress); Textual when users navigate and interact.

**Is Ink fast enough for big lists?** Use `<Static>` for finished output and virtualise long lists; see its `incremental-rendering/` and `render-throttle/` examples.

**How do AI agents use my CLI?** Through `--json` and stable exit codes; document both, and avoid interactive prompts without flags ([[AI Agents and MCP Servers as an App Type Build Guide]]).

## Pitfalls
- **Windows differences:** ANSI support, path separators, `%APPDATA%`; test in Windows Terminal and PowerShell.
- **Unicode width:** emoji and CJK characters break column alignment; use width-aware libraries.
- **Mouse support** is a bonus, never the only way.
- **Repo moves:** `sst/opencode` → `anomalyco/opencode`; Clack moved from a personal account to `bombshell-dev/clack`.

## Unverified / changes fast
- Clack's exact per-package licence text (npm shows MIT; GitHub detected none at repo level).
- The two-year MIT conversion terms of Crush's FSL-1.1-MIT were read only from the licence header.
- Ratatui 0.30 still exposing `ratatui::init()`/`restore()` helpers: **unverified** (not used in the code above).
- Textual 8 method names used in the code sample.
- fzf's algorithm names (V1/V2) are from its source comments as known before 2026; not re-read.

## Real-world references
- [[Terminal and TUI App UI References]] — screenshots of many of these apps.
- [[Terminal and TUI Interface Design]] — layout, colour and keyboard rules.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — ripgrep, gh, Charm, Spectre.Console.

## Sources
- GitHub repo pages and `commits.atom` feeds for all 41 repos checked, fetched 2026-12-01 (licence sidebar; `sst/opencode` redirect to `anomalyco/opencode`).
- Licence files read 2026-12-01: `charmbracelet/crush/LICENSE` (FSL-1.1-MIT), `bombshell-dev/clack` (licence at `packages/core/LICENSE`), `clap-rs/clap/Cargo.toml` (`MIT OR Apache-2.0`).
- Folder listings from GitHub tree pages 2026-12-01: Ratatui root and `examples/`, Textual `examples/`, Ink `examples/`, Clack `packages/`, atuin `crates/`, yazi root, fzf `src/`, posting `src/posting/`, oclif `src/`, clap `examples/`, btop `src/`.
- Registry versions 2026-12-01: crates.io `ratatui` 0.30.2, `clap` 4.6.10, `crossterm` 0.29.0; PyPI `textual` 8.2.8, `rich` 15.0.0, `typer` 0.29.3, `click` 8.5.1; npm `ink` 8.0.0, `@clack/prompts` 1.9.0, `commander` 15.1.0, `citty` 0.2.2, `oclif` 6.0.17.

## Related
- [[CLI Tools Build Guide]] · [[Terminal and TUI Interface Design]] · [[Template - Rust CLI Tool]] · [[Template - Python CLI Package]] · [[Go for Tools and CLIs]]
- [[Reference Repos - Developer Tools, Editors and AI Apps]] · [[System Monitors and Hardware Tools Build Guide]] · [[Rust for App Developers]]
- [[Open Source, Closed Source and Licences]] · [[Reference Library MOC]]
