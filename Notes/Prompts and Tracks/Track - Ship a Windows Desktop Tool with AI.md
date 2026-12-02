---
created: 2026-12-02
updated: 2026-12-02
tags: [track, desktop, windows, wpf, dotnet, ai-coding]
source: claude-chat
cssclasses: [sec-buildkit]
type: guide
summary: "A phase-by-phase track for building, packaging, signing and releasing a small Windows desktop or tray tool in C# .NET 10 with WPF (or WinUI 3, Tauri, Electron) with an AI coding agent: seven phases from setup to release, each with a copy-paste session prompt, a realistic agent time estimate, the human-only steps (signing application, clean-machine tests, GitHub secrets, download page, publishing), a check gate and stuck tips; about 3–5 days of sessions plus signing approval."
use-when: ["building a Windows utility with Claude Code, Cursor or Copilot", "you want one agent session per phase with proof before moving on", "you need to know which packaging and signing steps only a human can do"]
stack: [csharp, dotnet, wpf, wpf-ui, winui, tauri, electron, velopack]
level: intermediate
verified: 2026-12-02
---

# Track — Ship a Windows Desktop Tool with AI

> [!summary] TL;DR
> - **Realistic total:** about **3–5 days of agent sessions plus waiting for code-signing approval** (7 phases, roughly 12–18 hours of agent work and 5–8 hours of yours).
> - **Who:** builders who want a small, signed Windows tool and can run and test it themselves while the agent writes the code.
> - **Stack:** C# .NET 10 LTS + WPF + WPF-UI, self-contained, Velopack, from `Starters/wpf-tray-utility` / [[Template - WPF Tray Utility]], released by `Starters/github-actions-windows-release`. **Alternatives:** WinUI 3 (`Starters/winui-3-app`), Tauri 2 (`Starters/tauri-2-desktop-app`), Electron (`Starters/electron-app`), Avalonia (`Starters/avalonia-app`).
> - **Apply for signing before phase 1**; it is the longest wait.
> - Before phase 1, connect the vault's MCP tools with [[AI Tools Setup]].

> [!info] A helping hand, not a script
> This track is one good route, not the only one. Skip, merge, reorder or change phases to fit the project; the session prompts are starting points to edit, not rules. The agent should still use its own judgement, read whatever other notes the work needs (search the vault or [[AI Index]]), and say when a different approach is better.

## Use this note when
- You want a Windows utility, tray tool or productivity app built by an agent in checkable steps. Long worked example: [[From Zero to Shipped Walkthrough]].
- Gaming tool (overlay, FPS counter, display colour)? Read [[Gaming Utility Apps MOC]] and [[Anti-Cheat Compatibility Checklist]] first.

## Who it's for and prerequisites
- **For:** C# developers new to shipping; web developers making a first desktop tool; anyone automating a Windows chore.
- **AI tool:** Claude Code, Cursor or Copilot agent mode with the vault's MCP tools ([[AI Tools Setup]]).
- **Installed:** Windows 11, the .NET 10 SDK, Git, and Visual Studio 2026, Rider or VS Code; Windows Sandbox or a clean VM for install tests.
- **Signing:** read [[Code Signing and SmartScreen]]; options differ for individuals in the US/Canada and elsewhere (UK, EU).
- **Skills:** reading C# helps ([[Modern CSharp Cheat Sheet]]); not sure about the language? [[Language Picker for App Makers]].

## Stack and alternatives

| Part | Assumed | Alternatives |
|---|---|---|
| UI | WPF + WPF-UI ([[Windows Desktop Stack Picks]]) | WinUI 3 ([[Modern Windows Look and Fluent Design]]), Tauri 2 or Electron ([[Cross-Platform Desktop Frameworks Compared]]) |
| Structure | MVVM + DI ([[MVVM and Dependency Injection]]) | Code-behind for a tiny tool |
| Install and update | Velopack ([[Auto-Update Options]]) | MSIX / Microsoft Store, Inno Setup ([[Packaging and Installers]]) |
| Release | GitHub Actions (`Starters/github-actions-windows-release`) | Manual builds |

