---
created: 2026-11-28
updated: 2026-12-01
tags: [software, gamedev, consoles, porting, nintendo, xbox, playstation]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "What it takes to get a PC indie game onto Nintendo Switch/Switch 2, Xbox and PlayStation in late 2026, for developers anywhere: public developer programmes and approval, dev kits, engine support (Unity, Unreal, Godot via porting partners), certification themes at a public level, platform conventions (confirm buttons, terminology, glyphs), ratings, porting houses and deal types, rough costs and timelines, a port-readiness score, code to prepare from day one, an Apple-platforms port as a cert rehearsal, and common AI mistakes. Public information only; heavily marked unverified."
use-when: ["deciding whether and when to port a PC game to consoles", "applying to ID@Xbox, the Nintendo Developer Portal or PlayStation Partners", "choosing between self-porting, a porting house and a publisher", "budgeting a console port", "structuring a Godot or Unity codebase so a later console port is cheap"]
stack: [godot, unity, unreal, csharp, gdscript, consoles]
level: advanced
verified: 2026-11-28
---

# Console Porting Deep Dive

Consoles can double a successful indie game's lifetime revenue, but they cost time, money and approval. This note collects what is **publicly** known: programme entry, dev kits, engine paths, certification themes, partners and costs. Everything specific (exact requirement lists, SDK APIs, kit prices, contract terms) sits behind each platform's NDA, so this note stays general and flags guesses. The short overview is in [[Publishing Indie Games]] (section 4).

> [!warning] Public information only
> No NDA material is included or should be added. Console requirement documents (Sony TRC, Microsoft XR, Nintendo guidelines/Lotcheck) are confidential once you sign up; summarise them in your own private notes, not in this vault. Numbers below are from secondary sources and memory: treat every cost, timeline and policy as **unverified** until you read the platform's current pages.

> [!summary] TL;DR
> - **Order of operations**: ship on PC → prove demand (reviews, sales, wishlists) → apply to platforms (or pitch a publisher/porting partner) → port → certify → release. Porting before PC success is usually a mistake for a solo dev.
> - **Programmes**: Xbox **ID@Xbox** (concept approval, then GDK and dev kits), Nintendo **Developer Portal** (open registration, kit and Switch 2 access by approval, quality-filtered), **PlayStation Partners** (application with a project plan). All need a registered business identity in practice; a sole trader (UK) or sole proprietor (US) can usually apply, but a company (UK limited company, US LLC, or an EU equivalent such as a GmbH or SARL) tends to look more credible ([[UK Tax and Business Basics for Selling Software]], [[Legal and Ops for Indie Software]]).
> - **Engines**: Unity and Unreal have console support for approved developers (download platform modules via the platform portals). **Godot has no official console export**: use a porting house (W4 Games, Lone Wolf Technology, Pineapple Works, RAWRLAB and others) or license a console port of the engine.
> - **Cost guide (secondary, unverified)**: outsourced port roughly $10k–$50k+ per platform depending on complexity, or a revenue share; 3–6 months per platform for Unity/Unreal projects; dev kits are a few hundred to a few thousand dollars and some programmes have loaned or given kits.
> - **Prepare now**: controller-first UI, resolution-independent layout, abstracted platform services (saves, achievements, user, storefront), small atomic saves, no mouse-only features, no unsupported native plugins, memory budgets with Switch in mind.

## Use this note when
- Your PC game is selling and someone asks "Switch when?".
- A publisher or porting house offers a deal and you need to judge it.
- You're starting a new game and want it to be port-friendly.
- Read instead: [[Publishing Indie Games]] (Steam and the short console overview), [[Game Engine Picker]] (engine platform reach), [[Monetisation for Premium PC Games]] (pricing and bundles, which interact with console pricing parity).

## 1. Should you port at all?

| Signal | Port? |
|---|---|
| Under ~1,000 Steam reviews equivalent sales, niche genre | Usually not yet; a porting house may still offer a rev-share deal |
| Strong reviews, controller-friendly, cosy/action/roguelite/platformer | Good Switch candidate |
| Game Pass interest from Microsoft | Xbox first; deal can fund the port |
| Mouse-heavy strategy, text-heavy UI | Expensive UI rework; consider later |
| Online multiplayer | Much more cert work (platform accounts, cross-play policy, voice chat rules, parental controls) |
| Uses Godot C# or GDExtension plugins | Check porting partner support first |

Revenue split: console storefronts are widely reported to take 30% (**unverified** per platform and any tiering). Console prices are often set at or slightly below the PC price; some stores have pricing and discount rules under NDA.

## 2. The programmes (public entry steps)

