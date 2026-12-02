---
created: 2026-11-30
updated: 2026-12-01
tags: [ui-reference, web-saas, saas-app, dashboard, onboarding]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "59 in-app screens from SaaS products praised for sleek UI (Linear, Vercel, Cursor, Resend, Clerk, Supabase, Cal.com, Dub, Attio, Mercury, Neon, Plane and more): dashboards, sidebars, command palettes, tables, forms, settings, empty states, onboarding and auth, each with a full written spec and Tailwind/XAML rebuild hints."
use-when: ["designing the inside of a web app or SaaS (not the marketing site)", "building a dashboard, settings page, data table or command palette that should feel premium", "designing onboarding, sign-up or sign-in screens", "writing an empty state, destructive confirm or create modal", "picking a dark or light app palette with one accent"]
stack: [html, css, tailwind, react, wpf, winui]
level: intermediate
verified: 2026-11-30
---

# Sleek SaaS and Web App UI References

Real in-app screens from products widely praised for their interface. This note is about the **product itself** (what users see after signing in); marketing pages are in [[Sleek Landing Page and Marketing Site References]], desktop apps in [[Sleek Desktop App UI References]], and the rules distilled from all three are in [[What Makes a UI Feel Sleek - Patterns and Recipes]]. Part of [[UI References MOC]].

Every image has a collapsed **Spec** callout under it (What, Layout, Palette, Type, Components, Why it works, Rebuild) so an AI that cannot see images can rebuild the screen from text. Hex values come from a colour count of each image; small accents are marked "(est.)". Product names, prices and plans shown in screenshots are whatever the capture showed on the date it was taken by the gallery, not current facts.

> [!summary] TL;DR
> - **Sleek apps are nearly monochrome.** Cursor, Vercel, Resend and Clerk use 3–4 greys plus white/black buttons; colour appears only on status, charts and one brand action. Mercury, Linear, Neon and Supabase each own one hue (periwinkle, indigo, mint, green).
> - **Surfaces, not boxes:** a grey shell with an inset white content panel (Dub, Front), or 2–3 near-black tones in dark mode (`#0A0A0A` page, `#141414` panel, `#1F1F1F` card). Borders are 1px at 5–10% contrast.
> - **Keyboard everywhere:** ⌘K palettes with grouped actions and printed single-key shortcuts (Attio, Trigger.dev, Dub's "C" in the Create button, Vercel's footer).
> - **Settings = cards with a footer strip** (Vercel), **label left / control right** rows (Cursor, WinUI-style), visual radio thumbnails for themes (Cal.com, Linear).
> - **Empty states explain the benefit and give one action**, often keeping the real table header or a dashed ghost card in place (Sanity, Clerk, Resend, Neon).
> - **Onboarding is one decision per screen**, with progress segments, "Skip for now" and a live preview of the result (Clerk, Cal.com, Linear).

## Use this note when
- You are designing screens behind the login: dashboards, lists, record pages, settings, billing, modals, onboarding, auth.
- You want concrete tokens (hex, radius, type sizes) from products people describe as sleek.
- Read instead: [[Sleek Landing Page and Marketing Site References]] for heroes and pricing pages; [[Web and SaaS UI References]] for 2026 gallery landing pages and Dribbble dashboards; [[Dashboard and Settings Screen References]] for Stripe, Vercel and game settings written specs; [[UI Component Behaviour Specs - Navigation, Overlays and Data]] for how palettes, dialogs and tables must behave.

## How the screens were chosen
- Products repeatedly cited for UI quality (Linear, Vercel, Raycast, Resend, Clerk, Supabase, Cal.com, Dub, Plane, Cursor, Attio, Mercury, Neon, Height, Superlist, Pitch) plus a few well-made open-source apps (Plane, Plausible, Coolify, Maybe, Trigger.dev) so their code can be studied.
- Screens come from SaaSFrame's public pages (captured flows, checked 2026-11-30) and from official GitHub READMEs. Nothing repeats the images already in [[Web and SaaS UI References]] or [[UI Inspiration Galleries]].

## Dashboards and home screens