> [!tip] How to run a phase
> 1. **One phase per agent session**; start fresh each time.
> 2. **Paste the phase prompt first**, approve the plan, then let it build.
> 3. **Require the proof** (`dotnet build`/`dotnet test` output, screenshots, measured numbers).
> 4. **Do the "You do this" steps** yourself: running the app, clean-machine tests, signing, publishing.
> 5. **Tick the gate**; fails get fixed in the same session.
> 6. **Commit after each phase.**

Placeholders: `<vault path>`, `<project name>`, `<one-sentence idea>`, `<audience>`.

---

## Phase 1 — Setup and plan
**Goal:** the starter builds and runs; spec and plan approved.
**Time:** ~1 h of agent work + ~30 min of yours.

> [!todo] You do this
> - Start the code-signing application that fits your country (or plan Microsoft Store distribution).
> - Copy `Starters/wpf-tray-utility` out of the vault and run it once.

```text
Project: <project name>, a Windows desktop tool. Idea: <one-sentence idea>. Audience: <audience>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Use the all-in-one-vault MCP tools (get_reading_path, get_note, search_notes) if connected; otherwise open the files. Read frontmatter and TL;DR first. Project notes go in this repo's CLAUDE.md and docs/. No API keys in the binary.

Read: "AI Reference Guide" (Windows desktop path, Hard rules), "Windows Desktop Stack Picks", "What to Build - Small Dev Takeaways", "One-Page Spec Template", "App Layout Patterns - Dashboards, Settings and Tray Popups".
Start from: Starters/wpf-tray-utility ("Template - WPF Tray Utility"). Create CLAUDE.md from the WPF section of "CLAUDE.md and AGENTS.md Templates per Project Type".

Build: docs/spec.md (one core job, 3–5 v1 features, "not in v1", performance budgets: start time, idle RAM, idle CPU); docs/plan.md for phases 2–7 of "Track - Ship a Windows Desktop Tool with AI"; rename placeholders (MyApp, YourCompany).
Proof before stopping: `dotnet build -c Release` and `dotnet test` output. Wait for approval.
```

**Check gate**
- [ ] Builds and tests pass; targets .NET 10
- [ ] Spec has budgets for start time, idle RAM and idle CPU
- [ ] Signing application started
- [ ] Committed

**If the agent gets stuck:** build errors → [[Errors and Fixes - .NET Build and Runtime]].

---

## Phase 2 — Core feature
**Goal:** the core job works end to end with tested logic and solid error handling.
**Time:** ~3–4 h of agent work + ~45 min of yours.

> [!todo] You do this
> - Use the core feature on your real files or data; try to break it.

```text
Phase 2 of "Track - Ship a Windows Desktop Tool with AI" for <project name>. Read docs/spec.md.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "MVVM and Dependency Injection", "Cookbook - CSharp Everyday Tasks", "Cookbook - WPF and WinUI UI Recipes", "Error Handling Result Types and Resilience", "Logging and Telemetry for Desktop Apps", "Unit Testing in .NET", "Testing MVVM View Models". Use prompts A1–A3 from "Prompt Library - Build, Review and Fix Prompts".

Build: the core job as slices with view models and services; unhandled-exception handlers logging to %LOCALAPPDATA% with a friendly message; unit tests for services and view models.
Constraints: no blocking the UI thread; long work is async with progress and cancel.
Proof before stopping: `dotnet test` output listing new tests; a screenshot of the main view; a forced error showing the log entry and the user message.
```

**Check gate**
- [ ] Core job works on real data
- [ ] UI stays responsive during long work; cancel works
- [ ] Crashes logged to `%LOCALAPPDATA%`; user sees a friendly message
- [ ] Committed

**If the agent gets stuck:** binding or XAML errors → [[Errors and Fixes - WPF and WinUI]]. Win32 needs → [[Cookbook - Win32 and P-Invoke for Desktop Apps]].

---

## Phase 3 — Tray, settings and system integration
**Goal:** a well-behaved Windows citizen: single instance, tray, settings, optional hotkeys and start-up.
**Time:** ~2–3 h of agent work + ~30 min of yours.

> [!todo] You do this
> - Test sleep/resume, a second launch, and turning start-with-Windows on and off.

