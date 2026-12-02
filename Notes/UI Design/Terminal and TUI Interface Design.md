---
created: 2026-12-01
updated: 2026-12-01
tags: [ui, cli, tui, terminal, colour, accessibility, bubbletea, ratatui, textual, rich]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "Visual and interaction design for command-line tools and full-screen terminal UIs: output hierarchy, colour depth and NO_COLOR rules, semantic ANSI palettes that work on light and dark terminals, box drawing and layout grids, spinners and progress (incl. OSC 9;4 taskbar progress), tables, prompts, key hints and help, errors, hyperlinks, resizing, Windows quirks and accessibility, with Rich, Lip Gloss/Bubble Tea, Ratatui, Textual and C# code."
use-when: ["designing the output of a CLI tool so it is readable and scriptable", "building a full-screen TUI (dashboard, file manager, git client, monitor)", "choosing colours that work on light and dark terminals and with NO_COLOR", "adding spinners, progress bars, tables, prompts or key hints to a terminal app", "making a CLI accessible and Windows-friendly"]
stack: [terminal, go, bubbletea, lipgloss, rust, ratatui, python, rich, textual, csharp, spectre-console]
level: intermediate
verified: 2026-12-01
---

# Terminal and TUI Interface Design

A terminal is a grid of character cells with up to 16.7 million colours, no images (usually), no mouse (often) and two audiences: **people** reading it and **scripts** parsing it. Good terminal design serves both. This note covers line-oriented CLI output and full-screen TUIs. The engineering side (argument parsing, exit codes, packaging) is in [[CLI Tools Build Guide]]; images of polished TUIs with specs are in [[Terminal and TUI App UI References]].

> [!summary] TL;DR
> - **Two modes, always:** human output when stdout is a TTY; plain, stable, machine-readable output (`--json`, no colour, no spinners) when piped or when `--json`/`--plain` is passed.
> - **Colour rules:** respect `NO_COLOR` (any non-empty value disables colour), `--no-color`, `TERM=dumb`; honour `FORCE_COLOR`/`CLICOLOR_FORCE`; detect depth (`COLORTERM=truecolor` → 24-bit, else 256, else 16) and let the library downsample.
> - **Use the terminal's own palette (ANSI 16) for semantics** — green ok, yellow warn, red error, cyan/blue info, dim for secondary — so the user's theme (light or dark) applies. Use truecolor only for brand accents with an adaptive light/dark pair.
> - **Hierarchy without fonts:** bold for headings and key values, dim for metadata, colour for state, indentation (2 spaces) and blank lines for grouping, symbols (✓ ✗ ! → •) with ASCII fallbacks.
> - **TUIs:** titled bordered panes, one focused pane with an accent border, a context-sensitive key-hint footer, `?` for full help, `q`/`Esc`/`Ctrl+C` always exit and restore the terminal; reflow on resize; works at 80×24.
> - **Progress:** spinner for unknown duration, bar with count/percent/ETA for known; write to **stderr**; update ≤ 10–15 times a second; leave a final summary line; optional OSC 9;4 for Windows Terminal taskbar progress.

## Use this note when
- You are designing what a CLI prints, or building a full-screen TUI.
- You are choosing a library (Rich/Textual, Bubble Tea/Lip Gloss, Ratatui, Spectre.Console) and want design rules that hold across them.
- Read instead: [[CLI Tools Build Guide]] (commands, flags, exit codes, distribution); [[Go for Tools and CLIs]]; [[Template - .NET CLI Tool]] / [[Template - Python CLI Package]] (starters); [[Terminal and PowerShell Productivity]] (using terminals).

## 1. Output design for line-oriented CLIs

### Streams
| Stream | Content |
|---|---|
| **stdout** | The result: data, the thing the user asked for. Must be pipeable |
| **stderr** | Progress, spinners, logs, warnings, errors, prompts |
| **Exit code** | 0 success, non-zero failure (see [[CLI Tools Build Guide]]) |

### Hierarchy toolkit

| Tool | Use for | Example |
|---|---|---|
| **Bold** | Headings, the key value in a line | `Deployed api to **production**` |
| **Dim / faint** | Secondary info: paths, timings, IDs, hints | `  (took 3.2s)` |
| **Colour** | State only | ✓ green, ✗ red, ! yellow |
| **Indentation** | Hierarchy; 2 spaces per level | Sub-steps under a step |
| **Blank lines** | Separate sections; never more than one in a row |
| **Symbols** | Fast scanning; always with words | `✓ 12 passed  ✗ 1 failed  ○ 3 skipped` |
| **Alignment** | Columns of values; right-align numbers | Tables, key: value lists |
| **Underline** | Links (when OSC 8 hyperlinks unsupported) | Rare otherwise |
| **Italic** | Avoid for meaning: many terminals/fonts don't render it | — |

