---
created: 2026-12-01
updated: 2026-12-01
tags: [ui, navigation, information-architecture, ia, sitemap, menus, ux-research]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "How to decide what goes where: building a sitemap and navigation model for an app, website, desktop tool or game (inventory, grouping, card sorting, tree testing, labels), choosing the navigation pattern (sidebar, tabs, top nav, rail, hub-and-spoke, command palette), depth and breadth numbers, settings IA, URLs and deep links, breadcrumbs, and copy-paste nav code for React/Tailwind, WinUI, SwiftUI, Compose and Roblox."
use-when: ["planning the screens and menus of a new app, site, tool or game", "a product has outgrown its navigation and needs regrouping", "naming menu items and settings sections", "choosing between sidebar, tabs, top bar, rail or hub-and-spoke", "running a card sort or tree test before building", "designing URL structure, breadcrumbs and deep links"]
stack: [html, react, tailwind, nextjs, winui, swiftui, compose, luau, roblox]
level: intermediate
verified: 2026-12-01
---

# Navigation and Information Architecture

Information architecture (IA) is deciding **what exists, what it is called, how it is grouped and how people move between it**. Navigation is the visible part. When IA is wrong, no amount of visual polish helps: users can't find the export button, settings are spread over three screens, and the game's shop is two menus deep. This note covers the process (inventory → grouping → labels → testing) and the patterns (sidebar, tabs, hub-and-spoke…) with numbers and code.

Screen-level layout (shells, sizes) is in [[App Layout Patterns - Dashboards, Settings and Tray Popups]]; mobile navigation components are in [[Mobile Layout and Navigation]]; game menu structure is in [[Game Menus Inventory Shop and Onboarding]]; search, which is the other half of "finding things", is in [[Search UX - Search Boxes, Results and Filters]].

> [!summary] TL;DR
> - **Start with an inventory, not a menu:** list every object, task and setting, mark how often each is used and by whom, then group by **user tasks**, not by your code modules or org chart.
> - **Flat and wide beats deep:** aim for 5–9 top-level destinations and ≤ 3 levels to any frequent task; put frequent tasks at level 1 and rare ones behind settings or search.
> - **Pick the pattern by number of top-level destinations and platform:** 2–5 → tabs / bottom bar; 5–12 → sidebar (desktop/web) or rail (tablet); 12+ → grouped sidebar + search/command palette; linear tasks → wizard; games → hub-and-spoke.
> - **Labels are nouns users already say** ("Invoices", not "Billing artefacts"), one word or two, no internal jargon, consistent between menu, page title and URL.
> - **Test before building:** open card sort (15–30 participants) to discover groups, tree test (≥ 50 participants for stable numbers) to validate them; success rate ≥ 80 % and directness ≥ 70 % per key task are good targets.
> - **Every place has an address:** stable URLs / routes / deep links, page title = nav label, breadcrumbs when depth > 2, and the current location always highlighted.

## Use this note when
- You are planning a new product's screens, menus or game hub.
- Users say "I can't find…", support tickets ask where features are, or analytics show search used for things that should be navigable.
- You are about to add a feature and don't know where it should live.
- Read instead: [[App Layout Patterns - Dashboards, Settings and Tray Popups]] (pixel layout of shells); [[Mobile Layout and Navigation]] (tab bar/drawer specifics, safe areas); [[UI Component Behaviour Specs - Navigation, Overlays and Data]] (tabs/menus/breadcrumb behaviour and ARIA); [[Screen Blueprints - Common App and Web Screens]] (whole screens).

## 1. The IA process in six steps

| Step | Output | Time (small product) |
|---|---|---|
| 1. **Inventory** | Spreadsheet of every object (Project, Invoice, Pet), task (Export, Invite, Rebirth) and setting | 2–4 h |
| 2. **Usage and audience** | Each row tagged: frequency (daily / weekly / rare), audience (all / admin / power user), and entry points | 1–2 h, analytics if you have them |
| 3. **Grouping** | Draft groups (open card sort with users, or a closed sort if you have a draft) | 1–3 days with remote tools |
| 4. **Labels** | One label per group, checked against users' words (support tickets, reviews, search logs) | 2–4 h |
| 5. **Structure + pattern** | Sitemap (tree) and navigation model (which levels are in which UI element) | half a day |
| 6. **Validation** | Tree test of 5–10 key tasks; first-click test on wireframes | 2–5 days remote |

