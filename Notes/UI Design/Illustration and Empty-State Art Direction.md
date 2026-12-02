---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [ui, illustration, empty-states, ux-writing, motion]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "How to design empty, first-run, no-results, error, offline, permission and success states: which state needs what, illustration sizes and styles, a mini art-direction spec that matches your tokens and icons, copy formulas with examples, library vs custom vs AI art, motion rules, and themable code for CSS/Tailwind, WPF and Roblox."
use-when: ["a list, dashboard or inventory has nothing in it yet", "designing error, offline or 404 screens", "writing empty-state copy and calls to action", "choosing an illustration style or library for an app or site", "animating an empty-state or success illustration"]
stack: [css, tailwind, svg, wpf, winui, xaml, luau, roblox, lottie, rive]
level: intermediate
---

# Illustration and Empty-State Art Direction

Empty and error states are the screens users see first (nothing set up yet) and at their worst moments (something broke). Done well, they tell people what to do next. This note covers what each state needs, how big and what style the art should be, how to write the words, and how to keep illustrations matching the rest of the UI in dark mode. Data-state basics are in the table in [[Component State Matrix]].

> [!summary] TL;DR
> - **Every empty/error state = picture (optional) + headline + one sentence + one primary action.** The action matters most; the picture is support.
> - **Size by context:** inline panel 48–64 px icon, card/panel 96–160 px spot illustration, full page 200–320 px. Art never takes more than ~40 % of the empty area's height.
> - **Art direction in one line:** 2 brand colours + 2 neutrals from your tokens, stroke = your icon stroke scaled up, same corner radius, one light direction, front view; colours as CSS variables so one SVG themes light and dark.
> - **Copy formula:** headline says the state ("No game profiles yet"), body says the value or cause in ≤ 1–2 sentences, button is verb + noun ("Add a game"). Humour only where nothing was lost.
> - **Pick by state:** first-run → friendly art + setup action; no results → no art, "Clear filters"; error → small icon, what happened, Retry, keep data; offline → banner not a screen.
> - **Motion:** entrance 200–300 ms fade + 8 px rise; idle loops subtle, slow (3–6 s), and stopped under reduced motion. Lottie/Rive files under ~100 KB.

## Use this note when
- A screen can be empty, fail, be offline or be locked, and you need to design that state.
- You're choosing illustrations for a website, app onboarding or a Roblox menu.
- Read instead: [[First-Time User Experience]] and [[Onboarding Patterns That Work]] for the whole first-run flow; [[Delight and Polish Details]] for small celebratory touches; [[Icon Systems - Building a Custom Icon Set]] when a simple icon is enough; [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] before shipping someone else's art.

## 1. The states and what each needs

| State | When | Art | Headline pattern | Primary action | Secondary |
|---|---|---|---|---|---|
| **First run / no data yet** | New user, nothing created | Spot or hero illustration (friendly) | "No {things} yet" / "Your {things} will show here" | Create the first thing ("Add a game") | Import, sample data, "How it works" link |
| **User-cleared** (inbox zero, all tasks done) | User finished everything | Small celebratory illustration | "All caught up" | Optional ("View archive") | — |
| **No results** (search/filter) | Query matched nothing | **No illustration** (or 48 px icon) | "No matches for 'xyz'" | "Clear filters" / "Clear search" | Suggestions, spelling hint |
| **Error, recoverable** | Load/save failed | 48–64 px icon, calm | "Couldn't load your stats" | **Retry** | "Details" (error code, copy) |
| **Error, fatal / crash** | App can't continue | Small icon | "Something went wrong and the app needs to restart" | "Restart" | "Copy details", "Report" |
| **Offline** | No network | Banner with icon, not a full screen | "You're offline" | — (auto-retry) | "Retry now" |
| **No permission** | Needs admin, login, access | 48–64 px lock/shield icon | "Needs administrator access" | "Restart as administrator" / "Sign in" | Why it's needed |
| **Not found / 404** | Bad link or deleted item | Spot illustration, light humour OK | "Page not found" | "Go to dashboard" | Search |
| **Locked / Pro feature** | Free user hits a paid feature | Preview of the feature (blurred/sample), not a sad picture | "Per-game profiles are in Pro" | "See Pro" | "Not now" (honest, see [[Paywalls and Upgrade Prompts in Desktop Apps]]) |
| **Loading → empty** | Fetch finished with 0 items | Same as first run or no results | — | — | Never flash "empty" before data arrives: wait for the result |
| **Success / completion** | Setup done, purchase done | Celebration illustration or confetti (short) | "You're all set" | Next step ("Open dashboard") | — |
| **Maintenance / server down** | Backend unavailable | Spot illustration | "Servers are down for maintenance" | Time estimate + status link | Retry |

**Rule:** the more the user has lost (data, money, time), the less decoration and humour. A failed payment gets an icon and clear text, never a cute crying robot.

## 2. Sizes and layout