| | Xbox (ID@Xbox) | Nintendo | PlayStation |
|---|---|---|---|
| Where | Xbox Partner Center / ID@Xbox site | developer.nintendo.com (Nintendo Developer Portal) | partners.playstation.net (PlayStation Partners) |
| Entry | Register, submit a **game concept** for approval; then sign agreements and get GDK access | Register (age of majority); portal is open; **development access** (SDKs, kits, Switch 2) requires approval and Nintendo vets quality | Apply with company details and a project; after approval sign agreements and get tools/docs |
| Fees to apply | None for ID@Xbox per Microsoft's public FAQ (a small Partner Center registration fee may apply, **unverified**) | None publicly stated for registration (**unverified**) | None publicly stated (**unverified**) |
| Dev kits | Provided/loaned after concept approval historically (**unverified** current policy) | Purchased; prices not public, estimates "a few hundred dollars" per unit (secondary source) | Sony has publicised complimentary dev hardware for new partners (dated, **unverified** current) |
| Notes | Game Pass deals negotiated separately; Xbox PC store also via GDK | Switch 2 kit access reported as limited in 2025–2026, prioritised for games that need it | Requires business info; PS4 vs PS5 decisions affect cost |

Showcases: Nintendo Indie World (for example March and October 2026 editions), ID@Xbox showcases, and PlayStation State of Play indie segments are invite-based marketing slots; your platform contact (once you have one) is the route in.

## 3. Engine paths