### Inventory template

| Item | Type | Frequency | Audience | Today's location | Proposed group | Notes |
|---|---|---|---|---|---|---|
| Create invoice | Task | Daily | All | Invoices → New | Invoices | Also in command palette and "+" menu |
| Payment methods | Setting | Rare | Admin | Settings → Billing | Settings → Billing | |
| Export CSV | Task | Weekly | All | Each list's ⋯ menu | Contextual (list toolbar) | |
| Rebirth | Task | Session | All | HUD button | Hub (HUD left rail) | Game |
| Codes | Task | Rare | All | Settings → Codes | Shop or HUD | Players look in Shop first (test) |

**Rule:** if a task is daily, it gets a level-1 entry or a persistent button. If it's rare, it can live in settings or a ⋯ menu as long as search finds it.

## 2. Organising schemes

| Scheme | Group by | Good for | Example |
|---|---|---|---|
| **Task-based** | What users do | Tools, productivity apps | "Record · Edit · Share" |
| **Object-based** | Things users manage | SaaS, admin, CRMs | "Projects · Clients · Invoices · Reports" |
| **Audience-based** | Who the user is | Marketing sites, docs | "For developers · For teams" |
| **Topic** | Subject | Content, docs, wikis | "Getting started · Guides · API" |
| **Time** | When | Feeds, logs, history | "Today · This week · Earlier" |
| **Alphabetical** | Name | Long known-item lists | Glossary, countries |
| **Location / mode** | Where in the world | Games, maps | "Lobby · Arena · Shop" |

Most products mix two: **object-based top level** + **task-based actions inside each object** (Invoices → New, Send, Export). Avoid mixing schemes at the same level (e.g. "Projects · Export · For agencies").

## 3. Depth, breadth and the numbers