### A good success output
```
✓ Built 3 packages in 4.1s
  web     1.2 MB  dist/web
  api     340 KB  dist/api
  worker  95 KB   dist/worker

Next: run `acme deploy --env staging`
```
- Lead with the outcome (symbol + verb + object + key number).
- Details indented, aligned, numbers right-aligned.
- End with the **next step** when there is an obvious one.

### A good error output
```
✗ Couldn't read config file acme.toml
  line 12: expected a number for `port`, found "eighty"

  Fix: set `port = 8080` in acme.toml
  Docs: https://example.com/docs/config#port
```
- What failed (plain words) → where (file, line, column) → why → how to fix → where to learn more.
- No stack trace by default; show it with `--verbose`/`--debug` or write it to a log file and print the path.
- Typos in commands: suggest the closest match ("Unknown command 'deplyo'. Did you mean 'deploy'?") using edit distance ([[Algorithms for App Developers - Search, Text and Diff]]).

### Verbosity levels
| Flag | Prints |
|---|---|
| `-q` / `--quiet` | Only errors (and the result on stdout) |
| default | Outcome, warnings, short progress |
| `-v` | Steps and timings |
| `-vv` / `--debug` | Everything, including HTTP requests (redact secrets) |

## 2. Colour

### When to use colour
Enable colour only if **all** are true: stdout (or stderr, for the stream you're writing) is a TTY; `NO_COLOR` is unset or empty; no `--no-color` flag; `TERM` is not `dumb`. Force colour if `FORCE_COLOR` (non-zero) or `CLICOLOR_FORCE=1` or `--color=always`. Offer `--color=auto|always|never`.

### Colour depth detection
| Signal | Depth |
|---|---|
| `COLORTERM=truecolor` or `24bit` | 24-bit (16.7 M colours) |
| `TERM` ends with `-256color` | 256 |
| Otherwise (`xterm`, `screen`, Linux console) | 16 (ANSI) |
| Windows Terminal, modern conhost with VT enabled | 24-bit |
| CI logs (GitHub Actions, GitLab) | Usually ANSI 16/256 rendered in the web log; set `FORCE_COLOR` if you want it |

Libraries handle this: Lip Gloss/termenv and Rich detect and downsample; Ratatui/crossterm emit what you ask, so map colours yourself (or use ANSI indexed colours).

### Semantic palette (recommended)

| Role | ANSI (16-colour, follows user theme) | Truecolor dark-bg | Truecolor light-bg |
|---|---|---|---|
| Success | green (2) | `#4ADE80` | `#15803D` |
| Warning | yellow (3) | `#FACC15` | `#A16207` |
| Error | red (1) / bright red (9) | `#F87171` | `#B91C1C` |
| Info / links | cyan (6) or blue (4) | `#67E8F9` | `#0E7490` |
| Accent / focus | magenta (5) or brand | `#C084FC` | `#7E22CE` |
| Secondary text | "dim" attribute or bright black (8) | `#8A8A8A` | `#6B6B6B` |
| Default text | default foreground (39) | — | — |
| Background | **default background (49) — never paint the whole screen** | — | — |

Why ANSI first: users pick terminal themes (Solarized, Dracula, Nord, light themes). ANSI colour 2 is "green in their theme", so it fits and keeps contrast the theme author tuned. Truecolor values must be **adaptive**: one for dark and one for light backgrounds (Lip Gloss `AdaptiveColor`, Textual themes, or detect the background with an OSC 11 query).

### Contrast traps
- **Blue (4) on black** is unreadable in many default themes — prefer cyan or bright blue (12).
- **Yellow on white** fails in light themes — use dim yellow/brown or bold.
- **Bright black (8)** for dim text is invisible in Solarized Dark — prefer the dim attribute (`ESC[2m`).
- **Never encode meaning in colour alone:** pair with a symbol or word (accessibility and `NO_COLOR` users).

## 3. Symbols, Unicode and fallbacks

| Purpose | Unicode | ASCII fallback |
|---|---|---|
| Success | ✓ (U+2713) | `OK` / `+` |
| Failure | ✗ (U+2717) / ✕ | `X` / `FAIL` |
| Warning | ! / ⚠ (U+26A0, may render as emoji) | `!` / `WARN` |
| Info | ℹ / • | `i` / `-` |
| Pending / skipped | ○ / – | `o` / `-` |
| Arrow / next | → / › / ❯ | `->` / `>` |
| Tree | `├─ └─ │` | `|-- \`--` |
| Box | `╭─╮ │ ╰─╯` / `┌─┐ └─┘` | `+-+ | +-+` |
| Bars | `█ ▉ ▊ ▋ ▌ ▍ ▎ ▏` (1/8 steps), `░▒▓` | `#` / `=` |
| Braille graph | `⠀–⣿` (2×4 dots per cell) | `.:|` |
| Spinner | `⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏` | `|/-\` |

Rules:
- Avoid emoji in core UI: width differs between terminals (1 vs 2 cells), and some render as colour images that clash.
- **Nerd Font glyphs** (powerline arrows, file icons) need an opt-in setting; default to plain Unicode.
- Measure **display width**, not string length: use `go-runewidth`/Lip Gloss `Width`, `unicode-width` (Rust), `wcwidth`/Rich `cell_len` (Python). CJK and many emoji are 2 cells wide.
- Detect UTF-8 support on Windows (`chcp 65001` / Windows Terminal default) and on old consoles fall back to ASCII.

## 4. Progress and waiting

| Situation | Indicator | Spec |
|---|---|---|
| < 1 s | None | Just print the result |
| Unknown duration, 1–10 s | Spinner + verb | `⠋ Resolving dependencies…` → replaced by `✓ Resolved 214 packages (1.8s)` |
| Known amount | Progress bar | `Downloading  ████████░░░░  64%  42/66 MB  3.1 MB/s  0:07 left` |
| Many parallel tasks | Multi-line list with one line per task | Each line: spinner/✓, name, status; collapse finished ones into a summary |
| Very long (minutes) | Bar + ETA + periodic plain log lines when not a TTY | In CI, print a line every 10–30 s instead of animating |

Rules: animate on **stderr**; refresh at most ~10–15 Hz; hide the cursor while animating and **restore it on exit, error and Ctrl+C**; when not a TTY, print start/finish lines only; always end with a final, static summary line that stays in the scrollback.

**Taskbar/tab progress:** Windows Terminal (1.6+) and several other terminals (Ghostty, kitty, recent GNOME Terminal/VTE, others per third-party lists) understand the ConEmu `OSC 9;4` sequence: `ESC ] 9 ; 4 ; state ; percent BEL` where state 1 = normal, 2 = error, 3 = indeterminate, 4 = paused, 0 = clear. Emit it only on supporting terminals (e.g. `WT_SESSION` set) and always clear it at the end.

## 5. Tables, lists and key–value output

- Right-align numbers, left-align text; units in the header or after the number with a space.
- Headers uppercase-dim or bold; no vertical borders for simple tables (cleaner, easier to copy).
- Truncate long cells with "…" in the middle for paths (`~/proj/…/file.ts`) and at the end for text; offer `--wide` to disable truncation.
- Fit the terminal width (query width each time; default 80 when unknown).
- Key–value blocks: keys dim or coloured, colon, values aligned in a column.
- `--json` returns the full untruncated data; `--format` (Go templates, `jq`-style) for power users.

## 6. Prompts and interactivity

| Rule | Detail |
|---|---|
| Never prompt when not interactive | If stdin isn't a TTY or `--yes`/`--no-input` is set, fail with a message naming the flag to pass |
| Every prompt has a flag equivalent | `--name`, `--region`, `--yes` |
| Show defaults | `Region (eu-west-1):` — Enter accepts |
| Confirm destructive actions | Type-to-confirm for irreversible ones: `Type the project name to delete: ` |
| Selection lists | Arrow keys + type-to-filter + Enter; show 7–10 rows with scrolling; `↑↓ move · / filter · enter select · esc cancel` |
| Secrets | No echo; allow paste; never print them back; read from env/stdin as an alternative |
| Ctrl+C | Exit cleanly at any prompt (exit code 130), restoring terminal state |

## 7. Full-screen TUI layout

### Choose the shape
| Shape | Use for | References |
|---|---|---|
| **Multi-pane dashboard** | Many related lists/metrics visible at once | lazygit, lazydocker, btop, k9s |
| **List + preview** (2–3 columns) | Browsing items with details | lf, nnn, broot, Posting |
| **Single view + overlays** | Reading, editing, chat | Helix, Glow, Crush, opencode |
| **Inline** (no alt screen) | One question, a form, a progress bar | gum, huh, Bubble Tea examples |

### Grid and sizing
- Design for **80×24 minimum**; reflow at 100, 120 and 160+ columns. Hide less important panes first (preview → sidebar → secondary metrics); never just crop.
- Pane titles inside the top border: `╭─ Services (12) ─────╮`; put the hotkey number in the title if panes are switchable (`[1] Status`).
- Padding: 1 cell left/right inside panes; 0–1 cell between panes (borders are the gap).
- Text measure: wrap long prose at min(pane width, ~100 cells).
- **One focused pane:** accent border + bold title; others dim borders. Selected row: full-width reverse video or accent background with contrasting text, plus a marker (`▌` or `>`) so it survives no-colour mode.
- **Footer key hints:** one line, context-sensitive, `key action` pairs separated by `·` or two spaces, keys bright, actions dim (or the reverse). `?` opens a full help overlay listing every binding by group.
- **Status line** (optional, bottom or top): mode, current item, counts, right-aligned clock/sync status.
- **Overlays/dialogs:** centred, bordered, max ~60 cells wide, dim or clear the background behind; Esc closes.

### Keyboard conventions
| Key | Meaning |
|---|---|
| `↑↓` / `j k` | Move selection |
| `←→` / `h l` / `Tab`/`Shift+Tab` | Move between panes/columns |
| `Enter` | Open / confirm |
| `Esc` | Back / cancel / close overlay |
| `/` | Filter or search |
| `?` | Help |
| `q` | Quit (or back out of a view, then quit at the top level) |
| `Ctrl+C` | Always quit, restoring terminal |
| `g` / `G` | Top / bottom |
| `1–9` | Jump to pane/tab |
| `:` | Command mode (k9s/vim style) for power users |
| Space | Toggle / select |

Vim keys are welcome but never the only option. Avoid `Ctrl+S`/`Ctrl+Q` (XON/XOFF flow control in some terminals) and keys the terminal emulator captures (`Ctrl+Shift+…`, `Ctrl+Tab`). Mouse support (click to focus, wheel to scroll) is a bonus, not a requirement.

### Terminal state hygiene
- Use the **alternate screen** for full-screen apps so the user's scrollback is restored on exit; don't use it for inline prompts.
- Enter raw mode only while running; on exit (normal, error, panic, SIGTERM, Ctrl+C) **restore**: leave alt screen, show cursor, disable mouse reporting and bracketed paste, reset colours.
- Handle `SIGWINCH`/resize events and redraw.
- Handle suspend (`Ctrl+Z`) on Unix by restoring before stopping and re-entering on `SIGCONT` (Bubble Tea and Textual handle this).

## 8. Links, clipboard, images and notifications

| Feature | Sequence / method | Support |
|---|---|---|
| Hyperlinks | OSC 8: `ESC]8;;URL ESC\ text ESC]8;; ESC\` | Windows Terminal, iTerm2, kitty, WezTerm, GNOME Terminal (VTE), Ghostty and others; others just show text, so keep the text meaningful |
| Copy to clipboard | OSC 52 | Many modern terminals, sometimes disabled for security; also offer a file or print fallback |
| Images | kitty graphics protocol, iTerm2 inline images, Sixel | Varies; always fall back to text |
| Desktop notification | OSC 9 (iTerm2/Windows Terminal style) or OSC 777 | Varies; optional |
| Taskbar progress | OSC 9;4 | Windows Terminal 1.6+, others (see §4) |
| Window title | OSC 0/2 | Widely supported; set something useful and restore if possible |

## 9. Windows specifics
- Windows 10 1809+ / Windows 11 support VT sequences; enable `ENABLE_VIRTUAL_TERMINAL_PROCESSING` on the console handle (most libraries do). Windows Terminal is the default terminal on Windows 11.
- Default console code page may not be UTF-8; set output encoding to UTF-8 (`Console.OutputEncoding = Encoding.UTF8` in .NET; Python 3.15+ defaults to UTF-8 mode, older versions need `PYTHONUTF8=1` or reconfiguring stdout — check your Python version).
- PowerShell users expect objects; for .NET tools, a `--json` mode lets them `ConvertFrom-Json`.
- Paths with backslashes: print native paths; accept both separators.
- Test in Windows Terminal, the legacy console host (conhost) and VS Code's integrated terminal.

## 10. Accessibility
- **Screen readers** read the terminal buffer line by line; full-screen TUIs that redraw constantly are hard to use. Provide a **plain/linear mode** (`--plain` or an `ACCESSIBLE=1`-style env var) that prints line-by-line output and simple prompts — huh has an accessible mode for this reason.
- Don't convey meaning with colour alone (symbols + words); respect `NO_COLOR`.
- Avoid constant animation; let users disable spinners (`--no-progress`), respect `CI`/non-TTY.
- Make all functionality available via flags (scriptable = automatable by assistive tools).
- Use enough contrast: test your palette on both a dark and a light terminal theme.
- Avoid flashing (rapid colour inversion) — the 3-flashes-per-second rule applies ([[Accessibility Checklist]]).

## 11. Choosing a library

| Language | Line-oriented output | Prompts | Full-screen TUI | Notes |
|---|---|---|---|---|
| Go | Lip Gloss, termenv | huh, Bubbles | **Bubble Tea v2** (Elm architecture) | Charm v2 libraries moved to `charm.land/...` import paths (2026-02) |
| Rust | anstream/owo-colors, comfy-table, indicatif (progress) | inquire, dialoguer | **Ratatui** (immediate mode) + crossterm | Ratatui 0.30.x current (crates.io, 2026-06) |
| Python | **Rich** | questionary, Rich prompts | **Textual** (widgets + CSS) | Textual 8.x current (2026) |
| .NET | **Spectre.Console** | Spectre.Console prompts | Terminal.Gui | Spectre.Console renders tables, trees, progress, live displays |
| Node | chalk/picocolors, cli-table3 | @inquirer/prompts, @clack/prompts | Ink (React for CLIs) | `@clack/prompts` gives a polished inline style |

## 12. Code

### Python (Rich): human vs plain output with one code path
Not run — check before use.

```python
# pip install rich
import json, os, sys
from rich.console import Console
from rich.table import Table