```text
Phase 3 of "Track - Ship a Windows Desktop Tool with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Tray Startup Single Instance and Hotkeys", "Notifications Settings Logging and System Integration", "Local Data Storage and Encryption", "Window Management for Desktop Apps".

Build: single instance (second launch shows the existing window); tray icon with left-click flyout and right-click menu (open, settings, pause, quit); settings saved atomically to a versioned JSON file with fallback to defaults; optional global hotkey with conflict reporting; start-with-Windows as an opt-in per-user setting; toasts with a do-not-disturb toggle.
Constraints: secrets (if any) via DPAPI or Credential Manager; nothing written next to the exe.
Proof before stopping: tests for settings load/save/migration and corrupt-file fallback; screenshots of tray menu and flyout.
```

**Check gate** (template What great looks like)
- [ ] Single instance works
- [ ] Tray icon crisp at 100–200% and on light and dark taskbars
- [ ] Settings atomic; corrupt file falls back with a log entry
- [ ] Hotkey works after sleep/resume; conflicts reported
- [ ] Start with Windows is opt-in
- [ ] Committed

**If the agent gets stuck:** flyout placement → [[Cookbook - WPF and WinUI UI Recipes]].

---

## Phase 4 — Polish, accessibility, performance
**Goal:** looks native on Windows 11, usable by keyboard and screen reader, within budgets.
**Time:** ~2–3 h of agent work + ~45 min of yours.

> [!todo] You do this
> - Check at 100%, 150% and 200% scaling, in light, dark and a high-contrast theme; use Narrator on the main window.

```text
Phase 4 of "Track - Ship a Windows Desktop Tool with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Premium UI Polish Pass - Checklist per Platform" (universal 12 and Windows desktop list), "Modern Windows Look and Fluent Design", "Sleek Desktop App UI References", "Accessibility for Desktop Apps", "Accessibility Testing for Windows Apps", "Performance and Startup Time for Desktop Apps". Run prompts B3, B4 and B5 from "Prompt Library - Build, Review and Fix Prompts".

Build: fixes from the three passes.
Proof before stopping: Windows polish and accessibility tables as pass/fail; measured cold start, idle RAM and idle CPU against the budgets in docs/spec.md; screenshots at 100% and 200% in light and dark.
```

**Check gate** (Windows polish list)
- [ ] Mica/acrylic with a solid fallback; follows system theme and accent
- [ ] Crisp at 100/125/150/200%; window position restored onto a visible monitor
- [ ] Every action reachable by keyboard; Esc closes dialogs; Narrator reads icon buttons
- [ ] Animations off when Windows animation effects are off
- [ ] Idle CPU ≈ 0%; start-up within budget
- [ ] Committed

**If the agent gets stuck:** blurry UI → [[Window Management for Desktop Apps]]. Slow start → [[Performance and Startup Time for Desktop Apps]].

---

## Phase 5 — Package, update and release pipeline
**Goal:** a tag produces an installer and update feed automatically.
**Time:** ~2–3 h of agent work + ~30 min of yours.

> [!todo] You do this
> - Create the GitHub repo and add the release secrets (signing credentials when you have them) in repository settings yourself.

```text
Phase 5 of "Track - Ship a Windows Desktop Tool with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Packaging and Installers", "Auto-Update Options", "Secure Auto-Update and Supply-Chain Safety", "Template - GitHub Actions Release Pipeline for a Windows App".
Start from: Starters/github-actions-windows-release.

Build: self-contained publish; Velopack packaging (per-user install, Start menu entry, clean uninstall that removes the start-up entry); update check in the app with a user-visible "update available"; the GitHub Actions workflow building, testing, packaging and creating a draft release on a version tag; a signing step that runs when the secrets exist.
Proof before stopping: local `vpk pack` (or equivalent) output; the workflow file; a dry-run explanation of each job.
```

**Check gate**
- [ ] Installer installs per-user and uninstalls cleanly
- [ ] Updating from the previous build works
- [ ] Tag → draft release with installer and update feed
- [ ] Committed

**If the agent gets stuck:** CI or packaging errors → [[Errors and Fixes - Git, CI and Windows Packaging]].

---

## Phase 6 — Sign, clean-machine test, security
**Goal:** signed binaries that install and run on a clean Windows machine without Defender warnings.
**Time:** ~1.5–2 h of agent work + ~1.5 h of yours.

> [!todo] You do this
> - Finish signing setup when approved and add the credentials to GitHub secrets.
> - Install in Windows Sandbox or a clean VM: install, first run, update, uninstall.
> - If Defender flags the build, submit it to Microsoft as a false positive.