| Guideline | Number | Notes |
|---|---|---|
| Top-level destinations | **5–9** visible | More is fine in a grouped sidebar with headings; scan time grows with count (Hick's law, [[Laws of UX]]) |
| Bottom tab bar (mobile) | **3–5** | Apple HIG and Material both cap at 5 |
| Navigation rail (tablet) | **3–7** | Material 3 |
| Depth to a frequent task | **≤ 3** clicks/taps | Fewer is better if each step is obvious; "3-click rule" is not a law, clarity matters more than count |
| Items per menu/dropdown | **≤ 10–12** before grouping with headings | Long menus need search |
| Breadcrumbs | When depth **> 2** | Not needed for flat apps |
| Settings sections | **5–10** with search | Windows 11 Settings has ~11 categories plus search |
| Game main menu | **4–7** buttons | Play first, Quit last ([[Game Menus Inventory Shop and Onboarding]]) |
| Roblox HUD buttons | **4–8** on the left rail | More → group into a "More" panel |

**Broad vs deep:** research on menus (going back to Larson & Czerwinski 1998 and NN/g guidance) consistently favours **broader, shallower** structures with clear groups over deep trees, as long as each level is well labelled and grouped.

## 4. Choosing a navigation pattern

| Pattern | Use when | Avoid when | Platforms |
|---|---|---|---|
| **Top nav bar** (horizontal links) | Marketing sites, docs, ≤ 7 sections | Apps with many objects | Web |
| **Sidebar** (vertical, collapsible) | SaaS, dashboards, desktop apps, 5–20 destinations | Very small screens (becomes a drawer) | Web, desktop (WinUI `NavigationView`, macOS sidebar) |
| **Tabs** (in-page) | 2–6 peer views of one object | Sequential steps; > 7 tabs | All |
| **Bottom tab bar** | 3–5 top destinations on phones | > 5 or rarely used destinations | iOS, Android, PWA |
| **Navigation rail** | 3–7 destinations on tablets/foldables/desktop compact | Phones in portrait | Material 3, Fluent compact |
| **Drawer / hamburger** | Secondary destinations on mobile; very many sections | Primary destinations (hidden = less used) | Mobile, small web |
| **Hub-and-spoke** | A home screen with separate tools/modes; games | Users need to jump between spokes often | Games, kiosks, tray utilities |
| **Wizard / stepper** | Linear setup, checkout, onboarding | Exploration | All |
| **Master–detail** | Lists of items with details (mail, files, inventory) | Single-item apps | Desktop, tablet, web |
| **Command palette** | Power users, many actions, keyboard-first apps | As the *only* navigation | Web, desktop ([[UI Component Behaviour Specs - Navigation, Overlays and Data]]) |
| **Contextual / in-place** | Actions on the thing (⋯ menu, toolbar, right-click) | Global destinations | All |
| **Tray / menu-bar popover** | Utilities that live in the background | Complex multi-screen tools (open a window instead) | Windows tray, macOS menu bar |

### Decision guide

| If… | Then |
|---|---|
| ≤ 5 top-level destinations and mobile-first | Bottom tab bar (rail on tablet, sidebar on desktop) |
| 5–12 destinations, desktop or web app | Sidebar with icons + labels, collapsible to icons |
| > 12 destinations | Sidebar with group headings + "More"/favourites + search/command palette |
| One main object with several facets | Tabs inside the object page |
| Mostly one task done in order | Wizard, then a simple home |
| Game with modes and menus | Hub (main menu or HUD rail) → spoke screens with a consistent Back |
| Background utility | Tray popover with 1–2 levels; "Open app" for everything else |
| Documentation | Top nav for sections + left sidebar tree + right "On this page" + search |

## 5. Labels

| Rule | Bad | Good |
|---|---|---|
| Use users' words (check support tickets, search logs) | "Entities" | "Customers" |
| Nouns for places, verbs for actions | "Manage" (place) | "Projects" (place), "New project" (action) |
| Short: 1–2 words, ≤ ~16 characters | "Account and subscription management" | "Billing" |
| Distinct: no two labels that could hold the same thing | "Tools" + "Utilities" | "Import" + "Automations" |
| Consistent: label = page title = URL segment | Menu "Reports", title "Analytics", URL `/insights` | "Reports", "Reports", `/reports` |
| No branding in labels | "Hub+ Studio" | "Templates" |
| Same term everywhere | "Delete" in one place, "Remove" elsewhere for the same action | Pick one, document it |
| Games: player language | "Prestige" in UI, "Rebirth" in tutorial | One term, used everywhere |

Icons: pair with labels in navigation (icon-only nav needs tooltips and still tests worse for unfamiliar icons). Use the icon conventions in [[Icon Systems - Building a Custom Icon Set]].

## 6. Card sorting and tree testing

### Card sorting (discover groups)
- **Open sort:** participants group 30–60 cards and name the groups. Use early. 15–30 participants give a stable picture for most products (NN/g recommendation ~15 for open sorts).
- **Closed sort:** you give the groups; participants place cards. Use to check a draft.
- **Hybrid:** fixed groups plus "create new" allowed.
- **Analyse:** similarity matrix (which cards were grouped together ≥ 60 % of the time), dendrogram; look for cards that float between groups — they need cross-links or better labels.
- **Tools:** Optimal Workshop (OptimalSort), Maze, UXtweak, Lyssna; a spreadsheet + sticky notes works for 5 in-person sessions.

### Tree testing (validate structure, no visuals)
- Show the text-only tree; give 5–10 realistic tasks ("You want to change the card your subscription is charged to. Where would you go?").
- Measure **success** (ended at the right place), **directness** (no backtracking), **time**, and **first click**.
- Targets for key tasks: success ≥ 80 %, directness ≥ 70 %. Below 60 % success = restructure or relabel.
- Participants: ≥ 50 for stable percentages (Optimal Workshop guidance); 20–30 still reveals major problems.
- Tools: Treejack (Optimal Workshop), Maze, UXtweak.

### First-click test (on wireframes)
Users who get the first click right succeed far more often than those who don't (classic finding reported by Bob Bailey and Cari Wolfson, ~87 % vs ~46 %); test the first click on key tasks.

## 7. Wayfinding: "where am I, where can I go, how do I get back?"

| Need | Implementation |
|---|---|
| Current location | Selected nav item (accent indicator + `aria-current="page"`), page title matching the label |
| Hierarchy | Breadcrumbs when depth > 2: `Home / Projects / Website redesign / Settings` (last item not a link) |
| Back | Browser Back must work (real URLs); in-app back arrow on mobile and in detail panes; `B`/Esc in games |
| Orientation in long pages | "On this page" table of contents; sticky section headers |
| Recently used | "Recent" section or ⌘K default results |
| Escape hatches | Logo → home; "Back to dashboard"; game: "Return to lobby" |
| Empty or unauthorised | Explain and route ("You don't have access to Billing. Ask an admin.") rather than hiding the nav item silently |

## 8. Settings IA

Settings grow forever, so give them their own architecture:

1. **Split by scope:** *Personal* (profile, notifications, appearance) vs *Workspace/Server* (members, billing, integrations) vs *This item* (project settings). Discord, Slack, Linear and GitHub all do this.
2. **Order sections by frequency**, with dangerous items last ("Danger zone": delete, transfer).
3. **Search** across all settings, matching synonyms ("dark", "theme", "night" → Appearance).
4. **Deep-linkable** sections (`/settings/notifications`, `ms-settings:` style URIs on Windows) so help articles and other screens can link directly.
5. **Contextual entry points:** a gear on a feature opens its settings section; don't make users hunt.
6. **Defaults page** for games: Graphics, Audio, Controls, Accessibility, Gameplay, Account — the standard order players expect ([[Game Menus Inventory Shop and Onboarding]]).

## 9. URLs, routes and deep links

| Rule | Example |
|---|---|
| Readable, stable, lowercase, hyphenated | `/projects/website-redesign/settings` |
| IDs where names can change | `/projects/p_8f3k2/settings` (with optional slug: `/projects/p_8f3k2-website-redesign`) |
| URL mirrors IA | `/settings/billing`, not `/page?id=42` |
| State that should be shareable lives in the URL | Filters, tabs, selected item: `/invoices?status=overdue&sort=-due` |
| Don't break old URLs | 301 redirects when restructuring |
| Desktop apps | Custom protocol (`myapp://open/project/p_8f3k2`) for links from browser, email, notifications |
| Mobile | Universal Links / App Links ([[Push Notifications and Deep Links]]) |
| Roblox | `TeleportService` destinations and launch data instead of URLs; keep a "place map" document |
| Discord bots | Slash command names are IA: `/settings notifications`, `/shop buy` (subcommand groups ≤ 2 levels) |

## 10. Code

### React + Tailwind v4: grouped, collapsible sidebar with `aria-current`
Not run — check before use.

```tsx
// Sidebar.tsx — React 19 + React Router 7 (or Next.js with usePathname)
import { NavLink } from "react-router";
import { useState } from "react";

type Item = { label: string; to: string; icon: React.ReactNode; badge?: number };
type Group = { heading?: string; items: Item[] };

export function Sidebar({ groups }: { groups: Group[] }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <nav aria-label="Main" className={`flex h-dvh flex-col border-r border-zinc-200 bg-zinc-50 transition-[width] duration-200 dark:border-zinc-800 dark:bg-zinc-950 ${collapsed ? "w-14" : "w-60"}`}>
      <button onClick={() => setCollapsed(c => !c)} aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="m-2 grid size-9 place-items-center rounded-md hover:bg-zinc-200/60 dark:hover:bg-zinc-800">⇤</button>
      <div className="flex-1 overflow-y-auto px-2 pb-4">
        {groups.map((g, i) => (
          <section key={i} className="mt-4 first:mt-1">
            {g.heading && !collapsed && <h2 className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-zinc-500">{g.heading}</h2>}
            <ul className="space-y-0.5">
              {g.items.map(it => (
                <li key={it.to}>
                  <NavLink to={it.to} title={collapsed ? it.label : undefined}
                    className={({ isActive }) =>
                      `relative flex h-8 items-center gap-2.5 rounded-md px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        isActive ? "bg-white font-medium text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-50" : "text-zinc-600 hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:bg-zinc-800"}`}>
                    {/* NavLink sets aria-current="page" automatically when active */}
                    <span aria-hidden className="grid size-4 place-items-center">{it.icon}</span>
                    {!collapsed && <span className="truncate">{it.label}</span>}
                    {!collapsed && it.badge ? <span className="ml-auto rounded-full bg-zinc-200 px-1.5 text-[11px] tabular-nums dark:bg-zinc-800">{it.badge > 99 ? "99+" : it.badge}</span> : null}
                  </NavLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );
}
```