def make_console() -> Console:
    no_color = bool(os.environ.get("NO_COLOR")) or "--no-color" in sys.argv
    # Rich already honours NO_COLOR and TERM=dumb; force_terminal only if explicitly asked
    force = os.environ.get("FORCE_COLOR") not in (None, "", "0")
    return Console(stderr=False, no_color=no_color, force_terminal=force or None, highlight=False)

def report(builds: list[dict], as_json: bool) -> int:
    out = make_console()
    if as_json or not out.is_terminal:
        print(json.dumps(builds))                      # stable, machine-readable
        return 0
    failed = [b for b in builds if not b["ok"]]
    mark = "[green]✓[/]" if not failed else "[red]✗[/]"
    out.print(f"{mark} Built [bold]{len(builds) - len(failed)}[/] of {len(builds)} packages [dim]({sum(b['secs'] for b in builds):.1f}s)[/]")
    t = Table(box=None, show_header=True, header_style="dim", pad_edge=False)
    t.add_column("PACKAGE"); t.add_column("SIZE", justify="right"); t.add_column("OUTPUT", style="dim")
    for b in builds:
        name = b["name"] if b["ok"] else f"[red]{b['name']}[/]"
        t.add_row(name, b["size"], b["out"])
    out.print(t)
    if failed:
        out.print(f"\n[bold red]Error:[/] {failed[0]['name']} failed: {failed[0]['error']}")
        out.print(f"  [dim]Run with --verbose for the full log[/]")
        return 1
    out.print("\nNext: run [bold]acme deploy --env staging[/]")
    return 0