```text
Phase 6 of "Track - Ship a Windows Desktop Tool with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Code Signing and SmartScreen", "Antivirus False Positives", "Secure Coding Quick Checks by Stack", "Desktop App Release Checklist", "Definition of Done Checklists per App Type" (section 1, Desktop utility). Run prompt B2 (security review) from "Prompt Library - Build, Review and Fix Prompts".

Build: signing and timestamping of every shipped binary in the pipeline; fixes from the security review; a diagnostics export (logs zipped, no personal data).
Proof before stopping: `signtool verify /pa` output for each binary from a pipeline build; security table; Desktop utility DoD (feature and release) as pass/fail.
```

**Check gate**
- [ ] Every shipped binary signed and timestamped (or Store-distributed)
- [ ] Install, first run, update and uninstall pass on a clean machine
- [ ] Defender does not flag the build
- [ ] Security review has no blockers; logs hold no personal data
- [ ] Committed

**If the agent gets stuck:** SmartScreen warnings → [[Code Signing and SmartScreen]]. AV flags → [[Antivirus False Positives]].

---

## Phase 7 — Download page and release
**Goal:** public release with a download page, update feed live.
**Time:** ~1–1.5 h of agent work + ~1–2 h of yours.

> [!todo] You do this
> - Deploy the download page (copy `Starters/astro-marketing-site`); publish the privacy policy and support contact.
> - If paid: set up the payment provider and licences yourself ([[Where to Sell Desktop Software]]).
> - Publish the GitHub release and install from the public link yourself.

```text
Phase 7 of "Track - Ship a Windows Desktop Tool with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Release Readiness Checklist - Any App" (core and Windows desktop add-on), "Where to Sell Desktop Software", "Marketing a PC Utility"; if paid, "Pricing Models for Desktop Utilities" and "Licensing and Anti-Piracy". Use prompts A2, B1, C2 and C3 from "Prompt Library - Launch, Grow and Sell Prompts".
Start from: Starters/astro-marketing-site for the download page.

Build: download page (download button, screenshots, system requirements, privacy, support, changelog); launch plan; support macros including "why does antivirus flag it"; v1.0.0 changelog; Release Readiness as pass/fail.
Proof before stopping: site build output; the filled checklist; drafts in docs/.
```

**Check gate (final launch checklist)**
- [ ] Release Readiness core list and Windows desktop add-on pass; [[Desktop App Release Checklist]] passes
- [ ] .NET 10 LTS, self-contained; signed; update feed live
- [ ] Start with Windows off by default; single instance
- [ ] Works at 100–200% scaling, light, dark and high contrast
- [ ] Download page with privacy policy, support contact and changelog
- [ ] `v1.0.0` tagged and installed from the public link

**If the agent gets stuck:** pricing → [[Pricing Models for Desktop Utilities]]. Marketing → [[Marketing a PC Utility]].

---

## Doing it without an AI?
Follow the same seven phases, using each prompt as your task list and producing the same proof before each gate. Expect 3–4 weeks part-time.

## Matching kickoff prompt
Phase 1's prompt is the short form. The full one is **"7. Desktop tool (WPF, WinUI 3, Tauri or Electron)"** in [[Prompt Library - Kickoff Prompts per Project Type]].

## Pitfalls

| Mistake | Fix |
|---|---|
| Applying for signing at release | Apply before phase 1. |
| Targeting .NET 8 or 9 | Support ended 2026-11-10; use .NET 10 LTS. |
| Testing only on the dev machine | Clean machine in phase 6. |
| Settings next to the exe | `%LOCALAPPDATA%` / `%APPDATA%`. |
| Gaming tool that injects into games | Stay external ([[Anti-Cheat Compatibility Checklist]]). |

## Unverified / changes fast
- Signing options, eligibility by country and certificate lifetimes change; check [[Code Signing and SmartScreen]].
- Velopack, WPF-UI and Windows App SDK versions are in the template notes.

## Sources
- Vault notes linked above and `Starters/wpf-tray-utility`, `Starters/github-actions-windows-release` (read 2026-12-02).

## Related
- [[Prompts and Tracks MOC]] · [[Prompt Library - Kickoff Prompts per Project Type]]
- [[Desktop App Engineering MOC]] · [[Starters Index]] · [[Desktop Starter Template]]