### Breadcrumbs (HTML, accessible)
Not run — check before use.

```html
<nav aria-label="Breadcrumb">
  <ol class="flex flex-wrap items-center gap-1 text-sm text-zinc-500">
    <li><a href="/" class="hover:text-zinc-900">Home</a></li>
    <li aria-hidden="true">/</li>
    <li><a href="/projects" class="hover:text-zinc-900">Projects</a></li>
    <li aria-hidden="true">/</li>
    <li><a href="/projects/p_8f3k2" class="hover:text-zinc-900">Website redesign</a></li>
    <li aria-hidden="true">/</li>
    <li><span aria-current="page" class="text-zinc-900">Settings</span></li>
  </ol>
</nav>
```

### WinUI 3: NavigationView with groups, footer settings and deep-link routing
Not run — check before use.

```xml
<NavigationView x:Name="Nav" PaneDisplayMode="Auto" IsBackButtonVisible="Auto"
                IsSettingsVisible="True" SelectionChanged="Nav_SelectionChanged" BackRequested="Nav_BackRequested">
  <NavigationView.MenuItems>
    <NavigationViewItem Content="Home" Tag="home" Icon="Home"/>
    <NavigationViewItemHeader Content="Library"/>
    <NavigationViewItem Content="Recordings" Tag="recordings" Icon="Video"/>
    <NavigationViewItem Content="Clips" Tag="clips" Icon="Crop"/>
    <NavigationViewItemHeader Content="Automation"/>
    <NavigationViewItem Content="Hotkeys" Tag="hotkeys" Icon="Keyboard"/>
    <NavigationViewItem Content="Uploads" Tag="uploads" Icon="Upload"/>
  </NavigationView.MenuItems>
  <Frame x:Name="ContentFrame"/>
</NavigationView>
```