```

### Go (Lip Gloss v2): adaptive semantic styles
Not run — check before use.

```go
package ui

import (
	"os"

	"charm.land/lipgloss/v2"
	"charm.land/lipgloss/v2/compat"
)

// AdaptiveColor picks the light or dark value based on the terminal background (compat package in v2; check docs).
var (
	Success = lipgloss.NewStyle().Foreground(compat.AdaptiveColor{Light: lipgloss.Color("#15803D"), Dark: lipgloss.Color("#4ADE80")})
	Warn    = lipgloss.NewStyle().Foreground(compat.AdaptiveColor{Light: lipgloss.Color("#A16207"), Dark: lipgloss.Color("#FACC15")})
	Err     = lipgloss.NewStyle().Foreground(compat.AdaptiveColor{Light: lipgloss.Color("#B91C1C"), Dark: lipgloss.Color("#F87171")}).Bold(true)
	Dim     = lipgloss.NewStyle().Faint(true)
	Pane    = lipgloss.NewStyle().Border(lipgloss.RoundedBorder()).Padding(0, 1)
	Focused = Pane.BorderForeground(compat.AdaptiveColor{Light: lipgloss.Color("#7E22CE"), Dark: lipgloss.Color("#C084FC")})
)

// Symbols with ASCII fallback when NO_COLOR or a dumb terminal suggests limited rendering.
func Check() string {
	if os.Getenv("TERM") == "dumb" { return "OK" }
	return "✓"
}
```

(Lip Gloss v2 renders colours according to the detected profile when output goes through `lipgloss.Println`/`Fprint`; v1 used `lipgloss.AdaptiveColor` directly. Check the v2 upgrade guide for exact names.)

### Rust (Ratatui 0.30): focused pane, selection marker, key-hint footer, restore on exit
Not run — check before use.

```rust
// Cargo.toml: ratatui = "0.30", crossterm = "0.29"
use ratatui::{
    crossterm::event::{self, Event, KeyCode, KeyEventKind},
    layout::{Constraint, Layout},
    style::{Modifier, Style, Stylize},
    text::{Line, Span},
    widgets::{Block, BorderType, List, ListItem, ListState, Paragraph},
    DefaultTerminal, Frame,
};

