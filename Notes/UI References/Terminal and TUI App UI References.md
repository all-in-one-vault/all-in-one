---
created: 2026-12-01
updated: 2026-11-30
tags: [ui-reference, tui, cli, terminal, bubbletea, ratatui, textual]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "44 terminal and TUI app references with images and written specs (lazygit, lazydocker, btop, bottom, k9s, gitui, Charm tools, Textual/Rich, Ratatui, Posting, Helix, Zellij, yazi-style file managers, monitors, log viewers, prompts and AI coding TUIs), with hex palettes and Bubble Tea / Ratatui / Textual rebuild hints."
use-when: ["designing a TUI (terminal UI) or a polished CLI output", "choosing a panel layout, colour theme or key-hint bar for a terminal app", "building a system monitor, git client, file manager, log viewer or AI coding TUI", "picking between Bubble Tea, Ratatui and Textual for a terminal app's look"]
stack: [go, bubbletea, lipgloss, rust, ratatui, python, textual, rich, terminal]
level: intermediate
verified: 2026-12-01
---

# Terminal and TUI App UI References

Screens from the best-loved terminal apps, each with a written spec. TUIs are a design medium of their own: a character grid, a 16/256/truecolor palette, box-drawing borders and the keyboard as the only input most of the time. The design rules behind these screens are in [[Terminal and TUI Interface Design]]; how to build, test and ship the CLI itself is in [[CLI Tools Build Guide]] and [[Go for Tools and CLIs]]. Part of [[UI References MOC]].

> [!summary] TL;DR
> - **Three proven layouts:** (1) **multi-panel dashboard** (lazygit, lazydocker, btop, k9s): bordered panes with titles in the border, one focused pane highlighted; (2) **single list + preview** (fzf-style, file managers, Posting): list left, preview right, status line at bottom; (3) **inline prompt** (gum, huh, Bubble Tea examples): no full screen, questions appear in the scrollback.
> - **Always a key-hint bar** at the bottom (`q quit · / search · ? help`), dimmed keys with brighter verbs, or the reverse. Every reference here has one.
> - **Colour is semantic, not decorative:** one accent for focus/selection, green/yellow/red for state, dim grey for secondary text. Backgrounds stay the terminal's own (most screenshots are on `#000000`–`#1F1F1F`).
> - **Focus = brighter border + accent title**, selection = reverse-video or a tinted row bar spanning the pane width.
> - **Graphs use Braille or block characters** (btop, bottom, gping, gotop) for 2×4 sub-cell resolution.
> - Polished modern TUIs (Charm, Textual, Posting, Crush, opencode) add **rounded borders (`╭╮╰╯`)**, generous padding (1–2 cells), and a single purple/pink brand accent.

## Use this note when
- You are about to design a TUI or rich CLI output and want concrete references for layout, colour and key hints.
- You need to choose between multi-pane, list+preview and inline-prompt styles.
- Read instead: [[Terminal and TUI Interface Design]] for the rules and code; [[CLI Tools Build Guide]] for argument parsing, packaging and exit codes; [[Terminal and PowerShell Productivity]] for using terminals rather than building for them; [[Sleek Desktop App UI References]] if the tool should really be a GUI.

All images are from the projects' own GitHub READMEs or linked demo assets (checked to load on 2026-12-01). Hex values were measured from the image (dominant colours) and accents estimated by eye; estimates are marked "(est.)".

## Multi-panel dashboards (git, containers, Kubernetes)