```csharp
private static readonly Dictionary<string, Type> Routes = new()
{
    ["home"] = typeof(HomePage), ["recordings"] = typeof(RecordingsPage), ["clips"] = typeof(ClipsPage),
    ["hotkeys"] = typeof(HotkeysPage), ["uploads"] = typeof(UploadsPage), ["settings"] = typeof(SettingsPage),
};

private void Nav_SelectionChanged(NavigationView sender, NavigationViewSelectionChangedEventArgs args)
{
    var tag = args.IsSettingsSelected ? "settings" : (args.SelectedItemContainer?.Tag as string) ?? "home";
    Navigate(tag);
}

// Also called from protocol activation: myapp://open/clips  →  Navigate("clips")
public void Navigate(string tag, object? parameter = null)
{
    if (!Routes.TryGetValue(tag, out var page)) page = typeof(HomePage);
    if (ContentFrame.CurrentSourcePageType != page)
        ContentFrame.Navigate(page, parameter, new Microsoft.UI.Xaml.Media.Animation.EntranceNavigationTransitionInfo());
    Nav.SelectedItem = Nav.MenuItems.OfType<NavigationViewItem>().FirstOrDefault(i => (string)i.Tag == tag)
                       ?? (tag == "settings" ? Nav.SettingsItem : Nav.SelectedItem);
}

private void Nav_BackRequested(NavigationView sender, NavigationViewBackRequestedEventArgs args)
{
    if (ContentFrame.CanGoBack) ContentFrame.GoBack();
}
```

### SwiftUI: tab bar on iPhone, sidebar on iPad/Mac (iOS 18+ `TabView` sidebar style)
Not run — check before use.

```swift
struct RootView: View {
    @State private var selection: Destination = .home
    enum Destination: Hashable { case home, library, search, settings }

    var body: some View {
        TabView(selection: $selection) {
            Tab("Home", systemImage: "house", value: .home) { HomeView() }
            Tab("Library", systemImage: "books.vertical", value: .library) { LibraryView() }
            Tab("Search", systemImage: "magnifyingglass", value: .search, role: .search) { SearchView() }
            TabSection("Account") {
                Tab("Settings", systemImage: "gear", value: .settings) { SettingsView() }
            }
        }
        .tabViewStyle(.sidebarAdaptable)   // tab bar on iPhone, sidebar on iPad/Mac
    }
}
```