struct App { items: Vec<String>, state: ListState, focus_left: bool }

fn main() -> std::io::Result<()> {
    let terminal = ratatui::init();              // enters alt screen + raw mode, installs panic hook
    let result = run(terminal);
    ratatui::restore();                          // always restore
    result
}

fn run(mut terminal: DefaultTerminal) -> std::io::Result<()> {
    let mut app = App { items: (1..=30).map(|i| format!("service-{i:02}")).collect(), state: ListState::default().with_selected(Some(0)), focus_left: true };
    loop {
        terminal.draw(|f| draw(f, &mut app))?;
        if let Event::Key(k) = event::read()? {
            if k.kind != KeyEventKind::Press { continue; }
            match k.code {
                KeyCode::Char('q') | KeyCode::Esc => return Ok(()),
                KeyCode::Down | KeyCode::Char('j') => app.state.select_next(),
                KeyCode::Up | KeyCode::Char('k') => app.state.select_previous(),
                KeyCode::Tab => app.focus_left = !app.focus_left,
                _ => {}
            }
        }
    }
}

fn draw(f: &mut Frame, app: &mut App) {
    let [body, footer] = Layout::vertical([Constraint::Fill(1), Constraint::Length(1)]).areas(f.area());
    let narrow = body.width < 90;
    let [left, right] = Layout::horizontal(if narrow { [Constraint::Fill(1), Constraint::Length(0)] } else { [Constraint::Length(36), Constraint::Fill(1)] }).areas(body);

    let block = |title: &str, focused: bool| {
        let b = Block::bordered().border_type(BorderType::Rounded).title(format!(" {title} "));
        if focused { b.border_style(Style::new().magenta()).title_style(Style::new().bold()) } else { b.border_style(Style::new().dark_gray()) }
    };

    let items: Vec<ListItem> = app.items.iter().map(|s| ListItem::new(s.as_str())).collect();
    let list = List::new(items)
        .block(block(&format!("Services ({})", app.items.len()), app.focus_left))
        .highlight_style(Style::new().add_modifier(Modifier::REVERSED))
        .highlight_symbol("▌ ");                 // marker survives NO_COLOR
    f.render_stateful_widget(list, left, &mut app.state);

    if !narrow {
        let sel = app.state.selected().map(|i| app.items[i].clone()).unwrap_or_default();
        f.render_widget(Paragraph::new(format!("Details for {sel}")).block(block("Detail", !app.focus_left)), right);
    }

    let hints = [("↑↓", "move"), ("tab", "switch pane"), ("/", "filter"), ("?", "help"), ("q", "quit")];
    let spans: Vec<Span> = hints.iter().flat_map(|(k, a)| [Span::raw(" "), Span::from(*k).bold(), Span::raw(" "), Span::from(*a).dim(), Span::raw(" ·")]).collect();
    f.render_widget(Paragraph::new(Line::from(spans)), footer);
}
```

### Python (Textual): theme-aware TUI with bindings shown in the footer
Not run — check before use.

```python
from textual.app import App, ComposeResult
from textual.widgets import Footer, Header, ListView, ListItem, Label, Static
from textual.containers import Horizontal