*(Screenshot `terminal-and-tui-app-ui-references-01-lazydocker-multi-panel-dashboard-with-services-con.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/jesseduffield/lazydocker/HEAD/docs/resources/demo3.gif -->

> [!example]- Spec: lazydocker — Docker dashboard
> **What:** Animated demo of lazydocker, a full-screen TUI for Docker and Compose.
> **Layout:** Left column of stacked bordered panes (Status, Services, Standalone Containers, Images, Volumes), each with its title inset into the top border. Right: one large detail pane (Config/Logs/Stats tabs in the border). Bottom line: key hints ("PgUp/PgDn: scroll, esc/q: close, x: menu, ←→↑↓: navigate") left, "Donate" and version right.
> **Palette:** `#000000` background (terminal), `#131213` panel fill, `#6F756B` dim text, green `#3FBF3F` (est.) for "running" and the focused pane border, red `#D7443E` (est.) for "exited", cyan `#3FB8C8` (est.) for labels, magenta for "Donate".
> **Type:** Terminal monospace; no bold except focused titles.
> **Components:** Titled panes, status words coloured by state, a bottom key-hint bar, tabs inside the main pane title.
> **Why it works:** Everything about the Compose project is visible at once; the focused pane's green border tells you where arrow keys go.
> **Rebuild:** Ratatui: `Layout::horizontal([Constraint::Percentage(33), Constraint::Fill(1)])`, left split vertically into five `Block::bordered().title(...)` with `border_style(Style::new().green())` when focused. Bubble Tea: Lip Gloss `lipgloss.JoinVertical` of bordered styles; key bar via `bubbles/help`.

Source: [GitHub: jesseduffield/lazydocker](https://github.com/jesseduffield/lazydocker)

*(Screenshot `terminal-and-tui-app-ui-references-02-gitui-showing-unstaged-and-staged-change-trees-bes.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/extrawurst/gitui/HEAD/demo.gif -->

> [!example]- Spec: gitui — status view
> **What:** gitui (Rust) status tab: file trees on the left, diff on the right.
> **Layout:** Top tab bar "Status [1] | Log [2] | Stashing [3] | Stashes [4]" with the active tab underlined/yellow. Left half: "Unstaged Changes [w]" pane above "Staged Changes [s]" pane, both trees with status letters (M, +, -). Right half: "Diff:" pane. Bottom: one-line command bar "Commit [c] Unstage Item [enter] Unstage all [a] Diff [→] … more [.]".
> **Palette:** `#000000` background, yellow `#E5C07B` (est.) active tab and modified files, red `#E06C75` (est.) deleted, green `#98C379` (est.) added, blue `#5C6BC0` (est.) command bar keys.
> **Type:** Monospace; keys in brackets after each verb.
> **Components:** Numbered tabs (press 1–4), tree view with collapse arrows, command bar that changes with focus.
> **Why it works:** The command bar lists only what is valid **for the focused pane**, so new users learn by reading the bottom line.
> **Rebuild:** Ratatui `Tabs` widget + `List` with tree prefixes; command bar as a `Paragraph` of `Span`s styled key/label alternately.

Source: [GitHub: extrawurst/gitui](https://github.com/extrawurst/gitui)

*(Screenshot `terminal-and-tui-app-ui-references-03-gitui-light-theme-in-a-macos-terminal-with-highlig.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/extrawurst/gitui/HEAD/assets/light-theme.png -->

> [!example]- Spec: gitui — light theme
> **What:** The same status view on a white terminal (theme file `theme.ron`).
> **Layout:** As above, inside a macOS terminal window with traffic lights and a tab bar.
> **Palette:** `#FFFFFF` background, `#000002` text, navy `#000080` (est.) selection bar with white text, `#B5651D`-ish (est.) modified file names, red/green diff lines, `#E7E9DF` window chrome.
> **Type:** Monospace 13–14 px equivalent.
> **Components:** Full-width selection bars (reverse video), bottom command bar with each command in a navy box.
> **Why it works:** Proof that a TUI must survive light terminals: the theme swaps to dark text and a dark selection bar instead of assuming black.
> **Rebuild:** Ship a light and dark theme; detect background with OSC 11 query (Bubble Tea v2 `tea.BackgroundColorMsg`; termenv `HasDarkBackground()`) or let users set `--theme light`.

Source: [GitHub: extrawurst/gitui](https://github.com/extrawurst/gitui)

*(Screenshot `terminal-and-tui-app-ui-references-04-k9s-kubernetes-pod-table-with-header-info-key-hint.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/derailed/k9s/HEAD/assets/screen_po.png -->

> [!example]- Spec: k9s — pods view
> **What:** k9s, a Kubernetes TUI, listing pods across namespaces.
> **Layout:** Header band (3 columns): left context info (Context, Cluster, User, K9s Rev, K8s Rev, CPU, MEM), middle key hints (`<0> all`, `<1> kube-system`, `<ctrl-d> Delete`, `<l> Logs`, `<s> Shell`…), right orange ASCII-art logo. Below: a bordered table "Pods(all)[12]" with a cyan header row and rows coloured by status.
> **Palette:** `#000000` background, cyan `#5FD7FF` (est.) table header/border, green `#87D75F` (est.) Running rows, orange `#FFAF00` (est.) logo and context values, magenta `#D75FD7` (est.) key hints.
> **Type:** Monospace; uppercase column headers.
> **Components:** Info header, key-hint grid, data table with sort indicators and row-colour status, title showing resource + count.
> **Why it works:** The table title "Pods(all)[12]" states scope and count; colour per row lets you spot a failing pod without reading.
> **Rebuild:** tview `Table` (k9s uses tview); Ratatui `Table` with `Row::new(...).style(status_style)`; Textual `DataTable` with `add_row(..., style=...)`.

Source: [GitHub: derailed/k9s](https://github.com/derailed/k9s)

## System monitors and graphs

*(Screenshot `terminal-and-tui-app-ui-references-05-btop-system-monitor-with-cpu-graph-memory-disks-ne.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/aristocratos/btop/HEAD/Img/normal.png -->

> [!example]- Spec: btop — default theme
> **What:** btop++ resource monitor, the reference for dense, beautiful TUI dashboards.
> **Layout:** Top full-width CPU box: Braille graph left, per-core list right (with temperatures and a load average line). Middle-left: Memory + Disks boxes side by side; middle-right/bottom-right: process table with sort header and per-process mini CPU bars. Bottom-left: Network box with upload/download graphs. Each box title is in its top-left border with a superscript hotkey number ("¹cpu", "²mem", "³net", "⁴proc").
> **Palette:** `#080808` background, `#242423` box fill, red `#E03C3C` (est.) high-usage gradient end, green `#4CD34C` (est.) low end, yellow mid, cyan `#5FAFD7` (est.) box titles, grey `#5E5E5E` box borders.
> **Type:** Monospace; superscript digits for hotkeys.
> **Components:** Braille line/area graphs, meter bars with gradients, sortable process table, rounded box corners.
> **Why it works:** Green→yellow→red gradients encode load at a glance; hotkey numbers in titles let you toggle boxes (1–4).
> **Rebuild:** Ratatui `Chart`/`Sparkline` with `symbols::Marker::Braille`, `Gauge` with gradient by computing a colour per cell; Textual `Sparkline`/`textual-plotext`.

Source: [GitHub: aristocratos/btop](https://github.com/aristocratos/btop)

*(Screenshot `terminal-and-tui-app-ui-references-06-btop-with-a-tty-safe-theme-using-block-characters-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/aristocratos/btop/HEAD/Img/tty.png -->

> [!example]- Spec: btop — TTY theme
> **What:** btop's TTY mode for consoles without Unicode/truecolor (Linux VT, serial).
> **Layout:** Same boxes; graphs drawn with full/half block characters instead of Braille.
> **Palette:** `#080808` background, `#47543E` olive-green bars, `#1D1D16` box fill, 16-colour ANSI reds/blues (est.).
> **Type:** Monospace, no superscripts.
> **Components:** Block-character bars (`█▄`), ANSI-16 colours only.
> **Why it works:** A graceful fallback: same information, lower fidelity. Users on a bare console still get a usable monitor.
> **Rebuild:** Detect capability (`$COLORTERM`, `$TERM`, `NO_COLOR`); switch `Marker::Braille` → `Marker::Block`, map truecolor to the nearest ANSI 16 (Lip Gloss does this automatically via its colour profile).

Source: [GitHub: aristocratos/btop](https://github.com/aristocratos/btop)

*(Screenshot `terminal-and-tui-app-ui-references-07-bottom-system-monitor-with-cpu-memory-temperature-.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/ClementTsang/bottom/HEAD/demos/demo.gif -->

> [!example]- Spec: bottom (btm) — widget grid
> **What:** bottom, a Rust system monitor with a configurable widget grid.
> **Layout:** Top row: CPU chart (wide) + CPU legend list + GPU chart. Middle: Memory chart (left) and Temperatures + Disks tables (right). Bottom: Network chart + Processes table. Each widget has a titled border; the selected widget's border is highlighted.
> **Palette:** `#1D1D27` background, `#413E3F` borders, orange-gold `#E0A040` (est.) selected border/title, red/green/blue chart lines, white table text.
> **Type:** Monospace; table headers with sort arrows (▲▼).
> **Components:** Time-axis charts ("60s … 0s"), tables, legends with toggles, search in processes (`/`).
> **Why it works:** Config file defines the grid (rows/columns/ratios), so power users rearrange without code.
> **Rebuild:** Ratatui nested `Layout`s from a TOML grid; `Chart` with `Dataset::default().marker(Marker::Braille)`; Textual grid layout in TCSS (`grid-size: 3 3`).

Source: [GitHub: ClementTsang/bottom](https://github.com/ClementTsang/bottom)

*(Screenshot `terminal-and-tui-app-ui-references-08-gotop-dark-solarized-monitor-with-cpu-lines-disk-m.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/xxxserxxx/gotop/HEAD/assets/screenshots/demo.gif -->

> [!example]- Spec: gotop — Solarized dark
> **What:** gotop (Go) monitor using a Solarized-style dark theme.
> **Layout:** Top full-width CPU usage line chart with per-core legend; middle row Disk Usage table, Memory Usage chart; Temperatures table; bottom Network Usage sparklines and Processes table with a highlighted row.
> **Palette:** `#002B36` base (Solarized base03), `#184A56` borders, cyan `#2AA198`, yellow `#B58900`, red `#DC322F` lines (Solarized accents), `#268BD2` selected row.
> **Type:** Monospace.
> **Components:** Line charts, sparklines, tables.
> **Why it works:** A well-known palette (Solarized) gives instant harmony and good contrast for long sessions.
> **Rebuild:** Ship named themes (solarized, nord, dracula, monokai) as palette structs; let users pick with `--color`.

Source: [GitHub: xxxserxxx/gotop](https://github.com/xxxserxxx/gotop)

*(Screenshot `terminal-and-tui-app-ui-references-09-gotop-light-kitchensink-theme-with-coloured-cpu-li.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/xxxserxxx/gotop/HEAD/assets/screenshots/kitchensink.gif -->

> [!example]- Spec: gotop — light "kitchensink" layout
> **What:** Every gotop widget enabled on a white background.
> **Layout:** CPU chart + Memory chart top; Temperatures, Disk Usage, Power Level (big blue bar "68%") middle; Network Usage + Processes bottom.
> **Palette:** `#FFFFFF` background, `#9390D5` lavender borders (measured), `#D8F5F1` mint panel tint, multicolour per-core lines, `#1010E0` (est.) power bar and selected process row.
> **Type:** Monospace.
> **Components:** Thick progress bar widget, charts, tables.
> **Why it works:** Shows a light palette for monitors is possible when borders are a soft mid-tone instead of black.
> **Rebuild:** In Ratatui, never hard-code `Color::White` text; derive foreground from the theme so light terminals work.

Source: [GitHub: xxxserxxx/gotop](https://github.com/xxxserxxx/gotop)

*(Screenshot `terminal-and-tui-app-ui-references-10-gping-showing-a-latency-line-graph-for-two-hosts.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/orf/gping/HEAD/images/readme-example.gif -->

> [!example]- Spec: gping — latency graph
> **What:** gping, "ping with a graph", comparing two hosts.
> **Layout:** Top legend lines per host (name, last, min, max, avg, jitter, p95) in host colours; full-screen Braille line graph below with a y-axis in ms on the left.
> **Palette:** `#171F22` background, red `#D0453E` (est.) and green `#55B05A` (est.) host series, `#2F3132` axis/grid.
> **Type:** Monospace.
> **Components:** Multi-series Braille chart, legend-as-stats header.
> **Why it works:** The header doubles as a legend and a stats table; no separate legend box wastes space.
> **Rebuild:** Ratatui `Chart` with one `Dataset` per host and `Axis::default().bounds([min,max])`.

Source: [GitHub: orf/gping](https://github.com/orf/gping)

*(Screenshot `terminal-and-tui-app-ui-references-11-bandwhich-network-utilisation-by-process-remote-ad.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/imsnif/bandwhich/HEAD/res/demo.gif -->

> [!example]- Spec: bandwhich — network by process
> **What:** bandwhich, showing bandwidth per process, connection and remote address.
> **Layout:** Title line "Total Rate Up / Down"; top-left table "Utilization by process name", top-right "Utilization by remote address", bottom full-width "Utilization by connection". Footer: "Press <SPACE> to pause."
> **Palette:** `#000000` background, `#282827` borders, `#484948` dim text, white values (measured).
> **Type:** Monospace; right-aligned numeric columns.
> **Components:** Three tables, pause hint.
> **Why it works:** Same data, three groupings; numeric columns right-aligned so magnitudes compare vertically.
> **Rebuild:** Right-align numbers with `Cell::from(Text::from(v).alignment(Alignment::Right))` (Ratatui).

Source: [GitHub: imsnif/bandwhich](https://github.com/imsnif/bandwhich)

*(Screenshot `terminal-and-tui-app-ui-references-12-dust-disk-usage-tree-with-percentage-bars.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/bootandy/dust/HEAD/media/demo.gif -->

> [!example]- Spec: dust — disk usage bars
> **What:** dust (du + rust): a non-interactive tree with proportional bars.
> **Layout:** Each line: size (right-aligned, 6 chars), tree branch characters (`├─`, `└─`), name, then a horizontal bar filling the rest of the width, then a percentage.
> **Palette:** `#1C1C2C` background, lavender `#C8C8F0` (est.) bars with shaded `░▒▓` texture for nesting depth, red `#E06060` (est.) for the largest items.
> **Type:** Monospace.
> **Components:** Tree + bar chart in plain output (no full-screen mode).
> **Why it works:** Output fits in scrollback and pipes; the bar column makes the biggest folder obvious without sorting.
> **Rebuild:** Compute terminal width (`golang.org/x/term` `GetSize`, `crossterm::terminal::size`) and draw bars with `█` and shade blocks.

Source: [GitHub: bootandy/dust](https://github.com/bootandy/dust)

*(Screenshot `terminal-and-tui-app-ui-references-13-wtf-personal-dashboard-with-calendar-todo-weather-.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/wtfutil/wtf/HEAD/images/screenshot.jpg -->

> [!example]- Spec: WTF — terminal dashboard
> **What:** WTF (wtfutil), a personal information dashboard of many small widgets.
> **Layout:** A 4–5 column grid of bordered widgets: calendar, todo list, PTO, Git changes, weather, world clocks, on-call, GitHub, JIRA, security, power, build info, uptime, notes.
> **Palette:** `#000000` background, `#202020` panels, widget titles in assorted colours (orange, cyan, green, est.), `#575655` borders.
> **Type:** Monospace, small.
> **Components:** Grid layout defined in YAML; each widget refreshes on its own interval.
> **Why it works:** One glanceable screen for a whole morning's context; YAML layout keeps code generic.
> **Rebuild:** Grid from config, each widget its own Bubble Tea sub-model with `tea.Tick` refresh.

Source: [GitHub: wtfutil/wtf](https://github.com/wtfutil/wtf)

*(Screenshot `terminal-and-tui-app-ui-references-14-fastfetch-system-info-with-ascii-fedora-logo-and-c.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/fastfetch-cli/fastfetch/HEAD/screenshots/example1.png -->

> [!example]- Spec: fastfetch — system info card
> **What:** fastfetch printing system info next to an ASCII distro logo.
> **Layout:** Left: ASCII-art logo (Fedora in this screenshot, drawn in blue/white characters). Right: `user@host` line, a dashed rule, then key: value lines (OS, Host, Kernel, Uptime, Packages, Shell, Display, DE, WM, Theme, CPU, GPU, Memory, Swap, Disk, Local IP, Battery…). Bottom: two rows of colour swatches (the terminal's 16 colours).
> **Palette:** `#232627` background, `#3CA0E0` (est.) keys, white values, green percentages, swatch row of ANSI colours.
> **Type:** Monospace.
> **Components:** Key/value list with coloured keys; palette swatches.
> **Why it works:** Keys in accent colour, values in default text: the eye reads down the keys.
> **Rebuild:** Lip Gloss: `keyStyle.Render(k) + ": " + v`; join logo and list with `lipgloss.JoinHorizontal(lipgloss.Top, logo, list)`.

Source: [GitHub: fastfetch-cli/fastfetch](https://github.com/fastfetch-cli/fastfetch)

## Charm: inline prompts, forms and styling

*(Screenshot `terminal-and-tui-app-ui-references-15-glow-markdown-reader-with-a-fuzzy-find-prompt-over.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/c2246366-f84b-4847-b431-32a61ca07b74 -->

> [!example]- Spec: Glow — find documents
> **What:** Glow, Charm's terminal Markdown reader, in its document-finding mode.
> **Layout:** Centred column with left margin ~12 cells: "Find:" prompt with a pink cursor, "16 local" count, then results (name in pink/magenta, relative time "9 minutes ago" in grey), lots of empty space, and a dim footer "enter open · esc cancel".
> **Palette:** `#161616` background, `#F25D94`-ish pink (est., Charm's signature) for matches and cursor, `#5A5A5A` dim, `#ECFD65` (est.) prompt label.
> **Type:** Monospace; no borders at all.
> **Components:** Text input, filtered list, footer help.
> **Why it works:** Generous margins and no boxes make the terminal feel calm and premium.
> **Rebuild:** Bubbles `list.Model` with `SetFilteringEnabled(true)` and `bubbles/help`; Lip Gloss `MarginLeft(12)`.

Source: [GitHub: charmbracelet/glow](https://github.com/charmbracelet/glow)

*(Screenshot `terminal-and-tui-app-ui-references-16-gum-choose-prompt-asking-a-question-with-three-opt.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://vhs.charm.sh/vhs-1qY57RrQlXCuydsEgDp68G.gif -->

> [!example]- Spec: Gum — choose
> **What:** `gum choose` inside a shell script: an inline single-choice prompt.
> **Layout:** Question line ("Do you like Bubble Gum?" with the key term in green), then options indented; the current option has a pink `>` cursor and pink text.
> **Palette:** `#171717` background, `#FF5FAF`-ish pink (est.) cursor/selection, `#04B575`-ish green (est.) highlight, white text.
> **Type:** Monospace, 3–4 short lines.
> **Components:** Inline choice list (not full screen), keeps scrollback.
> **Why it works:** Interactive without taking over the screen; the result is printed back so scripts can capture it.
> **Rebuild:** `gum choose "Yes" "No"` in shell; in Go use `huh.NewSelect[string]()`; in Python `questionary.select`.

Source: [GitHub: charmbracelet/gum](https://github.com/charmbracelet/gum)

*(Screenshot `terminal-and-tui-app-ui-references-17-bubble-tea-example-with-a-gradient-progress-bar-re.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://stuff.charm.sh/bubbletea/bubbletea-example.gif -->

> [!example]- Spec: Bubble Tea — progress example
> **What:** The Bubble Tea README demo: a tiny inline program asking a question, downloading, then exiting.
> **Layout:** Prompt line, question "Carrot planting?", sentence with package names in pink/purple, "Downloaded. Exiting in 1 seconds…", and a full-width progress bar with "100%".
> **Palette:** `#161616` background, gradient bar `#A855F7` → `#14F195` (est., purple to green), pink `#F25D94` (est.) inline highlights.
> **Type:** Monospace.
> **Components:** Gradient progress bar (`bubbles/progress` with `WithGradient`), inline text.
> **Why it works:** A gradient bar is the cheapest "premium" signal in a terminal; it degrades to a solid bar on 256-colour terminals.
> **Rebuild:** `progress.New(progress.WithGradient("#A855F7", "#14F195"))` (Bubbles); Rich `Progress` with `BarColumn(complete_style="magenta")`.

Source: [GitHub: charmbracelet/bubbletea](https://github.com/charmbracelet/bubbletea)

*(Screenshot `terminal-and-tui-app-ui-references-18-huh-form-with-name-input-multiline-special-instruc.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://vhs.charm.sh/vhs-3J4i6HE3yBmz6SUO3HqILr.gif -->

> [!example]- Spec: Huh? — terminal form
> **What:** A `huh` form (Charm's form library): text input, text area and a confirm.
> **Layout:** Field titles in purple/indigo, description lines in grey, current value in white with a `>` prompt; a left border bar marks the active group; confirm shows two button-like boxes ("Yes!" grey, "No." pink when focused). Footer: "←/→ toggle • enter next • shift+tab back".
> **Palette:** `#161616` background, `#7571F9` (est.) titles, `#F780E2` (est.) focused button, `#3C3C3C` unfocused button, `#6E5E83` (measured) border bar.
> **Type:** Monospace; bold titles.
> **Components:** `huh.Input`, `huh.Text`, `huh.Confirm`, themed footer help.
> **Why it works:** Looks like a web form (title, description, value) but keyboard-native; validation messages appear inline under the field.
> **Rebuild:** `huh.NewForm(huh.NewGroup(huh.NewInput().Title("What's your name?").Description("For when your order is ready.")...)).WithTheme(huh.ThemeCharm())`.

Source: [GitHub: charmbracelet/huh](https://github.com/charmbracelet/huh)

*(Screenshot `terminal-and-tui-app-ui-references-19-lip-gloss-example-layout-with-tabs-dialog-lists-co.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/92560e60-d70e-4ce0-b39e-a60bb933356b -->

> [!example]- Spec: Lip Gloss — layout showcase
> **What:** The Lip Gloss README example: everything a TUI layout can do with styles alone.
> **Layout:** Tab row (Lip Gloss / Blush / Eye Shadow / Mascara / Foundation) with the active tab connected to the content border; a stacked "Lip Gloss" title in pink shades; a centred dialog ("Are you sure you want to eat marmalade?" with Yes/Maybe buttons) over a dotted background; two lists with checkmarks; a 2D colour gradient grid; three purple paragraph columns; a status bar at the bottom (STATUS · Ravishing · UTF-8 · Fish Cake) in pink/purple segments.
> **Palette:** `#171717` background, `#714CBF` purple panels (measured), `#EBE7F6` light text on purple, `#F25D94` pink (est.) for STATUS and Yes, `#874BFD` border (est.).
> **Type:** Monospace; bold titles.
> **Components:** Tabs, dialog with buttons, lists, colour grid, columns, segmented status bar.
> **Why it works:** Shows the full vocabulary of terminal layout; the segmented status bar is a widely copied pattern.
> **Rebuild:** Lip Gloss `Border(lipgloss.RoundedBorder())`, `lipgloss.Place(w, h, lipgloss.Center, lipgloss.Center, dialog, lipgloss.WithWhitespaceChars("猫"))` for the patterned backdrop; status bar = `JoinHorizontal` of padded coloured segments.

Source: [GitHub: charmbracelet/lipgloss](https://github.com/charmbracelet/lipgloss)

*(Screenshot `terminal-and-tui-app-ui-references-20-lip-gloss-table-of-greetings-in-several-languages-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/charmbracelet/lipgloss/assets/42545625/6e4b70c4-f494-45da-a467-bdd27df30d5d -->

> [!example]- Spec: Lip Gloss — table with mixed scripts
> **What:** `lipgloss/table` rendering greetings in Chinese, Japanese, Arabic, Russian, Spanish and English.
> **Layout:** Three columns (LANGUAGE, FORMAL, INFORMAL) with a purple header row and purple box borders; rows alternate dim/bright grey; Arabic text right-aligned within its cell.
> **Palette:** `#171717` background, `#874BFD`-ish purple (est.) borders/headers, `#9A9A9A` and `#E0E0E0` alternating rows, `#040404` window margin.
> **Type:** Monospace with wide (CJK) characters measured correctly.
> **Components:** Table with header style and per-row style function.
> **Why it works:** Correct width for wide characters is what breaks most hand-made tables; this one aligns.
> **Rebuild:** `table.New().Border(lipgloss.NormalBorder()).BorderStyle(purple).StyleFunc(func(row, col int) lipgloss.Style { ... })`; in Rust use `unicode-width` for cell widths.

Source: [GitHub: charmbracelet/lipgloss](https://github.com/charmbracelet/lipgloss)

*(Screenshot `terminal-and-tui-app-ui-references-21-crush-ai-coding-agent-tui-with-chat-area-sidebar-s.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/58280caf-851b-470a-b6f7-d5c4ea8a1968 -->

> [!example]- Spec: Crush — AI coding agent TUI
> **What:** Charm's Crush, an AI coding assistant in the terminal.
> **Layout:** Main chat column (left, ~75 %) with messages and a prompt line at the bottom ("> Tell me more about this project…"); right sidebar: big gradient "CRUSH" wordmark with diagonal hatching, "New Session", the working directory, the model ("Claude Sonnet 4", "Thinking On", token/cost line), "Modified Files", "LSPs" (with green status dots), "MCPs". Footer key hints: "esc cancel · tab focus chat · ctrl+p commands · shift+enter newline · ctrl+c quit · ctrl+g more".
> **Palette:** `#1F1C23` background (measured), `#372C43` sidebar tint, pink→purple gradient wordmark `#FF60FF` → `#6B50FF` (est.), green `#00D787` (est.) status dots, `#6B6670` dim text.
> **Type:** Monospace; wordmark built from block characters.
> **Components:** Chat transcript, multiline input, info sidebar with sections, status dots, footer hints.
> **Why it works:** The sidebar keeps "what is the agent working with" visible (model, files, tools) without cluttering the chat.
> **Rebuild:** Bubble Tea v2 with Lip Gloss v2; sidebar as a fixed-width (`Width(30)`) style joined horizontally; gradient text by colouring each rune along a blend.

Source: [GitHub: charmbracelet/crush](https://github.com/charmbracelet/crush)

## Textual, Rich and Ratatui showcases

*(Screenshot `terminal-and-tui-app-ui-references-22-textual-apps-collage-posting-api-client-a-calculat.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/4caeb77e-48c0-4cf7-b14d-c53ded855ffd -->

> [!example]- Spec: Textual — app collage
> **What:** Textual's README hero: three apps built with Textual (Posting, a calculator, the widget gallery).
> **Layout:** Three overlapping windows in perspective. Calculator: dark display "3.141592", a 4×5 grid of buttons (purple function keys, orange operators, grey digits). Posting: collection tree left, request headers table right.
> **Palette:** `#2D323F` window body, `#081C31` dark blue panels, `#B07CF0` (est.) purple buttons, `#F5A623` (est.) orange operator keys, `#242935` surfaces.
> **Type:** Monospace; large display digits.
> **Components:** Button grid, tree, tables, tabs.
> **Why it works:** Demonstrates that a terminal app can look like a desktop app with CSS-like styling.
> **Rebuild:** Textual: `Grid` container with TCSS `grid-size: 4; grid-gutter: 1 2;` and `Button.-primary` variants.

Source: [GitHub: Textualize/textual](https://github.com/Textualize/textual)

*(Screenshot `terminal-and-tui-app-ui-references-23-textual-buttons-in-default-primary-warning-and-err.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/2ac26387-aaa3-41ed-bc00-7d488600343c -->

> [!example]- Spec: Textual — button variants
> **What:** Textual's Button widget docs example.
> **Layout:** Intro text ("A simple button, with a number of semantic styles…"), then two rows of four buttons: Default, Primary, Warning, Error; second row disabled (dimmed).
> **Palette:** `#191A19` background, Primary `#0178D4` (est.), Warning `#FFA62B` (est.), Error `#BA3C5B` (est.), Default `#2B2B2B` (est.); disabled = same hues at ~40 % opacity.
> **Type:** Monospace; bold labels.
> **Components:** Semantic button variants, disabled state, hover/focus ring (not visible in still).
> **Why it works:** The same semantic variant names as web design systems; mouse support included.
> **Rebuild:** `Button("Primary", variant="primary")`; disabled via `disabled=True`. Ratatui has no button widget: draw a `Paragraph` with `Block::bordered()` and a background colour.

Source: [GitHub: Textualize/textual](https://github.com/Textualize/textual)

*(Screenshot `terminal-and-tui-app-ui-references-24-rich-library-feature-sheet-showing-colours-styles-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/textualize/rich/main/imgs/features.png -->

> [!example]- Spec: Rich — feature sheet
> **What:** Output of `python -m rich`: every Rich feature in one terminal window.
> **Layout:** Two-column grid: feature names in red on the left (Colors, Styles, Text, Asian language support, Markup, Tables, Syntax highlighting, Pretty printing, Markdown, +more); demos on the right: a full-spectrum colour gradient block, styled text, justified columns, a Star Wars box-office table, syntax-highlighted Python next to pretty-printed data, a Markdown panel.
> **Palette:** `#292929` terminal background, red `#D7005F` (est.) labels, rainbow gradient block, `#4A4E46` borders.
> **Type:** Monospace.
> **Components:** Tables, Syntax, Pretty, Markdown, Panel, Columns.
> **Why it works:** Rich turns plain `print` output into structured, styled output without a full-screen app — ideal for CLIs.
> **Rebuild:** `from rich.console import Console; Console().print(Table(...))`; `rich.traceback.install()` for readable errors.

Source: [GitHub: Textualize/rich](https://github.com/Textualize/rich)

*(Screenshot `terminal-and-tui-app-ui-references-25-ratatui-0-30-release-header-with-pixel-logo-and-a-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/ratatui/ratatui/b23480adfa9430697071c906c7ba4d4f9bd37a73/assets/release-header.png?raw=true -->

> [!example]- Spec: Ratatui — release header
> **What:** Ratatui's v0.30.0 "Bryndza" release header, itself drawn as a TUI.
> **Layout:** Left: large "RATATUI" logo made of half-block pixels with a rainbow column gradient above it; version line below. Right: a rounded-border box with section titles in the border ("Main Courses", "Pairings") listing crates with `>` bullets.
> **Palette:** `#121330` navy background (measured), `#615561` muted text, rainbow pixel columns (purple → teal → orange, est.), `#F0E0C0` (est.) logo cream.
> **Type:** Monospace; pixel art from `▀▄█`.
> **Components:** Half-block pixel art, titled rounded block, list.
> **Why it works:** Half-block characters double vertical resolution, enough for logos and small images.
> **Rebuild:** Ratatui `Canvas` or `tui-big-text`; `Block::bordered().border_type(BorderType::Rounded).title("Main Courses")`.

Source: [GitHub: ratatui/ratatui](https://github.com/ratatui/ratatui)

*(Screenshot `terminal-and-tui-app-ui-references-26-posting-api-client-cycling-through-colour-themes-w.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/darrenburns/posting/HEAD/docs/assets/themes/themes.gif -->

> [!example]- Spec: Posting — themes
> **What:** Posting, a Textual-based HTTP client (Postman-like), cycling themes.
> **Layout:** Left sidebar: Requests/History tabs, search box, a collection tree with method badges (GET/POS/DEL/PAT/OPT) coloured per method. Right: request tabs across the top, URL bar with method dropdown, status chip (200) and Send button; Headers table with checkboxes and autocomplete dropdown; Body/Headers/Cookies/Trace tabs with a JSON response; footer key hints.
> **Palette:** `#11131D` base, `#1C1B30` panels, `#3C354F` borders (measured); method colours: GET green `#4EBF71`, POST blue, DELETE red, PATCH yellow (est.); teal `#3AD6C5` (est.) Send/selection.
> **Type:** Monospace; method badges uppercase 3 letters.
> **Components:** Tree with badges, tabbed editors, autocomplete dropdown, status chip, theme switcher.
> **Why it works:** Feels like a desktop API client but keyboard-first; coloured method badges make the tree scannable.
> **Rebuild:** Textual `Tree`, `TabbedContent`, `DataTable`, `Input` with `SuggestFromList`; themes via `App.theme`.

Source: [GitHub: darrenburns/posting](https://github.com/darrenburns/posting)

*(Screenshot `terminal-and-tui-app-ui-references-27-posting-jump-mode-highlighting-focusable-regions-w.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/darrenburns/posting/HEAD/docs/assets/features/jump-mode.gif -->

> [!example]- Spec: Posting — jump mode
> **What:** Posting's "jump mode": press a key and every focusable region shows a letter to jump to.
> **Layout:** Same screen as above with small coloured letter tags over panes (like Vimium link hints).
> **Palette:** `#0E0D1E` base, `#2C2642` panels (measured), bright yellow/teal hint tags (est.).
> **Type:** Monospace.
> **Components:** Overlay hint labels, focus jump.
> **Why it works:** Solves "how do I reach that pane" in two keystrokes without memorising layout shortcuts.
> **Rebuild:** Collect focusable widgets, assign letters, render an overlay layer; on keypress call `widget.focus()`.

Source: [GitHub: darrenburns/posting](https://github.com/darrenburns/posting)

## Editors, multiplexers, file managers

*(Screenshot `terminal-and-tui-app-ui-references-28-helix-editor-with-code-completion-popup-and-docume.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/helix-editor/helix/HEAD/screenshot.png -->

> [!example]- Spec: Helix — completion and docs
> **What:** The Helix modal editor showing a completion menu and a documentation popup.
> **Layout:** Line-number gutter left, code area, completion list anchored under the cursor ("map … method"), a large docs popup to the right with formatted text and examples. Status line at the bottom: mode ("INS"), file path, selection count, cursor position.
> **Palette:** `#3B224C` background, `#281733` gutter/popup, `#513F63` selection (measured) — Helix's default "Helix" purple theme; `#DBBFEF` (est.) text.
> **Type:** Monospace; docs popup renders Markdown.
> **Components:** Completion popup, hover docs, mode indicator in status line.
> **Why it works:** Popups use a slightly darker surface than the editor, so layering is clear without borders.
> **Rebuild:** Floating panes = draw last with `Clear` (Ratatui) then the popup block; position relative to cursor with screen-edge flipping.

Source: [GitHub: helix-editor/helix](https://github.com/helix-editor/helix)

*(Screenshot `terminal-and-tui-app-ui-references-29-zellij-terminal-multiplexer-with-several-panes-and.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/zellij-org/zellij/main/assets/demo.gif -->

> [!example]- Spec: Zellij — panes and status bar
> **What:** Zellij terminal workspace with tiled panes (editor, htop, cargo output, text).
> **Layout:** Tab bar at top ("Zellij (session) · Tab #1"); tiled panes with titled borders, the focused pane in green; bottom status bar listing modes with their keys (Ctrl+p PANE, Ctrl+t TAB, Ctrl+n RESIZE, Ctrl+s SCROLL, Ctrl+o SESSION, Ctrl+q QUIT) as segmented "pills".
> **Palette:** `#000000` background, `#3B5316` / lime `#A6E22E` (est.) focus border and active mode, `#1A2509` pill backgrounds (measured).
> **Type:** Monospace.
> **Components:** Mode-pill status bar, tab bar, pane frames with titles.
> **Why it works:** The status bar teaches the modal key system to first-time users and changes as modes change.
> **Rebuild:** Status bar as Lip Gloss segments with powerline-style separators (needs a Nerd Font for `` glyphs; offer a plain fallback).

Source: [GitHub: zellij-org/zellij](https://github.com/zellij-org/zellij)

*(Screenshot `terminal-and-tui-app-ui-references-30-nnn-file-manager-with-a-file-list-on-the-left-and-.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/a8ee4689-1552-4fb1-997e-b16fe8ef5086 -->

> [!example]- Spec: nnn — file list with preview
> **What:** nnn with a preview plugin showing an image in the right pane.
> **Layout:** Context tabs "1 2 3 4" and path at top; file list with type icons/colours left (~45 %); image preview right; status line bottom (index, date, permissions, size, extension).
> **Palette:** `#2E3440` (Nord polar night) background, `#5B6678` divider, `#81A1C1` (est.) selected item, file-type colours (est.).
> **Type:** Monospace.
> **Components:** Directory list, preview pane (images via terminal graphics protocol), status line.
> **Why it works:** Minimal chrome; the status line gives file details only for the selected item.
> **Rebuild:** Image previews need the kitty graphics protocol, iTerm2 inline images or Sixel; fall back to text info. Ratatui: `ratatui-image` crate.

Source: [GitHub: jarun/nnn](https://github.com/jarun/nnn)

*(Screenshot `terminal-and-tui-app-ui-references-31-broot-tree-view-with-file-sizes-and-an-image-previ.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/Canop/broot/HEAD/website/src/img/20241027-cows.png -->

> [!example]- Spec: broot — tree with preview
> **What:** broot showing a pruned directory tree with sizes and a picture preview.
> **Layout:** Header line (size, path, disk usage gauge "59 % cows.jpg" with a yellow bar); tree with sizes in a left column; preview of the selected image on the right; footer hint "Hit Right to open the file, alt-Enter to open and quit, esc to clear the filter, or a space then a verb".
> **Palette:** `#282828` background (Gruvbox-like), `#CAC7BF` text, `#6E6E68` dim, yellow `#D7AF00` (est.) gauge, highlight row `#30302F`.
> **Type:** Monospace.
> **Components:** Size column, tree with folder icons, disk gauge, image preview, context hint.
> **Why it works:** The footer is a sentence explaining the next possible actions — friendlier than a key list.
> **Rebuild:** Hint text generated from current state; keep it one line and truncate with "…".

Source: [GitHub: Canop/broot](https://github.com/Canop/broot)

*(Screenshot `terminal-and-tui-app-ui-references-32-broot-overview-showing-filtered-tree-with-counts-o.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/Canop/broot/HEAD/website/src/img/20230930-overview.png -->

> [!example]- Spec: broot — pruned overview
> **What:** broot's default view: a tree that fits the screen by hiding less relevant entries.
> **Layout:** Path header with disk gauge (teal); tree with sizes (left), folder names, and "51 unlisted" / "25 unlisted" grey lines showing how much is hidden; footer "Hit enter to go up, ? for help, or a few letters to search".
> **Palette:** `#282828` background, `#4B4C45` grey, teal `#00AF87` (est.) gauge, white names.
> **Type:** Monospace; italic for "unlisted".
> **Components:** Pruned tree, unlisted counters, gauge.
> **Why it works:** Shows the whole tree at once by summarising; never scrolls on first open.
> **Rebuild:** Allocate rows per folder proportionally and print "N unlisted" for the rest.

Source: [GitHub: Canop/broot](https://github.com/Canop/broot)

*(Screenshot `terminal-and-tui-app-ui-references-33-lf-file-manager-with-three-columns-parent-current-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/d5623462-05ab-4921-aeb3-d377d4732f9e -->

> [!example]- Spec: lf — Miller columns
> **What:** lf (list files), a ranger-style three-column file manager.
> **Layout:** Path at top (`alice@trixie:~/Documents/helloWorld.c` with the user/host in green, path in blue); three bordered columns: parent dir, current dir with sizes, file preview (C source). Status line: permissions, owner, size, date, "2/8".
> **Palette:** `#1F1F1F` background, `#4A5157` borders (measured), blue `#3B8EEA` (est.) directories and selection bar, file-type colours (images orange, archives red, est.).
> **Type:** Monospace.
> **Components:** Miller columns, preview, status line.
> **Why it works:** Parent + current + preview give context in both directions; arrow keys move naturally through the tree.
> **Rebuild:** Ratatui `Layout::horizontal([Ratio(1,6), Ratio(2,6), Ratio(3,6)])`.

Source: [GitHub: gokcehan/lf](https://github.com/gokcehan/lf)

*(Screenshot `terminal-and-tui-app-ui-references-34-lf-with-image-preview-of-a-bird-beside-the-directo.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/9ff42a21-19dd-42fa-8407-5d055aa9d561 -->

> [!example]- Spec: lf — image preview
> **What:** lf previewing an image with a sixel/kitty-capable terminal.
> **Layout:** Narrow list column (hidden dot-folders in grey, selected file in a reverse bar) and a large image preview; status line with free disk space on the right ("df: 265G").
> **Palette:** `#181818` background, `#435B37` green from the photo, reverse-video selection `#E0E0E0` on `#181818`.
> **Type:** Monospace.
> **Components:** Preview, status line with right-aligned disk info.
> **Why it works:** Right-aligned secondary info (disk free) uses the status line's empty half.
> **Rebuild:** Status line = left `Span`s + right `Span`s with a flexible spacer (`Layout::horizontal([Fill(1), Length(n)])`).

Source: [GitHub: gokcehan/lf](https://github.com/gokcehan/lf)

## Log viewers, diffs, history and prompts

*(Screenshot `terminal-and-tui-app-ui-references-35-tailspin-colourised-log-output-with-dates-levels-n.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/bensadeh/tailspin/HEAD/assets/main.png -->

> [!example]- Spec: tailspin — log highlighting
> **What:** tailspin (`tspin`), a log file highlighter that needs no config.
> **Layout:** Plain log lines inside a rounded terminal panel; footer status in reverse video ("Waiting for data… (^X or interrupt to abort)").
> **Palette:** `#2A2D3D` background, `#5B5E77` dim timestamps; levels: INFO white, TRACE grey, DEBUG blue `#7AA2F7`, WARN yellow `#E0AF68`, ERROR red `#F7768E` (est., Tokyo-Night-like); numbers cyan, UUIDs and URLs underlined/coloured, "POST" in an orange badge.
> **Type:** Monospace.
> **Components:** Token highlighting (dates, levels, numbers, IPs, UUIDs, paths, URLs, HTTP methods, keywords).
> **Why it works:** Pattern-based colouring lets the eye skip timestamps and land on levels and values.
> **Rebuild:** Regex passes over each line; never colour when stdout is not a TTY (`isatty`) or `NO_COLOR` is set.

Source: [GitHub: bensadeh/tailspin](https://github.com/bensadeh/tailspin)

*(Screenshot `terminal-and-tui-app-ui-references-36-delta-side-by-side-style-git-diff-with-line-number.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://user-images.githubusercontent.com/52205/86275526-76792100-bba1-11ea-9e78-6be9baa80b29.png -->

> [!example]- Spec: delta — diff pager
> **What:** delta rendering a git diff with syntax highlighting and word-level changes.
> **Layout:** File name underlined in yellow at the top; hunk header in a box ("static sds cliReadLine(int fd) {"); two line-number columns (old | new); removed lines on dark red, added on dark green, changed words on brighter red/green.
> **Palette:** `#000000` background, `#2B0000` removed line, `#0D2705` added line (measured), `#5F0000`/`#005F00` (est.) word emphasis, syntax colours (Monokai-like).
> **Type:** Monospace.
> **Components:** Line numbers, hunk headers, word-diff emphasis, syntax highlighting.
> **Why it works:** Background tint shows the line state, syntax colours stay readable on top, and word emphasis shows exactly what changed.
> **Rebuild:** Tint backgrounds rather than recolouring text; compute word diffs with a Myers/LCS pass (see [[Algorithms for App Developers - Search, Text and Diff]]).

Source: [GitHub: dandavison/delta](https://github.com/dandavison/delta)

*(Screenshot `terminal-and-tui-app-ui-references-37-atuin-shell-history-search-in-a-light-terminal-wit.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://atuin-demos.pages.dev/search-light.webp -->

> [!example]- Spec: Atuin — history search (light)
> **What:** Atuin's full-screen shell-history search, in a light terminal.
> **Layout:** Header "Atuin v18.24.7" with key hints (`<esc>: exit, <tab>: edit, <enter>: edit, <ctrl-o>: inspect`) and "history count"; tabs Search | Inspect; empty space; results near the bottom (newest closest to the prompt): index, duration (red if failed), "10h ago", command with the matched word highlighted; a filter-mode chip "[ GLOBAL ]" and the query line.
> **Palette:** `#FFFFFF` background, `#000000` text, green `#2E8B57` (est.) matched text, red `#C0392B` (est.) failed exit/duration, `#777976` dim.
> **Type:** Monospace.
> **Components:** Inverted list (results grow upward), filter-mode chip, inspect tab.
> **Why it works:** Results sit next to the input at the bottom, where the eye already is in a shell.
> **Rebuild:** Render the list bottom-up; Bubble Tea: reverse the slice and pad top with blank lines.

Source: [GitHub: atuinsh/atuin](https://github.com/atuinsh/atuin)

*(Screenshot `terminal-and-tui-app-ui-references-38-viddy-watch-command-with-highlighted-diff-and-a-hi.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/sachaos/viddy/HEAD/images/demo.gif -->

> [!example]- Spec: viddy — modern `watch`
> **What:** viddy re-runs a command and highlights changes, with a time-travel history.
> **Layout:** Top row of boxes: "Every 1s", "Command kubectl tree deploy nginx", "Time 2024-08-22 13:43:28". Main box: command output with changed characters highlighted in green/yellow. Right column: "History" list of timestamps with +/- line counts. Bottom hint "[F]old [D]iff+ [S]uspend [B]ell".
> **Palette:** `#282A36` (Dracula) background, `#50FA7B` green highlight blocks, `#F1FA8C` yellow search match, `#FF5555` red removals (est.).
> **Type:** Monospace.
> **Components:** Labelled input boxes, diff highlight, history list, toggles in hint bar.
> **Why it works:** History plus diff answers "what changed and when" — the real question behind `watch`.
> **Rebuild:** Keep a ring buffer of outputs; diff consecutive outputs per character.

Source: [GitHub: sachaos/viddy](https://github.com/sachaos/viddy)

*(Screenshot `terminal-and-tui-app-ui-references-39-nushell-structured-table-output-and-powerline-styl.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/nushell/nushell/HEAD/assets/nushell-autocomplete6.gif -->

> [!example]- Spec: Nushell — tables and prompt
> **What:** Nushell showing a structured table (`{record 2 fields}` cells) and a powerline prompt with completion.
> **Layout:** Table with box borders; below, prompt segments (path in blue, git branch in a lighter block) followed by commands; right prompt shows the time.
> **Palette:** `#000000` background, `#455A74` prompt segment (measured), `#87CEEB`-ish (est.) path, green command names, dim grey completion hint.
> **Type:** Monospace with powerline glyphs.
> **Components:** Structured table output, left/right prompt, inline completion.
> **Why it works:** Data is shown as tables by default; nested values summarised as `{record N fields}` instead of dumping them.
> **Rebuild:** Summarise nested values in tables; offer `--json` for machines.

Source: [GitHub: nushell/nushell](https://github.com/nushell/nushell)

*(Screenshot `terminal-and-tui-app-ui-references-40-starship-prompt-showing-directory-git-branch-rust-.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/starship/starship/main/media/demo.gif -->

> [!example]- Spec: Starship — prompt
> **What:** The Starship cross-shell prompt in a fish terminal.
> **Layout:** Each prompt: bold cyan directory ("rocket"), "on" + magenta branch glyph and name ("master"), "via" + crab glyph and red/orange version ("v1.36.0"), "took 4s" in yellow when slow; next line a `❯` character; root shows "root in" in red.
> **Palette:** `#23232F` background, cyan `#5FD7FF` (est.) directory, magenta `#FF5FAF` (est.) branch, orange/red `#FF5F5F` (est.) toolchain, yellow `#FFD75F` (est.) duration, green `❯`.
> **Type:** Monospace with Nerd Font glyphs; bold segments.
> **Components:** Contextual modules shown only when relevant (git, language, duration > 2 s).
> **Why it works:** Information appears only when it matters; small connecting words ("on", "via", "took") make it read like a sentence.
> **Rebuild:** Conditional segments; plain-text fallback without Nerd Font.

Source: [GitHub: starship/starship](https://github.com/starship/starship)

## Apps for content: music, reading, news, AI

*(Screenshot `terminal-and-tui-app-ui-references-41-spotify-player-tui-with-playback-bar-audio-visuali.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/8c21c1b0-5276-4a9e-b719-e0c2bd555537 -->

> [!example]- Spec: spotify-player — playback
> **What:** spotify-player, a Spotify client TUI.
> **Layout:** Top "Playback" box: track title + artist line, repeat/shuffle/volume/device line, a progress bar with time ("0:42/3:39"), and a bar-spectrum visualiser. Bottom "Album" box: album info line and a track table (#, Title, Artists, Album, Duration) with the playing row marked ▶ and highlighted.
> **Palette:** `#181927` background, teal `#508785` (measured) progress fill, cyan `#5FD7D7` (est.) titles, `#232837` panels.
> **Type:** Monospace; bold title line.
> **Components:** Progress gauge, spectrum bars, table with now-playing row.
> **Why it works:** Mirrors a GUI music player's structure (now playing on top, tracklist below) so it is instantly understood.
> **Rebuild:** Ratatui `Gauge` + `BarChart` + `Table` with a highlighted row style.

Source: [GitHub: aome510/spotify-player](https://github.com/aome510/spotify-player)

*(Screenshot `terminal-and-tui-app-ui-references-42-wiki-tui-reading-a-wikipedia-article-with-a-conten.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/Builditluc/wiki-tui/main/docs/docs/assets/images/preview-3.png -->

> [!example]- Spec: wiki-tui — article reader
> **What:** wiki-tui, a Wikipedia reader in the terminal.
> **Layout:** Search box centred at the top; article text in the main area with headings in red and links underlined/coloured; table of contents on the right in a bordered sidebar with the current section highlighted; status bar at the bottom (page, language, "98 other languages available").
> **Palette:** `#1D2021` (Gruvbox dark) background, `#373834` borders, `#FB4934` (est.) headings, `#83A598` (est.) links.
> **Type:** Monospace; long-form text wrapped to the pane width.
> **Components:** Search input, reader pane, TOC sidebar, status bar.
> **Why it works:** A reading layout needs a measure: text is wrapped inside a pane, not across the whole terminal width.
> **Rebuild:** Wrap at min(pane width, ~100 columns) (`textwrap` crate / `lipgloss.Width`).

Source: [GitHub: Builditluc/wiki-tui](https://github.com/Builditluc/wiki-tui)

*(Screenshot `terminal-and-tui-app-ui-references-43-superhighway84-usenet-style-tui-with-retro-ascii-h.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/mrusme/superhighway84/HEAD/screenshot01.png -->

> [!example]- Spec: Superhighway84 — retro news reader
> **What:** A Usenet-inspired forum client with a retro 1980s styling.
> **Layout:** Big outlined ASCII-art title across the top with a peers/traffic box on the right (MB/s up/down); left list of groups ("alt.bio.technology", …) with a pink selected row; right list of posts with titles in light blue and "On <date> by <user>" metadata in orange; footer shows the IPFS path.
> **Palette:** `#26252A` background, `#E040A0` (est.) pink selection, `#7FB8FF` (est.) titles, `#E0A030` (est.) metadata, `#726780` borders (measured).
> **Type:** Monospace; outlined block-letter header.
> **Components:** Two-pane list, header art, stats box.
> **Why it works:** A strong theme (synthwave) makes a niche tool memorable without hurting readability.
> **Rebuild:** Header art via `figlet`-style fonts (go-figure, `tui-big-text`), two `List`s side by side.

Source: [GitHub: mrusme/superhighway84](https://github.com/mrusme/superhighway84)

*(Screenshot `terminal-and-tui-app-ui-references-44-opencode-ai-coding-agent-tui-in-a-macos-terminal-w.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/sst/opencode/HEAD/services/site/public/v1/docs/assets/lander/screenshot.png -->

> [!example]- Spec: opencode — AI coding agent
> **What:** opencode, a terminal AI coding agent, mid-task ("Homepage button color change in repo workflow").
> **Layout:** Session title bar with token count and cost on the right ("39,413 26% ($0.29)"); the user's message in a bordered block; the agent's steps as dim bullet lines ("→ Grep "Home" (18 matches)", "→ Read packages/…"); answer text; an "Asking questions…" status; input box at the bottom with the agent mode ("Build") and model ("Claude Opus 4.5") below it; footer hints "esc interrupt · ctrl+t variants · tab agents · ctrl+p commands".
> **Palette:** `#0A0A0A` background, `#242528` blocks (measured), `#5C9CF5` (est.) mode label, dim `#6A6A6A` tool lines, white answer text.
> **Type:** Monospace.
> **Components:** Transcript with tool-call lines, cost meter, mode/model selector, interrupt hint.
> **Why it works:** Tool calls are visible but de-emphasised, so you can audit the agent without reading every step; cost is always on screen.
> **Rebuild:** Render tool events as single dim lines with an arrow prefix; keep the final answer in normal weight. Pair with [[UX Patterns for AI Features]].

Source: [GitHub: sst/opencode](https://github.com/anomalyco/opencode)

## Patterns across these references

| Pattern | Where | Rule to copy |
|---|---|---|
| Titled borders | lazydocker, btop, bottom, k9s, Ratatui | Put the pane name (and its hotkey) in the top border, not in a header row |
| Focus indicator | lazydocker (green), bottom (gold), Zellij (lime) | Only the focused pane gets the accent border colour |
| Key-hint footer | gitui, glow, huh, Crush, opencode, Zellij | One line, `key verb` pairs separated by `·` or two spaces; context-sensitive |
| Selection | gitui light, lf, k9s | Full-width reverse-video bar, or accent-tinted row |
| Semantic colour | k9s rows, tailspin levels, delta | Green ok, yellow warn, red error, grey secondary; everything else neutral |
| Sub-cell graphics | btop, bottom, gping, gotop, Ratatui | Braille (2×4 dots/cell) for lines, half blocks for pixels, eighth blocks for bars |
| Inline vs full-screen | gum, huh, Bubble Tea vs lazygit, btop | Inline for one question or a progress bar; full-screen for anything with panes |
| Theme fallback | btop TTY, gitui light, gotop | Ship dark + light, degrade truecolor → 256 → 16 → none |
| Preview pane | nnn, lf, broot, fzf-style | List left, preview right, status line bottom |
| Brand accent | Charm (pink/purple), Posting (teal), Crush | One brand hue used for cursor, selection and logo only |

## What great looks like (acceptance checklist)
- [ ] Layout picked from the three proven types; panes have titled borders and one clear focus.
- [ ] A context-sensitive key-hint line is always visible; `?` opens full help.
- [ ] Works at 80×24 (degrade by hiding panes) and at 200+ columns (cap text measure ~100 columns).
- [ ] Respects `NO_COLOR`, detects colour depth, has a light and a dark theme, and never colours piped output.
- [ ] Semantic colours only; contrast checked against both `#000000` and `#FFFFFF` backgrounds.
- [ ] No Nerd Font glyph is required for meaning (fallback text or ASCII).
- [ ] Wide characters (CJK, emoji) measured correctly in tables.
- [ ] Mouse optional, keyboard complete; `q`/`Esc`/`Ctrl+C` always exit and restore the terminal.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Hard-coding white text and a black background | Use the terminal's default fg/bg; colour only accents |
| Rainbow colouring every token | Reserve colour for state and focus; dim secondary text instead |
| No key hints, help only in README | Footer hint line + `?` overlay |
| Box-drawing borders that break on Windows `cmd.exe` / missing fonts | Test in Windows Terminal, conhost, macOS Terminal, kitty; offer ASCII borders |
| Spinner or redraw when stdout is not a TTY | Check `isatty`; print plain lines in CI and pipes |
| Tables misaligned with emoji/CJK | Use display-width functions (`go-runewidth`, `unicode-width`, `wcwidth`) |
| Full-screen app for a single question | Use an inline prompt (gum/huh/questionary) |
| Leaving the terminal in raw/alt-screen mode after a crash | Restore in a deferred/`finally`/panic hook (Ratatui `ratatui::restore()`, Bubble Tea handles it) |

## Worked example — `pulse`, a service-health TUI (Go, Bubble Tea v2)

**Goal:** a TUI that shows the health of 5–20 HTTP services for a small SaaS team, inspired by k9s (table + header), btop (sparklines) and Crush (sidebar + footer).

**Layout (≥ 100 columns):**
```
╭─ Services (12) ─────────────────────────────────────────╮╭─ Detail: api ──────────────╮
│ NAME        STATUS   P95     ERR%   LAST 5 MIN           ││ https://api.example.com    │
│▌api         ● up     182ms   0.1%   ⣀⣠⣤⣶⣿⣶⣤⣀⣀⣠           ││ Region   eu-west-1         │
│ auth        ● up      95ms   0.0%   ⣀⣀⣀⣠⣀⣀⣀⣀⣀⣀           ││ Uptime   99.98% (30 d)     │
│ billing     ▲ slow   740ms   0.4%   ⣠⣤⣶⣿⣿⣿⣶⣶⣿⣿           ││ Last err 12:41 503 timeout │
│ search      ✕ down      —    100%   ⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿           ││ [o] open  [l] logs         │
╰─────────────────────────────────────────────────────────╯╰────────────────────────────╯
 ↑↓ move · / filter · s sort · o open · l logs · ? help · q quit            updated 3s ago
```
- **Tokens:** accent `#7D56F4` (focus border, selection marker `▌`), ok `#04B575`, warn `#FFB000`, error `#FF4672`, dim `#6C6C6C`; all as Lip Gloss `AdaptiveColor{Light, Dark}` so light terminals get darker shades (`#00875F`, `#AF8700`, `#D70040`, `#8A8A8A`).
- **Status** uses symbol + word + colour (`● up`, `▲ slow`, `✕ down`) so it survives `NO_COLOR`.
- **Narrow (< 100 cols):** hide the detail pane; **< 70 cols:** drop the sparkline column.

Not run — check before use.

```go
package main

import (
	"fmt"
	"strings"

	tea "charm.land/bubbletea/v2"
	"charm.land/lipgloss/v2"
)

type svc struct{ name, status string; p95ms int; errPct float64; spark []float64 }

var (
	accent = lipgloss.Color("#7D56F4")
	okC    = lipgloss.Color("#04B575")
	warnC  = lipgloss.Color("#FFB000")
	errC   = lipgloss.Color("#FF4672")
	dim    = lipgloss.NewStyle().Foreground(lipgloss.Color("#6C6C6C"))
	pane   = lipgloss.NewStyle().Border(lipgloss.RoundedBorder()).Padding(0, 1)
)

type model struct{ items []svc; cursor, w, h int }

func (m model) Init() tea.Cmd { return nil }

func (m model) Update(msg tea.Msg) (tea.Model, tea.Cmd) {
	switch msg := msg.(type) {
	case tea.WindowSizeMsg:
		m.w, m.h = msg.Width, msg.Height
	case tea.KeyPressMsg:
		switch msg.String() {
		case "q", "ctrl+c":
			return m, tea.Quit
		case "up", "k":
			if m.cursor > 0 { m.cursor-- }
		case "down", "j":
			if m.cursor < len(m.items)-1 { m.cursor++ }
		}
	}
	return m, nil
}

var braille = []rune("⣀⣠⣤⣶⣿")

func spark(v []float64) string {
	var b strings.Builder
	for _, x := range v {
		i := int(x * float64(len(braille)-1))
		if i < 0 { i = 0 } else if i >= len(braille) { i = len(braille) - 1 }
		b.WriteRune(braille[i])
	}
	return b.String()
}

func statusCell(s string) string {
	switch s {
	case "up":
		return lipgloss.NewStyle().Foreground(okC).Render("● up  ")
	case "slow":
		return lipgloss.NewStyle().Foreground(warnC).Render("▲ slow")
	default:
		return lipgloss.NewStyle().Foreground(errC).Render("✕ down")
	}
}

func (m model) View() tea.View {
	var rows []string
	rows = append(rows, dim.Render(fmt.Sprintf(" %-11s %-7s %6s %6s  %s", "NAME", "STATUS", "P95", "ERR%", "LAST 5 MIN")))
	for i, s := range m.items {
		marker := " "
		if i == m.cursor { marker = lipgloss.NewStyle().Foreground(accent).Render("▌") }
		p95 := "—"
		if s.p95ms > 0 { p95 = fmt.Sprintf("%dms", s.p95ms) }
		line := fmt.Sprintf("%s%-11s %s %6s %5.1f%%  %s", marker, s.name, statusCell(s.status), p95, s.errPct, spark(s.spark))
		rows = append(rows, line)
	}
	list := pane.BorderForeground(accent).Render(strings.Join(rows, "\n"))
	footer := dim.Render(" ↑↓ move · / filter · s sort · o open · l logs · ? help · q quit")
	v := tea.NewView(lipgloss.JoinVertical(lipgloss.Left, list, footer))
	v.AltScreen = true
	return v
}

func main() {
	m := model{items: []svc{
		{"api", "up", 182, 0.1, []float64{.1, .3, .5, .8, 1, .8, .5, .1, .1, .3}},
		{"billing", "slow", 740, 0.4, []float64{.3, .5, .8, 1, 1, 1, .8, .8, 1, 1}},
		{"search", "down", 0, 100, []float64{1, 1, 1, 1, 1, 1, 1, 1, 1, 1}},
	}}
	if _, err := tea.NewProgram(m).Run(); err != nil { fmt.Println(err) }
}
```

(Bubble Tea v2 moved to the `charm.land/...` import paths and `tea.View`; API details in this sketch — `tea.NewView`, `View.AltScreen` — are from the v2 upgrade notes and should be checked against the version you install.)

## Second worked example — a Python dataset-browser TUI (Textual)

**Goal:** a desktop-tool-style TUI for browsing CSV/Parquet files, inspired by Posting (sidebar tree + tabs), Harlequin-style data tables and Textual's button variants.

- **Layout:** left `DirectoryTree` (28 cols) · right `TabbedContent` with "Table" (`DataTable`, zebra stripes) and "Schema" tabs · `Footer` with bindings · a command palette (`ctrl+p`, built into Textual).
- **Theme:** Textual built-in themes (`textual-dark`, `nord`, `gruvbox`…) selectable from the palette; accent only for focus and the active tab.

Not run — check before use.

```python
# pip install textual  (8.x at the time of writing)
from pathlib import Path
import csv
from textual.app import App, ComposeResult
from textual.containers import Horizontal
from textual.widgets import DataTable, DirectoryTree, Footer, Header, TabbedContent, TabPane, Static

class DataBrowser(App):
    CSS = """
    DirectoryTree { width: 28; border: round $primary 40%; }
    DirectoryTree:focus { border: round $accent; }
    TabbedContent { border: round $primary 40%; }
    DataTable { height: 1fr; }
    """
    BINDINGS = [("q", "quit", "Quit"), ("t", "toggle_dark", "Theme"), ("/", "focus_tree", "Files")]

    def compose(self) -> ComposeResult:
        yield Header(show_clock=True)
        with Horizontal():
            yield DirectoryTree(Path.cwd())
            with TabbedContent():
                with TabPane("Table", id="table"):
                    yield DataTable(zebra_stripes=True, cursor_type="row")
                with TabPane("Schema", id="schema"):
                    yield Static("Select a CSV file", id="schema-text")
        yield Footer()

    def on_directory_tree_file_selected(self, event: DirectoryTree.FileSelected) -> None:
        if event.path.suffix.lower() != ".csv":
            self.notify("Only CSV in this example", severity="warning")
            return
        table = self.query_one(DataTable)
        table.clear(columns=True)
        with event.path.open(newline="", encoding="utf-8") as f:
            reader = csv.reader(f)
            header = next(reader, [])
            table.add_columns(*header)
            for i, row in enumerate(reader):
                if i >= 5000:
                    self.notify("Showing first 5,000 rows")
                    break
                table.add_row(*row)
        self.query_one("#schema-text", Static).update("\n".join(f"• {c}" for c in header))

    def action_toggle_dark(self) -> None:
        self.theme = "textual-light" if self.theme != "textual-light" else "textual-dark"

    def action_focus_tree(self) -> None:
        self.query_one(DirectoryTree).focus()

if __name__ == "__main__":
    DataBrowser().run()
```

## FAQ

**Bubble Tea, Ratatui or Textual?** Go → Bubble Tea v2 + Lip Gloss + Bubbles (Elm-style). Rust → Ratatui (immediate-mode, very fast). Python → Textual (widgets + CSS, mouse, command palette built in) or Rich for non-interactive output. All three produced references in this note.

**Should a TUI use mouse support?** Yes as an extra (Textual, Bubble Tea, Ratatui via crossterm all support it), never as the only way.

**How many colours can I rely on?** Assume 256 colours on modern terminals; truecolor on Windows Terminal, iTerm2, kitty, WezTerm, Ghostty, GNOME Terminal; 16 colours on Linux VT and some SSH sessions. Let the library downsample (Lip Gloss and termenv do; Ratatui/crossterm need manual mapping).

**Rounded or square borders?** Rounded (`╭╮╰╯`) read as modern; square or double lines as classic. Both are in Unicode box drawing; provide ASCII (`+-|`) only for very old consoles.

**Can I show images?** Through the kitty graphics protocol, iTerm2 inline images or Sixel (nnn, lf, broot use them). Always fall back to metadata text.

**What about accessibility?** Screen readers handle full-screen TUIs poorly. Provide a plain, line-oriented mode or `--json` output, never rely on colour alone, and keep a non-interactive path for every command (see [[Terminal and TUI Interface Design]]).

## Pitfalls
- **Copying a whole theme from a screenshot.** The terminal theme in screenshots (Dracula, Nord, Gruvbox, Tokyo Night) belongs to the user's terminal, not the app. Use ANSI/semantic colours so the user's theme applies.
- **GIF first frames.** Several references here are GIFs whose first frame is a blank prompt; the spec describes the main state.
- **Nerd Font glyphs** look great in screenshots but render as tofu boxes for most users; provide a fallback.
- **Assuming 80 columns.** Test 80×24, 120×40 and very wide terminals; recompute layout on every resize.

## Unverified / changes fast
- Bubble Tea v2 / Lip Gloss v2 API names used in the worked example (`charm.land/bubbletea/v2`, `tea.KeyPressMsg`, `tea.View`, `AltScreen` field) — from the 2026-02-23 v2 release notes and upgrade guides; check the current docs.
- Ratatui 0.30.x is current on crates.io (0.30.2 published 2026-06-19, checked 2026-12-01); widget names can change between minor versions.
- Textual 8.x current (8.2.8 seen in package trackers, 2026-08); theme names should be checked.
- Accent hex values marked "(est.)" were eyeballed from screenshots and depend on the terminal theme used in each screenshot.

## Real-world references
- [[Terminal and TUI Interface Design]] — the rules behind these screens.
- [[CLI Tools Build Guide]] · [[Go for Tools and CLIs]] · [[Template - .NET CLI Tool]] · [[Template - Python CLI Package]] — building and shipping.
- [[System Monitors and Hardware Tools Build Guide]] — monitor apps (also mentions Ratatui).
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — repos to read.
- Charm (charm.land), Ratatui (ratatui.rs), Textual (textual.textualize.io) docs and example galleries.

## Sources
- Each image's project README on GitHub (links under each image), images confirmed to download on 2026-12-01.
- Charm blog, "v2" announcement dated 2026-02-23 (https://charm.land/blog/v2/), checked 2026-12-01.
- crates.io API for `ratatui` (0.30.2, 2026-06-19), checked 2026-12-01.
- Package trackers (Arch, MacPorts) for Textual 8.2.8, checked 2026-12-01.

## Related
- [[UI References MOC]] · [[Terminal and TUI Interface Design]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]]
- [[Sleek Desktop App UI References]] · [[Desktop and Tray App UI References]] · [[AI Chat and Assistant Interface References]]
- [[CLI Tools Build Guide]] · [[Terminal and PowerShell Productivity]] · [[Data Visualisation and Chart Design]]