### Jetpack Compose: adaptive navigation suite
Not run — check before use.

```kotlin
// androidx.compose.material3.adaptive:adaptive-navigation-suite
enum class Dest(val label: String, val icon: ImageVector) { Home("Home", Icons.Default.Home), Library("Library", Icons.Default.LibraryBooks), Settings("Settings", Icons.Default.Settings) }

@Composable
fun AppScaffold() {
    var current by rememberSaveable { mutableStateOf(Dest.Home) }
    NavigationSuiteScaffold(
        navigationSuiteItems = {
            Dest.entries.forEach { d ->
                item(selected = d == current, onClick = { current = d },
                     icon = { Icon(d.icon, contentDescription = null) }, label = { Text(d.label) })
            }
        }
    ) {
        when (current) { Dest.Home -> HomeScreen(); Dest.Library -> LibraryScreen(); Dest.Settings -> SettingsScreen() }
    }
}
// Bottom bar on compact width, rail on medium, drawer on expanded — chosen automatically by window size class.
```

### Roblox (Luau): hub-and-spoke menu router with one open panel and Back
Not run — check before use.

```lua
-- StarterPlayerScripts/MenuRouter.client.lua
-- Panels are Frames under PlayerGui.Main.Panels named "Shop", "Inventory", "Rebirth", "Codes", "Settings"
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local GuiService = game:GetService("GuiService")

local gui = Players.LocalPlayer:WaitForChild("PlayerGui"):WaitForChild("Main")
local panels = gui:WaitForChild("Panels")
local stack = {} -- history for Back

local Router = {}

local function setVisible(name, visible)
	local p = panels:FindFirstChild(name)
	if p then p.Visible = visible end
end

function Router.open(name)
	if stack[#stack] == name then return end
	if #stack > 0 then setVisible(stack[#stack], false) end
	table.insert(stack, name)
	setVisible(name, true)
	-- gamepad: move selection into the panel
	local first = panels[name]:FindFirstChild("FirstSelectable", true)
	if first and UserInputService.GamepadEnabled then GuiService.SelectedObject = first end
end

function Router.back()
	local top = table.remove(stack)
	if top then setVisible(top, false) end
	if #stack > 0 then setVisible(stack[#stack], true) else GuiService.SelectedObject = nil end
end

function Router.closeAll()
	for _, n in ipairs(stack) do setVisible(n, false) end
	table.clear(stack)
	GuiService.SelectedObject = nil
end

-- HUD rail buttons: gui.Rail.ShopButton etc. (one entry point per panel, same names everywhere)
for _, b in ipairs(gui:WaitForChild("Rail"):GetChildren()) do
	if b:IsA("GuiButton") then
		b.Activated:Connect(function() Router.closeAll(); Router.open(b:GetAttribute("Panel")) end)
	end
end

UserInputService.InputBegan:Connect(function(input, processed)
	if input.KeyCode == Enum.KeyCode.ButtonB or input.KeyCode == Enum.KeyCode.Escape then Router.back() end
end)

return Router
```

Rule: only one panel open at a time (hub-and-spoke), each panel has a close/back control in the same corner, and the rail button names match panel titles exactly.

## Worked example — IA for a small invoicing SaaS

**Inventory (abridged, 34 items):** Clients, Invoices, Quotes, Products, Payments, Expenses, Reports, Recurring invoices, Reminders, Templates, Team, Billing, Integrations (Stripe, PayPal, Xero, QuickBooks), Tax rates, Currencies, Branding, Email settings, Profile, Notifications, API keys, Import, Export, Audit log, Delete account.

**Open card sort (18 participants)** found three clusters: *money in* (Invoices, Quotes, Payments, Recurring, Reminders), *people and things* (Clients, Products), *setup* (everything else). "Expenses" floated between money and reports (40/35 %); "Templates" split between Invoices and Settings.

**Structure:**