class Services(App):
    CSS = """
    ListView { width: 36; border: round $panel; }
    ListView:focus { border: round $accent; }
    #detail { border: round $panel; padding: 0 1; }
    """
    BINDINGS = [("q", "quit", "Quit"), ("r", "refresh", "Refresh"), ("/", "filter", "Filter")]

    def compose(self) -> ComposeResult:
        yield Header()
        with Horizontal():
            yield ListView(*[ListItem(Label(f"service-{i:02}")) for i in range(1, 31)])
            yield Static("Select a service", id="detail")
        yield Footer()          # shows BINDINGS automatically; command palette on ctrl+p

    def on_list_view_highlighted(self, e: ListView.Highlighted) -> None:
        if e.item: self.query_one("#detail", Static).update(f"Details for {e.item.query_one(Label).renderable}")

    def action_refresh(self) -> None:
        self.notify("Refreshed", timeout=2)

if __name__ == "__main__":
    Services().run()
```

### C# (.NET 9, Spectre.Console): progress with OSC 9;4 taskbar progress on Windows Terminal
Not run — check before use.

```csharp
// dotnet add package Spectre.Console
using Spectre.Console;

static void TaskbarProgress(int state, int percent)
{
    // Only in Windows Terminal (WT_SESSION is set) and when stderr is a terminal
    if (Environment.GetEnvironmentVariable("WT_SESSION") is null || Console.IsErrorRedirected) return;
    Console.Error.Write($"\u001b]9;4;{state};{percent}\u0007");
}