| Engine | Console route | Gotchas |
|---|---|---|
| **Unity 6** | After platform approval, request Unity's console build support through the platform/Unity portal; install platform modules | Licence tier requirements for console builds (**unverified** whether Personal is allowed); platform SDK versions must match Unity versions; IL2CPP only; test GC hitches |
| **Unreal 5** | Platform-specific source extensions from Epic after you're an approved developer; usually a **source build** | Big binary sizes; shader compile and memory tuning on Switch; 5% royalty still applies above $1M ([[Unreal Engine 5 Overview]]) |
| **Godot 4** | No official console export (console SDKs can't ship in MIT code). Options: **W4 Games** console ports (commercial, from Godot core contributors), porting houses with their own Godot console tech (Lone Wolf Technology, Pineapple Works, RAWRLAB Games) | Godot version must match what the porting tech supports; GDExtension/C# support varies by partner and platform (C#/.NET on consoles especially, **unverified**) |
| **GameMaker** | Console exports with the Enterprise tier (**unverified** current tiers) | |
| **MonoGame/FNA** | Platform-specific private repos/ports for approved devs | You do more yourself |
| **Custom engine** | You write the platform layer | Very expensive for a solo dev |

## 4. Certification themes (public level)

Every platform has a requirement list you must pass before release: Sony calls theirs TRC, Microsoft's are the Xbox Requirements (XR), Nintendo runs Lotcheck against its guidelines. The details are confidential, but the **themes** are widely discussed publicly and are good practice on PC anyway:

| Theme | What it means for your code |
|---|---|
| Suspend/resume and focus | Game survives being suspended for hours, network lost meanwhile, and resumes cleanly; pause on focus loss |
| User and sign-in changes | Handle the active user signing out or switching; saves per user |
| Controller disconnect | Pause and show a reconnect prompt; reassign controllers |
| Save data | Use the platform save API, handle storage full, never corrupt on power loss, respect size budgets |
| Platform terminology and glyphs | Correct button names/icons per platform; official product names |
| Achievements/trophies | Unlock correctly, no unattainable ones (rules differ per platform) |
| Network | Graceful errors, timeouts, no hangs; platform account requirements for online play |
| Loading and responsiveness | Show activity during long loads; no frozen screens; boot time limits |
| Text and accessibility | Minimum readable text sizes, subtitle options; Microsoft publishes public **Xbox Accessibility Guidelines** worth reading even for PC |
| Age rating and content | Rating obtained and displayed; parental controls respected |
| Stability | No crashes or soft-locks in a full playthrough; memory within limits |
| Store assets and metadata | Icons, screenshots, descriptions, localisation per region |

Failing cert means fixing and resubmitting: time lost, and on some platforms potentially fees (**unverified**). Porting houses earn much of their fee by knowing these lists and passing first time.

## 5. Ratings

- **IARC**: a free questionnaire that issues ratings for participating digital storefronts (all major console stores participate per secondary sources); covers PEGI (UK/Europe), ESRB (North America), USK, ClassInd and others for digital-only releases.
- **Physical releases** need direct ratings from bodies like ESRB and PEGI, which charge fees (**unverified** amounts).
- Japan (CERO) and Korea (GRAC) have their own rules for physical/direct ratings.
- Loot boxes and in-game purchases affect rating descriptors ([[Monetisation Policy, Safety and Age Rules]]).

## 6. Who does the work: deal types

| Model | How it works | Good when | Watch out |
|---|---|---|---|
| **Self-port** | You get approved, buy kits, port, cert, publish | You use Unity/Unreal and have months to spare | Steep learning curve; one person doing cert on 3 platforms |
| **Porting house, work-for-hire** | Fixed fee per platform (secondary estimate $10k–$50k+); you publish | You have cash and a platform account | Quality varies; ask for shipped titles and cert pass rates |
| **Porting house, rev share** | They port (and sometimes publish) for a share, e.g. recoup costs then split (**unverified** typical %) | No cash; proven game | Term length, territories, who owns the console SKU, audit rights |
| **Publisher** | Publisher funds port, marketing, maybe physical; takes a larger share | You want marketing and physical editions | Recoupment terms; check they won't take PC rights you didn't intend to give |
| **Platform deal** (Game Pass, PS Plus) | Platform pays a fee for subscription inclusion | Strong hook, platform interest | Exclusivity windows, impact on sales |

Porting and console-publishing companies often mentioned in public (check current portfolios, all **unverified** for current services): W4 Games, Lone Wolf Technology, Pineapple Works, RAWRLAB Games (Godot-focused); Ratalaika Games (many small ports); Blitworks, QLOC, Virtuos, Sickhead Games, Engine Software, Iron Galaxy, Panic Button (larger); UK-based Lab42 and d3t. For physical editions, Limited Run Games and Super Rare Games (UK) publish limited runs.

Contract checklist (get a lawyer for anything significant; [[Legal and Ops for Indie Software]]):
- Which platforms and territories; who owns the release on each store account.
- Fee/revenue share, recoupment, payment schedule, reporting and audit.
- Who fixes bugs after release and for how long; patch costs.
- Who owns the ported code (and can you reuse it for your next game?).
- Term and termination; what happens to the SKU if the partner closes.
- Marketing commitments; showcase submissions.
- Price and discount control.

## 7. Costs and timeline (rough, unverified)

| Item | Rough range |
|---|---|
| Port labour (outsourced, per platform) | $10k–$50k+ (single secondary guide) or rev share |
| Port labour (self, Unity/Unreal) | 3–6 months per platform (secondary guide) |
| Dev kits | Hundreds to a few thousand USD each; sometimes loaned/free |
| Ratings | IARC free for digital; physical ratings cost extra |
| Localisation | Often required for key regions (FIGS + JP for Switch is common); per-word translation costs |
| QA | External QA pass before cert; budget a few thousand USD for a small game (**unverified**) |
| Business overhead | Accountant, company, insurance, platform tax forms (W-8BEN-E for US-based platforms) |

Timeline sketch for a small 2D game with a porting house: contract and approvals 1–3 months → port 2–4 months → cert 2–6 weeks (+ resubmits) → release scheduling (store slots, showcase windows).

## 8. Prepare your PC game so the port is cheap

Architecture that pays off on PC too (Steam Deck, controllers, multiple storefronts):

1. **Controller-first UI** with focus navigation everywhere; never mouse-only actions ([[Game UI Implementation in Engines]]).
2. **Resolution-independent layout** with safe-area margins; readable at 720p handheld.
3. **Platform services behind an interface**: user, saves, achievements, presence, store/DLC, overlays.
4. **Saves**: small, versioned, atomic, written through one service; never into the install folder ([[Save Systems and Settings Menus]]).
5. **Input glyph abstraction**: map actions to icons per controller family ([[Game Input and Readability]]).
6. **Pause on focus loss and controller disconnect** already on PC.
7. **Memory budgets**: original Switch has 4 GB RAM shared; Switch 2 has 12 GB (public specs, total RAM, not what games get). Compress textures, stream audio, avoid giant atlases ([[Performance and Profiling in Engines]]).
8. **No unsupported dependencies**: native DLLs, Windows-only APIs, web views, runtime code generation (IL2CPP AOT on consoles), unusual middleware.
9. **Localisation-ready text**: string tables, no text in images ([[Dialogue and Narrative Tools]]).
10. **A build pipeline** that can add a target without manual steps ([[Git and GitHub Workflow for a Solo Dev]]).

### Platform service interface (C#, Unity or Godot .NET)

Not run — check before use.

```csharp
using System;
using System.Threading.Tasks;

public interface IPlatformServices
{
    string PlatformName { get; }
    string CurrentUserId { get; }                       // per-user saves on consoles
    event Action UserChanged;                           // sign-out / switch user
    event Action<bool> FocusChanged;                    // suspend / resume / overlay
    Task<byte[]?> LoadAsync(string slot);
    Task<bool> SaveAsync(string slot, byte[] data);     // platform save API underneath
    void UnlockAchievement(string id);
    bool OwnsDlc(string dlcId);
    void OpenStorePage(string productId);
    ButtonFamily Buttons { get; }                       // glyph set for prompts
}

public enum ButtonFamily { Keyboard, Xbox, PlayStation, Nintendo, SteamDeck }

// PC-only implementation used during development; Steam/console versions replace it
public sealed class LocalPlatform : IPlatformServices
{
    readonly string _dir = System.IO.Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MyGame");
    public string PlatformName => "Local";
    public string CurrentUserId => "local";
    public event Action? UserChanged;
    public event Action<bool>? FocusChanged;
    public ButtonFamily Buttons { get; set; } = ButtonFamily.Keyboard;

    public async Task<byte[]?> LoadAsync(string slot)
    {
        var path = System.IO.Path.Combine(_dir, slot + ".sav");
        return System.IO.File.Exists(path) ? await System.IO.File.ReadAllBytesAsync(path) : null;
    }

    public async Task<bool> SaveAsync(string slot, byte[] data)
    {
        System.IO.Directory.CreateDirectory(_dir);
        var path = System.IO.Path.Combine(_dir, slot + ".sav");
        var tmp = path + ".tmp";
        await System.IO.File.WriteAllBytesAsync(tmp, data);
        // File.Replace swaps atomically on NTFS; File.Move(..., overwrite) is not in .NET Standard 2.1 (Unity)
        if (System.IO.File.Exists(path)) System.IO.File.Replace(tmp, path, null);
        else System.IO.File.Move(tmp, path);
        return true;
    }

    public void UnlockAchievement(string id) => Console.WriteLine($"[ach] {id}");
    public bool OwnsDlc(string dlcId) => true;
    public void OpenStorePage(string productId) { }
    public void RaiseFocus(bool focused) => FocusChanged?.Invoke(focused);
}
```

Game code only talks to `IPlatformServices` (register one instance at boot via a service locator or DI; [[Game Programming Patterns]]). A Steam version wraps Steamworks.NET; a console version is written by you or your porting partner against the NDA SDK.

### Godot equivalent: a Platform autoload with focus and controller handling

Not run — check before use.

```gdscript
# res://scripts/autoload/platform.gd -> "Platform"
extends Node
signal focus_changed(focused: bool)
signal controller_lost(device: int)

var backend: Object = null        # SteamBackend, LocalBackend, or a partner-provided console backend

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	Input.joy_connection_changed.connect(_on_joy_changed)

func _notification(what: int) -> void:
	match what:
		NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED:
			focus_changed.emit(false)
		NOTIFICATION_APPLICATION_FOCUS_IN, NOTIFICATION_APPLICATION_RESUMED:
			focus_changed.emit(true)

func _on_joy_changed(device: int, connected: bool) -> void:
	if not connected:
		controller_lost.emit(device)      # UI shows "Reconnect controller" and pauses

func unlock(id: String) -> void:
	if backend and backend.has_method("unlock"):
		backend.unlock(id)

func save_bytes(slot: String, data: PackedByteArray) -> bool:
	if backend and backend.has_method("save_bytes"):
		return backend.save_bytes(slot, data)
	var path := "user://%s.sav" % slot
	var tmp := path + ".tmp"
	var f := FileAccess.open(tmp, FileAccess.WRITE)
	if f == null: return false
	f.store_buffer(data)
	f.close()
	return DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp), ProjectSettings.globalize_path(path)) == OK
```

In gameplay: `Platform.focus_changed.connect(func(f): if not f and Game.state == Game.State.PLAYING: Game.toggle_pause())`.

## Decision guide

| If | Then |
|---|---|
| Godot game, proven on Steam | Contact Godot-focused porting partners; compare fixed fee vs rev share |
| Unity/Unreal game, you have time | Apply to the platform yourself; port one platform first (often Switch for indie audiences, or Xbox if Game Pass is in play) |
| No cash, strong game | Rev-share porting/publishing deal; negotiate term and rights carefully |
| Online multiplayer | Delay consoles until single-platform online is stable; budget extra cert time |
| You'd like a physical edition | Talk to limited-run publishers after a successful digital launch |
| Starting a new game | Build the platform abstraction and controller-first UI now |

## Worked example

**Goal:** a **console-readiness pass** on a small finished PC game like Orb Rush ([[Build a Small Game Start to Finish in Godot]]) before talking to any porting partner. It uses only public, PC-side good practice from sections 4 and 8: no NDA material, no platform SDK calls. The output is a findings table, three code fixes that also improve the Steam Deck build, and a one-page pitch summary.

### 1. Audit against the public certification themes

| Theme (section 4) | Orb Rush as built in the walkthrough | Fix | Effort |
|---|---|---|---|
| Suspend/resume and focus | Keeps running when the window loses focus | Pause on focus loss (fix A) | 30 min |
| Controller disconnect | Nothing happens; the run continues | Pause + "Reconnect controller" prompt (fix A) | 1 h |
| Save data | One `ConfigFile` written on every settings change, plus JSON progress | Route all writes through one service; save at run end only; atomic writes ([[Save Systems and Settings Menus]]) | 2 h |
| Platform glyphs | Text says "Press R / A" | Device-aware prompts ([[Game UI Implementation in Engines]] worked example) | 2 h |
| Text readability | HUD labels at 20 px on a 1280×720 base | Audit tool (fix B), raise minimum to 28 px at 720p base | 1 h |
| Loading and responsiveness | Instant loads; fine | — | — |
| Quit button | Hidden on web only | Consoles have no "quit to desktop": hide it on non-desktop platforms via a feature tag | 10 min |
| Platform services | Direct GodotSteam calls in `achievements.gd` | Wrap behind a `Platform` service (fix C) | 2 h |
| Stability | No soak test yet | 1-hour bot run ([[Game Testing and QA]]) | 1 h |
| Memory | Tiny 2D game, under 300 MB | Record the number for the pitch | 10 min |

Port-friendliness verdict for this game: high. It is controller-friendly, 2D, short-session and small in memory, which is the profile porting houses describe as easiest; the only real risks are the Godot version their console tech supports and any GDExtension (GodotSteam must be excluded from console builds).

### 2. Fix A: pause on focus loss and controller disconnect

Not run — check before use.

```gdscript
# additions to scripts/autoload/platform.gd -> "Platform"
extends Node
signal controller_lost(device: int)
var _active_pad := -1

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	Input.joy_connection_changed.connect(_on_joy)

func _input(e: InputEvent) -> void:
	if e is InputEventJoypadButton or e is InputEventJoypadMotion:
		_active_pad = e.device                  # the pad the player is actually using

func _on_joy(device: int, connected: bool) -> void:
	if not connected and device == _active_pad:
		controller_lost.emit(device)
		if Game.state == Game.State.PLAYING:
			Game.toggle_pause()
			Screens.push(preload("res://scenes/ui/reconnect_screen.tscn"))

func _notification(what: int) -> void:
	match what:
		NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED:
			if Game.state == Game.State.PLAYING:
				Game.toggle_pause()
				Screens.push(preload("res://scenes/ui/pause_screen.tscn"))
		NOTIFICATION_WM_CLOSE_REQUEST:
			Progress.save()                     # one controlled save path
```

The reconnect screen shows the platform's controller glyph and resumes only when any pad presses the confirm action; that pad becomes `_active_pad`. `NOTIFICATION_APPLICATION_PAUSED` is what mobile and some handheld OSes send on suspend in Godot; a console port's partner maps the platform's suspend event to the same pause path.

### 3. Fix B: a text-size audit tool

Not run — check before use.

```gdscript
# tools/check_text_sizes.gd  (run: godot --headless --script res://tools/check_text_sizes.gd)
extends SceneTree
const MIN_PX := 28                              # at the 1280×720 base resolution
const SCENES := ["res://scenes/hud.tscn", "res://scenes/menu.tscn", "res://scenes/ui/options_screen.tscn",
	"res://scenes/ui/pause_screen.tscn", "res://scenes/ui/reconnect_screen.tscn"]

func _init() -> void:
	var bad := 0
	for path in SCENES:
		var root: Node = load(path).instantiate()
		for n in _all(root):
			if n is Label or n is Button or n is RichTextLabel:
				var size := (n as Control).get_theme_font_size("font_size") if not n is RichTextLabel else (n as Control).get_theme_font_size("normal_font_size")
				if size < MIN_PX:
					printerr("%s: %s font %d px < %d" % [path, root.get_path_to(n), size, MIN_PX]); bad += 1
		root.free()
	print("text size check: %d problems" % bad)
	quit(1 if bad > 0 else 0)

func _all(n: Node) -> Array:
	var out := [n]
	for c in n.get_children(): out.append_array(_all(c))
	return out
```

Theme lookups on an instance that isn't in the tree may fall back to the default theme size (16 px) unless the project theme is set globally (**unverified** behaviour for 4.7); if every label reports 16, add the root to the tree first (`root.add_child(scene)`) before checking.

### 4. Fix C: platform services behind one interface

Route achievements, presence and the "open store page" button through `Platform` (the GDScript twin of `IPlatformServices` in section 8). The Steam build sets `Platform.backend = SteamBackend.new()`; the itch.io/web build uses a `NullBackend` whose methods do nothing; a console port gets its own backend written by whoever holds the SDK. Gameplay code never mentions Steam again, which also makes the GodotSteam exclusion trivial.

### 5. The one-page pitch summary (what porting partners ask for)

Not run — check before use (template, not code).

```text
Title / genre:        Orb Rush — top-down arcade score attack, 1–3 minute runs, daily seed
Engine:               Godot 4.7.x, typed GDScript only, no C#, GDExtension only for Steam (excludable)
PC performance:       60 FPS on Steam Deck at 1280×800, < 300 MB RAM, build < 100 MB
Input:                Full controller support, device glyphs, no mouse-only actions
Saves:                One JSON progress file + settings, atomic writes, versioned
Localisation:         EN + DE string tables (CSV), no text in images
Steam results:        [reviews / % positive / units / wishlists] — fill in honestly
Target platforms:     Switch first (short sessions, handheld), then Xbox
Ask:                  fixed-fee quote AND rev-share quote; who publishes; timeline
```

**Check it works:** on PC, unplug the active controller mid-run: the game pauses and shows the reconnect prompt; alt-tab: it pauses; run the text-size tool: `0 problems`; build the itch.io version with the Steam backend removed: everything still works with achievements silently disabled.


## What great looks like (port-readiness checklist)

A PC build is "port-ready" when a porting partner's first audit finds nothing structural:

- [ ] **Controller-only playthrough** from boot to credits, including every menu, text entry (on-screen keyboard path) and settings screen.
- [ ] **No mouse-only or keyboard-only features**; hover-only tooltips have a focus equivalent.
- [ ] **Platform services behind one interface** (saves, achievements, user identity, presence, store/DLC, overlays) with a PC/Steam implementation and a null implementation (section 8).
- [ ] **Suspend, focus loss and controller disconnect** pause the game and recover (worked example fix A).
- [ ] **Saves**: small, atomic, versioned, per user, never written every frame, survive power loss.
- [ ] **Text**: minimum sizes met at 720p handheld, all strings localisable, no hard-coded "Press E" ([[Game UI Implementation in Engines]]).
- [ ] **Memory and performance** measured against a Switch-class budget (lowest target), not the dev PC ([[Performance and Profiling in Engines]]).
- [ ] **No unsupported native plugins**: every third-party DLL/GDExtension has a console path or can be switched off.
- [ ] **Content audit ready**: rating questionnaire answers drafted (violence, language, online interactions, purchases).
- [ ] **Pitch pack ready**: PC sales/reviews summary, trailer, build, tech sheet (worked example step 5).

## Platform conventions you can prepare for publicly

| Convention | Nintendo | PlayStation | Xbox | Implementation tip |
|---|---|---|---|---|
| Confirm / back | A (right face button) confirms, B (bottom) backs | Cross confirms, Circle backs (PS5 uses this in all regions) | A (bottom) confirms, B (right) backs | Map *semantic* actions (`ui_accept`/`ui_cancel`) to physical buttons per platform; never hard-code "bottom button = confirm" |
| Button glyphs | Letter buttons A/B/X/Y in Nintendo layout | Shape symbols | Coloured letters | Glyph sets per platform; on PC, follow the last-used device |
| Achievements | Not a platform-wide system on Switch (as publicly known) | Trophies with grades and a Platinum | Achievements with Gamerscore | Keep achievements data-driven so the list can be re-graded per platform |
| Terminology | Platform's own names for saves, accounts and the console | Same | Same | Keep platform terms in string tables per platform |
| Online | Paid online membership for most online play (public consumer info) | Same | Same (with exceptions for free-to-play, publicly stated) | Treat online as optional and gate it behind a platform service check |

Details beyond this level (exact wording, glyph rules, trophy counts) are in each platform's NDA docs; record them privately once you have access.

## Port-readiness score (use before pitching)

Score each 0–2 (0 = not started, 1 = partial, 2 = done). 16+ out of 20 means a partner can quote confidently.

| Item | 0–2 |
|---|---|
| Controller-only from boot to credits | |
| Platform service interface with null implementation | |
| Suspend/resume and focus handling | |
| Controller disconnect handling | |
| Atomic, versioned, per-user saves | |
| UI readable at 720p handheld | |
| All strings in tables, no hard-coded input text | |
| Memory under 2–3 GB peak on PC build (proxy for handheld) | |
| No unsupported native plugins | |
| PC sales and review evidence | |

## Second worked example: an Apple platforms port as a certification rehearsal

**Goal:** before (or instead of) consoles, ship the game on iPad/iPhone and Mac with controller support through the App Store. App Store review is not console certification, but it exercises the same muscles: a platform reviewer, platform-specific UI rules, suspend/resume, a store listing per region, and controller handling. Engines: Unity 6 (best-trodden path), Godot 4.7 (iOS export works with Xcode; C# on iOS is supported but check the current status), Unreal (iOS supported). Mobile store process: [[Shipping to the App Stores]].

| Console-like requirement | Apple equivalent | What to do |
|---|---|---|
| Suspend/resume | App backgrounding, phone calls | Pause on `NOTIFICATION_APPLICATION_PAUSED` / `OnApplicationPause(true)`; save state; never auto-resume |
| Controller support | Game Controller framework (MFi, Xbox and PlayStation pads) | Full controller navigation; also full touch controls (players without pads) |
| Platform glyphs | Controller-specific glyphs | Detect the connected pad family and swap glyph sets |
| Save data rules | iCloud (optional) and app sandbox | Saves in the app's data folder; optional iCloud sync with conflict UI |
| Store metadata per region | App Store Connect localisations, age rating questionnaire | Localised screenshots and descriptions; answer the rating questions carefully |
| Achievements | Game Center (optional) | Data-driven achievement list mapped per platform |
| Review | App Review guidelines | No placeholder content, working purchases, privacy details (App Privacy labels), account deletion if you have accounts |

**Edge cases:** iPads support split view/resizing in some modes (test aspect ratio changes at runtime); a game controller can connect or disconnect mid-session (same handling as console fix A); Mac builds need notarisation and Apple-silicon native builds for good performance; price tiers differ from Steam's ([[Monetisation for Premium PC Games]]). **Check it works:** play the whole game on an iPad with an Xbox controller, then without it (touch only); background the app during a boss and return; submit through TestFlight to 5 external testers before App Review.

## Common AI mistakes with console ports

| Mistake | Fix |
|---|---|
| Claims Godot exports to consoles from the editor | It needs a porting partner or a licensed third-party console port |
| Quotes NDA "requirements" with invented specifics | Stay at the public theme level; real lists come after signing |
| Hard-codes Xbox layout (A bottom = confirm) everywhere | Semantic actions mapped per platform; Nintendo confirm is on the right |
| Suggests porting before PC success for a first game | Ship on PC, prove demand, then port or pitch |
| Ignores memory: "it runs on my PC" | Budget for the weakest target from the start |
| Uses a native plugin with no console version | Audit dependencies; abstract or replace early |
| Treats achievements as identical across platforms | Data-driven list, re-graded per platform |
| Forgets ratings and regional metadata in the timeline | IARC/board ratings and per-region store assets add weeks |

## Pitfalls
- Porting before the PC version proves itself.
- Signing a deal that gives away PC rights, IP or sequel options.
- Assuming Godot exports to consoles out of the box.
- Text and UI too small for handheld; mouse-only menus.
- Saves written anywhere, anytime; consoles need a single, controlled save path.
- Ignoring memory until the Switch build crashes.
- Copying NDA requirements into public notes, repos or AI prompts: breach of contract.
- Forgetting localisation, ratings and store assets in the schedule.

## Checklist
- [ ] PC version stable, controller-complete, Steam Deck Verified or close.
- [ ] Platform service interface in place; no direct Steam calls in gameplay code.
- [ ] Save system atomic, versioned, per-user capable.
- [ ] UI readable at 720p; safe areas respected.
- [ ] Memory and performance profiled on low-end hardware.
- [ ] Business details ready (company, bank, tax forms, contact address).
- [ ] Pitch deck: trailer, sales/review numbers, platform fit, target date.
- [ ] Partner/publisher contract reviewed by someone qualified.

## FAQ

**When is a PC indie game ready to pitch for consoles?** When it is stable, controller-complete and has proof of demand (good reviews, solid sales or wishlists). Porting before that usually loses money (section 1).

**Can I export a Godot game to Switch myself?** Not from open source Godot; console SDKs are under NDA. Use a Godot-focused porting company or licensed console tech (section 3).

**How much does a console port cost?** Secondary sources suggest roughly $10k–$50k+ per platform outsourced, or a revenue share; all figures are **unverified** and vary with complexity (section 7).

**Do I need a company to apply to console programmes?** In practice platforms expect a business identity; a limited company looks more credible than an individual (section 2).

**What do certification checks look like?** Publicly known themes: suspend/resume, user changes, controller disconnect, save data handling, glyphs and terminology, network errors, stability and text size. Exact lists are confidential (section 4).

**Which platform first?** Often Switch for short-session indie games, or Xbox when a Game Pass deal funds the port (decision guide).

**Can I put platform requirements in my notes or AI prompts?** Not NDA material: summarise only public information and keep confidential documents out of public repos, shared notes and third-party tools (pitfalls).

**What should I build now to make a later port cheap?** Controller-first UI, safe-area layout, one save service, platform services behind an interface, localisation-ready text and memory budgets (section 8).

**Which button confirms on each console?** Publicly: Nintendo uses A on the right face button, Xbox uses A on the bottom, and PS5 uses Cross (bottom) in all regions. Map your UI to semantic confirm/back actions so each platform can swap them.

**Is an App Store release a useful step before consoles?** Yes, as a rehearsal: it forces suspend/resume, controller handling, platform review and regional store metadata (second worked example), though App Review is lighter than console certification.

**Can I be a solo developer from anywhere and apply?** Generally yes, subject to each programme's eligibility checks; a registered business identity (company or sole trader/sole proprietor, depending on country) and a working PC build make applications stronger.

## Unverified / changes fast
- Every cost figure (porting fees, dev kit prices, QA, ratings).
- Whether dev kits are loaned or free on each platform today; Switch 2 kit availability.
- Unity licence tier needed for console builds; Godot C#/GDExtension support on each console via partners.
- Platform revenue shares and any small-developer tiers on console stores.
- ID@Xbox Partner Center fee; resubmission fees on any platform.
- Porting company names, services and locations (from public reputation, not confirmed this session).

- Platform conventions beyond the public level (glyph rules, achievement rules on Switch 2), and whether online-membership exceptions apply to your game.
- Godot C# on iOS status in 4.7.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — public console, Steam and store policy pages in one list.
- [[Architecture Case Studies - Games and Roblox]] — Godot nodes vs servers (relevant to how console ports of Godot work) and cross-platform architecture examples.
- [[Reference Repos - Godot, Unity and Indie Games]] — open games that shipped on consoles, such as Celeste's open player code (the game shipped on all major consoles).
- [[Talks, Courses and Channels Worth Your Time]] — GDC postmortems and business talks listed there.
- ID@Xbox — https://www.xbox.com/en-US/developers/id
- Nintendo Developer Portal — https://developer.nintendo.com/
- PlayStation Partners — https://partners.playstation.net/
- Xbox Accessibility Guidelines (public) — https://learn.microsoft.com/en-us/gaming/accessibility/guidelines

- Xbox Accessibility Guidelines (public) — https://learn.microsoft.com/gaming/accessibility/guidelines
- [[Shipping to the App Stores]] — the Apple and Google store process used in the second worked example.

## Sources
- https://www.nintendolife.com/news/2025/06/nintendo-prioritising-switch-2-dev-kits-for-indies-needing-extra-oomph-say-devs (Switch 2 kit prioritisation; checked 2026-11 via search)
- https://www.notebookcheck.net/Indie-game-studio-says-Switch-2-dev-kits-are-more-accessible-but-Nintendo-fears-shovelware-slop.1244947.0.html (kit accessibility and quality filtering; checked 2026-11 via search)
- https://gamedo-live.pages.dev/news/how-to-port-indie-game-consoles-2026 (secondary guide: kit cost estimate, $10k–$50k+ porting, 3–6 months; checked 2026-11 via search, low confidence)
- https://gamestudio.n-ix.com/porting-games-to-switch-2-what-you-need-to-know/ (porting overview; checked 2026-11 via search)
- https://sonyinteractive.com/en/news/blog/complimentary-development-hardware/ (Sony complimentary dev hardware announcement, cited in [[Publishing Indie Games]]; date of policy **unverified**)
- https://www.xbox.com/en-US/developers/id (ID@Xbox programme; from memory, **unverified** page content)
- https://developer.nintendo.com/ and https://partners.playstation.net/ (programme portals; from memory)
- https://learn.microsoft.com/en-us/gaming/accessibility/guidelines (Xbox Accessibility Guidelines, public; from memory, **unverified** URL)
- https://www.w4games.com/ (W4 Games console offering for Godot; from memory, **unverified** current terms)

- Public consumer documentation from Nintendo, Sony and Microsoft about controller layouts and online memberships (general knowledge; not re-fetched 2026-12-01).

## Related
- [[Publishing Indie Games]] · [[Game Engine Picker]] · [[Monetisation for Premium PC Games]]
- [[Save Systems and Settings Menus]] · [[Game UI Implementation in Engines]] · [[Game Input and Readability]]
- [[Performance and Profiling in Engines]] · [[Game Programming Patterns]] · [[Legal and Ops for Indie Software]]
- [[Monetisation Policy, Safety and Age Rules]] · [[UK Tax and Business Basics for Selling Software]] · [[Game Engines & Gamedev MOC]]