| Level 1 (sidebar) | Level 2 (tabs / sub-nav) | Notes |
|---|---|---|
| Home | — | KPIs, overdue list, quick actions |
| Invoices | All · Recurring · Drafts | "New invoice" button + `N` shortcut; Quotes as a filter "Type: Quote" because users said "invoice or quote" |
| Clients | — | Detail page tabs: Overview · Invoices · Payments · Notes |
| Payments | — | |
| Expenses | — | Own level-1 item (floated in the sort; tree test confirmed 84 % success) |
| Products | — | |
| Reports | Revenue · Tax · Ageing | |
| *(footer)* Settings | Personal: Profile · Notifications · Appearance / Workspace: Company & branding · Invoice templates · Tax & currencies · Payment providers · Team · Billing · API & webhooks · Import/export · Audit log · Danger zone | Templates live here, with a "Customise template" link from the invoice editor |

**Tree test (52 participants, 8 tasks):** "Change the logo on invoices" 71 % success (many went to Invoices → Templates). Fix: renamed "Company & branding" and added a contextual "Edit branding" link from the invoice preview. Retest: 88 %.

**URLs:** `/invoices`, `/invoices/inv_123`, `/invoices?status=overdue`, `/clients/cl_9/payments`, `/settings/workspace/branding`.

## Second worked example — IA for a Roblox pet simulator's HUD and menus

**Inventory:** Eggs, Pets (inventory), Equip best, Delete pets, Index, Shop (gamepasses, currency packs), Codes, Daily reward, Quests, Rebirth, Trading, Settings, Teleport to worlds, Leaderboards, Group reward, Friends boost.

**Player card sort (12 players, in-game survey + Discord):** players put **Codes in Shop** (58 %), not Settings; "Index" grouped with Pets; Daily and Quests grouped as "rewards".

**Structure (hub-and-spoke):**