var files = Directory.GetFiles(args.Length > 0 ? args[0] : ".", "*", SearchOption.AllDirectories);
try
{
    await AnsiConsole.Progress()
        .AutoClear(false)
        .Columns(new TaskDescriptionColumn(), new ProgressBarColumn(), new PercentageColumn(), new RemainingTimeColumn(), new SpinnerColumn())
        .StartAsync(async ctx =>
        {
            var task = ctx.AddTask("Hashing files", maxValue: files.Length);
            foreach (var f in files)
            {
                await HashAsync(f);
                task.Increment(1);
                TaskbarProgress(1, (int)task.Percentage);
            }
        });
    AnsiConsole.MarkupLine($"[green]✓[/] Hashed [bold]{files.Length}[/] files");
}
catch (Exception ex)
{
    TaskbarProgress(2, 100);                         // error state (red) briefly
    AnsiConsole.MarkupLine($"[red]✗[/] Hashing failed: {Markup.Escape(ex.Message)}");
    Environment.ExitCode = 1;
}
finally { TaskbarProgress(0, 0); }                   // always clear

static Task HashAsync(string path) => Task.Delay(5); // placeholder
```

Spectre.Console disables animation automatically when output is redirected; it honours `NO_COLOR`.

## Worked example — `shipit`, a deploy CLI for a small web/SaaS team

**Goal:** a Go CLI (`shipit deploy`, `shipit status`, `shipit logs`) whose output is pleasant in a terminal and safe in CI.

| Situation | Output |
|---|---|
| `shipit deploy --env staging` (TTY) | Spinner lines per step on stderr: `⠋ Building image…` → `✓ Built image 1a2b3c (42s)`; `✓ Pushed`; `✓ Migrated 2 migrations`; `✓ Health check passed (3/3)`; final stdout: `Deployed api 1a2b3c to staging → https://staging.example.com` (OSC 8 link) |
| Same in CI | No spinners; one line per step with timestamps; `::group::` markers for GitHub Actions; exit code 0/1 |
| `--json` | `{"service":"api","env":"staging","sha":"1a2b3c","url":"…","steps":[…]}` on stdout only |
| Failure | `✗ Health check failed: 1 of 3 instances returned 503` · `  Last log lines:` (dim, 5 lines) · `  Rollback: shipit rollback api --to 9f8e7d` · exit 2 |
| Destructive | `shipit destroy --env staging` → `Type "staging" to destroy all staging resources:`; `--yes` required in non-interactive mode |
| `shipit status` (TUI) | k9s-style table of services with status colour + symbol, `/` filter, `l` logs, `?` help; reflows to a single column under 90 cols |

Palette: ANSI semantic colours only; accent magenta for focus. Symbols with ASCII fallbacks when `TERM=dumb`. `NO_COLOR`, `--color=never|always|auto` supported.

## Second worked example — a Roblox studio companion CLI (Rust)

**Goal:** an example Rust CLI for Roblox developers that syncs assets and validates place files before publishing (inspired by tools in [[Roblox Dev Tooling]]).

- `rbx-check place.rbxl` prints a grouped report: `Errors (2)` red, `Warnings (5)` yellow, `Passed (31)` green collapsed into one line; each issue shows the instance path in dim (`Workspace › Map › Door12`), the rule id, and a fix hint.
- `--format sarif` for code-scanning integrations and `--json` for scripts.
- `rbx-sync watch` uses a Ratatui dashboard: left pane file tree with change markers (`+ ~ -`), right pane log stream, footer hints (`p pause · c clear · o open in Studio · q quit`); Braille sparkline of sync latency in the header.
- Progress for uploads: indicatif multi-bar (one line per asset, collapsed summary when done), OSC 9;4 on Windows Terminal.
- Accessibility: `--plain` forces line mode without the dashboard; every action also has a subcommand.

## What great looks like (acceptance checklist)
- [ ] Human output on TTY, stable plain/JSON output when piped or with `--json`; results on stdout, everything else on stderr.
- [ ] `NO_COLOR`, `--color`, `FORCE_COLOR`, `TERM=dumb` handled; colour depth detected; works on light and dark themes.
- [ ] Meaning never by colour alone; Unicode symbols have ASCII fallbacks; widths measured correctly.
- [ ] Spinners/progress on stderr, ≤ 15 Hz, disabled when not a TTY, final summary line left behind.
- [ ] Errors say what/where/why/fix/docs; typo suggestions for commands; non-zero exit codes.
- [ ] No prompts when non-interactive; every prompt has a flag; destructive actions confirm.
- [ ] TUI: 80×24 works, reflows on resize, one focused pane, key-hint footer, `?` help, `q`/`Esc`/`Ctrl+C` exit and restore the terminal even on panic.
- [ ] Tested on Windows Terminal, conhost, macOS Terminal/iTerm2, a Linux terminal, VS Code terminal and in CI logs.
- [ ] A plain/accessible mode exists for screen-reader users.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Printing colour codes into files and pipes | Check `isatty` and `NO_COLOR` before styling |
| Hard-coded white text / black background | Default fg/bg; ANSI semantic colours; adaptive truecolor |
| Progress bars on stdout | stderr, so `cmd > out.txt` stays clean |
| Spinner that keeps spinning in CI logs | Disable animation when not a TTY |
| Emoji everywhere (✅🚀🔥) | Simple symbols with fallbacks; emoji width breaks alignment |
| Using `len()` for column widths | Display-width functions |
| Interactive prompt with no flag (breaks automation) | `--yes`, `--name`, env vars |
| Full-screen TUI that leaves the terminal broken on crash | Restore in panic hooks / `finally` / deferred |
| Huge ASCII-art banner on every run | Banner only in `--help` or first run, if at all |
| Stack traces as the default error output | Human error + `--verbose` for the trace |