| Context | Art size | Text | Layout |
|---|---|---|---|
| Inline (table body, small panel, list < 300 px tall) | 32–64 px icon | Headline 14–16 px semibold, body 13–14 px | Centered, 16–24 px padding |
| Card / side panel / tray flyout (300–480 px) | 96–160 px spot illustration | Headline 16–20 px, body 14 px | Centered, 24–32 px padding |
| Full page / main view | 200–320 px hero (max 40 % of view height) | Headline 20–28 px, body 14–16 px, max 48 ch | Centered, or left-aligned art-left on wide screens |
| Mobile full screen | 160–240 px | Headline 20–24 px | Art top third, actions in thumb zone |
| Roblox menu panel (1080p reference) | 120–200 px | 24–32 px headline (game text sizes, [[Game Input and Readability]]) | Centered inside the panel, button 56–64 px tall |

Spacing (from the kit's 4/8 scale): art → headline 16–24 px, headline → body 8 px, body → button 16–24 px, primary → secondary 8–12 px. Text max width 40–48 ch so lines stay short.

**Don't** centre an empty state in a huge empty window with tiny text; size it to the container. **Do** keep the page chrome (nav, header, filters) visible, so the user knows where they are.

## 3. Illustration styles

| Style | Look | Cost to make | Fits | Dark mode |
|---|---|---|---|---|
| **Line / mono** (icon grown up) | Single stroke, 1–2 colours | Low; extends your icon set | Utilities, Windows apps, dev tools | Easy: strokes from `text-muted`, accent from `primary` |
| **Duotone** | Shapes in brand colour + tint | Low–medium | SaaS dashboards, websites | Easy with CSS variables |
| **Flat geometric** | Solid shapes, no outlines | Medium | Marketing sites, onboarding | Needs a palette swap |
| **Isometric** | 30° 3D grid | Medium–high | Tech/infra products, "how it works" | Medium |
| **3D / clay render** | Soft rendered objects (2024–2026 trend) | High (Blender) or library | Consumer apps, landing pages, gaming | PNG/WebP per theme; check edges on dark |
| **Glow / neon line** | Thin bright strokes with glow | Low–medium | Gaming utilities, galaxy/neon looks | Native to dark; needs a light variant with no glow |
| **Pixel / voxel / stud** | Pixel art or blocky 3D | Medium | Roblox games, retro game tools | Usually one version |
| **Mascot / character** | Recurring character | High (needs a sheet of poses) | Games, consumer, kids | Draw both |
| **Photographic** | Real photos | Low (stock) | Rarely for empty states | Hard |

**Suggested defaults:** Windows utilities → line or glow-line style built from the icon set (cheap, matches Fluent). Websites → duotone or 3D clay for heroes, line for in-app states. Roblox → the game's own cartoon style (thick dark outline, bright fills, see [[Roblox UI References]]).

## 4. Mini art-direction spec (write this before making any art)

| Property | Rule (example for the galaxy/neon kit) |
|---|---|
| Palette | `--illus-primary` (kit primary `#3654CF` / `#99B5FE`), `--illus-accent` (cyan `#02707E` / `#3ECCE2` or pink `#B00473` / `#FE8CC5`), `--illus-line` (`#27292C` / `#B4B7BE`), `--illus-fill` (`#F3F4F5` / `#15181E`), `--illus-blob` background shape (`#F0F4FE` / `#13225C`) |
| Colour count | Max 2 brand colours + 2 neutrals + white/black per illustration |
| Stroke | Icon stroke × scale: 1.5 px at 24 → about 3 px at 160 px, 4 px at 240 px; round caps if the icons are round |
| Corner radius | Same proportion as UI cards (8–16 px at 160 px art) |
| Perspective | Front or 3/4, the same for every illustration in the set |
| Light | From top-left; one highlight, one shadow tone, no gradients unless all have them |
| Background | A soft blob or circle behind the subject (`--illus-blob`), not a full rectangle, so it sits on any surface |
| Detail level | Readable at the smallest size used; drop texture below 120 px |
| People | Optional; if used, varied skin tones and body types, no gendered stereotypes; faces simple |
| Text in art | None (it won't translate; see [[Localisation Layout - RTL and Text Expansion]]) |
| Direction | Characters/arrows face into the content or the action button; mirror for RTL |
| File | SVG for line/flat (inline so CSS variables work), WebP/AVIF at 2× for 3D, Lottie/Rive for animated |

**Dark-mode rules:** don't keep a white blob behind art on a dark surface; switch to `surface-2`-ish tints. Lower saturation slightly (vivid fills vibrate on near-black). Lighten outlines (dark outlines vanish). Glow only in dark mode. Check the illustration doesn't out-shout the primary button: the button must still be the highest-contrast element.

## 5. Writing empty-state copy

**Formula:** Headline (state, 2–6 words) → Body (why it's empty or what they get, 1–2 sentences, ≤ ~120 characters) → Primary button (verb + noun) → optional secondary link.

| Rule | Example |
|---|---|
| Name the thing, in the user's words | "No game profiles yet", not "No entities found" |
| Explain the value, not the mechanics | "Add a game and its colours switch automatically when it starts." |
| One clear action | [Add a game] (+ text link "Scan installed games") |
| Positive, not blaming | "Nothing here yet", not "You haven't added anything" |
| Errors: what happened, is my data OK, what now | "Couldn't save your profile. Your changes are still here. [Try again]" |
| No dead ends | Every state has a way forward or back |
| No jargon or codes up front | Codes go in "Details" |
| Humour only for low stakes | 404 and inbox zero yes; payment, data loss, crashes no |
| Match the button text to the result | "Add a game" opens the add-game picker, not a settings page |

**Examples for the example projects**

| Screen | Headline | Body | Action |
|---|---|---|---|
| Habit tracker, no habits | No habits yet | Add one small habit and tick it off each day to start a streak. | **Add a habit** · Browse ideas |
| FPS overlay history, empty | No sessions recorded | Play a game with the overlay on and your FPS history appears here. | **Open overlay settings** |
| Recipe app, empty | Your recipe box is empty | Add a recipe or import one from a web page link. | **Add recipe** · Import |
| Search, no results | No matches for "lasagne" | Check the spelling or clear filters. | **Clear filters** |
| Offline banner | You're offline | Changes are saved on this PC and will sync when you reconnect. | Retry now |
| Stats failed | Couldn't load your stats | The server didn't respond. Your data is safe. | **Try again** · Details |
| Roblox backpack | Your backpack is empty | Hatch eggs to find pets! | **Go to eggs** |
| Roblox quests done | All quests done! | New quests in 04:12:33. | **Claim rewards** (if any) |
| Website dashboard, new account | Let's set up your first project | It takes about 2 minutes. | **Create project** · Use a template |

For tone guidance across the app, see [[UX Patterns for AI Features]] (AI-specific states) and [[Accessibility and UX of Security Apps]] (security-sensitive wording).

## 6. Library vs custom vs AI-generated

| Option | Good for | Watch out |
|---|---|---|
| **Free libraries** (unDraw, Open Peeps, Humaaans, IRA Design, DrawKit free packs, Storyset) | Fast websites, prototypes; many let you set one brand colour | Overused looks (unDraw is everywhere); licence terms differ — some need attribution or forbid redistribution in templates (**check each, unverified for 2026**) |
| **Fluent Emoji (Microsoft, MIT)** | 3D/flat emoji-style objects for empty states and celebrations | Emoji look, not a full illustration system; check the repo licence |
| **Paid packs** (Blush, Icons8 Ouch!, Craftwork, UI8) | Consistent sets with many scenes | Licence per seat/project; read the redistribution clause |
| **Custom by you** (from your icon set) | Line/glow styles that match the app perfectly | Time; keep it simple (5–8 illustrations cover most apps) |
| **Commissioned** | Mascots, brand heroes | Get a written licence including modification and commercial use |
| **AI-generated** | Concepts, mood boards, one-off heroes | Inconsistent between images, hard to theme (raster), licence/ownership questions, may resemble existing art; redraw or vectorise and keep a record of prompts ([[AI Tools for Devs & Artists]]) |

**Minimum set for a typical app (5–8 pieces):** first-run, no results (icon only), generic error, offline (icon), success/all set, 404, locked/Pro preview, maybe a celebration. Make them together so they match.

## 7. Motion

| Use | Spec |
|---|---|
| Entrance | Fade 0 → 1 + translateY 8 px → 0, 200–300 ms, ease-out (kit `--ease-enter`); stagger art → text → button by 40–60 ms |
| Idle loop (optional) | One subtle movement (float 4–6 px, blink, star twinkle), 3–6 s per cycle; stop after 2–3 loops or keep extremely subtle |
| Success | One-shot celebration 600–1200 ms (checkmark draw, confetti burst ≤ 1.5 s), then still |
| Error | No bouncing; at most a single 150 ms fade-in |
| Reduced motion | Show the final frame, no loops (`prefers-reduced-motion`, Windows "Animation effects" off, Roblox setting if you offer one) |
| Format | Lottie (JSON, After Effects/LottieFiles), Rive (`.riv`, interactive state machines, smaller), CSS/SVG for simple ones |
| Budget | Lottie JSON < ~100 KB, Rive < ~50 KB for an empty state; don't load a 2 MB animation for a list placeholder |

Details on durations and easing: [[Motion and Micro-interactions]]. Celebration effects in games: [[Game Feel and Juice]].

## 8. Code

### Themable inline SVG empty state (HTML/CSS)

Not run — check before use.
```html
<section class="empty" aria-labelledby="empty-title">
  <svg class="empty-art" viewBox="0 0 160 160" aria-hidden="true">
    <circle cx="80" cy="84" r="64" fill="var(--illus-blob)"/>
    <rect x="40" y="52" width="80" height="56" rx="10" fill="var(--illus-fill)"
          stroke="var(--illus-line)" stroke-width="3"/>
    <path d="M58 92l14-16 12 10 18-22" fill="none" stroke="var(--illus-primary)"
          stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="120" cy="44" r="6" fill="var(--illus-accent)"/>
  </svg>
  <h2 id="empty-title">No sessions recorded</h2>
  <p>Play a game with the overlay on and your FPS history appears here.</p>
  <div class="empty-actions">
    <button class="btn-primary">Open overlay settings</button>
    <a href="/help/overlay">How the overlay works</a>
  </div>
</section>

<style>
  :root { --illus-primary:#3654CF; --illus-accent:#02707E; --illus-line:#27292C;
          --illus-fill:#F3F4F5; --illus-blob:#F0F4FE; }
  :root[data-theme="dark"] { --illus-primary:#99B5FE; --illus-accent:#3ECCE2; --illus-line:#B4B7BE;
          --illus-fill:#15181E; --illus-blob:#13225C; }
  /* also mirror the dark block inside @media (prefers-color-scheme: dark) as in tokens.css */
  .empty { display:grid; justify-items:center; text-align:center; gap:8px;
           padding:32px 24px; max-inline-size:44ch; margin-inline:auto; }
  .empty-art { inline-size:clamp(96px, 20vw, 160px); block-size:auto; margin-block-end:16px; }
  .empty h2 { font-size:20px; line-height:28px; font-weight:600; margin:0; color:var(--color-text); }
  .empty p { font-size:14px; line-height:20px; color:var(--color-text-muted); margin:0 0 16px; }
  .empty-actions { display:flex; flex-wrap:wrap; gap:12px; justify-content:center; align-items:center; }
  @media (prefers-reduced-motion: no-preference) {
    .empty > * { animation:empty-in 250ms var(--ease-enter) both; }
    .empty > :nth-child(2) { animation-delay:50ms; } .empty > :nth-child(3) { animation-delay:100ms; }
    .empty > :nth-child(4) { animation-delay:150ms; }
  }
  @keyframes empty-in { from { opacity:0; transform:translateY(8px); } }
  [data-theme="dark"] .empty-art path { filter:drop-shadow(0 0 4px rgb(153 181 254 / .6)); } /* neon touch, dark only */
</style>
```

### Tailwind v4 version (no-results, no art)

Not run — check before use.
```html
<div role="status" class="mx-auto grid max-w-[44ch] justify-items-center gap-2 px-6 py-10 text-center">
  <svg class="size-12 text-muted" aria-hidden="true"><use href="/icons.svg#search-48-regular"/></svg>
  <h2 class="text-base font-semibold text-fg">No matches for “lasagne”</h2>
  <p class="text-sm text-muted">Check the spelling or clear filters.</p>
  <button class="mt-3 h-9 rounded-md border border-border-strong px-4 text-sm text-fg hover:bg-surface-2">Clear filters</button>
</div>
```

### WPF reusable EmptyState control

Not run — check before use.
```xml
<!-- Controls/EmptyState.xaml (UserControl) — properties exposed as DependencyProperties in code-behind:
     Title, Message, ActionText, ActionCommand, ArtData (Geometry) -->
<UserControl x:Class="MyUtility.Controls.EmptyState"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             x:Name="Root">
  <StackPanel HorizontalAlignment="Center" VerticalAlignment="Center" MaxWidth="360" Margin="24">
    <Grid Width="120" Height="120" Margin="0,0,0,20" HorizontalAlignment="Center">
      <Ellipse Fill="{DynamicResource PrimarySubtleBrush}"/>
      <Path Data="{Binding ArtData, ElementName=Root}" Stretch="Uniform" Margin="28"
            Stroke="{DynamicResource PrimaryBrush}" StrokeThickness="3"
            StrokeStartLineCap="Round" StrokeEndLineCap="Round" StrokeLineJoin="Round"/>
    </Grid>
    <TextBlock Text="{Binding Title, ElementName=Root}" FontSize="20" FontWeight="SemiBold"
               TextAlignment="Center" TextWrapping="Wrap" Foreground="{DynamicResource TextBrush}"/>
    <TextBlock Text="{Binding Message, ElementName=Root}" FontSize="14" Margin="0,8,0,20"
               TextAlignment="Center" TextWrapping="Wrap" Foreground="{DynamicResource TextMutedBrush}"/>
    <Button Content="{Binding ActionText, ElementName=Root}" Command="{Binding ActionCommand, ElementName=Root}"
            HorizontalAlignment="Center" MinWidth="140" Height="36" Style="{DynamicResource AccentButtonStyle}"/>
  </StackPanel>
</UserControl>
```
Use: `<c:EmptyState Title="No game profiles yet" Message="Add a game and its profile switches automatically when it launches." ActionText="Add a game" ActionCommand="{Binding AddGameCommand}" ArtData="{StaticResource Icon.Gamepad}" Visibility="{Binding HasNoProfiles, Converter={StaticResource BoolToVis}}"/>`. `PrimarySubtleBrush` and `AccentButtonStyle` are your own resources (add the subtle brush to the kit dictionary). In WinUI 3 the same layout works as a `UserControl`; use `{ThemeResource}` brushes and `AccentButtonStyle` (built in).

### Roblox empty panel with entrance tween

Not run — check before use.
```lua
--!strict
-- Shared/EmptyState.lua — builds a centred empty state inside any Frame
local TweenService = game:GetService("TweenService")
local Theme = require(script.Parent.Theme)

local EmptyState = {}

function EmptyState.mount(parent: GuiObject, opts: { image: string, title: string, body: string, action: string, onAction: () -> () })
	local holder = Instance.new("Frame")
	holder.Name = "EmptyState"
	holder.AnchorPoint = Vector2.new(0.5, 0.5)
	holder.Position = UDim2.fromScale(0.5, 0.55)
	holder.Size = UDim2.fromScale(0.8, 0.7)
	holder.BackgroundTransparency = 1
	holder.Parent = parent

	local list = Instance.new("UIListLayout")
	list.HorizontalAlignment = Enum.HorizontalAlignment.Center
	list.VerticalAlignment = Enum.VerticalAlignment.Center
	list.Padding = UDim.new(0, Theme.Space.S3)
	list.SortOrder = Enum.SortOrder.LayoutOrder
	list.Parent = holder

	local art = Instance.new("ImageLabel")
	art.Image = opts.image
	art.Size = UDim2.fromOffset(160, 160)
	art.BackgroundTransparency = 1
	art.LayoutOrder = 1
	art.Parent = holder

	local function label(text: string, size: number, color: Color3, order: number)
		local t = Instance.new("TextLabel")
		t.Text = text
		t.TextSize = size
		t.TextColor3 = color
		t.Font = Enum.Font.GothamBold
		t.TextWrapped = true
		t.BackgroundTransparency = 1
		t.Size = UDim2.new(1, 0, 0, 0)
		t.AutomaticSize = Enum.AutomaticSize.Y
		t.LayoutOrder = order
		t.Parent = holder
	end
	label(opts.title, Theme.Text.Title, Theme.Color.Text, 2)
	label(opts.body, Theme.Text.Body, Theme.Color.TextMuted, 3)

	local button = Instance.new("TextButton")
	button.Text = opts.action
	button.TextSize = Theme.Text.Body
	button.Font = Enum.Font.GothamBold
	button.TextColor3 = Theme.Color.OnPrimary
	button.BackgroundColor3 = Theme.Color.Primary
	button.Size = UDim2.fromOffset(220, 56)
	button.LayoutOrder = 4
	Instance.new("UICorner", button).CornerRadius = Theme.Radius.Md
	button.Activated:Connect(opts.onAction)
	button.Parent = holder

	-- entrance: slide up 8 px and fade the art in (TextLabels could use a CanvasGroup for a full fade)
	art.ImageTransparency = 1
	holder.Position = UDim2.new(0.5, 0, 0.55, 8)
	TweenService:Create(holder, Theme.Motion.Base, { Position = UDim2.fromScale(0.5, 0.55) }):Play()
	TweenService:Create(art, Theme.Motion.Base, { ImageTransparency = 0 }):Play()
	return holder
end

return EmptyState
```
Wrap the holder in a `CanvasGroup` if you want the whole group (text included) to fade with `GroupTransparency`; CanvasGroups cost extra texture memory, so use them only on menus that are open.

## Worked example

**Invoicing app — six non-happy states in the invoices window (WPF, dark, line style grown from the icon set; calm, no neon, no humour where money is at stake).**

Context: invoice list pane 360 px wide × ~600 px tall, detail pane fills the rest. Surfaces `#0A0D13` (list), `#0F1217` (detail). Illustration palette for this app (subset of the spec in section 4): line `#B4B7BE`, primary `#99B5FE`, fill `#15181E`, blob `#13225C`.

| State | Where | Art | Headline / body (exact copy) | Actions |
|---|---|---|---|---|
| No invoices (first run) | List pane, centred | 120 px spot: paper sheet resting on an open tray, 2.5 px stroke `#B4B7BE`, sheet in `#99B5FE`, blob `#13225C` | "No invoices yet" / "Create your first invoice, or import clients and invoices from a spreadsheet." | Primary "New invoice" (accent), secondary "Import…" (opens importer list: CSV, Excel, another invoicing tool's export) |
| No search results | List pane, top-aligned (not centred), no art | 32 px search icon `#9498A0` | "No invoices match 'acme ltd'" / "Check the spelling or search all years." | "Clear search"; "Search all years" if a year filter is on |
| Signed out (session timeout) | Replaces both panes | 64 px padlock icon, no illustration | "Signed out" / "Signed out after 30 minutes of inactivity." | Password field + "Sign in"; "Use Windows Hello" if enrolled; nothing else (no tips, no upsell) |
| Sync offline | Banner above the list, 40 px | 16 px cloud-off icon `#EEA74B` | "Offline · Changes are saved on this PC and will sync when you're back online." | "Retry now" text button; banner never covers items |
| Sync conflict (error, recoverable) | InfoBar in detail pane | 16 px warning icon | "This invoice was changed on another device." | "Keep both" (safe default), "Use this version", "Use the other version" |
| Payment failed (bad news) | Invoice health card | 48 px card-alert icon `#FF958E` | "1 payment was declined" / "Ask the client to update their card, then retry the charge." | "Fix now" → opens the invoice; no celebratory art |

Sizes follow section 2: list pane is the "card / side panel" row (96–160 px art, headline 16–20 px, body 14 px), centred with 24 px padding; text max width 40 ch (≈ 280 px at 14 px). Spacing: art → headline 16, headline → body 8, body → button 24, primary → secondary 8.

Motion: empty-state art fades in 250 ms with 8 px rise after the list finishes loading (never flash empty before data arrives); no idle loop in a money app; reduced motion = fade only.

Not run — check before use.
```xml
<!-- Reuses the WPF EmptyState control from section 8; values for the no-invoices state -->
<controls:EmptyState ArtData="{StaticResource EmptyInvoicesArt120}"
                     Title="No invoices yet"
                     Message="Create your first invoice, or import clients and invoices from a spreadsheet."
                     ActionText="New invoice" ActionCommand="{Binding NewInvoiceCommand}"
                     MaxWidth="320" Margin="24"/>
<!-- The section 8 control has one action; add SecondaryText/SecondaryCommand DependencyProperties
     to it for the "Import…" link, or place a HyperlinkButton below the control. -->
```

Locked-feature variant for a gaming-utility tray tool (contrast with the calm invoicing app): "Per-game profiles are in Pro" over a **blurred live preview** of the profiles page (real UI, 8 px blur, 60 % `#0A0D13` scrim), cyan "See Pro" button, honest "Not now" — the preview sells better than a sad illustration ([[Paywalls and Upgrade Prompts in Desktop Apps]]).

## What great looks like (empty-state acceptance)

- [ ] **Inventory of states done:** every list, table, panel, page and modal has its first-run, no-results, error, offline and (if relevant) locked/no-permission state listed in a table and built.
- [ ] **The primary action is the strongest element** in each state (highest contrast, the only filled button); art never out-shouts it.
- [ ] **No flash of empty:** skeleton until the first response; empty appears only when the result is truly zero.
- [ ] **One art spec** used by every illustration (palette, stroke, radius, perspective, light), themed for light and dark.
- [ ] **Copy passes the formula** (headline names the state, body ≤ 120 characters, button verb + noun) and the stakes rule (no humour where something was lost).
- [ ] **Accessible:** art `aria-hidden`/decorative, headline is a real heading, status changes announced (`role="status"` for no results).
- [ ] **Sleek check:** for SaaS/dev tools, prefer ghost previews or a single 48 px icon over cartoon illustrations ([[Sleek SaaS and Web App UI References]] shows Linear/Vercel/Plane doing this).

## Pattern: ghost preview instead of an illustration (sleek SaaS)

Many premium apps show a faded **preview of what the screen will look like** (2–3 fake rows at 40–50 % opacity, clearly not real) with the action on top. It teaches the layout and looks native.

Not run — check before use (Tailwind v4, kit tokens).
```html
<section class="relative overflow-hidden rounded-card border border-line bg-panel" aria-labelledby="no-projects">
  <!-- ghost rows: decorative, hidden from assistive tech -->
  <div class="pointer-events-none select-none space-y-2 p-4 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden="true">
    <div class="flex items-center gap-3"><div class="size-6 rounded bg-black/10 dark:bg-white/10"></div><div class="h-3 w-40 rounded bg-black/10 dark:bg-white/10"></div><div class="ms-auto h-3 w-16 rounded bg-black/10 dark:bg-white/10"></div></div>
    <div class="flex items-center gap-3"><div class="size-6 rounded bg-black/10 dark:bg-white/10"></div><div class="h-3 w-56 rounded bg-black/10 dark:bg-white/10"></div><div class="ms-auto h-3 w-12 rounded bg-black/10 dark:bg-white/10"></div></div>
    <div class="flex items-center gap-3"><div class="size-6 rounded bg-black/10 dark:bg-white/10"></div><div class="h-3 w-32 rounded bg-black/10 dark:bg-white/10"></div><div class="ms-auto h-3 w-20 rounded bg-black/10 dark:bg-white/10"></div></div>
  </div>
  <div class="absolute inset-0 grid place-content-center justify-items-center gap-2 p-6 text-center">
    <h2 id="no-projects" class="text-base font-semibold text-fg">No projects yet</h2>
    <p class="max-w-[40ch] text-sm text-muted">Projects group your issues and track progress toward a release.</p>
    <div class="mt-2 flex gap-2">
      <button class="h-8 rounded-md bg-primary px-3 text-sm font-medium text-on-primary">Create project</button>
      <button class="h-8 rounded-md px-3 text-sm text-fg hover:bg-surface-2">Use a template</button>
    </div>
  </div>
</section>
```
Never let ghost rows look like real data (no realistic names/numbers); keep them abstract bars.

## Native and engine empty states

SwiftUI (iOS 17+). Not run — check before use.
```swift
ContentUnavailableView {
    Label("No habits yet", systemImage: "checklist")
} description: {
    Text("Add one small habit and tick it off each day to start a streak.")
} actions: {
    Button("Add a habit") { showAdd = true }.buttonStyle(.borderedProminent)
}
// Search: ContentUnavailableView.search(text: query) gives the system "No results for …" state.
```

Compose. Not run — check before use.
```kotlin
@Composable
fun EmptyState(title: String, body: String, action: String, onAction: () -> Unit, icon: ImageVector) {
    Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally,
           verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Icon(icon, contentDescription = null, Modifier.size(64.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.semantics { heading() })
        Text(body, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
             textAlign = TextAlign.Center, modifier = Modifier.widthIn(max = 320.dp))
        Spacer(Modifier.height(8.dp))
        Button(onClick = onAction, modifier = Modifier.heightIn(min = 48.dp)) { Text(action) }
    }
}
```

Godot/Unity games: build one `EmptyState` scene/prefab (TextureRect 160 px + 2 Labels + Button) and instance it into inventories, quest logs and friend lists; set initial controller focus on its button so a gamepad player is never stranded on an empty grid.

## Discord bot empty and error replies

| Command result | Reply |
|---|---|
| `/leaderboard` in a new server | Embed "No one's on the board yet" + "Chat in the server to earn XP. The top 10 appear here." (no image) |
| `/warnings @user` with none | Ephemeral "@user has no warnings." (one line; no embed needed) |
| Search command with no matches | Ephemeral "No tags match 'rulez'. Try `/tags list`." with the command as a clickable mention where supported |
| Missing bot permission | Ephemeral "I can't post in #welcome. Give me **Send Messages** there, or pick another channel with `/setup`." |
| External API down | Ephemeral "The game stats service isn't responding. Nothing was changed. Try again in a minute." |

Rules: errors ephemeral, plain sentences, the fix in the message, no stack traces; empty public results stay short so they don't clutter channels. See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

## Making a consistent illustration set with AI or 3D (pipeline)

1. Write the art spec from section 4 as a **prompt template** (palette hexes, stroke, perspective, light, background blob, "no text").
2. Generate concepts only; pick one direction and **redraw as SVG** (line/duotone) or **rebuild in Blender** (3D clay) so every piece shares geometry, materials and lighting.
3. For 3D: one scene file with fixed camera (3/4, 35–50 mm), fixed key light top-left, one material library; render at 2× (e.g. 640 px for 320 px display) to WebP/AVIF with transparent background, light and dark variants if edges halo.
4. Record source, prompt, tool terms and licence per asset ([[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]).
5. Check at the smallest size and on both themes before adding to the app.

## Second worked example: Discord bot dashboard + in-Discord states for a levels module

| Surface | State | Design |
|---|---|---|
| Dashboard → Levels, module off | Locked-by-setting | Ghost preview of the leaderboard (3 abstract rows) + "Levels are off" / "Members earn XP for chatting and unlock roles." + **Turn on levels** |
| Dashboard → Level roles, none set | First run | 48 px icon + "No level roles yet" / "Give members a role when they reach a level." + **Add level role** · "Use a template (5, 10, 20)" |
| Dashboard → Leaderboard search | No results | Top-aligned, no art: "No members match 'zz'" + Clear search |
| Dashboard → Data failed | Recoverable error | Inline in the card: "Couldn't load the leaderboard. Your settings are safe." + Retry |
| Dashboard → No permission | No permission | "Only members with Manage Server can change levels." + "Ask a server admin" link |
| In Discord, `/rank` for a new member | Empty | Rank card with "Level 0 · 0 XP" and a hint "Send messages to start earning XP" rendered as text below the image (not only in the image) |

Visual: ghost rows in `rgb(255 255 255/.06)` bars on the dark dashboard, primary button the only filled element, no mascot (bot brand mascot only on the marketing site 404). References: [[Discord Bot Dashboard and Website UI References]], [[Discord Bot Features That Make a Great Bot]].

## Common AI mistakes with empty states

| AI tends to… | Fix |
|---|---|
| Write "No data" / "Nothing to show" | Name the thing + value + action |
| Add an unDraw-style illustration to every state | Art for first-run/404 only; icons or nothing for no-results/errors |
| Centre a tiny message in a huge window | Size to the container; top-align no-results |
| Use a cute error mascot on payment failures | Calm icon, clear text, Retry |
| Put text inside generated images | Real UI text |
| Show empty state before data loads | Skeleton first |
| Offer three equal buttons | One primary, one secondary link at most |
| Forget dark-mode versions of raster art | Themed SVG or two exports |

## Pitfalls

| Mistake | Fix |
|---|---|
| Big illustration, no action | One primary button that creates the missing thing |
| Same "empty" screen for first run and no results | First run explains and invites; no results offers "Clear filters" |
| Empty state flashes before data loads | Show skeleton until the request finishes |
| Cute art on errors with data loss | Calm icon, clear text, Retry, keep data |
| White blob behind art in dark mode | Theme the blob with a CSS variable / theme brush |
| Raster illustrations that can't theme | Inline SVG with variables, or export light and dark versions |
| Text baked into the image | Real text in the UI |
| Library art that clashes with the icon set | Recolour to tokens, match stroke, or draw a line-style set yourself |
| Endless looping animation | 2–3 loops or a still final frame; off under reduced motion |
| Pro "locked" state guilt-trips ("You're missing out!") | Neutral preview + honest "Not now" ([[Dark Patterns and Ethical Monetization]]) |
| Offline as a full-screen blocker | Banner + cached content + queued actions |

## Checklist
- [ ] Every list, panel and page has designed empty, no-results, error and (if online) offline states.
- [ ] Each state has a headline, one sentence and a clear next action.
- [ ] Art sized to its container; ≤ 40 % of the area; the primary button stays the strongest element.
- [ ] Illustrations follow one spec (palette, stroke, radius, perspective) and theme in light and dark.
- [ ] No text in images; directional art mirrors for RTL.
- [ ] Copy checked: no blame, no jargon, humour only where safe.
- [ ] Motion ≤ 300 ms entrance, loops limited, reduced motion respected.
- [ ] Licences recorded for every library or commissioned illustration.

## FAQ

**Does every empty state need an illustration?**
No. First-run and 404 states benefit from one; no-results, errors and offline banners are better with a small icon or nothing, so the action stands out.

**Where should a no-results message sit?**
At the top of the list area, near the search box, not centred in a big void — the user's eyes are on the search field.

**Can I use humour in error states?**
Only where nothing was lost (404, empty inbox). Never on failed payments, sync conflicts, lockouts or data-loss risks.

**Should I use AI-generated illustrations?**
They can work for marketing heroes if you art-direct them to one spec and check the tool's commercial terms. For in-app states, line art grown from your icon set is cheaper and more consistent. See [[Image Generation for App Assets and User Features]].

**How do I make one SVG work in light and dark?**
Inline the SVG and colour it with CSS variables (`--illus-line`, `--illus-primary`, …) that switch with the theme; in WPF, bind `Fill`/`Stroke` to `DynamicResource` brushes.

**What should a locked Pro feature show?**
A real preview of the feature (blurred or sample data) and an honest choice, not a sad mascot or a guilt message.

**How big can an animated empty state be?**
Keep Lottie/Rive files under about 100 KB, entrance under 300 ms, any loop slow (3–6 s) and off under reduced motion.
**Ghost preview or illustration?**
Ghost previews for work tools (they teach layout and look native); illustrations for consumer apps, onboarding and marketing 404s.

**What should a game inventory show when empty?**
The empty grid frame (so players learn the layout) with a centred message and one action that leads to where items come from ("Go to eggs"), focused for gamepad.

## Unverified / changes fast
- The importer list in the worked example (CSV, Excel and other tools' exports) is a plan, not a tested feature list.
- Licence terms of unDraw, Storyset, Humaaans, Open Peeps, DrawKit, Blush and Icons8 change; re-read each licence page before shipping in a paid product.
- Fluent Emoji licence (MIT at last check) and asset coverage.
- Lottie/Rive size budgets are rules of thumb, not platform limits.
- Roblox `CanvasGroup` memory cost guidance and font enum names (`Enum.Font.GothamBold` is legacy; newer code uses `FontFace` with `Font.new`).
- SwiftUI `ContentUnavailableView` requires iOS 17 / macOS 14+; check deployment targets.

## Real-world references
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — empty states, toasts and progress/skeleton specs.
- [[Screen Blueprints - Common App and Web Screens]] — error/offline/maintenance and onboarding blueprints.
- [[Web and SaaS UI References]] — illustration styles on current SaaS sites.
- [[Desktop and Tray App UI References]] — 1Password and Bitwarden empty and locked states.
- [[Photo and Illustration Libraries]] — sources and licences.
- Fluent 2 — https://fluent2.microsoft.design/
- Material 3 — https://m3.material.io/
- GOV.UK Design System, Error message — https://design-system.service.gov.uk/components/error-message/
- [[Sleek SaaS and Web App UI References]] — empty states and onboarding in Linear, Vercel, Plane, Resend (ghost previews, icon-only states).
- [[Sleek Mobile App UI References]] — mobile empty and first-run states.
- [[Discord Bot Dashboard and Website UI References]] — bot dashboards' empty module and leaderboard states.
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — "empty states: benefit sentence + one action, in the frame where data will appear".

## Sources
- NN/g – Designing Empty States in Complex Applications: https://www.nngroup.com/articles/empty-state-interface-design/
- Material Design – Empty states (M2 guidance): https://m2.material.io/design/communication/empty-states.html
- Microsoft – Fluent illustration principles article (checked via search 2026-11): https://microsoft.design/articles/embracing-vibrant-universality-in-fluent-illustrations/
- GOV.UK Design System – Error message writing (tone for error states; checked 2026-11): https://design-system.service.gov.uk/components/error-message/
- Fluent Emoji repository: https://github.com/microsoft/fluentui-emoji
- LottieFiles docs: https://lottiefiles.com · Rive docs: https://rive.app/docs
- Roblox Creator Docs – CanvasGroup, UIListLayout: https://create.roblox.com/docs/reference/engine/classes/CanvasGroup
- Apple Developer – ContentUnavailableView: https://developer.apple.com/documentation/swiftui/contentunavailableview

## Related
- [[Component State Matrix]] — data states table
- [[First-Time User Experience]] · [[Onboarding Patterns That Work]] · [[Delight and Polish Details]]
- [[Icon Systems - Building a Custom Icon Set]] — line-style art grows from the icon set
- [[Motion and Micro-interactions]] · [[Game Feel and Juice]]
- [[Forms and Validation UX]] — error wording
- [[Dark Mode, Glass and Neon Styles Done Right]] · [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]
- [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Sleek SaaS and Web App UI References]] · [[Discord Bot Dashboard and Website UI References]]
- [[Onboarding and First-Run Experience Design]] — empty states as onboarding, checklists, tips and permission priming