| HUD element | Opens | Contents |
|---|---|---|
| Left rail (6 buttons) | Shop · Pets · Rewards · Rebirth · Trade · Teleport | Each opens one panel |
| Shop panel tabs | Gamepasses · Currency · Codes | Codes tab here (matches players' expectation) |
| Pets panel tabs | Inventory · Index | Equip best, multi-delete inside Inventory |
| Rewards panel tabs | Daily · Quests · Group | Badge on the rail button when anything is claimable |
| Top-right | Settings (gear) | Audio, Graphics, Controls, Accessibility, Trading privacy |
| World | Egg stands, teleport pads | Physical entry points mirror the HUD |

Depth: every daily action ≤ 2 taps from the HUD. One panel at a time; `B`/Esc/back button closes; the rail stays visible on phones as a 56 px column inside the safe area ([[Mobile Layout and Navigation]]). The rail order matches the session loop: earn → spend (Shop) → manage (Pets) → claim (Rewards) → prestige (Rebirth).

## What great looks like (acceptance checklist)
- [ ] An inventory with frequency and audience exists; every item has exactly one home (plus optional shortcuts).
- [ ] 5–9 top-level destinations (or grouped sidebar with headings); frequent tasks ≤ 3 steps.
- [ ] Labels match users' words, are consistent across nav, titles and URLs, and were tested.
- [ ] Tree test: key tasks ≥ 80 % success; known problem tasks fixed and re-tested.
- [ ] Current location always visible (`aria-current`, selected state); breadcrumbs when depth > 2; Back works.
- [ ] Every destination has a stable URL/route/deep link; restructures include redirects.
- [ ] Settings split by scope, searchable, deep-linkable; danger zone last.
- [ ] Search/command palette covers anything not at level 1.
- [ ] Navigation adapts per window size (bar → rail → sidebar) without moving destinations around.

## Common AI mistakes

| Mistake | Why it's wrong | Fix |
|---|---|---|
| Mirroring the code structure in the nav ("Services", "Models", "Handlers") | Users don't think in your modules | Group by user tasks and objects |
| Putting everything in the sidebar at the same level | 25 equal items = no hierarchy | Headings, frequency ordering, "More", settings |
| Hamburger menu for primary destinations on desktop | Hidden navigation gets used less | Visible sidebar or top nav |
| Different label for the same place in menu, title and URL | Users lose confidence they're in the right place | One term everywhere |
| Settings scattered in several screens | Users can't find them | One settings area with scoped sections + contextual links in |
| No URLs for app states (tabs, filters) | Can't share, Back breaks | Put shareable state in the URL |
| Icon-only nav without labels | Unfamiliar icons fail | Labels, or tooltips + labels on hover/expand |
| Game menus that stack modals 4 deep | Players get lost and can't get back | Hub-and-spoke, one panel, consistent Back |
| Discord bot with 25 top-level slash commands | Autocomplete list becomes noise | Subcommand groups: `/shop buy`, `/settings language` |

## FAQ

**How many items in the main navigation?** 5–9 visible for most products. More is fine with clear group headings and search; fewer is fine if the product is simple — don't pad it.

**Sidebar or top navigation for a web app?** Sidebar: scales vertically, fits more items, standard for SaaS. Top nav: marketing sites and apps with ≤ 6 sections.

**Do I need card sorting for a small app?** A 30-minute session with 5 users sorting 30 cards on paper will still catch the worst grouping mistakes. Tree testing is cheaper to run remotely and more decisive.

**Where do "Help", "Feedback" and "What's new" go?** Bottom of the sidebar or a "?" menu in the top bar; not in the main group.

**How do I handle features only admins see?** Show them only to admins, but keep the same position so screenshots and docs match; for non-admins hitting a link, show an access message rather than a 404.

**When should I add a command palette?** When there are more than ~30 actions/destinations or a keyboard-heavy audience. It's an accelerator, not a replacement for visible navigation.

**How do I restructure without upsetting existing users?** Announce, keep old URLs redirecting, show a one-time "Moved: Templates are now in Settings → Invoice templates" hint at the old location for a release or two.

## Pitfalls
- **Organising by org chart** ("Sales tools", "Finance tools") instead of user tasks.
- **"Misc", "Other", "Tools"** groups — signs the grouping failed; re-sort those items.
- **Mega menus with 80 links** on marketing sites — test with a tree test; most users scan only headings.
- **Changing navigation per page** (different sidebars per section) — keep the global nav constant, add local nav inside sections.
- **Deep settings with no search.**
- **Inconsistent Back behaviour** between in-app back buttons and the browser/OS back.

## Unverified / changes fast
- SwiftUI `Tab`/`TabSection`/`.sidebarAdaptable` (iOS 18+) and Compose `NavigationSuiteScaffold` API names — check against the current SDKs.
- Participant numbers (≈15 for open card sorts, ≥ 50 for tree tests) are common guidance from NN/g and Optimal Workshop, not hard rules.
- The first-click statistic (~87 % vs ~46 %) is widely quoted from a 2006 study by Bob Bailey and Cari Wolfson; the exact figures are **unverified** here.
- Windows 11 Settings category count changes between releases.

## Real-world references
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] · [[Mobile Layout and Navigation]] · [[Screen Blueprints - Common App and Web Screens]]
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — tabs, menus, breadcrumbs, command palette.
- [[Game Menus Inventory Shop and Onboarding]] · [[Roblox UI References]] — game hubs.
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — command IA for bots.
- Books: *Information Architecture: For the Web and Beyond* (Rosenfeld, Morville, Arango), *How to Make Sense of Any Mess* (Abby Covert) — see [[Reading List - Books for App and Game Developers]].

## Sources
- Nielsen Norman Group articles on card sorting, tree testing, menu design and breadcrumbs (nngroup.com), checked 2026-12.
- Optimal Workshop documentation on OptimalSort and Treejack sample sizes, checked 2026-12.
- Apple Human Interface Guidelines (Tab bars, Sidebars) and Material 3 (Navigation bar, Navigation rail, Navigation drawer) — checked 2026-12.
- Microsoft Learn: WinUI `NavigationView`, checked 2026-12.
- W3C WAI-ARIA Authoring Practices: Breadcrumb pattern, `aria-current`, checked 2026-12.

## Related
- [[UI Design MOC]] · [[Laws of UX]] · [[Visual Design Fundamentals]] · [[Component State Matrix]]
- [[Search UX - Search Boxes, Results and Filters]] · [[Notifications, Toasts and Alerts - Designing a Feedback System]] · [[Terminal and TUI Interface Design]]
- [[Onboarding Patterns That Work]] · [[UI Patterns That Keep Users]] · [[Platform Design Languages]]