## FAQ

**Should every CLI have colour?** No. Colour helps for status and errors; a tool that prints data for other tools may need none. Never require it.

**Rounded or square borders?** Rounded reads as modern (Charm, Ratatui examples); square/double as classic. Pick one per app. Offer ASCII borders for very old terminals.

**How wide should output be?** Fit the terminal width; assume 80 when unknown; wrap prose at ~100 even on wide terminals.

**Is mouse support worth it?** It's cheap in Textual/Bubble Tea/crossterm and helps new users; keep keyboard complete.

**How do I show help?** `-h/--help` short usage with examples first (most-used commands at the top), `--help` long form, `help <topic>` for guides; in TUIs, `?` overlay generated from the real keymap.

**Can I detect a light terminal?** Query OSC 11 (background colour) with a short timeout (Bubble Tea v2 exposes it; termenv `HasDarkBackground()`), fall back to `COLORFGBG` or assume dark, and let users override (`--theme light`).

## Pitfalls
- **CI renderers** strip or mangle cursor movement; print static lines there.
- **tmux/screen** may report `TERM=screen` and downgrade colours unless configured (`tmux-256color`, `Tc` override).
- **SSH sessions** may lack UTF-8 locale; fall back to ASCII when `LANG`/`LC_ALL` isn't UTF-8.
- **Windows code pages**: garbled ✓ symbols mean UTF-8 output isn't enabled.
- **Bracketed paste and mouse reporting** left enabled after exit break the user's shell — always disable.

## Unverified / changes fast
- Bubble Tea v2 / Lip Gloss v2 API names (`charm.land/...` paths, `compat.AdaptiveColor`) — from the 2026-02-23 v2 release; check the upgrade guides.
- Ratatui 0.30 API (`ratatui::init/restore`, `ListState::select_next`, `Layout::areas`) and crossterm version pairing — check docs.rs.
- OSC 9;4 support list beyond Windows Terminal comes from third-party sources (2024–2026); test each terminal.
- Python 3.15 UTF-8 mode default (PEP 686) — check the release notes for the Python version you target.
- OSC 52 clipboard and OSC 8 hyperlink support vary by terminal and are sometimes disabled by policy.

## Real-world references
- [[Terminal and TUI App UI References]] — 44 annotated TUI screenshots.
- [[CLI Tools Build Guide]] · [[Go for Tools and CLIs]] · [[Template - .NET CLI Tool]] · [[Template - Python CLI Package]]
- [[System Monitors and Hardware Tools Build Guide]] — monitor TUIs.
- Command Line Interface Guidelines (clig.dev); no-color.org; Microsoft Learn "Console virtual terminal sequences" and "Progress bar sequences"; egmontkob's OSC 8 hyperlink spec; Charm, Ratatui, Textual, Rich and Spectre.Console docs.

## Sources
- no-color.org — `NO_COLOR` convention (present and non-empty disables colour), checked 2026-12.
- Microsoft Learn — "Progress bar sequences" (OSC 9;4, Windows Terminal v1.6+), checked 2026-12-01.
- Charm blog — v2 releases of Bubble Tea, Lip Gloss and Bubbles dated 2026-02-23, checked 2026-12-01.
- crates.io — `ratatui` 0.30.2 (2026-06-19), checked 2026-12-01.
- Package trackers for Textual 8.2.8 (2026-08), checked 2026-12-01.
- clig.dev — Command Line Interface Guidelines (output, errors, interactivity), checked 2026-12.

## Related
- [[UI Design MOC]] · [[Accessibility Checklist]] · [[Visual Design Fundamentals]] · [[Data Visualisation and Chart Design]]
- [[Navigation and Information Architecture]] · [[Search UX - Search Boxes, Results and Filters]] · [[Notifications, Toasts and Alerts - Designing a Feedback System]]
- [[Terminal and PowerShell Productivity]] · [[Roblox Dev Tooling]]