*(Screenshot `sleek-saas-and-web-app-ui-references-01-cursor-web-dashboard-overview-page-in-dark-mode.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/530e9cb03eeb6c1ef923.webp -->

> [!example]- Spec: Cursor dashboard overview (dark)
> **What:** Account dashboard for an AI code editor: plan promo, usage meter and upgrade card.
> **Layout:** Narrow left sidebar (~200px): Back link + search icon, then 4 items (Overview selected, Settings, Integrations, Spending); footer holds an outlined "Upgrade to Premium" button and a user chip (initial avatar, name, plan "Free"). Main column max ~600px, left-aligned: H1 "Overview", a wide promo card (2 lines + white "Get started" button + logo cluster on the right with a close X), then two equal cards: "Your included usage 0% used" with a thin progress bar and "Resets 25 Dec 2026", and "Premium €15.50/mo" with a small white "Upgrade to Premium" button. A floating toast-style card "Download the Desktop App" sits bottom-centre.
> **Palette:** `#141414` page, `#101010` sidebar, `#1F1F1F` cards, `#262626` card border (est.), `#FFFFFF` primary buttons, `#9B9B9B` secondary text (est.).
> **Type:** Neutral grotesk (Inter / system); H1 18px medium; card titles 13px; body 12px; numbers not emphasised.
> **Components:** Selected nav item = slightly lighter grey pill, no accent colour; white filled buttons are the only bright element; cards 8px radius, 1px border, no shadow.
> **Why it works:** Almost monochrome. The only white pixels are the actions, so the eye goes straight to "Get started" and "Upgrade". Usage is shown as text plus a hairline bar, not a gauge.
> **Rebuild:** `bg-[#141414] text-neutral-200`; sidebar `w-52 bg-[#101010] border-r border-white/5`; card `rounded-lg border border-white/10 bg-[#1F1F1F] p-4`; primary `bg-white text-black text-xs font-medium rounded-md px-2.5 py-1`. WPF: `Border CornerRadius="8" Background="#1F1F1F" BorderBrush="#262626" BorderThickness="1"`.

Source: [SaaSFrame: Cursor](https://www.saasframe.io/saas/cursor)

*(Screenshot `sleek-saas-and-web-app-ui-references-02-mercury-business-banking-dashboard-with-the-move-m.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/bba5e9689af290721f4b.webp -->

> [!example]- Spec: Mercury banking dashboard with Move Money menu
> **What:** Business bank home: updates carousel, welcome card with recent transactions, balance chart, money in/out tiles; primary action menu open.
> **Layout:** Left sidebar (~200px) with wordmark "MERCURY" (wide tracking), nav (Home selected, Transactions, Payments, Cards, Capital, Vault, Accounts expanded with sub-accounts and their balances), workspace chip at the bottom. Top bar: "Search or jump to" field left, periwinkle "Move Money" pill and a lightning notifications button right. Content: 2-column grid of cards: "Welcome, Jane" with 3 recent transactions, "Mercury Balance $19,408,987.68" with a 30-day area chart, then "MONEY OUT LAST 30 DAYS" and "MONEY IN" tiles.
> **Palette:** `#FFFFFF` cards, `#F9F9FB` canvas, `#5266EB` Move Money pill (est.), `#C6C8E4` chart fill, `#F1EFF9` lavender tints, `#1C1C1E` text, `#22A06B` positive amounts (est.).
> **Type:** Light, wide grotesk for big numbers (cents in smaller superscript), small caps labels 10px tracked +0.1em, body 13px.
> **Components:** Dropdown menu (4 items with line icons: Pay Someone, Add or Receive Funds, Payment Request, Transfer Between Accounts) 12px radius, soft shadow; money values right-aligned with tabular figures; "Pending" in italic grey.
> **Why it works:** Money is the hero: huge light-weight numerals with small cents look precise rather than loud. One accent colour only on the action button and chart.
> **Rebuild:** Money: `<span class="text-3xl font-light tabular-nums">$19,408,987<sup class="text-sm">.68</sup></span>`. Labels `text-[10px] uppercase tracking-[0.12em] text-neutral-500`. Area chart with a vertical gradient from `#5266EB33` to transparent.

Source: [SaaSFrame: Mercury](https://www.saasframe.io/saas/mercury)

*(Screenshot `sleek-saas-and-web-app-ui-references-03-maybe-personal-finance-dashboard-with-net-worth-ch.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/5ed08763-a9ee-42b2-a436-e05038fcf573 -->

> [!example]- Spec: Maybe Finance net-worth dashboard
> **What:** Open-source personal finance app home: net worth chart, asset breakdown and category list.
> **Layout:** 3 zones: 56px icon rail (Home, Transactions, Budgets), a 280px side panel with segmented control Assets / Debts / All, "+ New asset" and expandable category rows (Cash, Investments, Crypto...) each with value, tiny sparkline and % change; main area with breadcrumb, H1 "Welcome back, Demo (admin)", black "+ New" button, "Net Worth $760,396.86" card with green delta and a 30D select, then "Assets $1,011,171" card with a multi-colour stacked bar, legend, and a NAME / WEIGHT / VALUE table.
> **Palette:** `#F6F6F6` canvas, `#FFFFFF` cards, `#10A861` positive delta (est.), `#7C3AED` cash, `#2563EB` investments, `#06B6D4` properties, `#EC4899` vehicles (est.), `#141414` primary button.
> **Type:** Geist / Inter for UI; Geist Mono-style monospace for small numbers and percentages; H1 20px semibold; big value 28px semibold.
> **Components:** Segmented stacked bar (one bar, 6 colours, 2px gaps); "weight" column drawn as 10 tiny vertical ticks filled in the category colour; sparkline next to each sidebar value.
> **Why it works:** Colour is used only to identify categories and is repeated in bar, legend and ticks; everything else is grey and black. Monospace digits line up.
> **Rebuild:** Stacked bar = `flex gap-0.5 h-1.5` with `style="width:42%"` children `rounded-full`. Ticks: 10 `span.w-0.5.h-3` coloured up to the weight. `font-variant-numeric: tabular-nums`.

Source: [GitHub: maybe-finance/maybe](https://github.com/maybe-finance/maybe)

*(Screenshot `sleek-saas-and-web-app-ui-references-04-plausible-web-analytics-dashboard-with-kpi-strip-a.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/plausible/analytics/HEAD/.github/plausible-analytics-dashboard.webp -->

> [!example]- Spec: Plausible analytics dashboard
> **What:** Privacy-friendly web analytics: live visitor count, 6 KPIs, line chart, sources and pages lists.
> **Layout:** Header row: site selector "plausible.io", green dot "149 current visitors", Filter and "Last 91 days" on the right. KPI strip of 6 cells (Unique visitors selected with grey fill, Total visits, Total pageviews, Views per visit, Bounce rate, Visit duration), each label in small caps + value + coloured delta. Full-width area chart. Two cards below with tab headers (CHANNELS / SOURCES / CAMPAIGNS and TOP PAGES / ENTRY / EXIT).
> **Palette:** `#FFFFFF` cards, `#FAFAFA` canvas, `#6366F1` chart line, `#F4F4FB` chart fill, `#16A34A` up delta, `#DC2626` down delta (est.), `#FDEBD0` page bar tint (est.).
> **Type:** Inter; KPI labels 11px uppercase semibold tracked; values 20px bold; list rows 13px.
> **Components:** List rows have a light horizontal bar behind the label proportional to the value (a "bar-in-row" chart), with the number right-aligned; clicking a KPI swaps the chart metric.
> **Why it works:** Every list doubles as a bar chart, so no extra charts are needed. One series colour; deltas are the only red/green.
> **Rebuild:** Row: `relative`; bar `absolute inset-y-0 left-0 bg-indigo-50 rounded` with `style="width:{pct}%"`; label `relative z-10`. KPI tile selected `bg-neutral-100 rounded-md`.

Source: [GitHub: plausible/analytics](https://github.com/plausible/analytics)

*(Screenshot `sleek-saas-and-web-app-ui-references-05-plane-project-management-analytics-overview-with-r.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.docs.plane.so/GitHub-readme/github-analytics.webp -->

> [!example]- Spec: Plane analytics overview
> **What:** Workspace analytics in an open-source project tool: KPIs, radar chart of work types, project insight card.
> **Layout:** 3-level nav: 56px app rail (Projects, Wiki, Pi), 220px sidebar (New work item + search, Home, Inbox, Projects, Teamspaces, Initiatives, Analytics selected, then Teamspaces and a project tree with emoji icon and children Overview, Epics, Work items, Cycles, Modules, Views, Pages, Intake). Main: "Analytics" with tabs Overview / States / Projects / Work items / Cycles (some with lock icons), H1 "Overview", 2x2 KPI block (Total Users 50, Total Admins 10...) each with "↗ 3% vs to last month", radar chart, and an overlapping card "Analytics for Auto-campaign launch" with a bar chart.
> **Palette:** `#FFFFFF` main, `#F4F5F6` sidebar hover/selection, `#3F76FF` radar stroke (est.), `#C6D1D7` borders, `#22C55E` delta, `#F4A8A8` / `#F2C38F` bar gradients (est.).
> **Type:** Inter; H1 24px semibold; KPI value 20px; meta 11px grey.
> **Components:** Locked tabs (feature gating shown inline, not hidden); radar chart with a 20% alpha fill; tree nav with indentation lines.
> **Why it works:** Dense nav but low contrast; the content area stays white with generous 32px gutters. Upsell (locks) is visible without blocking.
> **Rebuild:** Nav selected `bg-neutral-100 text-neutral-900 rounded-md`; KPI `grid grid-cols-2 gap-x-16 gap-y-6`; delta `text-green-600 text-xs`. Recharts `<RadarChart>` with `fillOpacity={0.2}`.

Source: [GitHub: makeplane/plane](https://github.com/makeplane/plane)

*(Screenshot `sleek-saas-and-web-app-ui-references-06-supabase-dashboard-showing-edge-function-metrics-c.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/supabase/supabase/master/apps/www/public/images/github/supabase-dashboard.png -->

> [!example]- Spec: Supabase edge function metrics (dark)
> **What:** Developer dashboard page for one serverless function: execution time, invocations, error count.
> **Layout:** Browser window. 48px icon rail; breadcrumb top (org / project); header "Functions / insert-name" with tabs Metrics (active, underline) / Details / Invocations / Logs. Time-range segmented control (5 min, 15 min, 1 hour, 1 day, 7 days selected). Two half-width chart cards then one full-width card.
> **Palette:** `#1C1C1C` page, `#232323` cards, `#2E2E2E` borders (est.), `#3ECF8E` brand green charts, `#EDEDED` numbers, `#8F8F8F` labels.
> **Type:** Custom grotesk (Circular-like) for headings 20px; metric value 20px regular; axis labels 10px.
> **Components:** Area chart and bar chart in a single brand green with no gridlines; tiny segmented control with the selected segment lighter; date labels only at the ends of the x-axis.
> **Why it works:** Charts without gridlines or legends read instantly. Green on graphite is on-brand and high contrast without neon.
> **Rebuild:** `bg-[#1C1C1C]`; card `rounded-md border border-[#2E2E2E] bg-[#232323] p-4`; segmented `inline-flex rounded border border-[#2E2E2E] text-xs [&>button[aria-pressed=true]]:bg-[#3A3A3A]`. Chart.js: `grid:{display:false}`, `ticks:{maxTicksLimit:2}`.

Source: [GitHub: supabase/supabase](https://github.com/supabase/supabase)

*(Screenshot `sleek-saas-and-web-app-ui-references-07-coolify-self-hosted-paas-dashboard-listing-project.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/coollabsio/coolify/HEAD/.github/assets/screenshots/dashboard-dark.png -->

> [!example]- Spec: Coolify self-hosting dashboard (dark)
> **What:** Self-hosted deployment platform home: projects table, servers table with status, recent deployments.
> **Layout:** 220px sidebar: logo + version, search with Ctrl+K hint, Dashboard (purple active), Projects, Monitoring, Terminal; small-caps groups INFRASTRUCTURE (Servers, Integrations, Shared Variables) and MANAGE (Team, Notifications, Keys & Tokens, Subscription, Tags, Settings); user switcher bottom. Main: "Projects +" heading with a "Canvas — Try it" toggle, a bordered table (icon tile, name, counts, description, + and gear actions), "Servers +" table with usage bars and "Ready" status dots; right column "Recent deployments" card.
> **Palette:** `#0A0A0A` page, `#121212` tables, `#1B122A` active nav tint, `#6B16ED` purple accent (est.), `#22C55E` ready dot, `#A1A1AA` muted.
> **Type:** Inter 12–13px everywhere; section titles 14px semibold.
> **Components:** Square 24px icon tiles with purple tint; CPU/Mem micro-bars 40px wide; small-caps nav group labels 10px.
> **Why it works:** Tables instead of cards keep 8 projects visible at once; status is a dot + word. One purple accent marks "you are here".
> **Rebuild:** Active nav `bg-violet-500/15 text-violet-200 rounded-md`; tables `divide-y divide-white/5 border border-white/10 rounded-lg`; status `inline-flex items-center gap-1.5 text-xs` + `span.size-1.5.rounded-full.bg-green-500`.

Source: [GitHub: coollabsio/coolify](https://github.com/coollabsio/coolify)

*(Screenshot `sleek-saas-and-web-app-ui-references-08-infisical-secrets-manager-organisation-overview-wi.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/e387c368fa052df00e64.webp -->

> [!example]- Spec: Infisical organisation overview (dark)
> **What:** Org home of a secrets-management platform: one card per product with zero-state counts.
> **Layout:** Top bar with org switcher "SaaSFrame Org" badge, breadcrumb, "Invite Users" and icon buttons. Sidebar: General (Home selected, Integrations), Administration (Access Control, Usage & Billing, Audit Logs, Settings). Main: H1 with icon "Organization Overview" (underlined), sub, then a 2-column grid of 6 product cards (Secrets Management, Certificate Manager, KMS, Secret Scanning, Privileged Access Manager, Agent Vault "Preview"). Each card: coloured icon tile, underlined title, 2-line description, divider, footer metrics "0 secrets 0 environments 0 projects".
> **Palette:** `#0F1014` page, `#17191A` cards, `#2A2C2E` borders, product tile tints green `#2F4A2E`, orange `#4A321C`, teal, purple, pink (est.), `#E3B341` "Preview" badge (est.).
> **Type:** Inter; card titles 15px medium underlined; descriptions 12px grey; metrics 11px with bold numbers.
> **Components:** Metric footer strip in every card; colour-coded icon tiles distinguish products without coloured cards.
> **Why it works:** Zero states still feel populated because each card shows its future metrics as zeros. Colour is confined to 32px icon tiles.
> **Rebuild:** `grid md:grid-cols-2 gap-4`; card `rounded-lg border border-white/10 bg-[#17191A] p-5`; footer `mt-4 pt-3 border-t border-white/5 flex gap-6 text-[11px] text-neutral-500` with `<b class="text-neutral-200">0</b>`.

Source: [SaaSFrame: Infisical](https://www.saasframe.io/saas/infisical)

*(Screenshot `sleek-saas-and-web-app-ui-references-09-june-product-analytics-report-showing-activation-m.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/803f059896d00b871d48.webp -->

> [!example]- Spec: June activation milestones report
> **What:** Product analytics report: funnel milestones with conversion bars and user lists.
> **Layout:** Header with report title and emoji; right chips (4 events, 6462 out of 6462 users, 7 days select). Segmented User / Company. Centred card ~640px "Milestones overview" with a lavender banner "28.97% completed all milestones", 4 numbered rows (Signed up, Setup, Used, Aha!) each with an indigo horizontal bar, % and "176 users converted" in blue, then an expandable "Learn more about how we calculate". Below, two side-by-side cards "Struggling users" and "Hottest users" with emoji and user rows.
> **Palette:** `#FCFDFE` page, `#FFFFFF` cards, `#6868F7` bars (est.), `#D6D7EE` bar track and banner, `#2563EB` links, `#111827` text.
> **Type:** Inter; card title 15px semibold; row labels 13px; percentages 15px semibold.
> **Components:** Numbered step chips (grey squares with numbers), progress bars 12px tall with 4px radius, "last refreshed" meta with refresh icon.
> **Why it works:** A funnel shown as a ranked list of bars is easier to read than a funnel chart. Emoji headings add warmth without colour noise.
> **Rebuild:** Row `grid grid-cols-[24px_120px_1fr_120px] items-center gap-4`; bar track `h-3 rounded bg-indigo-100` with fill `bg-indigo-500`.

Source: [SaaSFrame: June](https://www.saasframe.io/saas/june)

*(Screenshot `sleek-saas-and-web-app-ui-references-10-plane-cycles-view-with-progress-burndown-and-prior.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.docs.plane.so/GitHub-readme/github-cycles.webp -->

> [!example]- Spec: Plane cycles progress cards
> **What:** Sprint ("cycle") overview per team: progress breakdown, burndown chart, priority items.
> **Layout:** For each team block: emoji + team name H2, a cycle bar ("V8.18 · 5 days left" with a yellow half-circle icon and avatars), then 3 cards in a row: Progress (segmented bar + legend list Completed 13 / Started 13 / Unstarted 5 / Backlog 8 + note about cancelled items), Work item burndown (Ideal dashed vs Current line), Priority work items list with tabs (Priority work items / Assignees).
> **Palette:** `#FFFFFF`, `#F9FAFA` card headers, `#1E3A8A` completed, `#60A5FA` started, `#DBEAFE` unstarted (est.), `#DC2626` urgent icon, `#D2D8DC` borders.
> **Type:** Inter; card titles 14px medium; counts right-aligned grey 13px.
> **Components:** Segmented progress bar matching the legend dots; red "!" square icon for urgent; "In progress" state chip with dotted circle.
> **Why it works:** The same 4 blues appear in bar and legend, so no chart key is needed. Each card answers one question.
> **Rebuild:** Progress bar `flex h-2 rounded-full overflow-hidden` children with widths; legend `flex justify-between` + `span.size-2.rounded-full`. Burndown: Recharts two `<Line>` with `strokeDasharray="4 4"` for ideal.

Source: [GitHub: makeplane/plane](https://github.com/makeplane/plane)


## Sidebars, inboxes and navigation

*(Screenshot `sleek-saas-and-web-app-ui-references-11-dub-link-management-app-with-icon-rail-product-sid.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/8c62ec7579de00b45438.png -->

> [!example]- Spec: Dub links list with two-level sidebar
> **What:** Link management workspace: list of short links with filters, usage meters and upgrade.
> **Layout:** 48px icon rail (logo, workspace avatar, product switcher icons), 220px product sidebar "Short Links" (Links selected, Domains; Insights: Analytics, Events, Customers; Library: Folders, Tags, UTM Templates), usage meters bottom (Events 0 of 1K, Links 0 of 25, "Usage will reset Nov 11, 2026") and black "Upgrade plan". Main area is a white rounded panel inset from the grey shell: title "Links" with sort icon, black "Create link" button with a "C" key hint, Filter / Display dropdowns, search field, kebab; link card rows; floating pagination pill at the bottom; "Complete setup" pill bottom-right.
> **Palette:** `#F5F5F5` app shell, `#FFFFFF` content panel, `#E6E6E7` borders, `#EFF6FF` selected nav (est.), `#171717` primary buttons, `#A0A1A1` muted.
> **Type:** Inter; page title 18px semibold; rows 13px; meters 11px.
> **Components:** Inset content panel (rounded 12px, sits on the grey shell, so the sidebar feels like part of the window frame); keyboard-hint badge inside the primary button; usage meters as thin bars.
> **Why it works:** The inset panel pattern makes the work area the clear focus. Limits are visible but calm, which keeps upgrade prompts honest.
> **Rebuild:** Shell `bg-neutral-100 p-2 grid grid-cols-[48px_220px_1fr]`; content `bg-white rounded-xl border border-neutral-200`; button `bg-neutral-900 text-white rounded-lg px-3 h-8 text-sm` + `kbd.ml-2.rounded.bg-white/15.px-1.text-[10px]`.

Source: [SaaSFrame: Dub](https://www.saasframe.io/saas/dub)

*(Screenshot `sleek-saas-and-web-app-ui-references-12-front-shared-support-inbox-with-conversation-list-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/a57699a54f7142653144.webp -->

> [!example]- Spec: Front support inbox with AI summary
> **What:** 3-pane shared inbox for support teams with tags, snooze and an AI one-line summary.
> **Layout:** Sidebar (~200px): Inbox switcher, search, purple compose "+"; Open 40, Later (selected), Done, More; Pinned (VIP customer 40, Urgent); Views; Shared inboxes with coloured inbox icons and counts. List (~280px): title "Later", sort/filter, pills All / Snoozed / Waiting, rows with bold sender, subject, preview, tags (urgent yellow, vip green, +1) and time. Detail: subject, chip row (inbox, ticket ID, avatars, counts), AI summary line with sparkle icon, message card, assignee chip and "Open" status; far-right integrations rail.
> **Palette:** `#FCFBFE` panes, `#EFEDF3` sidebar, `#6D4AFF` compose (est.), `#FDE68A` urgent tag, `#BBF7D0` vip tag (est.), `#CACACF` dividers.
> **Type:** Inter-like; list sender 13px semibold, preview 12px grey; subject 15px semibold.
> **Components:** Selected list row becomes a white raised card (shadow-sm) instead of a coloured fill; AI summary is a single grey line above the thread, not a panel.
> **Why it works:** Three panes with three different background tints separate navigation, triage and reading without borders. AI is helpful but quiet.
> **Rebuild:** `grid grid-cols-[200px_300px_1fr]`; selected row `bg-white shadow-sm rounded-lg ring-1 ring-black/5`; tags `rounded px-1.5 text-[11px] bg-amber-100 text-amber-800`.

Source: [SaaSFrame: Front](https://www.saasframe.io/saas/front)

*(Screenshot `sleek-saas-and-web-app-ui-references-13-sanity-project-settings-sidebar-and-studios-empty-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/a83cbf110fc4adbacf4b.webp -->

> [!example]- Spec: Sanity project sidebar with empty table
> **What:** Project admin area for a content platform; Studios page with no studios yet.
> **Layout:** Sidebar (~230px): project switcher (initials tile + "Lovelace Labs"), search with ⌘K, "Getting started" (green icon), Overview, Members, Studios (selected), API, Datasets, Access, Activity, Security, Usage, Plan, Settings, several with chevrons; footer Help & feedback, user. Top-right "30 days left in trial" with a progress ring. Main: H1 "Studios", 3-line description, learn link, "+ Add studio URL" button, then a table header (NAME, UPDATED, HOSTING, VERSION, MANIFEST, DEPLOYED BY) above an empty body with an isometric box line drawing, message and blue "Go to Getting started". Footer with serif "Sanity" logo and green "ALL SYSTEMS OPERATIONAL" pill.
> **Palette:** `#FFFFFF`, `#F7F6F9` sidebar, `#D2D5DD` borders, `#2276FC` primary (est.), `#22A06B` status green (est.).
> **Type:** Inter; H1 22px semibold; table headers 10px uppercase grey; body 13px.
> **Components:** Empty state inside the real table frame (headers remain), status pill in the footer, trial ring indicator.
> **Why it works:** Keeping table headers in the empty state teaches what will appear. One blue action gives the next step.
> **Rebuild:** Empty body `border border-dashed rounded-lg py-16 text-center`; status pill `rounded-full bg-green-50 text-green-700 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5`.

Source: [SaaSFrame: Sanity](https://www.saasframe.io/saas/sanity)

*(Screenshot `sleek-saas-and-web-app-ui-references-14-trigger-dev-background-job-run-trace-with-span-tre.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://content.trigger.dev/trace-view.png -->

> [!example]- Spec: Trigger.dev run trace view (dark)
> **What:** Developer tool: one job run shown as a span tree with a waterfall timeline and a details inspector.
> **Layout:** Sidebar (~200px): version badge, Environment "Production" (green), Tasks, Runs, Batches, Schedules, Queues, Deployments, Test; Waitpoints; Manage group (Bulk actions, API keys, Environment variables, Alerts, Preview branches, Regions, Project settings). Centre split: left tree of spans (expand chevrons, icons, names, green check / orange status), right waterfall bars with a ms ruler (0ms, 4s, 8s, 12s). Right inspector: run name, tabs Overview / Detail / Context / Metadata (each with a letter shortcut), timeline Triggered → Dequeued → Started → Finished with timestamps, "Output" JSON in coloured monospace. Footer bar lists shortcuts: arrows Navigate, E Expand all, W Collapse all, 0–9 Toggle level, Q Queue time.
> **Palette:** `#15171A` page, `#1A1B1F` panels, `#22242A` borders, `#28BF5C` complete bars (est.), `#3B82F6` selection/links (est.), `#576C7B` muted text.
> **Type:** Inter 12px UI; JetBrains Mono-style 11px for IDs, JSON and durations.
> **Components:** Waterfall bars aligned to tree rows; keyboard legend footer; shortcut letters printed next to tab names.
> **Why it works:** Dense but legible because everything aligns to one 28px row grid. Shortcuts are taught in the UI itself.
> **Rebuild:** Row grid `grid grid-cols-[minmax(320px,1fr)_2fr] h-7 items-center`; bar `absolute h-2 rounded-sm bg-green-500` with `left:{start%} width:{dur%}`; footer `kbd` chips `rounded border border-white/10 px-1 text-[10px]`.

Source: [GitHub: triggerdotdev/trigger.dev](https://github.com/triggerdotdev/trigger.dev)


## Command palettes and search

*(Screenshot `sleek-saas-and-web-app-ui-references-15-attio-crm-quick-actions-command-palette-open-over-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/392dab2941b23db5783b.webp -->

> [!example]- Spec: Attio command palette (quick actions)
> **What:** ⌘K palette mixing context actions and global actions over a CRM table.
> **Layout:** Palette ~420px wide anchored near the top of the table: search input "Search quick actions and records...", grouped results (All Companies: Add to favorites, Compose email; Companies: Create view, Create column; Quick Action: Search records, Create task, Create note, View upcoming meetings, Open account settings), each row with icon, label, grey context text and a one-key shortcut on the right (/, T, N). Footer: "↑ ↓ Navigate" left, blue "Add ↵" right. Behind: sidebar with "Quick actions ⌘K", record types with coloured square icons, "Getting started 14%" and "14 days left on trial! Keep Pro".
> **Palette:** `#FFFFFF` palette, `#F6F6F8` hover row, `#CBCFD8` borders, `#266DF0` action button (est.), `#6B7280` context text.
> **Type:** Inter; rows 13px; group labels 11px grey; context text 11px.
> **Components:** Group headings, single-letter shortcut chips, footer hint bar, context suffix ("To Selected", "All Companies") telling the user what the action applies to.
> **Why it works:** The palette is the fastest path to every action, and showing shortcuts in it teaches users to skip it next time.
> **Rebuild:** Use `cmdk` (React) or a `<dialog>` + listbox; row `flex items-center gap-2 px-2 h-8 rounded-md aria-selected:bg-neutral-100`; shortcut `ml-auto text-[11px] text-neutral-400`. Full behaviour: [[UI Component Behaviour Specs - Navigation, Overlays and Data]].

Source: [SaaSFrame: Attio](https://www.saasframe.io/saas/attio)


## Tables, lists and record pages

*(Screenshot `sleek-saas-and-web-app-ui-references-16-attio-crm-companies-table-with-connection-strength.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/fc7cfd7efbc4c1b4c1ba.webp -->

> [!example]- Spec: Attio companies table
> **What:** Spreadsheet-like CRM table with computed columns and per-column calculations.
> **Layout:** Sidebar (workspace, search ⌘K, Notifications, Tasks, Notes, Email, Reports; Records: Companies selected, People; Lists). Toolbar: view select "Recently Contacted", Filter, Sort 1, View settings, Export. Table: checkbox, Company (favicon + name), Connection Strength (red dot "Very weak"), Last email interaction "2 days ago", Last calendar interaction "No contact" grey; footer row "180 count" and "+ Add calculation" per column.
> **Palette:** `#FFFFFF`, `#F9F8FF` selected column tint (est.), `#F6F5FA` header, `#EBEBEF` grid lines (est.), `#E5484D` weak dot (est.), `#9CA3AF` empty values.
> **Type:** Inter 13px rows, 12px headers with leading icons.
> **Components:** Column header icons show data type; per-column footer calculations; empty values in light grey text instead of blank cells.
> **Why it works:** Feels like a spreadsheet (fast, dense, 32px rows) but every cell is typed. Light grid lines keep 20 rows readable.
> **Rebuild:** `table.text-[13px] border-separate border-spacing-0`; cells `h-8 px-3 border-b border-r border-neutral-100`; sticky header `sticky top-0 bg-neutral-50`. WPF `DataGrid RowHeight="32" GridLinesVisibility="All" HorizontalGridLinesBrush="#EBEBEF"`.

Source: [SaaSFrame: Attio](https://www.saasframe.io/saas/attio)

*(Screenshot `sleek-saas-and-web-app-ui-references-17-june-analytics-reports-list-with-filters-and-type-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/3d9fefceca5de8259184.webp -->

> [!example]- Spec: June reports list
> **What:** List of saved reports with filters and a usage meter in the sidebar.
> **Layout:** Sidebar: workspace "Stripe Demo", "New report" button and a ⌘K search button side by side, Home, Reports (selected), Events, People, Audiences; lower: Demo mode toggle (orange), Invite team, Feedback, Help and docs; usage card "946 / 10,000 MAU" with orange "Trial" tag. Main: H1 "Your reports" + "Invite team" outline + blue "New report +". Filter row: search, Report types: All, Labels: All, Sort by: Recent. Table rows: emoji + report name + "Created a year ago", grey type chip, kebab. Footer "0-20 reports", Previous / Next.
> **Palette:** `#FFFFFF`, `#F0F2F4` chips, `#6366F1` primary (est.), `#F59E0B` trial/demo (est.), `#C2C3D0` borders.
> **Type:** Inter; H1 20px semibold; row title 13px medium; meta 11px grey.
> **Components:** Emoji as report icons; filter selects styled as inline "Label: Value" buttons.
> **Why it works:** "Label: Value" filters show current state without opening them. Emoji give each report a recognisable shape.
> **Rebuild:** Filter button `inline-flex gap-1 rounded-md border px-2 h-8 text-sm text-neutral-500` + `<b class="text-neutral-900">All</b>`.

Source: [SaaSFrame: June](https://www.saasframe.io/saas/june)

*(Screenshot `sleek-saas-and-web-app-ui-references-18-supabase-table-editor-after-a-column-delete-with-a.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/a6e1c71032f9cef621df.webp -->

> [!example]- Spec: Supabase table editor with toast
> **What:** Database table editor: schema sidebar, grid, success toast after a destructive action.
> **Layout:** 48px icon rail; 220px panel: "Table editor", schema select "public", "New table", search tables, "Tables (1)" with "SaaS". Grid toolbar: Refresh, Filter, Sort, green "Insert", RLS warning link, API, Data / Definition toggle. Column headers show name + type in grey (id int8, created_at timestamptz, name text). Toast top-right: green check "Successfully deleted column "url"" + close. Footer pagination "Page 1 of 1", "100 rows", "1 record".
> **Palette:** `#1C1C1C` page, `#232323` headers, `#2E2E2E` grid lines, `#3ECF8E` green actions, `#EDEDED` text.
> **Type:** Inter 12px; header type names 11px grey; mono for data cells (est.).
> **Components:** Type-annotated headers; toast with icon + text + close; selected column outline in green.
> **Why it works:** The toast confirms the destructive action where the eye already is, and the grid immediately shows the result.
> **Rebuild:** Toast `fixed top-4 right-4 flex items-center gap-2 rounded-md border border-white/10 bg-[#232323] px-3 py-2 text-sm shadow-lg`; auto-dismiss 4–5 s, pause on hover. Sonner (React) gives this out of the box.

Source: [SaaSFrame: Supabase](https://www.saasframe.io/saas/supabase)

*(Screenshot `sleek-saas-and-web-app-ui-references-19-plane-project-timeline-with-dependency-arrows-abov.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.docs.plane.so/GitHub-readme/github-work-items.webp -->

> [!example]- Spec: Plane timeline and kanban
> **What:** Gantt timeline plus a kanban board with skeleton-loading cards.
> **Layout:** Top: week header (dates, today "18" in a blue pill), pastel bars (red, purple, blue) with curved dependency arrows. Bottom: board with columns Blocked 3, Planning 4, Permits awaited 2; each column header has a status icon, count, collapse and "+" icons. Cards: ID "PRO 14" with type icon, 2-line title, chip row (priority bars, state, date, avatars). Some cards are grey skeletons; "+ New work item" link under a column.
> **Palette:** `#FFFFFF`, `#FAFAFA` column bg, `#E7E4E8` card borders, `#FCA5A5` / `#C4B5FD` / `#BFDBFE` bar fills (est.), `#F59E0B` "permits" icon.
> **Type:** Inter; card title 13px; IDs 11px grey; chips 11px.
> **Components:** Skeleton cards using the same card frame with grey bars and circles; dependency arrows drawn as curved paths with arrowheads.
> **Why it works:** Skeletons in the real card shape make loading feel instant. Pastel bars keep the timeline calm.
> **Rebuild:** Skeleton `animate-pulse` blocks `h-3 rounded bg-neutral-100`; card `rounded-lg border bg-white p-3 space-y-2`; column `w-72 shrink-0 rounded-xl bg-neutral-50 p-2`.

Source: [GitHub: makeplane/plane](https://github.com/makeplane/plane)

*(Screenshot `sleek-saas-and-web-app-ui-references-20-attio-company-record-page-with-activity-timeline-a.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/1d026a556531d2f13ec6.webp -->

> [!example]- Spec: Attio record page with timeline
> **What:** CRM record detail: tabs, activity timeline and a details side panel.
> **Layout:** Header: close X, up/down record pager "170 of 180", record logo + name "AppSumo" + creator chip; actions "Add to List" and "Compose Email". Tabs with counts (Activity, Emails 17, Files, Notes 0, Team 2, Tasks 0). Left: timeline grouped "This week" / "2022" with event rows and a meeting card (date tile "JUL 26"). Right panel (~300px): Record details (domain link chip, description, tag chips, city, state, "Show more"), Lists (empty state "This record has not been added to any lists" + "+ Add to List").
> **Palette:** `#FFFFFF`, `#FBFBFB` panel, `#DBDCDC` dividers, `#266DF0` links (est.), `#F1F1F3` tag chips.
> **Type:** Inter; record name 15px semibold; timeline 13px; meta 12px grey.
> **Components:** Record pager (prev/next without going back to the list); counts in tabs; date tile in meeting card.
> **Why it works:** Two-column record pages keep "what happened" and "what it is" visible together. The pager supports fast review of many records.
> **Rebuild:** `grid grid-cols-[1fr_320px]`; tabs `flex gap-4 border-b text-sm` with count `text-neutral-400`; pager `inline-flex` of 2 icon buttons + `text-xs`.

Source: [SaaSFrame: Attio](https://www.saasframe.io/saas/attio)

*(Screenshot `sleek-saas-and-web-app-ui-references-21-june-analytics-user-profile-with-gradient-banner-a.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/37f0311298ccadf3e897.webp -->

> [!example]- Spec: June user profile page
> **What:** Single user profile in an analytics tool: traits, banner card, event activity.
> **Layout:** Back link; left column (~300px): HubSpot integration card (Install →), User traits card with search, label/value pairs (country, email, first_name, plan...), info card "What are traits?". Right: profile card with a pastel gradient banner (lilac to peach), emoji avatar, name, ID with copy, "User since" / "Last seen" stats; segmented Overview / Feed; Event activity card with Day / Week / Month and "Any event" select.
> **Palette:** `#FFFFFF`, `#F7F7F9` page, `#EAE8FD` → `#F0C4BA` banner gradient, `#6366F1` links (est.), `#111827` text.
> **Type:** Inter; name 18px; traits label 11px grey above value 13px.
> **Components:** Gradient banner with centred emoji avatar (friendly), copy-ID button, key/value trait list.
> **Why it works:** A playful banner makes an anonymous ID feel like a person while the rest of the page stays neutral.
> **Rebuild:** Banner `h-20 rounded-t-xl bg-gradient-to-r from-violet-100 to-orange-200`; avatar `-mt-8 size-16 rounded-full bg-white ring-4 ring-white grid place-items-center text-3xl`.

Source: [SaaSFrame: June](https://www.saasframe.io/saas/june)


## Forms, modals and side sheets

*(Screenshot `sleek-saas-and-web-app-ui-references-22-mercury-full-screen-create-payment-request-form-wi.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/971dc9b0069042fdde3e.webp -->

> [!example]- Spec: Mercury create payment request (full-page form)
> **What:** Full-screen task flow (not a small modal) for a money action, with a left stepper.
> **Layout:** Company chip top-left, close X with "ESC" label top-right. Left stepper (3 steps: Payment Request Details active, Request Review, Copy Link) with dots and connecting line. Centre form ~480px: H1 "Create a Payment Request", section "Contact details" (Send to select, Name + Email side by side), "Request details" (Amount, Due date with helper "30 days from now"), Company name select, Destination account select with helper, info strip "Payment link expires on November 23, 2023".
> **Palette:** `#FFFFFF`, `#F1F0FB` info strip, `#5266EB` active step (est.), `#CBCAD2` input borders, `#6B6B76` helper text.
> **Type:** Light geometric sans; H1 24px regular; labels 12px medium; inputs 14px.
> **Components:** Esc-labelled close; helper text under inputs; info strip for consequences.
> **Why it works:** Money flows get a whole screen so nothing else distracts; the stepper tells you how long it is.
> **Rebuild:** `fixed inset-0 bg-white grid grid-cols-[240px_1fr]`; stepper `ol` with `before:` line; form `max-w-md space-y-6`. Close listens for Escape.

Source: [SaaSFrame: Mercury](https://www.saasframe.io/saas/mercury)

*(Screenshot `sleek-saas-and-web-app-ui-references-23-dub-new-short-link-modal-with-qr-code-and-link-pre.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/c6e690293ded8668f6d9.png -->

> [!example]- Spec: Dub create link modal
> **What:** Large two-column modal for creating a link, with live QR code and social preview.
> **Layout:** Modal ~900px over a blurred app. Header: breadcrumb "Links > New link", "Draft saved" status, close. Left: Destination URL, Short Link (domain select + key input + shuffle icon), green promo banner "Claim a free .link domain" + button + close, Tags select, Comments textarea, Conversion Tracking toggle. Right (~320px): Folder select, QR Code preview with edit button, Custom Link Preview with social tabs and image dropzone. Footer: option chips (UTM, Targeting, A/B Test, Password, Expiration, ...) and black "Create link ↵".
> **Palette:** `#FFFFFF`, `#FAF9F9` right column, `#EEEEED` borders, `#ECFDF3` banner (est.), `#171717` primary.
> **Type:** Inter; labels 13px medium with "?" help icons; inputs 13px.
> **Components:** "Draft saved" autosave indicator; advanced options collapsed into footer chips; Enter-key hint inside the primary button.
> **Why it works:** Common fields first, power options as chips, preview live on the right. Autosave removes fear of losing input.
> **Rebuild:** `dialog.max-w-4xl.rounded-2xl` with `grid grid-cols-[1fr_320px]`; footer `flex flex-wrap gap-2` of `button.rounded-md.border.px-2.h-7.text-xs`.

Source: [SaaSFrame: Dub](https://www.saasframe.io/saas/dub)

*(Screenshot `sleek-saas-and-web-app-ui-references-24-neon-create-postgres-project-modal-with-service-to.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/440fd5ee742a5f938af0.webp -->

> [!example]- Spec: Neon create project modal with globe
> **What:** Create-project modal: name, region, optional services, with a decorative globe showing the region.
> **Layout:** Wide modal (~1000px). Left (~45%): Project name input, Region select "AWS US East 2 (Ohio)", Services list (rows: icon, title, description, chevron, toggle; Postgres on in green, others off). Right: dotted 3D globe with a dark tooltip card naming the region and free-plan inclusions. Footer: 2-segment progress bar left, "Close" outline and black "Create project" right.
> **Palette:** `#FFFFFF` modal, `#CCD0DA` dimmed overlay, `#00E599` toggle green (est.), `#111111` primary, `#737777` descriptions.
> **Type:** Inter; labels 12px medium; service title 13px, description 11px.
> **Components:** Toggle list with expandable rows; contextual tooltip anchored to the visual; progress indicator in footer.
> **Why it works:** The globe turns a dull region select into immediate feedback. Defaults are on so "Create" works without choices.
> **Rebuild:** Toggles = `button[role=switch]` `w-8 h-[18px] rounded-full bg-neutral-300 aria-checked:bg-emerald-400`. Globe: `cobe` (WebGL) or a static SVG of dots.

Source: [SaaSFrame: Neon](https://www.saasframe.io/saas/neon)

*(Screenshot `sleek-saas-and-web-app-ui-references-25-infisical-side-sheet-for-creating-multiple-secrets.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/302cd9c62be51362f768.webp -->

> [!example]- Spec: Infisical create secret side sheet (dark)
> **What:** Right-side drawer for adding several secrets at once.
> **Layout:** Drawer ~35% width over a dimmed project page. Header "Create Secret" + close. Environments multi-select token "Development ×". Repeating blocks: Key input + delete icon, Value (masked) with "Generate" link, Comment textarea, collapsible "Advanced Options". Footer: "Upload" left, "Cancel" and olive "Create" right.
> **Palette:** `#0C0E10` drawer, `#17191A` inputs, `#232526` borders, `#B5B848` / `#3F4220` olive primary (est.), `#8B8F94` labels.
> **Type:** Inter 12–13px; labels 11px.
> **Components:** Repeatable field groups; masked values with generate; token multi-select.
> **Why it works:** A drawer keeps the table visible for context; batch entry avoids repeating the flow per secret.
> **Rebuild:** `aside.fixed.inset-y-0.right-0.w-[480px].border-l.border-white/10.bg-[#0C0E10]` + `role="dialog" aria-modal="true"`; trap focus; Esc closes. WPF: right-docked `Popup` or a `Grid` column animated with `TranslateTransform`.

Source: [SaaSFrame: Infisical](https://www.saasframe.io/saas/infisical)

*(Screenshot `sleek-saas-and-web-app-ui-references-26-supabase-confirm-column-deletion-dialog-with-casca.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/4c4de5a013b9f1caecfa.webp -->

> [!example]- Spec: Supabase destructive confirm dialog
> **What:** Small confirm dialog for deleting a database column.
> **Layout:** Centred dialog ~420px over a dark dimmed table editor. Title "Confirm deletion of column "url"", body "Are you sure... This action cannot be undone.", checkbox "Drop column with cascade?" with grey description, footer right: "Cancel" ghost and red "Delete".
> **Palette:** `#1F1F1F` dialog, `#000000B3` overlay (est.), `#E5484D` delete (est.), `#2E2E2E` border.
> **Type:** Inter; title 14px medium; body 13px grey.
> **Components:** Names the object in the title; optional dangerous extra (cascade) is a checkbox off by default.
> **Why it works:** Specific titles beat "Are you sure?". Red only on the confirming button.
> **Rebuild:** `<dialog>` with `::backdrop{background:rgb(0 0 0/.7)}`; buttons `flex justify-end gap-2`; initial focus on Cancel.

Source: [SaaSFrame: Supabase](https://www.saasframe.io/saas/supabase)

*(Screenshot `sleek-saas-and-web-app-ui-references-27-height-settings-with-a-popover-asking-to-type-the-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/87dadca7e5fef8c2a309.webp -->

> [!example]- Spec: Height type-to-confirm delete workspace
> **What:** Danger zone with a type-the-name confirmation popover.
> **Layout:** Settings with grouped left nav (Personal settings: Profile, Preferences, Notifications, Keyboard shortcuts; Product settings; Workspace settings with General selected). Content: General fields, Workspace URL radio options with "Team plan" badge, a "Caution ahead" box with pink "Delete this workspace". Popover above: "Are you sure you want to delete your workspace?", consequences in 2 paragraphs with the workspace name bold, learn link, "Please type unmake. to confirm" input, "Cancel Esc" and disabled "Delete this workspace".
> **Palette:** `#FFFFFF`, `#F7F7F7` nav, `#F7F7F6` caution box, `#F2416B` delete (est.), `#D9D8DC` borders.
> **Type:** Inter 13px; popover title 13px semibold.
> **Components:** Disabled destructive button until the name matches; Esc hint on cancel.
> **Why it works:** Proportional friction: irreversible actions need typing, not a click.
> **Rebuild:** `button.disabled` bound to `input.value === workspaceSlug`; caution box `rounded-lg bg-neutral-50 p-4 flex justify-between items-center`.

Source: [SaaSFrame: Height](https://www.saasframe.io/saas/height)

*(Screenshot `sleek-saas-and-web-app-ui-references-28-context-dev-create-batch-form-with-segmented-contr.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/17aeb7e9cdb22f025384.webp -->

> [!example]- Spec: Context.dev create batch form
> **What:** Single-column form for a scraping job with code/UI switch.
> **Layout:** Sidebar with small-caps groups (PRODUCTS, WORKSPACE) and "You're on the free plan" card with blue Upgrade. Centre form ~520px: Back, credits "967 credits" top-right, H1 "Create a batch" centred, sub, segmented "Create via UI / Create with code" + Read Docs link; Target Type segmented (Scrape URLs, Crawl Sitemap, Crawl from URL) + helper; URLs select + monospace textarea; Output format segmented (Markdown / HTML); Content options toggle rows.
> **Palette:** `#F7F7F7` page, `#FFFFFF` controls, `#2B7FFF` toggles/upgrade (est.), `#C8CED6` borders.
> **Type:** Inter 13px; helpers 11px grey; textarea mono 12px.
> **Components:** Segmented controls for small option sets instead of selects; "with code" alternative mode.
> **Why it works:** Every choice is visible (no hidden dropdown options) and developers can switch to the API equivalent.
> **Rebuild:** Segmented `inline-flex rounded-lg bg-neutral-100 p-0.5` + `button.rounded-md.px-3.h-7.text-xs aria-pressed:bg-white aria-pressed:shadow-sm`.

Source: [SaaSFrame: Context.dev](https://www.saasframe.io/saas/context-dev)


## Settings, billing and integrations

*(Screenshot `sleek-saas-and-web-app-ui-references-29-cursor-web-settings-page-with-privacy-profile-and-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/f1062d1238e6df985605.webp -->

> [!example]- Spec: Cursor settings (dark)
> **What:** Account settings as stacked section cards.
> **Layout:** Same sidebar as the dashboard. Content: H1 "Settings"; section label outside each card: Privacy (one row "Privacy Mode" + "Active" badge + description + Edit), Profile (Email, Profile Image with Upload and format hint, First Name, Last Name inputs, Save), Appearance (Theme "System", Light Theme "Cursor Light", Dark Theme "Cursor Dark" selects), Pull Requests below.
> **Palette:** `#141414` page, `#1F1F1F` cards, `#2C2C2C` inputs, `#FFFFFF` text, `#8A8A8A` descriptions.
> **Type:** Inter; section labels 12px grey; row titles 13px; descriptions 12px.
> **Components:** Row = label left, control right; selects are small ghost buttons with chevrons; Save inside the card bottom-right.
> **Why it works:** Labels sit outside cards so cards only contain controls; a 2-column row grid keeps every control aligned on the right edge.
> **Rebuild:** Card `divide-y divide-white/5 rounded-lg bg-[#1F1F1F]`; row `flex items-center justify-between px-4 py-3`. WinUI: `SettingsCard` from CommunityToolkit with `Header`/`Description`/content.

Source: [SaaSFrame: Cursor](https://www.saasframe.io/saas/cursor)

*(Screenshot `sleek-saas-and-web-app-ui-references-30-cursor-integrations-page-with-connect-buttons-for-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/9abe774e106f6b5f1dd4.webp -->

> [!example]- Spec: Cursor integrations list
> **What:** Integrations grouped into Source Control and Integrations with connect actions.
> **Layout:** H1 "Integrations" + sub; group label + "Add Provider" dropdown; card list rows: logo 20px, name, one-line description, button right ("Connect ↗" white for primary choices, ghost for others, "Manage" for connected).
> **Palette:** `#141414`, `#1F1F1F` rows, `#FFFFFF` connect buttons, `#3C3C3C` ghost borders.
> **Type:** Inter 13px names, 12px grey descriptions.
> **Components:** External-link arrow in buttons signals a redirect to OAuth.
> **Why it works:** List rows scale to dozens of integrations better than a logo grid, and the button state tells you what is connected.
> **Rebuild:** Row `flex items-center gap-3 px-4 py-3`; button variants via `data-state="connected|primary|secondary"`.

Source: [SaaSFrame: Cursor](https://www.saasframe.io/saas/cursor)

*(Screenshot `sleek-saas-and-web-app-ui-references-31-vercel-account-settings-with-user-id-card-and-dele.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/6095a9f3630c468e339f.webp -->

> [!example]- Spec: Vercel settings danger zone (dark)
> **What:** Account settings: ID card and a danger-zone card, with a global footer.
> **Layout:** Top tabs (Overview, Integrations, Activity, Domains, Usage, Edge Config, Settings active with underline). Left text nav (General, Login Connections, Teams, Billing, Invoices, Tokens, My Notifications). Cards: "Your ID" (description, mono value in a bordered box with copy icon, footer strip "Used when interacting with the Vercel API"), "Delete Personal Account" (red border, warning text, footer with red button). Footer: logo, copyright, "Command Menu ⌘K", status "All systems normal" with blue dot, link row.
> **Palette:** `#000000` page, `#111111` card footers, `#333333` borders, `#E5484D` danger border/button (est.), `#0070F3` status dot (est.).
> **Type:** Geist Sans; card title 18px semibold; body 13px; ID in Geist Mono.
> **Components:** Card with footer strip (explanation left, action right) - the Vercel settings pattern; danger variant via red border only.
> **Why it works:** Each setting is its own card with its own save/action, so nothing is saved by accident. Danger is clear but not shouting.
> **Rebuild:** Card `rounded-md border border-[#333]` + body `p-6` + footer `border-t border-[#333] bg-[#111] px-6 py-3 flex justify-between items-center text-sm text-neutral-400`; danger `border-red-900`.

Source: [SaaSFrame: Vercel](https://www.saasframe.io/saas/vercel)

*(Screenshot `sleek-saas-and-web-app-ui-references-32-cal-com-appearance-settings-with-theme-thumbnail-p.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/6d1a2e19ca595b80a89f.webp -->

> [!example]- Spec: Cal.com appearance settings
> **What:** Booking-page appearance: theme picker and layout picker as thumbnail radio cards.
> **Layout:** Settings sidebar grouped by user (Profile, General, Calendars, Conferencing, Appearance selected), Security, Billing, Developer (Webhooks, API keys), Teams. Main: H1 "Appearance" + sub; card "Theme" with 3 thumbnail options (System default selected with black ring, Light, Dark) and a disabled "Update" button; card "Booking layout" with 3 layout thumbnails.
> **Palette:** `#FFFFFF`, `#F9FAFB` card footer, `#E9EAEC` borders, `#111827` selection ring and text, `#7F8186` muted.
> **Type:** Cal Sans for H1 (est.), Inter body; 14px labels.
> **Components:** Visual radio cards (thumbnail + label), disabled save until changed.
> **Why it works:** Showing a picture of each theme removes guesswork; disabled Update communicates "nothing changed yet".
> **Rebuild:** `fieldset.grid.grid-cols-3.gap-4`; `label` wraps `input[type=radio].sr-only` + `img.rounded-md.ring-2.ring-transparent peer-checked:ring-neutral-900`.

Source: [SaaSFrame: Cal.com](https://www.saasframe.io/saas/cal-com)

*(Screenshot `sleek-saas-and-web-app-ui-references-33-cal-com-availability-editor-with-day-toggles-and-t.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/2d5522f7a5cc00d1741c.webp -->

> [!example]- Spec: Cal.com working hours editor
> **What:** Weekly availability schedule editor.
> **Layout:** Header: back arrow, title "Working Hours" with edit pencil, summary "Mon - Fri, 9:00 AM - 5:00 PM"; right: "Set to Default" toggle, delete icon button (red tint), black "Save". Left card: 7 day rows (toggle, day name, start time, "-", end time, "+" add range, copy-to-other-days icon); off days greyed. Card "Date overrides" + "+ Add an override". Right column: Timezone select, "Something doesn't look right?" + "Launch troubleshooter".
> **Palette:** `#FFFFFF`, `#F3F4F6` page, `#111827` toggles on and Save, `#E5E7EB` borders, `#FEE2E2` delete tint.
> **Type:** Inter 14px; time inputs 14px tabular.
> **Components:** Per-row copy action; summary line that updates as you edit; troubleshooter link next to the risky setting.
> **Why it works:** Each day is one line you can scan; the header summary confirms the result in plain words.
> **Rebuild:** Row `grid grid-cols-[40px_100px_auto] items-center gap-3`; times `input[type=time]` styled `h-9 rounded-md border px-2`.

Source: [SaaSFrame: Cal.com](https://www.saasframe.io/saas/cal-com)

*(Screenshot `sleek-saas-and-web-app-ui-references-34-neon-billing-page-with-free-plan-limits-upsell-and.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/3f7a7230421990fa8112.webp -->

> [!example]- Spec: Neon billing with upsell and plan cards
> **What:** In-app billing: current plan, add-on upsell, upgrade plans, in-page table of contents.
> **Layout:** H1 "Billing" + "View/Pay invoices". Card: "Free Plan" + "Current plan" badge, "$0 / month", included list with green checks; inside it a green-tinted box "Increase your limits New" with "Add for $10 / month" and before/after limits (250 hrs with 100 hrs struck through). Section "Upgrade plan" + "Compare plans ↗": Launch card (green border, "Most popular") and Scale card with check-circle lists. Right sticky TOC: Upgrade plan, AI gateway credits.
> **Palette:** `#FFFFFF`, `#F2F2F2` page, `#EFF5F1` upsell tint, `#00A86B` green checks and border (est.), `#111111` text.
> **Type:** Inter; price 28px bold; plan names 16px semibold; lists 13px.
> **Components:** Strikethrough "old limit" next to new; sticky in-page TOC on long settings pages.
> **Why it works:** The upsell shows exactly what you get in numbers, next to what you have now.
> **Rebuild:** `<s class="text-neutral-400">100 hrs</s>`; TOC `aside.sticky.top-6.border-l.pl-3.text-sm`.

Source: [SaaSFrame: Neon](https://www.saasframe.io/saas/neon)

*(Screenshot `sleek-saas-and-web-app-ui-references-35-superlist-settings-sheet-with-rounded-grouped-card.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/40eb5df560df2ad7fdc0.webp -->

> [!example]- Spec: Superlist settings sheet
> **What:** Settings as a large rounded sheet over the app, iOS-like grouped cards.
> **Layout:** App sidebar on the left (Inbox, Today, Tasks, Messages; Lists with emoji). Sheet: H1 "Settings" ~32px bold, pill tabs (Profile selected, Features, Subscriptions, Integrations), "Sign out" pill top-right. Card "Personal info" with blue avatar circle, pill inputs First name / Last name / Primary email (disabled). Card "Account deletion" with red-text pill "Delete account". Right: a tall photo panel (desert, moon, water) with 20px radius.
> **Palette:** `#FAFAFC` sheet, `#F0F0F6` cards, `#E8E4E8` inputs, `#1FA2FF` avatar (est.), `#EF4444` delete text, `#9E8076` photo tones.
> **Type:** SF Pro / Inter; H1 32px bold; card titles 14px semibold; inputs 13px.
> **Components:** Fully rounded (999px) inputs and tabs; grey-on-grey cards without borders; decorative image panel.
> **Why it works:** Feels like a native macOS/iOS settings sheet; soft greys and big radii read as friendly and premium.
> **Rebuild:** Cards `rounded-2xl bg-[#F0F0F6] p-5`; inputs `rounded-full bg-[#E8E4EC] px-4 h-10`; sheet `rounded-3xl bg-[#FAFAFC]`.

Source: [SaaSFrame: Superlist](https://www.saasframe.io/saas/superlist)

*(Screenshot `sleek-saas-and-web-app-ui-references-36-clay-personal-crm-settings-in-a-pure-black-theme.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/ea9b0f7133b6ca49db63.webp -->

> [!example]- Spec: Clay settings (pure black)
> **What:** Personal CRM settings in true black with small-caps section labels.
> **Layout:** Sidebar (logo, Search, Home, Review; COLLECTIONS People, Notes, Reminders; SHARED WITH ME; GROUPS Starred; "New Person" bottom). Settings column ~560px centred: section labels (user name, NEXUS, GENERAL, PREFERRED EMAIL, REVIEW) in tiny caps; rows View profile / Edit profile with chevrons, "Memory Refresh 1 remain this month" with refresh icon and explanatory text, a select, email field, slider "Reconnect 3", toggle "Recurring Events" each with a 2-line grey description.
> **Palette:** `#000000` page, `#181818` inputs, `#272829` dividers, `#FFFFFF` text, `#8A8A8A` descriptions.
> **Type:** Inter 13px; labels 10px uppercase tracked +0.08em.
> **Components:** Every setting has a plain-language consequence line under it.
> **Why it works:** True black suits OLED and focus; hierarchy comes from type size and caps labels, not boxes.
> **Rebuild:** `bg-black`; label `text-[10px] uppercase tracking-widest text-neutral-500 mt-8 mb-2`; rows `border-b border-neutral-900 py-3`.

Source: [SaaSFrame: Clay](https://www.saasframe.io/saas/clay)


## Empty states

*(Screenshot `sleek-saas-and-web-app-ui-references-37-resend-webhooks-empty-state-with-add-webhook-butto.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/fc298ce2e40552f5fad3.webp -->

> [!example]- Spec: Resend webhooks empty state (dark)
> **What:** Empty page for a developer feature.
> **Layout:** Sidebar (Resend wordmark, Overview, Emails, Domains, Logs, API Keys, Webhooks selected, Settings; user at bottom); top-right Feedback and Docs ghost buttons. H1 "Webhooks". A bordered box ~540x180 with title "You haven't configured any webhooks yet", 2-line explanation of what webhooks give you, white "Add webhook" button.
> **Palette:** `#05050C` page, `#0A0A12` box (est.), `#212127` border, `#FFFFFF` button, `#A1A1AA` text.
> **Type:** Inter; H1 24px semibold; empty title 15px semibold; body 13px grey.
> **Components:** No illustration: the empty state is text + one action inside a bordered box.
> **Why it works:** Explains the benefit, not just the absence, and offers exactly one next step.
> **Rebuild:** `div.rounded-lg.border.border-white/10.py-16.text-center.space-y-3`; button `bg-white text-black rounded-md h-8 px-3 text-sm font-medium`.

Source: [SaaSFrame: Resend](https://www.saasframe.io/saas/resend)

*(Screenshot `sleek-saas-and-web-app-ui-references-38-clerk-dashboard-applications-page-with-a-dashed-cr.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/e64d777c6a39c86abcf4.webp -->

> [!example]- Spec: Clerk applications empty state
> **What:** First-run dashboard with a single dashed "Create application" tile.
> **Layout:** Top bar: workspace switcher with "Hobby" badge, Invite button. Tabs Applications / Team / Settings. H1 "Applications". One 280x170 dashed-border tile "+ Create application". Bottom-right a "What's new" card with image strip, title "Clerk for Agent Auth", 2 lines and "Learn more ↗".
> **Palette:** `#FFFFFF`, `#FAFAFA` tile, `#D5D5D7` dashed border, `#6C47FF` brand links (est.).
> **Type:** Inter; H1 20px semibold; tile 13px.
> **Components:** Dashed "ghost card" occupies the slot a real card will fill; announcement card that can be dismissed.
> **Why it works:** The empty grid already shows the layout of the future grid.
> **Rebuild:** `button.grid.place-items-center.h-44.w-72.rounded-xl.border-2.border-dashed.border-neutral-300.text-sm.hover:bg-neutral-50`.

Source: [SaaSFrame: Clerk](https://www.saasframe.io/saas/clerk)

*(Screenshot `sleek-saas-and-web-app-ui-references-39-cal-com-workflows-empty-state-with-icon-cta-and-te.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/ebbca9cb721489104f12.webp -->

> [!example]- Spec: Cal.com workflows empty state with templates
> **What:** Empty state that offers ready-made templates.
> **Layout:** Sidebar (Event Types, Bookings, Availability, Teams, Apps, Routing Forms, Workflows selected, Insights) plus a promo card with a video thumbnail "Dynamic booking links" (Learn more / Dismiss) and footer links. Main: grey circle with lightning icon, title "Workflows", 2-line description, black "+ Create a workflow", then a 3x2 grid of template cards (icon + 2-line description such as "Send SMS reminder 24 hours before event starts to attendee").
> **Palette:** `#FFFFFF`, `#F9FAFB` sidebar, `#EBEDEF` borders, `#111827` CTA, `#94979B` icons.
> **Type:** Inter; title 18px semibold; descriptions 13px.
> **Components:** Template cards as one-click starters below the primary CTA.
> **Why it works:** Users who do not know what to build pick a template; those who do use the CTA.
> **Rebuild:** `grid grid-cols-3 gap-3` of `button.flex.gap-3.rounded-lg.border.p-4.text-left.text-sm`.

Source: [SaaSFrame: Cal.com](https://www.saasframe.io/saas/cal-com)

*(Screenshot `sleek-saas-and-web-app-ui-references-40-neon-console-projects-page-empty-state-with-usage-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/c2a1ad5efeb72b1bf8cc.webp -->

> [!example]- Spec: Neon projects empty state with usage strip
> **What:** Empty projects page that still shows usage metrics.
> **Layout:** Sidebar (ORGANIZATION label; Projects selected, People, Billing, Integrations, Settings; Feedback, Collapse menu). Top bar: search ⌘K, "Ask AI" chip with green sparkle, Upgrade, account. H1 "hello@...'s projects". Usage card with 4 metrics (Compute 0 CU-hrs, Storage 0 GB, History 0 GB, Network transfer 0 GB) and a footnote. Empty card: small icon, "You currently have no projects", sub, black "Create project" + outline "Import data".
> **Palette:** `#FFFFFF`, `#F2F2F2` sidebar selection, `#EBEBEB` borders, `#111111` primary, `#00E599` brand accent (est.).
> **Type:** Inter; metric labels 11px with info icons; values 15px.
> **Components:** Two actions in the empty state (create new vs import existing).
> **Why it works:** Covers both new users and migrating users; the usage strip sets expectations before any project exists.
> **Rebuild:** Usage `grid grid-cols-4 divide-x rounded-lg border`; empty `rounded-lg border py-20 text-center`.

Source: [SaaSFrame: Neon](https://www.saasframe.io/saas/neon)

*(Screenshot `sleek-saas-and-web-app-ui-references-41-infisical-secrets-management-empty-projects-state-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/d8f55833d8041f2a7957.webp -->

> [!example]- Spec: Infisical secrets empty state (dark)
> **What:** Product-level empty state in a dark admin UI.
> **Layout:** Sidebar (Projects selected, Insights, Secret Sharing, Product Settings). Back link "Organization"; H1 with key icon "Secrets Management" underlined. Toolbar: search, segmented "My Projects / All Projects", grid/list toggle, "+ New Project" (olive tint). Empty card: key icon in a circle, "No Secrets Management projects yet", sub, "+ Create Project" olive-tinted button.
> **Palette:** `#0F1014`, `#1A1C1E` card, `#3F4220` olive button bg (est.), `#C9CC63` olive text (est.), `#323432` borders.
> **Type:** Inter 12–14px.
> **Components:** Same CTA repeated in toolbar and empty card.
> **Why it works:** Tinted (not filled) buttons give an accent without glare on dark backgrounds.
> **Rebuild:** Tinted button `bg-lime-400/10 text-lime-200 border border-lime-400/20 rounded-md h-8 px-3 text-sm`.

Source: [SaaSFrame: Infisical](https://www.saasframe.io/saas/infisical)


## Onboarding

*(Screenshot `sleek-saas-and-web-app-ui-references-42-linear-onboarding-step-to-choose-light-or-dark-the.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/9616b1343982e78c1d3a.webp -->

> [!example]- Spec: Linear onboarding: choose your style
> **What:** Onboarding step: pick light or dark UI.
> **Layout:** White page, centred column: title "Choose your style", grey sub ("You can change the UI style at any time through the command menu or in the settings."), a 2-option picker (Light thumbnail selected with indigo outline, Dark thumbnail) inside a light bordered box, indigo "Continue" button (~180px), 7 step dots at the bottom.
> **Palette:** `#FFFFFF`, `#F8F9FB` picker bg, `#5E6AD2` Linear indigo, `#DCDEE6` borders, `#363850` text.
> **Type:** Inter; title 16px medium; sub 12px grey; button 12px.
> **Components:** Thumbnail radios; step dots; reassurance copy that the choice is reversible.
> **Why it works:** One decision per screen, with the escape hatch stated, so users do not hesitate.
> **Rebuild:** `main.min-h-screen.grid.place-items-center`; option `label.rounded-md.p-4.ring-1.ring-neutral-200 has-[:checked]:ring-2 has-[:checked]:ring-[#5E6AD2]`.

Source: [SaaSFrame: Linear](https://www.saasframe.io/saas/linear)

*(Screenshot `sleek-saas-and-web-app-ui-references-43-linear-create-a-new-workspace-form-card.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/b9f1e8b822bae31b5922.webp -->

> [!example]- Spec: Linear onboarding: create workspace
> **What:** Workspace creation with name and URL.
> **Layout:** Centred: title "Create a new workspace", 2-line explanation, white card with soft shadow containing Workspace Name input and Workspace URL input prefilled with prefix "linear.app/", indigo "Create workspace" button below the card; "Back to login" top-right.
> **Palette:** `#FFFFFF`, `#5E6AD2` primary, `#E2E4EA` input borders (est.), `#6B6F80` sub.
> **Type:** Inter; labels 11px medium.
> **Components:** URL input with visible fixed prefix.
> **Why it works:** The prefix shows users exactly what URL they get; the card frames the only two fields.
> **Rebuild:** Prefix input `flex rounded-md border` + `span.px-2.text-neutral-400.border-r` + `input.flex-1`.

Source: [SaaSFrame: Linear](https://www.saasframe.io/saas/linear)

*(Screenshot `sleek-saas-and-web-app-ui-references-44-cal-com-onboarding-step-2-connect-your-calendar-wi.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/46f52cd8044917f1f698.webp -->

> [!example]- Spec: Cal.com onboarding: connect calendar
> **What:** Step 2 of 3: connect a calendar provider; split layout with a preview.
> **Layout:** Left (~45%): logo, "Sign out" link; "Step 2 of 3" with a 3-segment progress bar; H1 "Connect your calendar" ~28px bold tight; sub; 2-column grid of provider cards (Google, Outlook, Apple, Zoho, CalDAV Beta, ICS Feed) each with logo, name and grey "Connect" button; footer bar Back / Skip for now / black Continue. Right: photo with an overlaid week-calendar card.
> **Palette:** `#FFFFFF`, `#F1F1F1` connect buttons, `#111111` Continue and progress, `#B8BAB9` borders.
> **Type:** Cal Sans display (est.) + Inter; H1 28px; card names 13px.
> **Components:** Segmented progress; "Skip for now" (no forced integration).
> **Why it works:** Shows progress and allows skipping, which reduces drop-off; the preview hints at the payoff.
> **Rebuild:** Progress `flex gap-1` of `div.h-1.flex-1.rounded.bg-neutral-200 data-[done]:bg-neutral-900`.

Source: [SaaSFrame: Cal.com](https://www.saasframe.io/saas/cal-com)

*(Screenshot `sleek-saas-and-web-app-ui-references-45-dub-onboarding-create-workspace-form-on-a-faint-gr.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/bf791035562403143e39.png -->

> [!example]- Spec: Dub create your workspace
> **What:** Workspace setup with name, slug and logo.
> **Layout:** White with a faint square grid and a soft rainbow glow along the top edge. Centred: logo "dub", title "Create your workspace", sub with "Learn more." link; fields: Workspace name (+ helper), Workspace slug with prefix "app.dub.co" (+ helper), Workspace logo (circle preview + "Upload image" + "Recommended size: 160x160px"); full-width black "Create workspace". Bottom-left: "You're signed in as ..." + "Sign in as a different user"; help "?" bottom-right.
> **Palette:** `#FFFFFF`, `#F4F4F4` grid lines, `#171717` primary, `#CCCBCC` borders, rainbow glow (pink/yellow/green/blue at 20% alpha, est.).
> **Type:** Inter; title 18px semibold; labels 13px medium; helpers 12px grey.
> **Components:** Helper text under every field; "signed in as" escape hatch.
> **Why it works:** The glow and grid give brand feel without distracting from a short form.
> **Rebuild:** Grid `background-image:linear-gradient(#f4f4f4 1px,transparent 1px),linear-gradient(90deg,#f4f4f4 1px,transparent 1px);background-size:40px 40px`. Glow: `radial-gradient` at top with `blur-3xl`.

Source: [SaaSFrame: Dub](https://www.saasframe.io/saas/dub)

*(Screenshot `sleek-saas-and-web-app-ui-references-46-attio-welcome-modal-with-product-tour-options-over.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/38d3464777c4ab70fb97.webp -->

> [!example]- Spec: Attio welcome modal over kanban
> **What:** First-run welcome modal offering a tour, mobile app and extension.
> **Layout:** Modal ~360px: close X, title "Welcome to Attio!", 2-line sub, two option tiles with line illustrations (Download iOS/Android apps; Install Chrome extension), blue "Start exploring", link "Check out our onboarding guides". Background: kanban with status dots (In trial grey, Onboarding orange, Expansion yellow, Churned red, Steady green); sidebar footer shows email sync progress "1761 emails processed".
> **Palette:** `#FFFFFF`, `#F4F4F5` tiles, `#266DF0` primary (est.), status dots grey/orange/yellow/red/green.
> **Type:** Inter; title 18px semibold.
> **Components:** Background sync progress shown while the user explores.
> **Why it works:** The app works while data syncs, and the modal gives one main action plus optional extras.
> **Rebuild:** `<dialog class="rounded-2xl p-6 w-[360px] text-center">`; tiles `grid grid-cols-2 gap-3`.

Source: [SaaSFrame: Attio](https://www.saasframe.io/saas/attio)

*(Screenshot `sleek-saas-and-web-app-ui-references-47-plain-onboarding-how-you-work-form-with-decorative.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/d60fdb59b718db971a5f.webp -->

> [!example]- Spec: Plain onboarding questionnaire
> **What:** Short onboarding survey in a split layout.
> **Layout:** Top bar: "Plain." logo, "Logged in as ...", Get help, Log out. Left half: H1 "Tell us how you work", sub, fields (Where do you work? input; 3 selects), navy "Save and continue →". Right half: dark navy panel with a grid of quarter-circle shapes, a few coloured (orange, teal, blue, red).
> **Palette:** `#FFFFFF`, `#151A27` navy panel and button, `#6B6D75` sub, accents `#E8774A`, `#2FA7A0`, `#3D5BA9`, `#D8504A` (est.).
> **Type:** Inter; H1 22px medium; labels 13px semibold.
> **Components:** Decorative generative pattern instead of an illustration.
> **Why it works:** The pattern brands the page without competing with the form.
> **Rebuild:** Panel `grid grid-cols-8 gap-8 bg-[#151A27] p-12`; shapes `size-6 rounded-tl-full bg-white/10` with a few coloured.

Source: [SaaSFrame: Plain](https://www.saasframe.io/saas/plain)

*(Screenshot `sleek-saas-and-web-app-ui-references-48-clerk-create-application-step-with-live-sign-in-co.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/f1d0521d80a50bce2515.webp -->

> [!example]- Spec: Clerk create application with live preview
> **What:** Setup form whose result is previewed live on the right.
> **Layout:** Left: progress segments top, Back, numbered steps: "1 What type of application are you building?" with radio cards (Consumer, B2B with icons and descriptions), "2 Application name" input prefilled "My Application", purple "Next". Right: grey dotted canvas with the real sign-in component ("Sign in to My Application", Continue with Google, Email address, dark Continue, "Secured by clerk") and caption "This is a preview".
> **Palette:** `#FFFFFF`, `#FAFAFA` canvas, `#6C47FF` primary (est.), `#DFDDE5` borders, `#2F3037` component button.
> **Type:** Inter 13px; step labels 13px semibold.
> **Components:** Live preview that updates as you type; numbered step badges.
> **Why it works:** Users see their product's sign-in page forming, which is the "aha" moment, before finishing setup.
> **Rebuild:** `grid grid-cols-2 min-h-screen`; right `bg-[radial-gradient(#e5e5e5_1px,transparent_1px)] [background-size:12px_12px] grid place-items-center`.

Source: [SaaSFrame: Clerk](https://www.saasframe.io/saas/clerk)

*(Screenshot `sleek-saas-and-web-app-ui-references-49-clerk-sign-in-options-list-with-provider-toggles-a.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/4d9e13597ff912237960.webp -->

> [!example]- Spec: Clerk sign-in options toggles with preview
> **What:** Pick sign-in methods with toggles; preview updates live.
> **Layout:** Left panel "Customize options": "Sign in options" header + hint; list rows (provider icon, name, toggle): Email on, Phone off, Username off, Google on, GitHub on, Apple, Facebook, X, Microsoft, LinkedIn, Dropbox, Discord, Twitch, TikTok, GitLab, Hugging Face, Slack... Right: preview "Sign in to Acme Studio" with Google + GitHub side-by-side buttons and Email field.
> **Palette:** `#FFFFFF`, `#FAFAFA`, `#6C47FF` toggles on, `#E9E8EA` toggles off.
> **Type:** Inter 12–13px.
> **Components:** Long toggle list with brand icons; side-by-side social buttons when 2 are enabled.
> **Why it works:** Instant feedback; the preview adapts layout to the number of providers.
> **Rebuild:** Row `flex items-center gap-2 h-9 px-3 border-b`; switch as in [[UI Component Behaviour Specs - Inputs and Selection]].

Source: [SaaSFrame: Clerk](https://www.saasframe.io/saas/clerk)

*(Screenshot `sleek-saas-and-web-app-ui-references-50-resend-onboarding-steps-with-api-key-button-and-co.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/1f5fc720f3397159514c.webp -->

> [!example]- Spec: Resend onboarding: send your first email
> **What:** Developer onboarding as a vertical stepper with code.
> **Layout:** Sidebar (Overview selected). H1 "Send your first email" + sub. Stepper on a vertical line: step 1 "Add an API Key" with white "Add API Key" button; step 2 "Send an email" (dimmed until step 1 done) with code block and language tabs Node.js / Ruby / PHP / Python / Elixir / cURL and a copy icon.
> **Palette:** `#05050C`, `#0B0B12` code block (est.), `#212127` borders, `#FFFFFF` actions, `#7DD3FC` code strings (est.).
> **Type:** Inter; step titles 15px semibold; code 12px mono.
> **Components:** Locked future steps shown dimmed; language tabs.
> **Why it works:** Time-to-first-success in two steps; the code is ready to paste with the real key.
> **Rebuild:** Stepper `ol.relative.border-l.border-white/10.pl-6` + `li::before` circle; dim `opacity-50 pointer-events-none`.

Source: [SaaSFrame: Resend](https://www.saasframe.io/saas/resend)


## Auth: sign up and sign in

*(Screenshot `sleek-saas-and-web-app-ui-references-51-linear-create-account-screen-with-google-and-email.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/c4c0154b1646556569d9.webp -->

> [!example]- Spec: Linear create account
> **What:** Minimal sign-up.
> **Layout:** Centred: indigo logo, "Create your Linear account", two full-width outlined buttons (Continue with Google with G icon, Continue with email), legal text with Terms and Privacy links. Page has a very subtle top-to-bottom grey gradient.
> **Palette:** `#FFFFFF` → `#F1F3F6` gradient, `#5E6AD2` logo, `#E2E4EA` button borders.
> **Type:** Inter; title 15px medium; buttons 12px medium; legal 11px grey.
> **Components:** No password field on the first screen.
> **Why it works:** Two choices, no form, so there is nothing to fill in yet.
> **Rebuild:** `main.min-h-screen.bg-gradient-to-b.from-white.to-[#F1F3F6]`; buttons `w-64 h-10 rounded-md border bg-white text-sm`.

Source: [SaaSFrame: Linear](https://www.saasframe.io/saas/linear)

*(Screenshot `sleek-saas-and-web-app-ui-references-52-vercel-sign-up-page-with-benefits-list-and-provide.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/7e23d1226e5011a79224.webp -->

> [!example]- Spec: Vercel sign up split screen (dark)
> **What:** Split-screen sign-up: benefits left, providers right.
> **Layout:** Left half (`#111`): logo, 4 benefits (blue check circle, bold title, 2 grey lines), "PROUDLY SERVING AMAZING COMPANIES" and a 2x4 grid of grey customer logos. Right half (black): H1 "Join the best frontend teams" 2 lines, three full-width provider buttons in brand colours (GitHub dark grey, GitLab purple, Bitbucket blue), "Continue with Email →" blue link, legal text, enterprise link, "Already have an account? Log in".
> **Palette:** `#000000` / `#111111`, `#24292F` GitHub, `#6B4FBB` GitLab, `#0052CC` Bitbucket, `#0070F3` links.
> **Type:** Geist / Inter; H1 32px bold; benefits 16px semibold + 13px grey.
> **Components:** Brand-coloured provider buttons; benefits checklist.
> **Why it works:** Sign-up doubles as a final pitch; provider buttons match the developer's existing account.
> **Rebuild:** `grid md:grid-cols-2 min-h-screen`; provider button `h-10 w-64 rounded-md text-white text-sm font-medium inline-flex items-center justify-center gap-2`.

Source: [SaaSFrame: Vercel](https://www.saasframe.io/saas/vercel)

*(Screenshot `sleek-saas-and-web-app-ui-references-53-raycast-web-log-in-with-icon-buttons-and-magic-lin.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/c197850876a4c624de9c.webp -->

> [!example]- Spec: Raycast log in (dark)
> **What:** Log-in within the marketing site shell.
> **Layout:** Site nav on top. Centred column ~240px: red logo, "Log in to Raycast", 3 square icon buttons (Apple, GitHub, Google), "or", Email input, "Password (optional)" input, light grey "Send Magic Link" button, outlined "Don't have an account? Sign up →".
> **Palette:** `#06010E` page, `#130E1A` inputs, `#2A2530` borders (est.), `#D4D4D8` button, `#FF6363` logo red.
> **Type:** Inter 12–13px.
> **Components:** Optional password field (magic link default).
> **Why it works:** Passwordless by default but still lets password users in; very small footprint.
> **Rebuild:** Icon buttons `grid grid-cols-3 gap-2` of `button.h-9.rounded-md.border.border-white/10.bg-white/5`.

Source: [SaaSFrame: Raycast](https://www.saasframe.io/saas/raycast)

*(Screenshot `sleek-saas-and-web-app-ui-references-54-supabase-sign-in-split-screen-with-tweet-testimoni.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/83f5c4c78d98608c831e.webp -->

> [!example]- Spec: Supabase sign in with testimonial
> **What:** Sign-in with social proof panel.
> **Layout:** Left (~40%, `#1C1C1C`): logo, "Welcome back", "Sign in to your account", Continue with GitHub, Continue with SSO (outlined), divider "or", Email, Password with "Forgot Password?" right-aligned, green "Sign In", sign-up link, legal. Right (darker): large tweet-style quote with opening quote mark, avatar and handle; Documentation button top-right.
> **Palette:** `#1C1C1C`, `#161616`, `#249361` / `#3ECF8E` green (est.), `#393B3A` input borders.
> **Type:** Inter / Circular; H1 24px; quote 22px regular.
> **Components:** Testimonial instead of illustration.
> **Why it works:** Returning users get a fast form; new users see proof.
> **Rebuild:** `grid lg:grid-cols-[480px_1fr]`; quote `text-2xl leading-snug text-neutral-200`.

Source: [SaaSFrame: Supabase](https://www.saasframe.io/saas/supabase)

*(Screenshot `sleek-saas-and-web-app-ui-references-55-height-sign-in-card-over-a-blurred-skeleton-of-the.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/902042012e6e73cff171.webp -->

> [!example]- Spec: Height welcome sign-in over blurred app
> **What:** Auth card floating over a blurred, desaturated preview of the app.
> **Layout:** Background: app skeleton (sidebar, channel, task rows) blurred and faded. Centre card ~260px: gradient bolt logo, "Welcome to Height", "Task management tool for teams"; grey lower half with "Sign in with Google", "Sign in with Apple", "Or continue with email". Legal text under the card.
> **Palette:** `#FFFFFF`, `#F9FAFB` card footer, `#E3E5E8` borders, logo gradient pink→purple→blue.
> **Type:** Inter; title 16px semibold.
> **Components:** Two-tone card (identity top, actions bottom).
> **Why it works:** The blurred app behind tells users what they are about to enter.
> **Rebuild:** Background `filter:blur(6px) grayscale(.3) opacity(.5)`; card `rounded-xl shadow-xl ring-1 ring-black/5 overflow-hidden` + footer `bg-neutral-50 p-4 space-y-2`.

Source: [SaaSFrame: Height](https://www.saasframe.io/saas/height)


## Editors, builders and booking

*(Screenshot `sleek-saas-and-web-app-ui-references-56-pitch-slide-editor-with-toolbar-thumbnails-and-flo.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/6a38abc87e998f3a509d.webp -->

> [!example]- Spec: Pitch presentation editor
> **What:** Collaborative slide editor.
> **Layout:** Top bar: home, menu, deck name "Welcome to Pitch" (Private), centred tool group with icon+label (Text, Media, Shape, Sticker, Chart, Table, Embed, Record), right: avatars, bell, stats, Present, purple Share. Left: numbered slide thumbnails (selected with purple outline), "+ Add slide". Canvas: slide on light grey. Bottom floating pill bar: Slide style · Slide color · Background image · more. Right icon rail (comments, tasks, etc.).
> **Palette:** `#F8F8FA` canvas, `#FFFFFF` bars, `#6D5DFC` Share and selection (est.), `#B1A9BE` icons.
> **Type:** Pitch Sans (est.); labels 10px under icons.
> **Components:** Icon-over-label toolbar; floating context bar for the selected object.
> **Why it works:** Tools are grouped centrally; contextual options appear near the canvas, not in a heavy inspector.
> **Rebuild:** Toolbar `flex gap-4` of `button.flex.flex-col.items-center.text-[10px]`; context bar `fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-white shadow-lg px-3 h-10`.

Source: [SaaSFrame: Pitch](https://www.saasframe.io/saas/pitch)

*(Screenshot `sleek-saas-and-web-app-ui-references-57-loops-loop-builder-showing-a-vertical-flow-of-trig.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/21f3bf0a88e72196772a.webp -->

> [!example]- Spec: Loops email automation builder
> **What:** Email automation flow builder.
> **Layout:** Sidebar (orange Loops logo, Home, Templates, Campaigns, Loops selected, Transactional, Audience, Forms, Settings; Free Plan, Light/Dark). Header: emoji + "Untitled Loop", Exit, black Start. Segmented Build / Metrics. Canvas: vertical chain of pill nodes (Contact added selected, + add button, Timer, Audience filter, Send email, Loop completed) joined by thin grey arrows. Left floating inspector card for the selected node ("Contact added", explanation, Trigger Type select).
> **Palette:** `#FFFFFF`, `#F9FAFB` canvas, `#DEDEE0` connectors, `#111827` Start, `#F97316` brand orange (est.).
> **Type:** Inter 13px; node labels 12px semibold with icons.
> **Components:** Pill nodes; inspector floats next to canvas instead of a fixed right panel.
> **Why it works:** Linear flows shown vertically read top to bottom like a story; no node clutter.
> **Rebuild:** Flow `flex flex-col items-center gap-2`; node `rounded-md border bg-white px-3 h-8 text-xs font-semibold shadow-sm aria-selected:ring-2`.

Source: [SaaSFrame: Loops](https://www.saasframe.io/saas/loops)

*(Screenshot `sleek-saas-and-web-app-ui-references-58-zapier-zap-editor-with-ai-copilot-chat-canvas-and-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/9a57e6647c5cc0012c40.webp -->

> [!example]- Spec: Zapier editor with AI copilot
> **What:** Automation editor with an AI copilot, canvas and step config.
> **Layout:** Dark top bar (Zaps, breadcrumb, "Draft" badge, 110% zoom, Help). Toolbar: Undo, Test run, Publish. Left Copilot panel: user prompt bubble, "Worked for 9 seconds", plan card, purple "Sign in to Mailchimp", chat input with Build. Centre dotted canvas with step cards (numbered, app icon, title; selected with purple outline) linked by a line with "+" buttons. Right config panel: stepper Setup › Configure › Test, App field with "Change", Action event select, Account "Sign in", disabled "Add account to continue".
> **Palette:** `#F8F7F3` canvas, `#FFFEFA` panels, `#2B2622` top bar (est.), `#695BE8` purple selection (est.), `#FF4F00` brand orange.
> **Type:** Inter 13px; step titles 14px semibold.
> **Components:** AI chat that edits the canvas; disabled CTA explains what is missing.
> **Why it works:** AI, visual flow and form all show the same state, so users can switch modes freely.
> **Rebuild:** `grid grid-cols-[320px_1fr_400px] h-screen`; canvas dots `bg-[radial-gradient(#d6d3cd_1px,transparent_1px)] [background-size:16px_16px]`.

Source: [SaaSFrame: Zapier](https://www.saasframe.io/saas/zapier)

*(Screenshot `sleek-saas-and-web-app-ui-references-59-cal-com-booking-page-with-calendar-and-time-slots.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/33945d0e3175eef0545b.webp -->

> [!example]- Spec: Cal.com public booking page
> **What:** Public booking widget: host info, month calendar, time slots.
> **Layout:** Card ~780px, 3 columns: host (avatar, name, "30 Min Meeting", duration, Cal Video, timezone select), month calendar (available days as grey filled squares, selected day black with a dot), time slots for "Mon 16" with 12h/24h toggle and outlined slot buttons. Top-right: "Overlay my calendar" toggle and view switcher (month/week/column).
> **Palette:** `#F3F4F6` page, `#FFFFFF` card, `#E5E7EB` available days, `#111827` selected, `#D1D5DB` slot borders.
> **Type:** Inter / Cal Sans; event title 18px semibold; days 13px.
> **Components:** Availability encoded as filled vs empty day cells; slot list.
> **Why it works:** Three clear steps left to right; unavailable days fade out.
> **Rebuild:** Calendar `grid grid-cols-7 gap-1`; day `aspect-square rounded-md text-sm data-[available]:bg-neutral-100 data-[selected]:bg-neutral-900 data-[selected]:text-white`.

Source: [SaaSFrame: Cal.com](https://www.saasframe.io/saas/cal-com)

## Patterns across these references

| Pattern | Seen in | Use it for |
|---|---|---|
| Monochrome UI, white/black primary button | Cursor, Vercel, Resend, Clerk dashboard, Cal.com | Developer tools, anything that should feel "pro" |
| One owned hue for actions and charts | Mercury periwinkle, Linear indigo, Supabase green, Neon mint, Clerk purple | Consumer-facing SaaS and brands that need recognition |
| Grey shell + inset white content panel | Dub, Front, Superlist | Apps with 2-level navigation |
| Near-black tone ladder (`#0A0A0A` / `#141414` / `#1F1F1F`) | Cursor, Coolify, Resend, Trigger.dev | Dark mode without pure-black glare |
| Card with footer strip (help text left, action right) | Vercel settings, Neon billing | Every independent setting that saves on its own |
| Label-left / control-right rows in one card | Cursor settings, Clay, WinUI | Long settings lists |
| Visual radio thumbnails | Cal.com appearance, Linear onboarding | Theme, layout and style choices |
| ⌘K palette with groups and single-key shortcuts | Attio, Trigger.dev, Dub | Power users, any app with more than ~10 actions |
| Bar-in-row lists | Plausible, Maybe "weight" ticks | Ranked data without extra charts |
| Empty state inside the real frame | Sanity (table header kept), Clerk (dashed ghost card), Plane (skeleton cards) | First run and loading |
| Type-to-confirm for irreversible actions | Height, Vercel danger card | Deleting workspaces, projects, accounts |
| Live preview during setup | Clerk (sign-in component), Neon (globe), Dub (QR + link preview) | Onboarding and create forms |
| "Draft saved" / autosave status | Dub create link | Long forms and editors |

## Worked example
**Rebuild the Vercel-style settings card pattern (image a12) plus Cursor's row layout (a02) as the settings page of an example uptime-monitoring SaaS, dark mode.** Chosen because settings are on every app and this pattern is the clearest "sleek" settings layout in this note.

**Layout:** sidebar 220px (Overview, Monitors, Alerts, Settings selected); content `max-w-3xl`; H1; stacked cards with 24px gaps. Card 1 "Workspace name" (input + footer "Used on status pages." + Save). Card 2 "Notifications" as rows (label + description left, switch right). Card 3 "Delete workspace" (danger border, footer with red button that opens a type-to-confirm dialog).

**Tokens:** `--bg:#0A0A0A; --panel:#141414; --card:#1A1A1A; --footer:#111111; --border:#262626; --text:#EDEDED; --muted:#8F8F8F; --accent:#FFFFFF; --danger:#E5484D`.

Not run — check before use.
```html
<main class="min-h-screen bg-[#0A0A0A] text-[#EDEDED] antialiased">
  <div class="mx-auto grid max-w-6xl grid-cols-[220px_1fr] gap-10 px-6 py-10">
    <nav aria-label="Settings" class="space-y-1 text-sm">
      <a class="block rounded-md px-2 py-1.5 text-[#8F8F8F] hover:bg-white/5 hover:text-white" href="/monitors">Monitors</a>
      <a class="block rounded-md px-2 py-1.5 text-[#8F8F8F] hover:bg-white/5 hover:text-white" href="/alerts">Alerts</a>
      <a aria-current="page" class="block rounded-md bg-white/10 px-2 py-1.5 text-white" href="/settings">Settings</a>
    </nav>

    <section class="max-w-3xl space-y-6">
      <h1 class="text-2xl font-semibold tracking-tight">Settings</h1>

      <form class="overflow-hidden rounded-lg border border-[#262626] bg-[#1A1A1A]">
        <div class="space-y-3 p-6">
          <h2 class="text-base font-semibold">Workspace name</h2>
          <p class="text-sm text-[#8F8F8F]">Shown on your public status pages.</p>
          <input name="name" value="Example Co"
                 class="h-9 w-full max-w-sm rounded-md border border-[#262626] bg-[#0A0A0A] px-3 text-sm outline-none focus:border-white/40 focus:ring-2 focus:ring-white/10">
        </div>
        <div class="flex items-center justify-between border-t border-[#262626] bg-[#111111] px-6 py-3">
          <p class="text-xs text-[#8F8F8F]">Up to 32 characters.</p>
          <button class="h-8 rounded-md bg-white px-3 text-sm font-medium text-black hover:bg-white/90 disabled:opacity-40">Save</button>
        </div>
      </form>

      <div class="divide-y divide-[#262626] rounded-lg border border-[#262626] bg-[#1A1A1A]">
        <label class="flex items-center justify-between gap-6 px-6 py-4">
          <span><span class="block text-sm font-medium">Email alerts</span>
                <span class="block text-xs text-[#8F8F8F]">Send an email when a monitor goes down.</span></span>
          <input type="checkbox" role="switch" checked class="peer sr-only">
          <span aria-hidden="true" class="relative h-5 w-9 rounded-full bg-[#3A3A3A] transition-colors duration-150 peer-checked:bg-white
                after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-[#0A0A0A] after:transition-transform after:duration-150 peer-checked:after:translate-x-4"></span>
        </label>
        <label class="flex items-center justify-between gap-6 px-6 py-4">
          <span><span class="block text-sm font-medium">Weekly report</span>
                <span class="block text-xs text-[#8F8F8F]">Uptime summary every Monday.</span></span>
          <input type="checkbox" role="switch" class="peer sr-only">
          <span aria-hidden="true" class="relative h-5 w-9 rounded-full bg-[#3A3A3A] transition-colors duration-150 peer-checked:bg-white
                after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-[#0A0A0A] after:transition-transform after:duration-150 peer-checked:after:translate-x-4"></span>
        </label>
      </div>

      <div class="overflow-hidden rounded-lg border border-red-900/60 bg-[#1A1A1A]">
        <div class="space-y-2 p-6">
          <h2 class="text-base font-semibold">Delete workspace</h2>
          <p class="text-sm text-[#8F8F8F]">Removes all monitors, alerts and history. This cannot be undone.</p>
        </div>
        <div class="flex justify-end border-t border-red-900/60 bg-red-950/20 px-6 py-3">
          <button type="button" onclick="document.getElementById('confirm').showModal()"
                  class="h-8 rounded-md bg-[#E5484D] px-3 text-sm font-medium text-white">Delete workspace</button>
        </div>
      </div>
    </section>
  </div>

  <dialog id="confirm" class="w-[420px] rounded-xl border border-[#262626] bg-[#141414] p-6 text-[#EDEDED] backdrop:bg-black/70">
    <form method="dialog" class="space-y-4">
      <h2 class="text-base font-semibold">Delete "Example Co"?</h2>
      <p class="text-sm text-[#8F8F8F]">Type <b class="text-white">example-co</b> to confirm.</p>
      <input id="slug" autocomplete="off" class="h-9 w-full rounded-md border border-[#262626] bg-[#0A0A0A] px-3 text-sm"
             oninput="del.disabled = this.value !== 'example-co'">
      <div class="flex justify-end gap-2">
        <button value="cancel" autofocus class="h-8 rounded-md border border-[#262626] px-3 text-sm">Cancel</button>
        <button id="del" value="delete" disabled class="h-8 rounded-md bg-[#E5484D] px-3 text-sm font-medium text-white disabled:opacity-40">Delete</button>
      </div>
    </form>
  </dialog>
</main>
```
**Adapting it:** in WPF/WinUI use CommunityToolkit `SettingsCard` for the rows and a `ContentDialog` with `IsPrimaryButtonEnabled` bound to the typed text. For a light theme swap the ladder to `#FFFFFF` card, `#FAFAFA` footer, `#EAEAEA` border, black primary button. Token files: [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].

## FAQ
**Why do so many sleek apps avoid colour?**
Colour is a signal. If only statuses, charts and the main action are coloured, users see them instantly. See the colour rules in [[What Makes a UI Feel Sleek - Patterns and Recipes]].

**Light or dark by default?**
Developer tools in this note ship dark-first (Cursor, Resend, Supabase, Coolify); business tools ship light-first (Attio, Mercury, Cal.com, Dub). Offer both and follow the OS setting (`prefers-color-scheme`).

**How dense should tables be?**
32px rows and 13px text (Attio) is the sleek default for data apps; 40–44px rows for consumer apps. Keep grid lines at ~5–8% contrast.

**What makes an empty state good?**
Say what the feature gives you, show where things will appear (real header, ghost card or skeleton), and give one primary action plus at most one alternative (Neon: Create / Import).

**Should onboarding ask questions?**
Only if the answers change the product (Attio proposes a data model; Plain routes support). Always show progress and allow skipping non-essential steps.

**Modal, side sheet or full page?**
Small confirmations: modal (Supabase). Multi-field create with context needed: side sheet (Infisical). Money or multi-step: full page with a stepper (Mercury).

**How do I make a command palette feel fast?**
Open in under 100ms, filter on every keystroke, group results, show shortcuts, keep the last query. Behaviour checklist: [[UI Component Behaviour Specs - Navigation, Overlays and Data]].

## Pitfalls
- **Copying the dark palette with pure black cards.** `#000` cards on `#000` page lose depth. Fix: page `#0A0A0A`, panel `#141414`, card `#1A1A1A`–`#1F1F1F`.
- **Grey text too faint.** `#6B6B6B` on `#141414` fails WCAG AA for body text. Fix: secondary text at least `#8F8F8F` on dark, `#6B7280` on white; check with [[Accessibility Checklist]].
- **Coloured buttons everywhere.** Fix: one primary per view; others ghost or outline.
- **Destructive actions with a single click.** Fix: type-to-confirm for irreversible, plain confirm for reversible, undo toast for soft deletes.
- **Settings that save on change with no feedback.** Fix: per-card Save (Vercel) or an explicit "Saved" toast.
- **Gated features hidden entirely.** Fix: show them locked (Plane's lock icons) so users know what upgrading gives.
- **Keyboard shortcuts that are not shown anywhere.** Fix: print them in palettes, menus, tooltips and buttons.

## Unverified / changes fast
- Screens reflect each product on the date SaaSFrame or the README captured it; current UIs may differ. Prices and plan names visible in images are not current pricing.
- Font identification (Cal Sans, Geist, Circular, Sohne) is by eye unless the product documents it; marked "(est.)" where it matters.
- Accent hex values marked "(est.)" were read by eye from small UI elements.
- SaaSFrame image URLs (`media.saasframe.io`) loaded without a referrer on 2026-11-30; hot-link policy not stated on the site (**unverified**).

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — settings, onboarding, sign-in, dashboard and admin table blueprints.
- [[UI Component Behaviour Specs - Inputs and Selection]] — switches, segmented controls, selects.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — command palette, dialogs, drawers, toasts, data grid, empty states.
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] — app shell and KPI tile specs.
- Open-source code to study: Plane (github.com/makeplane/plane), Cal.com (github.com/calcom/cal.com), Dub (github.com/dubinc/dub), Supabase Studio (github.com/supabase/supabase), Coolify, Plausible, Trigger.dev, Maybe. Check each licence before copying (several are AGPL).

## Sources
- SaaSFrame product pages, e.g. https://www.saasframe.io/saas/linear, /saas/cursor, /saas/attio, /saas/mercury, /saas/cal-com, /saas/dub, /saas/neon — screen images and labels (checked 2026-11-30).
- GitHub READMEs: makeplane/plane, supabase/supabase, coollabsio/coolify, plausible/analytics, triggerdotdev/trigger.dev, maybe-finance/maybe — screenshots (checked 2026-11-30).
- Hex values: median-cut colour count of each downloaded image (2026-11-30); accents by eye where marked.

## Related
- [[UI References MOC]] · [[Sleek Landing Page and Marketing Site References]] · [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]]
- [[Web and SaaS UI References]] · [[Dashboard and Settings Screen References]] · [[UI Inspiration Galleries]]
- [[Visual Design Fundamentals]] · [[Design Systems and Tokens]] · [[Dark Mode, Glass and Neon Styles Done Right]] · [[Tailwind CSS v4 and Component Libraries]]
- [[AI Chat and Assistant Interface References]] · [[Browser Extension UI References]]
