---
created: 2026-11-30
updated: 2026-11-30
tags: [ui-reference, landing-page, marketing-site, pricing-page, web-saas]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "58 marketing-site references from products praised for sleek design (Linear, Vercel, Raycast, Resend, Clerk, Supabase, Cal.com, Dub, Framer, Cursor, Stripe, Attio, Mercury, Neon and more): dark and light heroes, interactive demos, bento and feature grids, 13 pricing pages, testimonials, a changelog, CTAs, footers and full-page section rhythm, each with a written spec and Tailwind rebuild hints."
use-when: ["building a landing page, product site or download page that should look premium", "designing a pricing page", "choosing a hero style (dark glow, light editorial, product-first, prompt-first)", "laying out feature bentos, testimonial walls, changelog entries or footers", "deciding the section order of a long marketing page"]
stack: [html, css, tailwind, nextjs, framer]
level: intermediate
verified: 2026-11-30
---

# Sleek Landing Page and Marketing Site References

Marketing pages of products whose sites are regularly featured in design galleries (SaaSFrame, SaaS Landing Page, Godly/Recent, Land-book). The in-app screens of the same products are in [[Sleek SaaS and Web App UI References]]; the rules behind them are in [[What Makes a UI Feel Sleek - Patterns and Recipes]]. Part of [[UI References MOC]].

Every image has a collapsed **Spec** callout (What, Layout, Palette, Type, Components, Why it works, Rebuild). Hex values come from a colour count of each image; small accents are "(est.)". Prices and plan names in screenshots are what the gallery captured, not current pricing.

> [!summary] TL;DR
> - **Two winning hero families:** dark (near-black `#08090A`–`#0A0A0A` + one radial glow in the brand hue + white button: Linear, Raycast, Resend, Supabase, Neon) and light/warm (white or off-white `#F7F7F4`–`#FCFAF8` + black pill button: Vercel, Cursor, Cal.com, Dub, Attio, Plain).
> - **The product is the hero image.** Real UI (tilted, framed, or live and clickable) beats illustration; the best go further with a working demo (Height "Try it live") or a prompt box as the CTA (Framer AI).
> - **Headlines are short, tight and big:** 48–96px, letter-spacing -0.02 to -0.05em, line-height 1.0–1.1, max 2 lines; a gradient or second colour on one phrase only.
> - **Pricing:** 3–4 plans, one highlighted by inversion (Cal.com dark card), tint (Linear column) or a ring (Attio), billing toggle with the saving stated, seat maths under the price, plus a comparison table further down.
> - **Rhythm:** hero → logos → 3–6 feature sections (heading + real UI) → bento → testimonials → changelog → final CTA repeating the hero buttons → mega-footer (status pill, theme switch).

## Use this note when
- You are building or redesigning a landing, product, download, pricing or changelog page.
- You need concrete section specs to brief a designer or an AI.
- Read instead: [[Web and SaaS UI References]] for more 2026 gallery pages (Enclose, Ardia, telli, Symmetry) and Dribbble concepts; [[UI Inspiration Galleries]] for where to find more; [[Web Apps and PWAs Build Guide]] for building and shipping the site.

## How the pages were chosen
- Products repeatedly praised for site design; section crops from SaaSFrame (hero, pricing, bento, testimonial, footer, changelog sections) and two full-length captures from SaaS Landing Page to show section rhythm.
- None of these images duplicate [[Web and SaaS UI References]] or [[UI Inspiration Galleries]].

## Hero sections: dark

*(Screenshot `sleek-landing-page-and-marketing-site-references-01-linear-homepage-hero-with-tilted-product-screensho.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/9229c2e1c8c460331815.webp -->

> [!example]- Spec: Linear landing hero
> **What:** Product-tool hero: left-aligned claim, one CTA, perspective product shot.
> **Layout:** Floating nav container (rounded 12px, 1px border) centred at top: logo, 7 text links, "Log in" with an "L" key hint, white "Sign up". Hero left-aligned in a ~1000px container: H1 2 lines, 2-line sub, small white "Start building" button. Product screenshot (inbox + issue view) tilted in 3D (rotateX + rotateZ) and fading into the background toward the bottom-right.
> **Palette:** `#08090A` page, `#111214` / `#18181A` app surfaces, `#F7F8F8` headline, `#8A8F98` sub (est.), `#FFFFFF` button.
> **Type:** Inter Display / Linear's custom grotesk; H1 ~56px semibold, letter-spacing -0.02em, line-height 1.1; sub 17px.
> **Components:** Key hint in nav button; perspective screenshot with mask fade.
> **Why it works:** The headline is short and literal; the tilted UI adds depth without a single illustration.
> **Rebuild:** Screenshot `transform:perspective(2000px) rotateX(25deg) rotateZ(-8deg);mask-image:linear-gradient(to bottom right,#000 40%,transparent 80%)`. H1 `text-5xl md:text-6xl font-semibold tracking-tight`.

Source: [SaaSFrame: Linear](https://www.saasframe.io/saas/linear)

*(Screenshot `sleek-landing-page-and-marketing-site-references-02-raycast-homepage-hero-with-glass-launcher-window-a.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/fc03c7318068f5c0b902-960.webp -->

> [!example]- Spec: Raycast hero with gradient word
> **What:** Desktop-app download hero with the real launcher UI as centrepiece.
> **Layout:** Nav (logo, Store, Developer, Teams New, Pricing, Blog; Log in, Download pill). Centre: a glass launcher window (search "Search for apps and commands...", Calendar Events and Suggestions groups with icons and "Command" labels), under it H1 2 lines with the first word in a red-to-magenta italic gradient, 2-line sub, light "Download for Mac" button with inner shadow, meta line "v1.39.0 | macOS 10.15+ | Install via Homebrew".
> **Palette:** `#06020D` page, `#260B29` / `#3B1939` purple glow, `#FF6363` → `#E040A0` gradient (est.), `#FFFFFF` text, `#9C8FA6` sub (est.).
> **Type:** Inter; H1 ~64px bold; sub 16px; meta 11px.
> **Components:** Radial glow behind the product; version and requirements line under the CTA.
> **Why it works:** The product is the hero; the meta line answers "will it run on my Mac" before anyone asks.
> **Rebuild:** Glow `background:radial-gradient(60% 50% at 50% 30%,#3B1939 0%,#06020D 70%)`; gradient text `bg-gradient-to-r from-[#FF6363] to-[#E040A0] bg-clip-text text-transparent italic`.

Source: [SaaSFrame: Raycast](https://www.saasframe.io/saas/raycast)

*(Screenshot `sleek-landing-page-and-marketing-site-references-03-resend-homepage-hero-with-3d-glowing-cube.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/33d0d5ecdacc7768e3db-960.webp -->

> [!example]- Spec: Resend hero with 3D cube
> **What:** Developer API hero, left text and a 3D object.
> **Layout:** Nav: wordmark left, Docs / Blog / Customers / Pricing centred, "Login →" bordered ghost and white "Sign up" right. Left: H1 2 lines with a vertical white-to-grey gradient on the text, 2-line sub, "Press [S] to sign up" with a keycap. Right: 3D glass cube with glowing purple and white faces.
> **Palette:** `#06050C` → `#0E0C0F` page, `#73647B` sub, `#B56CFF` cube glow (est.), `#FFFFFF`.
> **Type:** Inter Display / ABC Favorit-style; H1 ~56px medium, tight; sub 15px.
> **Components:** Keyboard shortcut as CTA (press S); gradient-filled text.
> **Why it works:** For developers, a keyboard shortcut is both a CTA and a signal of craft.
> **Rebuild:** Text gradient `bg-gradient-to-b from-white to-neutral-500 bg-clip-text text-transparent`. Keycap `kbd.inline-grid.place-items-center.size-5.rounded.bg-white/10.text-[11px]`. Listen for `keydown` "s" when no input is focused.

Source: [SaaSFrame: Resend](https://www.saasframe.io/saas/resend)

*(Screenshot `sleek-landing-page-and-marketing-site-references-04-supabase-homepage-hero-with-white-and-green-two-li.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/33b8a91ddde78dfc523a.webp -->

> [!example]- Spec: Supabase two-tone hero
> **What:** Dev platform hero with a two-colour headline and framework logos.
> **Layout:** Nav (green bolt logo, Product and Developers dropdowns, Pricing, Docs, Blog; "Star us on GitHub", Sign in, green "Start your project"). Faint particle constellation background. Centred H1: line 1 white "Build in a weekend", line 2 green "Scale to millions"; 3-line sub; green CTA + outlined "Documentation" with book icon; "Works seamlessly with 20+ frameworks" + row of grey framework logos.
> **Palette:** `#0A0C0E` / `#171819` page, `#3ECF8E` green, `#EDEDED` text, `#8F8F8F` sub.
> **Type:** Custom grotesk (est. Circular); H1 ~64px regular weight.
> **Components:** Two-colour headline split by line; framework logo row as trust.
> **Why it works:** Promise and payoff in one glance (weekend vs millions); regular-weight type looks confident, not shouty.
> **Rebuild:** `<h1 class="text-6xl font-normal tracking-tight">Build in a weekend<br><span class="text-[#3ECF8E]">Scale to millions</span></h1>`.

Source: [SaaSFrame: Supabase](https://www.saasframe.io/saas/supabase)

*(Screenshot `sleek-landing-page-and-marketing-site-references-05-neon-homepage-hero-with-glitchy-green-light-streak.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/8adf189158f7f1cbae35.webp -->

> [!example]- Spec: Neon hero with light streaks
> **What:** Infrastructure hero with a moody abstract photo-like background.
> **Layout:** Dithered pixel announcement bar on top. Nav: logo, dropdowns, Discord and GitHub count "23.4k", outlined Log in, white Sign up. Hero image: vertical blurred green light columns with one bright white-orange streak. Bottom-left text block: mono eyebrow, H1 2 lines with a dotted underline on a term, white "Get started" pill + outlined "Read the docs". Hairline, then a grey logo strip.
> **Palette:** `#000000`, `#11231E` green dark, `#607A6D` muted green, `#00E599` brand accent (est.), `#FFFFFF`.
> **Type:** Inter / custom; eyebrow 10px mono uppercase; H1 ~40px regular.
> **Components:** Dotted underline for a defined term (tooltip on hover); pill buttons.
> **Why it works:** Text bottom-left over atmospheric art reads like a film poster; still one clear CTA.
> **Rebuild:** Term `border-b border-dotted border-white/60 cursor-help`; streak effect: CSS `linear-gradient` columns + `filter:blur(8px)` or a video loop.

Source: [SaaSFrame: Neon](https://www.saasframe.io/saas/neon)

*(Screenshot `sleek-landing-page-and-marketing-site-references-06-linear-careers-page-hero-with-concentric-purple-ri.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/c186eea76c5ec3358515-960.webp -->

> [!example]- Spec: Linear careers hero with concentric rings
> **What:** Brand hero for a careers page.
> **Layout:** Indigo "CAREERS" eyebrow, H1 3 lines centred, small indigo "See open positions" button, then concentric rings radiating from a glowing logo orb at the bottom centre.
> **Palette:** `#060508` page, `#1A0E3B` / `#100A26` rings, `#5E6AD2` button and glow, `#FFFFFF`.
> **Type:** Inter Display; H1 ~44px bold, line-height 1.15.
> **Components:** Ring rays built from stacked radial gradients.
> **Why it works:** One abstract motif in brand colour makes a text-only page feel premium.
> **Rebuild:** `background:repeating-radial-gradient(circle at 50% 100%,#1A0E3B 0 60px,#0D0820 60px 120px)` plus a centred `box-shadow:0 0 120px #5E6AD2` orb.

Source: [SaaSFrame: Linear](https://www.saasframe.io/saas/linear)

*(Screenshot `sleek-landing-page-and-marketing-site-references-07-attio-developer-platform-hero-with-grid-lines-and-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/c095403f079240226edd-960.webp -->

> [!example]- Spec: Attio developers hero (dark grid)
> **What:** Developer sub-brand hero.
> **Layout:** Black announcement bar, dark nav, hero on `#0F0F0F` with faint square grid lines; left: mono eyebrow "[ DEVELOPER PLATFORM ]", H1 "Dream. Code. Ship." ~40px, 2-line sub, grey "View docs" + outline "Browse apps" small buttons; right: wireframe 3D logo in thin lines.
> **Palette:** `#101010`, `#1C1C1C` grid lines, `#3F3F40` borders, `#FFFFFF`.
> **Type:** Inter; eyebrow mono 10px with square brackets.
> **Components:** Bracketed mono eyebrow, small rectangular buttons.
> **Why it works:** A developer page that looks like a blueprint; brackets and mono signal "technical".
> **Rebuild:** Grid `bg-[linear-gradient(#1c1c1c_1px,transparent_1px),linear-gradient(90deg,#1c1c1c_1px,transparent_1px)] bg-[size:64px_64px]`.

Source: [SaaSFrame: Attio](https://www.saasframe.io/saas/attio)


## Hero sections: light

*(Screenshot `sleek-landing-page-and-marketing-site-references-08-vercel-homepage-hero-with-huge-headline-over-a-rai.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/b8d5b4fdfad8ede146d1.webp -->

> [!example]- Spec: Vercel "What will you ship?" hero
> **What:** Platform hero with a giant headline over a generative graphic.
> **Layout:** Nav (logo, Features dropdown, Docs, Templates, Integrations, Customers, Enterprise, Pricing; Contact, Log In, black Sign Up). Announcement strip with conference logo and "Get your ticket ›" chip. Framed hero area with "+" crosshair corners: H1 one line ~96px over a radiating rainbow line burst with a 3D triangle; below, a 2-column row: sub-paragraph left, "Start Deploying" black pill (triangle icon) + "Get a Demo" white pill right.
> **Palette:** `#FAFAFA`, `#000000`, burst colours peach `#F8B4A0`, mint `#A4FEDE`, yellow (est.).
> **Type:** Geist; H1 ~96px bold, letter-spacing -0.05em.
> **Components:** Crosshair corner marks (design-grid motif); pill buttons.
> **Why it works:** Extreme size contrast (96px vs 16px) and a single graphic make the page instantly recognisable.
> **Rebuild:** Corners: absolutely positioned `+` glyphs or 1px lines; H1 `text-[clamp(48px,9vw,112px)] font-bold tracking-[-0.05em] leading-none`.

Source: [SaaSFrame: Vercel](https://www.saasframe.io/saas/vercel)

*(Screenshot `sleek-landing-page-and-marketing-site-references-09-clerk-homepage-hero-with-tabs-and-a-real-sign-up-c.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/5078d5bbc893a4f32c95.webp -->

> [!example]- Spec: Clerk hero with live component demo
> **What:** Developer product hero showing the real UI component in tabs.
> **Layout:** Black top strip "Configure Clerk with your agent | Install the MCP ›". White floating nav bar. Left-aligned H1 2 lines, sub; right a dark pill "Copy prompt" with agent logos. Tabs row (User Authentication active with dot, Multi-tenancy, Enterprise Authentication, Agent Authentication). Demo area: the real "Create your account" card (Google with "Last used" tag, GitHub, email, password) with ghosted secondary cards around it.
> **Palette:** `#FFFFFF`, `#0D0D0E` text and strip, `#F4F4F6` tab track, `#6C47FF` brand (est.), `#CFD0D0` borders.
> **Type:** Inter / Geist; H1 ~48px bold, -0.03em.
> **Components:** Tabs that switch the live demo; "Copy prompt" for AI coding agents.
> **Why it works:** Shows exactly what you will ship; the agent prompt is a 2026-era CTA for AI-assisted developers.
> **Rebuild:** Tabs `role="tablist"` with `aria-selected`; demo `relative` with side cards `opacity-40 scale-95 blur-[1px]`.

Source: [SaaSFrame: Clerk](https://www.saasframe.io/saas/clerk)

*(Screenshot `sleek-landing-page-and-marketing-site-references-10-cal-com-homepage-hero-with-photo-and-clock-chips-i.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/764b700da0a312824cfa.webp -->

> [!example]- Spec: Cal.com hero with inline images in headline
> **What:** Scheduling hero where small images and chips sit inside the headline.
> **Layout:** Floating rounded nav (dropdowns, avatars + "Talk to sales", Sign in, black "Get started"). "NEW | Cal.com launches v7" chip. H1 2 lines ~72px with an inline rounded photo pill, an inline clock chip and a floating "Intro call 30m ✓ Booked" tag. Sub. Two large buttons: black "Sign up with Google", white "Sign up with Microsoft". Fine print with an agents link. Below: a Safari window mock with the app.
> **Palette:** `#FFFFFF`, `#111111`, `#F7F7F7` chips, `#B4B5B0` borders, `#22C55E` booked tick (est.).
> **Type:** Cal Sans; H1 ~72px bold, -0.04em, line-height 1.
> **Components:** Inline media in headline; provider-first CTAs.
> **Why it works:** The headline itself demonstrates the product (people + time + booked).
> **Rebuild:** Inline image `<img class="inline-block h-[0.8em] w-[1.6em] rounded-xl object-cover align-[-0.1em]">`.

Source: [SaaSFrame: Cal.com](https://www.saasframe.io/saas/cal-com)

*(Screenshot `sleek-landing-page-and-marketing-site-references-11-dub-homepage-hero-with-product-chips-on-a-curved-l.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/47bc46aa446386b01c16.png -->

> [!example]- Spec: Dub hero with product tabs
> **What:** Multi-product SaaS hero with product switcher chips above a dashboard.
> **Layout:** White with faint grid; nav (Product, Solutions, Resources dropdowns, Customers, Pricing; Log in, black Sign up). Chip "Introducing our Startup Program | Learn more ↗". H1 ~44px regular weight, 2-line sub, black "Start for free" + white "Get a demo". Product chips (Affiliate Programs purple icon, Conversion Analytics green, Short Links orange) sit on a curved grey "ledge" shape; dashboard screenshot below.
> **Palette:** `#FFFFFF`, `#F3F1F1` ledge, `#171717`, product icon colours purple `#8B5CF6`, green `#22C55E`, orange `#F97316` (est.).
> **Type:** Satoshi / Inter; H1 ~44px medium.
> **Components:** Ledge (a wide shape with rounded upward corners) holding tabs.
> **Why it works:** One page sells three products; the chips act as tabs for the screenshot.
> **Rebuild:** Ledge `rounded-t-[48px] bg-neutral-100 pt-6` with a mask for the concave corners; chips `rounded-full bg-white shadow-sm px-3 h-8 text-sm`.

Source: [SaaSFrame: Dub](https://www.saasframe.io/saas/dub)

*(Screenshot `sleek-landing-page-and-marketing-site-references-12-cursor-homepage-hero-with-desktop-app-over-an-oil-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/c3927a94145a05829a9e.webp -->

> [!example]- Spec: Cursor hero on warm off-white
> **What:** Understated AI editor hero: small headline, big product image.
> **Layout:** Nav: wordmark, Models / Product / Enterprise / Pricing / Resources, Sign in, outlined "Contact sales", black "Download". Left-aligned H1 just ~28px over 2 lines, black pill "Download for Linux ↓" (OS-detected) + grey "Request a demo →". Large image: Cursor Desktop window (agent list, chat, browser preview) plus a "Cursor CLI" window floating over an oil-painting landscape.
> **Palette:** `#F7F7F4` page, `#EEEEEB` buttons, `#26251E` text (est.), painting tones `#A8A19A`.
> **Type:** Custom grotesk ~28px regular; body 14px.
> **Components:** OS-aware download button; product shot over fine-art backdrop.
> **Why it works:** Restraint (small headline) signals confidence; the painting makes a technical product feel cultured.
> **Rebuild:** Detect OS via `navigator.userAgentData?.platform ?? navigator.platform`; backdrop `bg-[url(painting.jpg)] bg-cover rounded-xl p-10`.

Source: [SaaSFrame: Cursor](https://www.saasframe.io/saas/cursor)

*(Screenshot `sleek-landing-page-and-marketing-site-references-13-attio-homepage-hero-with-centred-headline-and-ai-a.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/0042948d1b1b6b51bb4a.webp -->

> [!example]- Spec: Attio hero with app preview
> **What:** CRM hero with a centred claim and the app's AI home screen below.
> **Layout:** Black announcement bar; white nav with "Open Attio" outlined; chip "GTM lessons from ... ›"; H1 one line ~48px; 2-line sub; "Talk to sales" outline + black "Start for free"; app window: sidebar, "Good morning, Alex", prompt box with suggestion chips.
> **Palette:** `#FFFFFF`, `#0A0A0A`, `#EFF1FA` app tint, `#266DF0` send button (est.).
> **Type:** Inter Display; H1 ~48px semibold, -0.03em.
> **Components:** Thin window chrome (traffic lights) on the screenshot.
> **Why it works:** Black + white + one blue; the product greeting makes it personal.
> **Rebuild:** Window `rounded-xl border shadow-[0_30px_80px_-20px_rgba(0,0,0,.25)]` with a 32px top bar of three 10px dots.

Source: [SaaSFrame: Attio](https://www.saasframe.io/saas/attio)

*(Screenshot `sleek-landing-page-and-marketing-site-references-14-height-homepage-hero-with-multi-colour-gradient-he.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/12dec7c88c105d442f87.webp -->

> [!example]- Spec: Height hero with gradient first line
> **What:** Project tool hero, two-line headline with gradient first line.
> **Layout:** Nav (logo, Product, Pricing, Blog, About us, Request demo, Log in, Sign up). Centred H1: line 1 gradient pink→purple→teal, line 2 dark navy; sub; black "Start for free →"; "Trusted by fast-growing companies" + 8 logos in a row.
> **Palette:** `#F7F7F9` page, `#E040A0` → `#7B61FF` → `#0EA5A4` gradient (est.), `#0F1A2E` navy.
> **Type:** Inter Display Black ~56px, -0.03em.
> **Components:** Logo row directly under CTA.
> **Why it works:** Gradient only on the key phrase; rest is calm.
> **Rebuild:** `bg-gradient-to-r from-pink-500 via-violet-500 to-teal-500 bg-clip-text text-transparent`.

Source: [SaaSFrame: Height](https://www.saasframe.io/saas/height)

*(Screenshot `sleek-landing-page-and-marketing-site-references-15-mercury-homepage-hero-with-email-field-and-isometr.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/85f6c8e65ee16e76e6ae.webp -->

> [!example]- Spec: Mercury hero with isometric cards
> **What:** Fintech hero with inline email capture and an exploded isometric UI.
> **Layout:** Nav with dropdowns, Log In, periwinkle "Open Account" pill. Left: H1 2 lines ~56px light weight, sub, email input + "Open Account" pill + outlined "Contact Sales", legal disclaimer in small text. Right: isometric stack of white UI cards (balances, debit card, charts).
> **Palette:** `#D3D6E8` page, `#F0F1F8` cards, `#5266EB` CTA (est.), `#1F1F2E` text, `#85869A` muted.
> **Type:** Arcadia / light grotesk; H1 weight 300.
> **Components:** Inline email + CTA; regulatory note in-hero.
> **Why it works:** Light-weight type and pale lavender feel trustworthy and calm for money.
> **Rebuild:** H1 `font-light tracking-tight`; isometric `transform:rotateX(55deg) rotateZ(-45deg)` on a group of cards.

Source: [SaaSFrame: Mercury](https://www.saasframe.io/saas/mercury)

*(Screenshot `sleek-landing-page-and-marketing-site-references-16-campsite-homepage-hero-with-heavy-headline-and-ora.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/26625463d825114706e5-960.webp -->

> [!example]- Spec: Campsite hero with gradient button
> **What:** Team tool hero: heavy headline, wide gradient button, app screenshot.
> **Layout:** Minimal nav (logo, Log in, black Sign up). Chip with red "NEW" + "Campsite's $2.6m seed round →". H1 2 lines ~56px heavy, tight. Wide orange-red gradient "Get started" button (~210px). Fine print "30-day free trial — no credit card required." Screenshot of the app feed.
> **Palette:** `#FAFAFA`, `#E8553E` → `#D9472F` button (est.), `#111111`.
> **Type:** Inter Display Black; H1 -0.04em.
> **Components:** Fine print removing risk right under the CTA.
> **Why it works:** Every word is about the product; the button colour is the only colour.
> **Rebuild:** Button `bg-gradient-to-b from-[#F06A50] to-[#D9472F] shadow-[inset_0_1px_0_rgba(255,255,255,.3),0_1px_2px_rgba(0,0,0,.2)] rounded-lg h-11 w-56 text-white font-semibold`.

Source: [SaaSFrame: Campsite](https://www.saasframe.io/saas/campsite)

*(Screenshot `sleek-landing-page-and-marketing-site-references-17-plain-homepage-hero-with-regular-weight-navy-headl.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/3c763fc71ff738613a76.webp -->

> [!example]- Spec: Plain hero on warm off-white
> **What:** Support-tool hero with editorial calm.
> **Layout:** Off-white page with faint circular line art; nav with navy "Sign in". Chip "✦ Latest | Composer Improvements →". H1 2 lines ~52px regular, navy; 2-line sub; navy "Sign In ›" + text "Book a Demo ›"; app screenshot cropped at the fold.
> **Palette:** `#FCFAF8` page, `#1F2937` navy, `#F97316` "Latest" (est.), `#BABBBE` lines.
> **Type:** Inter / custom; H1 weight 400, -0.02em.
> **Components:** "Latest" changelog chip in hero.
> **Why it works:** Regular-weight headlines read as considered; changelog chip proves the product moves.
> **Rebuild:** Chip `inline-flex gap-2 rounded-full border px-3 h-7 text-xs` + `span.text-orange-500`.

Source: [SaaSFrame: Plain](https://www.saasframe.io/saas/plain)

*(Screenshot `sleek-landing-page-and-marketing-site-references-18-sanity-homepage-hero-with-mono-nav-orange-and-blac.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/5f655f4f7e62feab568c-960.webp -->

> [!example]- Spec: Sanity hero with dither buttons
> **What:** Content platform hero with a technical, print-like style.
> **Layout:** Mono uppercase nav, orange "DASHBOARD →" pill and outlined "ASK AGENT". Faint ruler/grid lines. Mono announcement. H1 2 lines ~48px regular. Sub. Two large rectangular buttons: orange-red "Start building" and black "Watch demo" with dithered pixel shadows. Mono snippets "npm create sanity@latest" with copy icon and "ASK AGENT: ...". Logo grid and stats cells (50k, 98%, 80h) with dithered backgrounds.
> **Palette:** `#FFFFFF`, `#FF4F12` orange (est.), `#0B0B0B`, `#D0CECD` rules.
> **Type:** Waldenburg / grotesk for H1 (est.); IBM Plex Mono-style for nav and labels.
> **Components:** Dither shadows; copyable CLI command as a secondary CTA.
> **Why it works:** Distinctive without gradients; the CLI line gives developers a zero-click start.
> **Rebuild:** Dither shadow `box-shadow:4px 4px 0 0 #000` plus a `background-image` checker pattern on a pseudo-element.

Source: [SaaSFrame: Sanity](https://www.saasframe.io/saas/sanity)


## Product demos and interactive heroes

*(Screenshot `sleek-landing-page-and-marketing-site-references-19-framer-ai-hero-with-glass-prompt-input-on-purple-g.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/0858ddaa9e0d009e77cb-960.webp -->

> [!example]- Spec: Framer AI hero with prompt input
> **What:** AI product hero where the CTA is a prompt box.
> **Layout:** Nav with blue "Sign up". H1 3 lines ~64px heavy, last phrase purple-to-pink gradient. Glass prompt input with placeholder ("A business for writing better code called Chirp") and blue "Start with AI" button with sparkle. "Watch the video" play link, "Learn more about AI ↓".
> **Palette:** `#10002A` → `#442465` glow, `#0099FF` button (est.), `#DBD7EC` text.
> **Type:** GT Walsheim-like heavy; H1 -0.03em.
> **Components:** Prompt-as-CTA; glass input with 1px white/20 border.
> **Why it works:** The first action is the product action; the example placeholder teaches what to type.
> **Rebuild:** Input wrapper `rounded-2xl bg-white/10 backdrop-blur-md ring-1 ring-white/20 p-1.5 flex`; button `rounded-xl bg-[#0099FF] px-4 h-10 text-white`.

Source: [SaaSFrame: Framer](https://www.saasframe.io/saas/framer)

*(Screenshot `sleek-landing-page-and-marketing-site-references-20-framer-product-demo-section-with-prompt-and-genera.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/db2e38697772ea6d71c4-960.webp -->

> [!example]- Spec: Framer product demo "art director"
> **What:** Feature section with a live-looking generated result.
> **Layout:** H1 2 lines ~56px heavy, 4-line grey sub, prompt input with "Start with AI", then a canvas showing a generated site (condensed type on a teal→purple gradient) with a "Desktop" frame label and a floating theme panel (font pairs AA / Aa, colour swatches, "Shuffle").
> **Palette:** `#FFFFFF`, `#776DE5` / `#569DC6` gradient, `#6E42D0` (est.), `#0099FF` button.
> **Type:** Heavy geometric sans for headings; condensed display in demo.
> **Components:** Floating tool panel overlapping the demo.
> **Why it works:** Shows the control (shuffle theme) next to the result.
> **Rebuild:** Panel `absolute right-6 top-1/3 rounded-2xl bg-white shadow-xl p-3 w-24 space-y-2`.

Source: [SaaSFrame: Framer](https://www.saasframe.io/saas/framer)

*(Screenshot `sleek-landing-page-and-marketing-site-references-21-height-try-it-live-section-with-a-working-embedded.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/18ecbbc488c8fe0217e5-960.webp -->

> [!example]- Spec: Height "Try it live" embedded app
> **What:** Fully interactive product embedded in the landing page.
> **Layout:** Pastel pink→blue gradient panel with 24px radius; title "Try it live" in gradient; embedded app (sidebar with Acme workspace, Inbox, Favorites; spreadsheet task list with status, assignees, list icons, subtasks, "16 tasks"); caption + black "Start for free" + white "Request demo".
> **Palette:** `#F6E0FE` → `#D7EAFA` panel, `#FFFFFF` app, `#F59E0B` "In progress" (est.).
> **Type:** Inter 13px in app; title 32px heavy.
> **Components:** Real product in an iframe/component, not a video.
> **Why it works:** Visitors try before signing up; nothing persuades like using it.
> **Rebuild:** Panel `rounded-3xl bg-gradient-to-br from-fuchsia-100 to-sky-100 p-10`; app in a sandboxed demo with seeded local data.

Source: [SaaSFrame: Height](https://www.saasframe.io/saas/height)

*(Screenshot `sleek-landing-page-and-marketing-site-references-22-ask-attio-hero-with-floating-ai-query-and-vertical.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/b889318bb169b740d7e1-960.webp -->

> [!example]- Spec: Ask Attio AI prompt hero
> **What:** AI feature hero using an abstract "comb" of lines and floating prompts.
> **Layout:** H1 "Ask Attio." ~40px, 2-line sub; a floating query pill "Recap feature requests" with blue send and status "Searching calls"; a wide field of thin vertical grey lines; a second prompt pill lower; footer row with a 2-line statement and "Talk to sales" / black "Start for free".
> **Palette:** `#FEFEFE`, `#F5F6F6` lines, `#266DF0` send (est.), `#6A6A6B` text.
> **Type:** Inter Display; H1 semibold.
> **Components:** Status text inside the prompt ("Searching calls") suggests the agent is working.
> **Why it works:** Motion-ready abstract graphic plus real prompt copy explains an AI feature without a screenshot.
> **Rebuild:** Lines `bg-[repeating-linear-gradient(90deg,#e5e7eb_0_1px,transparent_1px_10px)] h-56`; animate heights with CSS keyframes.

Source: [SaaSFrame: Attio](https://www.saasframe.io/saas/attio)

*(Screenshot `sleek-landing-page-and-marketing-site-references-23-context-dev-feature-bento-with-request-and-respons.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/30db106df3bbcadd5884-960.webp -->

> [!example]- Spec: Context.dev bento with code panes
> **What:** API product section as a bento of code + UI cards.
> **Layout:** Dashed vertical guide lines at page edges. Mono eyebrow "● ONE PLATFORM · THREE SURFACES". H2 2 lines ~32px regular; sub; inline list of API names separated by dots. Bento: wide card (eyebrow "WEB EXTRACTION", title "Scrape anything." + blue "Choose your formats.", description, request pane + response pane), two half cards ("Any domain, typed." with grey second phrase and a company profile card; "One <img> tag. Any logo." with a dark code chip and a logo grid).
> **Palette:** `#FFFFFF` cards, `#FAFAFB` page, `#DEE1E2` borders, `#2563EB` emphasis, `#7B7E8B` muted.
> **Type:** Inter; card titles 18px; code 11px mono.
> **Components:** Two-tone card titles (black claim + coloured/grey continuation); dashed guides.
> **Why it works:** Each card proves its claim with a tiny real example.
> **Rebuild:** `grid grid-cols-2 gap-4`; wide card `col-span-2`; title `<h3>Scrape anything. <span class="text-blue-600">Choose your formats.</span></h3>`.

Source: [SaaSFrame: Context.dev](https://www.saasframe.io/saas/context-dev)


## Feature grids and bento layouts

*(Screenshot `sleek-landing-page-and-marketing-site-references-24-linear-feature-bento-grid-for-slack-asks-with-embe.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/fe447ffab86f9a42cf81-960.webp -->

> [!example]- Spec: Linear Asks bento (dark)
> **What:** 4-card bento explaining a Slack integration.
> **Layout:** Small Slack label with hairline; heading row: H2 left (2 lines), paragraph right. Bento 2x2 with unequal widths: big card with indigo glow and an embedded "Bug report" modal, lock icon card, Slack message mock card, notification mock card. Each card: small indigo label + 2-line white title at the bottom.
> **Palette:** `#161618` page, `#121316` cards, `#212125` borders, `#4D546A` glow tint, `#7C86FF` labels (est.).
> **Type:** Inter; H2 24px medium; card title 16px medium.
> **Components:** Real UI fragments inside cards; captions bottom-left.
> **Why it works:** Captions at the bottom let the UI fill the card; one accent hue across all cards.
> **Rebuild:** `grid grid-cols-5 gap-3`; big `col-span-3`; card `rounded-2xl border border-white/5 bg-[#121316] p-6 flex flex-col justify-end min-h-72`.

Source: [SaaSFrame: Linear](https://www.saasframe.io/saas/linear)

*(Screenshot `sleek-landing-page-and-marketing-site-references-25-vercel-performance-section-with-query-chips-over-m.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/c0fbe50039977d417084-960.webp -->

> [!example]- Spec: Vercel performance section (dark)
> **What:** Feature section: chart with floating query chips, 3 features, testimonial.
> **Layout:** "Performance" pill, H2 one line, 2-line sub; multi-line chart (blue/green/orange) with mono query chips floating over it (MAX, SUM, VISUALIZE bandwidth_incoming, WHERE cache='hit', GROUP BY source_path); 3-column feature row in bordered cells with icon squares; quote card below.
> **Palette:** `#000000`, `#3A3D43` borders, `#3B82F6`, `#22C55E`, `#F97316` series (est.), `#EDEDED`.
> **Type:** Geist; mono chips Geist Mono 11px.
> **Components:** Query-language chips as illustration.
> **Why it works:** The graphic hints at the product's query feature instead of decoration.
> **Rebuild:** Chips `absolute rounded-md border border-white/10 bg-black/70 px-2 py-1 font-mono text-[11px]`.

Source: [SaaSFrame: Vercel](https://www.saasframe.io/saas/vercel)

*(Screenshot `sleek-landing-page-and-marketing-site-references-26-dub-payouts-feature-section-with-three-bordered-ce.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/d7fbdb03e7d646e86442-960.webp -->

> [!example]- Spec: Dub 3-column feature cells
> **What:** Feature trio in a hairline grid with mini UIs.
> **Layout:** H2 light weight centred + sub; 3 cells sharing borders (no gaps): mini UI on top (payout table, tax form + avatar, invoice card with black "Confirm payout"), title, 3-line description, small outlined "Learn more".
> **Palette:** `#FFFFFF`, `#E8E8E8` hairlines, `#171717` button, `#F59E0B` "Pending" (est.).
> **Type:** Inter; H2 ~32px weight 400; cell title 14px semibold.
> **Components:** Shared-border cells (`divide-x`), mini UI illustrations.
> **Why it works:** Hairline grids look precise and editorial versus floating shadow cards.
> **Rebuild:** `grid grid-cols-3 divide-x border-y` with cells `p-6 space-y-3`.

Source: [SaaSFrame: Dub](https://www.saasframe.io/saas/dub)

*(Screenshot `sleek-landing-page-and-marketing-site-references-27-campsite-feature-bento-with-colourful-gradient-fra.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/b3d71a24bb80673558f7-960.webp -->

> [!example]- Spec: Campsite feature bento with gradient frames
> **What:** 2x2 feature grid; each tile is a gradient frame holding a UI fragment, caption below.
> **Layout:** H2 ~40px heavy + grey sub; 4 tiles: gradient-framed UI (pink/orange post card, orange/yellow inbox, green/blue project cards, white timeline), each captioned "**The feed.** Your team's work-in-progress..." with a bold lead-in.
> **Palette:** `#FFFFFF`, frames `#F0A0B0`→`#F59E0B`, `#7294BE`, `#9CB9B5` (est.), `#111111` captions, `#6B7280` grey.
> **Type:** Inter; captions 17px, lead-in bold.
> **Components:** Caption style "Bold label. Grey sentence."
> **Why it works:** Colour lives only in frames, UI stays neutral, captions read as one sentence.
> **Rebuild:** Frame `rounded-2xl p-4 bg-gradient-to-br from-rose-300 to-orange-300`; caption `<p><b class="text-black">The feed.</b> <span class="text-neutral-500">...</span></p>`.

Source: [SaaSFrame: Campsite](https://www.saasframe.io/saas/campsite)

*(Screenshot `sleek-landing-page-and-marketing-site-references-28-neon-branching-section-with-dot-matrix-tree-illust.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/4c71169d1e6dc3d5e1f0-960.webp -->

> [!example]- Spec: Neon branching dot-tree hero
> **What:** Feature hero using a generative dot illustration with labels.
> **Layout:** Pure black; red ▶ mono eyebrow "BRANCHING"; H1 2 lines ~40px light; sub; large tree made of fine white dots spreading right; mono labels (dev-branch, PR merged, production, branch deleted) on dashed leader lines.
> **Palette:** `#000000`, `#FFFFFF`, `#727272` dots, `#FF4D4D` marker (est.).
> **Type:** Light grotesk; labels 10px mono in boxed chips.
> **Components:** Annotated illustration (labels with leader lines).
> **Why it works:** Explains a concept (branching) visually and technically at once.
> **Rebuild:** SVG with `<circle r="0.8">` points; labels `font-mono text-[10px] bg-neutral-800 px-1`.

Source: [SaaSFrame: Neon](https://www.saasframe.io/saas/neon)

*(Screenshot `sleek-landing-page-and-marketing-site-references-29-front-features-section-with-line-illustration-and-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/2ecb23a0bc7abe458e04-960.webp -->

> [!example]- Spec: Front accordion feature with illustration
> **What:** Feature section: illustration left, accordion right.
> **Layout:** H2 centred with italic emphasis word; left black-and-orange line illustration with two small-caps captions; right accordion (open item with orange title, top orange rule and description; 2 closed items with chevrons).
> **Palette:** `#FFFFFF`, `#10223B` navy, `#E8590C` orange (est.), `#D6D4D3` rules.
> **Type:** Custom grotesk; accordion titles 15px semibold.
> **Components:** Accordion with active item marked by colour and top rule.
> **Why it works:** Only one benefit is read at a time; the illustration stays fixed.
> **Rebuild:** `<details>` elements with `open` styling `border-t-2 border-orange-600`; exclusive via `name` attribute on `details` (check browser support).

Source: [SaaSFrame: Front](https://www.saasframe.io/saas/front)

*(Screenshot `sleek-landing-page-and-marketing-site-references-30-raycast-pro-section-with-glowing-collage-of-app-wi.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/e6160c27064776908842-960.webp -->

> [!example]- Spec: Raycast Pro feature showcase
> **What:** Paid-plan feature section.
> **Layout:** H2 2 lines with "Pro" words in red-pink, sub, pill "Introducing Pro →"; collage of Raycast windows over a glowing red/pink blob; 3 feature captions with mini UIs (Always-on ChatGPT, Cloud Sync, Custom Themes).
> **Palette:** `#05010C`, `#44131F` / `#C58F9A` glow, `#FF6363` accent.
> **Type:** Inter; H2 ~40px bold.
> **Components:** Collage of real UI fragments over a light blob.
> **Why it works:** The glow pulls focus to the product collage; captions do the explaining.
> **Rebuild:** Blob `absolute size-[600px] rounded-full bg-[#FF6363] blur-[140px] opacity-40`.

Source: [SaaSFrame: Raycast](https://www.saasframe.io/saas/raycast)


## Pricing pages

*(Screenshot `sleek-landing-page-and-marketing-site-references-31-linear-pricing-page-with-four-columns-and-highligh.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/e3de25cf04ae01bd2d6f.webp -->

> [!example]- Spec: Linear pricing (columns, no cards)
> **What:** Pricing as columns separated by hairlines, one column highlighted.
> **Layout:** Centred "Pricing" + 2-line sub. 4 columns: Free $0, Basic $8 per user/month with "-20%" badge and "Billed yearly" toggle, Business $12 (column background slightly lighter), Enterprise "Custom pricing". Check lists in grey.
> **Palette:** `#080A0B`, `#131517` highlight column, `#35383C` hairlines, `#5E6AD2` badges/toggles.
> **Type:** Inter; plan names 13px; price 15px; features 12px.
> **Components:** Per-column billing toggle; discount badge.
> **Why it works:** Low visual weight lets people compare lists; the highlight is a tint, not a "popular" banner.
> **Rebuild:** `grid grid-cols-4 divide-x divide-white/10`; highlight `bg-white/[.03]`.

Source: [SaaSFrame: Linear](https://www.saasframe.io/saas/linear)

*(Screenshot `sleek-landing-page-and-marketing-site-references-32-vercel-pricing-page-with-hobby-pro-and-enterprise-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/2c2b922fa22037d5c59a.webp -->

> [!example]- Spec: Vercel pricing cards (light)
> **What:** Classic 3-card pricing with a "Most Popular" pill on the middle card.
> **Layout:** H1 2 lines centred ~56px bold. 3 cards: Hobby $0, Pro $20 per user/month (darker border, black "Most Popular" pill on its top edge), Enterprise Custom; black check-circle bullet lists.
> **Palette:** `#FFFFFF`, `#D7D7D7` borders, `#000000` pill and checks.
> **Type:** Geist; price 24px bold.
> **Components:** Pill overlapping the card border.
> **Why it works:** Symmetric, scannable, one emphasised option.
> **Rebuild:** Pill `absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-black text-white text-xs px-3 py-1`.

Source: [SaaSFrame: Vercel](https://www.saasframe.io/saas/vercel)

*(Screenshot `sleek-landing-page-and-marketing-site-references-33-vercel-pricing-calculator-with-sliders-add-ons-and.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/94d71ff9846d2763a4c9-960.webp -->

> [!example]- Spec: Vercel pricing calculator
> **What:** Interactive plan recommender.
> **Layout:** Bordered panel split 65/35: left segmented (Hobby / Pro / Enterprise), sliders (Team Members, Bandwidth) with min/max labels and current value right-aligned, 3 add-on cards with radio circles and bullets; right: "We recommend Hobby", "$0", checklist, white "Start Deploying for Free →"; fine print.
> **Palette:** `#000000` / `#111111`, `#1F1F1F` borders, `#FFFFFF`.
> **Type:** Geist 12–14px; price 28px bold.
> **Components:** Recommendation updates as inputs change.
> **Why it works:** Converts "which plan?" into answering 2 questions.
> **Rebuild:** `input[type=range]` with custom thumb (`appearance:none; size 12px; rounded-full; bg-white`); compute plan in JS.

Source: [SaaSFrame: Vercel](https://www.saasframe.io/saas/vercel)

*(Screenshot `sleek-landing-page-and-marketing-site-references-34-raycast-pricing-with-monthly-yearly-toggle-and-fou.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/5828c6edd84cbbaa3d9e.webp -->

> [!example]- Spec: Raycast pricing (dark)
> **What:** 4 joined plan cards with a Monthly/Yearly pill toggle.
> **Layout:** "Pricing" + sub; Monthly / Yearly segmented pill; 4 cards joined into one bordered strip (Free $0, Pro $8 with red "-20%", Team Free $0, Team Pro $12 with "-20%"); "$96 billed annually" lines; "What's included" lists.
> **Palette:** `#06010E`, `#120E1A` cards, `#39303B` borders, `#FF6363` discount badges.
> **Type:** Inter; price 28px semibold.
> **Components:** Joined cards (shared borders) instead of gaps.
> **Why it works:** Joined cards read as one comparison table.
> **Rebuild:** `grid grid-cols-4 divide-x divide-white/10 rounded-2xl border border-white/10 bg-[#120E1A]`.

Source: [SaaSFrame: Raycast](https://www.saasframe.io/saas/raycast)

*(Screenshot `sleek-landing-page-and-marketing-site-references-35-clerk-pricing-page-with-four-plans-and-circuit-lin.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/3deace15e48b4447cdea.webp -->

> [!example]- Spec: Clerk pricing (dark, circuit background)
> **What:** 4 plans with per-card Monthly/Annual toggles on a dark circuit-board background.
> **Layout:** H1 "Plans for every stage" + sub; 4 cards: Hobby Free (slightly lighter, purple "Start building for free"), Pro $20, Business $250, Enterprise Custom; grey full-width buttons; long check lists with underlined "Show volume discounts" links.
> **Palette:** `#0A0A0A`, `#141316` cards, `#1E2327` borders, `#6C47FF` primary, `#575963` muted.
> **Type:** Inter; price 28px bold.
> **Components:** Per-card billing toggle; expandable volume discounts.
> **Why it works:** Free plan is the only coloured button: the page optimises for starting free.
> **Rebuild:** Faint background art as an SVG with `stroke:#ffffff0d`.

Source: [SaaSFrame: Clerk](https://www.saasframe.io/saas/clerk)

*(Screenshot `sleek-landing-page-and-marketing-site-references-36-supabase-pricing-with-free-pro-and-team-cards-and-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/afac2892e56bca3343a2.webp -->

> [!example]- Spec: Supabase pricing with mono plan names
> **What:** 3 dark cards; middle card highlighted with a green header strip.
> **Layout:** Green eyebrow "Pricing", H2 regular, sub; cards: FREE, PRO (green "Most Popular" strip + green border), TEAM (New badge); plan names in mono green; big prices; "Usage-based plan" green pills; green check lists.
> **Palette:** `#1C1C1C`, `#232323` cards, `#3ECF8E` green, `#467F6B` muted green.
> **Type:** Mono for plan names; price 32px.
> **Components:** Header strip on the recommended plan.
> **Why it works:** Brand green ties highlight, checks and pills together.
> **Rebuild:** Strip `-mx-px -mt-px rounded-t-lg bg-[#3ECF8E] text-center text-xs text-black py-1`.

Source: [SaaSFrame: Supabase](https://www.saasframe.io/saas/supabase)

*(Screenshot `sleek-landing-page-and-marketing-site-references-37-cal-com-pricing-with-four-plans-and-a-dark-organis.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/144d55988ddf96cb2a8b-960.webp -->

> [!example]- Spec: Cal.com pricing (one dark card)
> **What:** 4 plans where the recommended one is inverted (dark).
> **Layout:** "Pricing" chip; H1 left-aligned ~44px; buttons Talk to sales (black) / See feature breakdown; cards: Individuals Free, Teams $12 (Yearly toggle, "Save 25%"), Organizations $28 (black card), Enterprise Custom; full-width buttons with chevrons; footnotes "*Free forever".
> **Palette:** `#FFFFFF`, `#242424` dark card, `#F7F7F7`, `#DFDFDF` borders.
> **Type:** Cal Sans headings; Inter body.
> **Components:** Inverted card as the highlight.
> **Why it works:** Inversion is a stronger highlight than a badge, without adding a colour.
> **Rebuild:** Highlight `bg-neutral-900 text-white` and its button `bg-white text-black`.

Source: [SaaSFrame: Cal.com](https://www.saasframe.io/saas/cal-com)

*(Screenshot `sleek-landing-page-and-marketing-site-references-38-framer-site-pricing-with-four-staggered-cards-and-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/799b49e4cf6f010878e9.webp -->

> [!example]- Spec: Framer site pricing (staggered cards)
> **What:** Playful pricing with staggered card heights and coloured prices.
> **Layout:** H1 "Site Pricing" ~56px heavy, 2-line grey sub; 4 cards rising left to right (Free $0 blue, Mini $5 red, Basic $15 pink, Pro $25 blue), "YEARLY" mini toggles, check lists, gradient buttons; soft pastel glow behind.
> **Palette:** `#FFFFFF`, `#F2EFF4` glow, `#0099FF`, `#FF3355`, `#FF4F9A` (est.).
> **Type:** Heavy geometric sans; prices 28px bold coloured.
> **Components:** Staircase layout implying "grow into it".
> **Why it works:** The ascending layout visualises upgrading.
> **Rebuild:** `items-end` grid with each card `mt-[n*16px]` or different `translate-y`.

Source: [SaaSFrame: Framer](https://www.saasframe.io/saas/framer)

*(Screenshot `sleek-landing-page-and-marketing-site-references-39-cursor-pricing-with-individual-and-teams-tabs-and-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/62d4b4b197623e6b1139.webp -->

> [!example]- Spec: Cursor pricing (warm neutral)
> **What:** Calm pricing with grey cards and one black button.
> **Layout:** "Pricing" centred ~40px regular; segmented Individual / Teams; 4 grey cards (Free, Plus, Premium with orange "Most popular" text tag and black button, Super); rounded full-width buttons; grouped feature lists with small labels.
> **Palette:** `#F7F7F4` page, `#F0EFEA` cards (est.), `#26251E` black button, `#F54E00` tag (est.).
> **Type:** Custom grotesk; prices 24px regular.
> **Components:** Grey-on-off-white cards, no borders.
> **Why it works:** Warm neutral palette feels premium and quiet; the black button is the only contrast.
> **Rebuild:** Cards `rounded-xl bg-[#F0EFEA] p-5`; buttons `rounded-full h-9 w-full bg-[#E6E5E0]` / highlighted `bg-[#26251E] text-white`.

Source: [SaaSFrame: Cursor](https://www.saasframe.io/saas/cursor)

*(Screenshot `sleek-landing-page-and-marketing-site-references-40-stripe-pricing-page-with-standard-and-custom-plan-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/a086835241a56f1cb359-960.webp -->

> [!example]- Spec: Stripe pricing (two cards on gradient band)
> **What:** Two-option pricing: standard rate vs custom.
> **Layout:** H1 left-aligned 2 lines navy; 2 cards side by side on a diagonal gradient band: Standard (white; description; "2.9% + 30¢ per successful card charge" big; purple "Get started ›"), Custom (navy with 4 stacked tiles: IC+ pricing, Volume discounts, Multi-product discounts, Country-specific rates; cyan "Contact sales ›").
> **Palette:** `#F6F9FC`, `#0A2540` navy, `#635BFF` purple, `#00D4FF` cyan (est.), gradient band orange/pink/purple.
> **Type:** Sohne; H1 ~40px semibold navy.
> **Components:** Price stated as the unit fee, not a plan.
> **Why it works:** Usage pricing in one line; the dark card signals "talk to us" options.
> **Rebuild:** Band `absolute inset-x-0 skew-y-[-8deg] bg-gradient-to-r from-amber-300 via-pink-500 to-indigo-500`.

Source: [SaaSFrame: Stripe](https://www.saasframe.io/saas/stripe)

*(Screenshot `sleek-landing-page-and-marketing-site-references-41-attio-pricing-with-monthly-annual-toggle-and-four-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/t/3858c2f8b76875a1aa23.webp -->

> [!example]- Spec: Attio pricing (blue highlight)
> **What:** 4-plan pricing with annual savings note.
> **Layout:** H1 ~40px semibold; 2-line sub; Monthly / Annual segmented + blue "Save 20% with annual billing"; 4 cards with icons (Free €0, Plus €35, Pro €85 with "Most popular" blue tag, blue border and blue button; Ultra €850 black button); seat notes under each price.
> **Palette:** `#FFFFFF`, `#266DF0` blue (est.), `#000000`, `#C1C3C6` borders.
> **Type:** Inter Display; prices 28px semibold.
> **Components:** Seat maths under the price ("Includes 1 user. Add users for €31/mo each").
> **Why it works:** Shows the real cost of seats up front.
> **Rebuild:** Highlight `ring-2 ring-blue-600`; tag `rounded bg-blue-50 text-blue-700 text-[11px] px-1.5`.

Source: [SaaSFrame: Attio](https://www.saasframe.io/saas/attio)

*(Screenshot `sleek-landing-page-and-marketing-site-references-42-lightdash-pricing-with-three-hairline-separated-co.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/9dc134c4e279651dd524-960.webp -->

> [!example]- Spec: Lightdash pricing (dark, columns)
> **What:** 3-column dark pricing with split-colour headline.
> **Layout:** H2 2 lines: white + indigo; right sub + white "Compare plans →"; 3 columns separated by hairlines (Self-hosted, Cloud Pro $3000/month with indigo "Most popular" badge, Enterprise "Let's talk"); bullet lists; buttons bottom-right of each column.
> **Palette:** `#0E0D12`, `#373550` borders, `#6B6BFF` indigo (est.), `#85858F`.
> **Type:** Inter; H2 ~36px semibold.
> **Components:** Buttons aligned at the bottom of every column.
> **Why it works:** Equal-height columns with bottom-aligned actions feel orderly.
> **Rebuild:** `grid grid-cols-3 divide-x divide-white/10`; column `flex flex-col` + button `mt-auto self-end`.

Source: [SaaSFrame: Lightdash](https://www.saasframe.io/saas/lightdash)

*(Screenshot `sleek-landing-page-and-marketing-site-references-43-folk-crm-pricing-section-with-toggle-and-playful-g.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/acea601455d4134b908c-960.webp -->

> [!example]- Spec: Folk pricing with toggle and shapes
> **What:** Friendly pricing section with geometric shapes.
> **Layout:** Black dot + H2 2 lines over overlapping pastel half-circles; "Pay monthly [toggle] Pay annually"; 3 cards (Free 0$, Standard 14$, Premium 29$ with black border); icon bullet lists; small-caps buttons (outline / black); floating blue rectangle and orange circle.
> **Palette:** `#FFFFFF`, `#6286CF` blue, `#E3B559` yellow, `#F7EFEE` pink, `#E2643B` orange (est.), `#111111`.
> **Type:** Custom grotesk; prices bold.
> **Components:** Geometric shapes as brand art.
> **Why it works:** Shapes add personality while the cards stay strict.
> **Rebuild:** Shapes as absolutely positioned `div`s with `rotate` and `rounded-full`.

Source: [SaaSFrame: Folk](https://www.saasframe.io/saas/folk)


## Testimonials and social proof

*(Screenshot `sleek-landing-page-and-marketing-site-references-44-cal-com-testimonials-as-a-masonry-wall-of-quote-ca.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/33f1d58aa2ba4fde3a36-960.webp -->

> [!example]- Spec: Cal.com testimonial masonry
> **What:** Wall of quote cards in 3 columns.
> **Layout:** Left-aligned H2 2 lines + grey sub; masonry of white cards (1px border, 12px radius): quote, avatar, name, source ("on Trustpilot", "on X", "on Product Hunt").
> **Palette:** `#FFFFFF`, `#DDDDDD` borders, `#111111`, `#6B7280`.
> **Type:** Cal Sans heading; 13px quotes.
> **Components:** Source attribution per quote.
> **Why it works:** Volume of varied, sourced quotes beats one polished testimonial.
> **Rebuild:** `columns-1 md:columns-3 gap-4` with cards `break-inside-avoid mb-4`.

Source: [SaaSFrame: Cal.com](https://www.saasframe.io/saas/cal-com)

*(Screenshot `sleek-landing-page-and-marketing-site-references-45-dub-loved-by-users-section-with-embedded-tweet-car.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/8bc4482973b8e64a00f2-960.webp -->

> [!example]- Spec: Dub tweet wall
> **What:** Tweet-card testimonial wall.
> **Layout:** H2 with gradient count ("4.6K users" orange-red), sub; staggered tweet cards (avatar, name, handle·date, bird icon, text with blue links, image card, like/retweet/reply counts) on a pastel background.
> **Palette:** `#F1F4F3` background, `#FFFFFF`, `#1D9BF0` links, `#F97316`→`#EF4444` gradient.
> **Type:** Inter 13px.
> **Components:** Tweet-accurate cards with engagement counts.
> **Why it works:** Familiar social format reads as authentic.
> **Rebuild:** Fetch and render statically (do not hot-embed widgets); masonry as above.

Source: [SaaSFrame: Dub](https://www.saasframe.io/saas/dub)

*(Screenshot `sleek-landing-page-and-marketing-site-references-46-webflow-talk-of-the-town-testimonials-on-pastel-gr.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/593bf09daf36a46d091c-960.webp -->

> [!example]- Spec: Webflow pastel testimonial cards
> **What:** Testimonials on soft pastel gradient cards.
> **Layout:** Left H2 "Talk of the town"; 2-column staggered cards (peach, blue, green, lilac gradients), avatar + name + role, quote with blue @mentions or star ratings, hairline, mono footer "DEC 2020 · VIEW POST".
> **Palette:** `#FCE7E1`, `#DBEAFE`, `#D1FAE5`, `#F3E8FF` (est.), `#4353FF` stars/links.
> **Type:** Inter 13px; mono footer 10px.
> **Components:** Mono date footer per card.
> **Why it works:** Each card has its own tint, so a long wall stays scannable.
> **Rebuild:** Card `rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 p-6`.

Source: [SaaSFrame: Webflow](https://www.saasframe.io/saas/webflow)

*(Screenshot `sleek-landing-page-and-marketing-site-references-47-mercury-testimonial-carousel-with-filter-chips-and.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/5ee112b615581b8ae491-960.webp -->

> [!example]- Spec: Mercury testimonial carousel
> **What:** Carousel of founder quotes with filter chips.
> **Layout:** Centred H2 3 lines light weight; dots pager; stacked glass cards: filter chips (Industries, Stages: Pre-seed, Series A, Post-IPO, Other), quote card with company logo, name and role.
> **Palette:** `#D6D8E8`→`#F0F1F8`, `#C4B5FD` chips (est.), `#FFFFFF` cards.
> **Type:** Light grotesk; quote 15px.
> **Components:** Filter testimonials by stage/industry.
> **Why it works:** Visitors find a story like theirs.
> **Rebuild:** `backdrop-blur-xl bg-white/60 rounded-2xl shadow-lg` cards; scroll-snap carousel `snap-x snap-mandatory`.

Source: [SaaSFrame: Mercury](https://www.saasframe.io/saas/mercury)

*(Screenshot `sleek-landing-page-and-marketing-site-references-48-clerk-llm-leaderboard-comparison-table-section.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/144211f78e5d6cf15ca2-960.webp -->

> [!example]- Spec: Clerk leaderboard table
> **What:** Data table used as marketing content.
> **Layout:** Announcement pill, H1, sub, filters (framework select, providers select, segmented Base / MCP / Skills, info icon), table: rank, logo, name, average % chip, 9 score columns rendered as small dark tiles with teal text.
> **Palette:** `#0A0A0A`, `#131D21` tiles, `#2F3D40`, `#5EEAD4` scores (est.).
> **Type:** Inter 12px; numbers tabular.
> **Components:** Score tiles (heatmap-lite).
> **Why it works:** Useful content earns links; tiles make a big table readable.
> **Rebuild:** Tile `rounded bg-teal-950/40 text-teal-300 text-xs text-center py-1.5 tabular-nums`.

Source: [SaaSFrame: Clerk](https://www.saasframe.io/saas/clerk)

*(Screenshot `sleek-landing-page-and-marketing-site-references-49-supabase-infinite-marquee-of-community-launch-tick.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/47452415a9ff11179cf3-960.webp -->

> [!example]- Spec: Supabase community ticket marquee
> **What:** Infinite marquee of user-generated cards.
> **Layout:** Title "Tickets from the community", 2 rows of dark ticket cards with glowing line art and names, faded at both edges, "View all tickets" outline button.
> **Palette:** `#0C0C0C`, ticket greens/purples (est.), `#FFFFFF`.
> **Type:** Inter 12–14px.
> **Components:** Edge fade mask; rows moving in opposite directions.
> **Why it works:** Shows community size with motion.
> **Rebuild:** `mask-image:linear-gradient(90deg,transparent,#000 10%,#000 90%,transparent)`; `animation: marquee 40s linear infinite`; respect `prefers-reduced-motion`.

Source: [SaaSFrame: Supabase](https://www.saasframe.io/saas/supabase)


## Changelogs

*(Screenshot `sleek-landing-page-and-marketing-site-references-50-superlist-changelog-entry-with-version-pill-hero-i.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/623baac9e4fc5181e2e6-960.webp -->

> [!example]- Spec: Superlist changelog entry
> **What:** One release note entry.
> **Layout:** Left meta column (~200px): title "Speed improvements" in coral + emoji, red version pill "v 1.2", date. Right: hero image (coral background with the dark sidebar and ⌘1–⌘5 shortcut bubbles with arrows), sections "Features and improvements" (coral heading), "Desktop" (indigo heading), "Bug busters", each with red check-circle bullets and emoji, tag chips (#web #tasks #lists #mobile #inbox).
> **Palette:** `#F5F3FB` page, `#DB594D` coral, `#1F202F` dark, `#4F46E5` indigo (est.).
> **Type:** Inter; title 22px bold; items 14px.
> **Components:** Version pill, grouped bullet sections, tags.
> **Why it works:** A changelog that reads like a product page; the image shows the change.
> **Rebuild:** `grid grid-cols-[200px_1fr] gap-10`; version `rounded-full bg-red-500 text-white text-xs px-2`. Structure in [[Screen Blueprints - Common App and Web Screens]] (about, updates and changelog).

Source: [SaaSFrame: Superlist](https://www.saasframe.io/saas/superlist)


## Calls to action and footers

*(Screenshot `sleek-landing-page-and-marketing-site-references-51-cal-com-footer-with-status-language-theme-switch-a.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/d7211ebd0fdea25b0be7-960.webp -->

> [!example]- Spec: Cal.com footer
> **What:** Mega-footer revealed under a page with rounded bottom corners.
> **Layout:** White page ends with a 40px bottom radius over the black footer. Left column: logo, mission, Need help? links, green "All systems operational" pill, language select, theme switch (3 icons), socials, "Get the app" icons, "Ask AI about Cal.com" links (ChatGPT, Claude, Perplexity, Grok). 6 link columns (Products with icons, Features, Use cases, Developers, AI, Company).
> **Palette:** `#111111`, `#242323` controls, `#53514C` muted, `#22C55E` status dot.
> **Type:** Inter 13px links, 13px semibold column titles.
> **Components:** Status pill, theme switch, "ask AI about us" links.
> **Why it works:** The footer is a utility panel, not just links.
> **Rebuild:** Main `rounded-b-[40px] bg-white relative z-10`; footer `-mt-10 pt-20 bg-[#111]`.

Source: [SaaSFrame: Cal.com](https://www.saasframe.io/saas/cal-com)

*(Screenshot `sleek-landing-page-and-marketing-site-references-52-hebbia-black-footer-with-small-link-columns-and-gi.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/4c8faf892a16c6ac7148-960.webp -->

> [!example]- Spec: Hebbia footer with giant wordmark
> **What:** Minimal footer with a huge cropped wordmark.
> **Layout:** 6 tiny small-caps link columns; bottom half filled by the brand name in very dark grey, cropped by the page edge; tiny copyright.
> **Palette:** `#0D0B0A`, `#191715` wordmark, `#8C8A87` links (est.).
> **Type:** Links 11px; wordmark ~300px bold.
> **Components:** Wordmark as texture.
> **Why it works:** Memorable brand moment with almost no contrast cost.
> **Rebuild:** `p.text-[22vw].font-bold.leading-none.text-white/5.select-none.overflow-hidden`.

Source: [SaaSFrame: Hebbia](https://www.saasframe.io/saas/hebbia)

*(Screenshot `sleek-landing-page-and-marketing-site-references-53-mintlify-homepage-hero-on-mint-gradient-with-docs-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/edd41a733de2b2042c7f.webp -->

> [!example]- Spec: Mintlify hero with tinted gradient
> **What:** Docs product hero/CTA with brand-tinted background.
> **Layout:** Nav; H1 2 lines deep teal; sub; teal pill "Get Started ›" with outer ring + text "Documentation ›"; tabs (Guides, API Reference, SDK Docs, Chat); docs screenshot.
> **Palette:** `#E5F8F6` → `#FFFFFF`, `#0C4A3E` teal (est.), `#18E299` brand (est.).
> **Type:** Inter; H1 ~44px semibold.
> **Components:** Button with ring (double border).
> **Why it works:** Tinted page colour carries brand so the UI can stay white.
> **Rebuild:** `ring-4 ring-teal-900/10` on the button.

Source: [SaaSFrame: Mintlify](https://www.saasframe.io/saas/mintlify)

*(Screenshot `sleek-landing-page-and-marketing-site-references-54-calendly-hero-inside-a-large-rounded-gradient-pane.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/v/22a9d707503945dfd73d-960.webp -->

> [!example]- Spec: Calendly hero in rounded gradient panel
> **What:** Hero inside a rounded colour panel (page has white margins).
> **Layout:** White nav; rounded 24px panel with blue→lilac→peach vertical gradient; H1 white 2 lines; sub; white provider buttons; icon carousel chips; feature card "Notetaker New" with mini UI.
> **Palette:** `#4379C2`, `#B69BDE`, `#F8C5B2` gradient, `#FFFFFF`.
> **Type:** Custom grotesk; H1 ~48px bold.
> **Components:** Inset hero panel.
> **Why it works:** Inset panel frames the hero like a card, modern and soft.
> **Rebuild:** `mx-4 rounded-3xl bg-gradient-to-b from-[#4379C2] via-[#B69BDE] to-[#F8C5B2] px-6 py-20`.

Source: [SaaSFrame: Calendly](https://www.saasframe.io/saas/calendly)

*(Screenshot `sleek-landing-page-and-marketing-site-references-55-loom-homepage-hero-with-stat-headline-and-webcam-b.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/8c4aacaf82c1f36963a0.webp -->

> [!example]- Spec: Loom hero (lavender)
> **What:** Hero with a quantified promise.
> **Layout:** Lavender hero; H1 "Get projects done 53% faster" deep indigo; sub; indigo pill with ring; laptop mockup + circular webcam bubble.
> **Palette:** `#D1D2F9`, `#2C1F6B` text (est.), `#625DF5` button (est.).
> **Type:** Circular-like; H1 ~44px bold.
> **Components:** Webcam bubble overlapping the device (product signature).
> **Why it works:** Number in headline + product signature visual.
> **Rebuild:** Bubble `absolute -right-6 -top-6 size-28 rounded-full ring-4 ring-white`.

Source: [SaaSFrame: Loom](https://www.saasframe.io/saas/loom)

*(Screenshot `sleek-landing-page-and-marketing-site-references-56-pitch-homepage-hero-with-live-cursor-avatars.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://media.saasframe.io/o/5f1da95ae1facf368155.webp -->

> [!example]- Spec: Pitch hero with collaboration cursors
> **What:** Collaboration hero with floating avatar cursors.
> **Layout:** White; H1 2 lines heavy rounded; avatars and coloured cursors floating near the headline; sub; app chrome peeking at the fold; nav with purple "Try for free".
> **Palette:** `#FFFFFF`, `#433F5E` text, `#6D5DFC` purple (est.), `#FACC15` cursor.
> **Type:** Pitch Sans; H1 ~52px heavy.
> **Components:** Presence cursors as decoration.
> **Why it works:** Shows "together" literally.
> **Rebuild:** Absolutely positioned avatar `size-12 rounded-full ring-4` + cursor SVG; gentle float animation.

Source: [SaaSFrame: Pitch](https://www.saasframe.io/saas/pitch)


## Full-page rhythm (section order)

*(Screenshot `sleek-landing-page-and-marketing-site-references-57-linear-full-length-landing-page-showing-section-rh.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://saaslandingpage.com/wp-content/uploads/2024/06/linear-830x6244.png -->

> [!example]- Spec: Linear full landing page
> **What:** Full-length capture (830 x 6244) of a dark product landing page.
> **Layout:** Hero with product shot; logo row; positioning paragraph; repeating feature sections each with left heading + right paragraph + wide product UI; 3-column mini features; changelog strip with 4 entries; two testimonial cards (lavender and lime); final CTA "Built for the future. Available today." with two small buttons; 5-column footer.
> **Palette:** `#08090A`, `#111214`, lime `#E4F222` and lavender `#E6E6FA` testimonial cards (est.).
> **Type:** Inter Display headings ~32px; body 15px grey.
> **Components:** Changelog strip on the homepage; final CTA repeats hero buttons.
> **Why it works:** Rhythm: heading + UI, heading + UI; only two colour moments (testimonials) on the whole page.
> **Rebuild:** Section `py-32 border-t border-white/5`; header `grid md:grid-cols-2 gap-8`.

Source: [SaaS Landing Page: Linear](https://saaslandingpage.com/linear/)

*(Screenshot `sleek-landing-page-and-marketing-site-references-58-resend-full-length-landing-page-from-serif-hero-to.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://saaslandingpage.com/wp-content/uploads/2023/07/resend-1-830x6971.png -->

> [!example]- Spec: Resend full landing page
> **What:** Full-length capture (830 x 6971) of a dark developer landing page.
> **Layout:** Hero; customer logos (2 rows); "Integrate this afternoon" with language tabs and code; "First-class developer experience" with code and webhook cards; editor screenshot; "Develop emails using React" code; "Reach humans, not spam folders" 3x3 feature grid; metrics dashboard; testimonial trio; final CTA "Email reimagined. Available today."; footer with a giant faded wordmark.
> **Palette:** `#000000`, `#0E0C0F`, `#FFFFFF`, green/blue glow orbs (est.).
> **Type:** Serif-ish display (est. Domaine) for some headings, Inter body.
> **Components:** Glowing orb icons introducing each section.
> **Why it works:** Each section starts with a small glowing icon and centred headline: a predictable rhythm that makes a long page easy.
> **Rebuild:** Section intro `flex flex-col items-center text-center gap-4` + icon `size-14 rounded-2xl bg-gradient-to-b from-white/10 to-transparent ring-1 ring-white/10`.

Source: [SaaS Landing Page: Resend](https://saaslandingpage.com/resend/)

## Patterns across these references

| Pattern | Seen in | Use it for |
|---|---|---|
| Near-black page + one brand-hue radial glow | Raycast, Linear careers, Framer AI, Resend | Dev tools, launchers, AI products |
| Warm off-white page + black pill button | Cursor, Plain, Cal.com | Premium, calm, "serious" products |
| Tilted or framed real product screenshot | Linear, Attio, Campsite, Cursor | Any product with a good UI |
| Live demo / prompt-as-CTA | Height, Framer AI, Dub (old hero), Clerk tabs | Products that can be tried without an account |
| Inline media in the headline | Cal.com | Brand moments; use once |
| Gradient on one phrase only | Raycast, Height, Framer, Dub tweet wall | Emphasis without noise |
| Mono eyebrow / brackets / dotted terms | Neon, Attio developers, Sanity, Context.dev | Developer audiences |
| Bento of real UI fragments with bottom captions | Linear Asks, Campsite, Context.dev | Feature overviews |
| Shared-border cell grids | Dub payouts, Vercel performance, Neon comparison, Linear and Lightdash pricing | Precise, editorial feel |
| Highlight plan by inversion/tint/ring, not a big banner | Cal.com, Linear, Attio | Pricing |
| Billing toggle + stated saving + seat maths | Attio, Raycast, Clerk, Linear | Pricing transparency |
| Sourced testimonial walls (masonry, tweets) | Cal.com, Dub, Webflow | Social proof at volume |
| Changelog entry with version pill and grouped bullets | Superlist, Linear homepage strip | Showing momentum |
| Mega-footer with status, theme and language controls | Cal.com | Every product site |
| Giant faded wordmark footer | Hebbia, Resend | Brand moment at the end |

### Section order that the full pages share
1. Announcement chip or bar (latest release, event).
2. Hero: 1–2 line headline, 1–2 line sub, primary + secondary CTA, trust line.
3. Product image or demo (in or directly under the hero).
4. Logo strip (only real customers).
5. 3–6 feature sections, each heading + 1–2 sentences + real UI.
6. Bento grid of secondary features.
7. Metrics or performance proof.
8. Testimonials.
9. Changelog strip or "recently shipped".
10. Final CTA repeating the hero buttons.
11. Footer.

## Worked example
**Rebuild a Raycast/Linear-style dark hero plus a Cal.com-style inverted pricing card for an example screen-recording desktop app.** Chosen because the dark-glow hero and an honest 3-plan pricing block are the two most reused patterns above.

**Tokens:** `--bg:#08090A; --surface:#111214; --border:#1F2023; --text:#F7F8F8; --muted:#8A8F98; --brand:#7C5CFF; --brand-2:#FF5C8A; --cta:#FFFFFF; --cta-text:#08090A`.

Not run — check before use.
```html
<body class="bg-[#08090A] text-[#F7F8F8] antialiased">
  <section class="relative overflow-hidden px-4 pb-24 pt-28 text-center">
    <div aria-hidden="true" class="pointer-events-none absolute left-1/2 top-0 -z-0 h-[520px] w-[900px] -translate-x-1/2
         bg-[radial-gradient(closest-side,rgba(124,92,255,.35),transparent)] blur-2xl"></div>
    <a href="/changelog" class="relative inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-[#8A8F98] hover:text-white">
      <span class="rounded-full bg-[#7C5CFF]/20 px-1.5 text-[#C9BCFF]">New</span> Scrolling capture is here →
    </a>
    <h1 class="relative mx-auto mt-6 max-w-3xl text-5xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-7xl">
      Record it once.<br>
      <span class="bg-gradient-to-r from-[#7C5CFF] to-[#FF5C8A] bg-clip-text text-transparent">Share it everywhere.</span>
    </h1>
    <p class="relative mx-auto mt-5 max-w-xl text-lg text-[#8A8F98]">A tiny recorder that lives in your tray and turns any screen into a link.</p>
    <div class="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
      <a href="/download" class="inline-flex h-11 items-center rounded-lg bg-white px-5 font-medium text-[#08090A]
         shadow-[inset_0_-2px_0_rgba(0,0,0,.12)] transition hover:bg-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
        Download for Windows</a>
      <a href="#demo" class="inline-flex h-11 items-center rounded-lg border border-white/10 px-5 text-sm text-[#F7F8F8] hover:bg-white/5">Watch demo</a>
    </div>
    <p class="relative mt-3 text-xs text-[#8A8F98]">v1.0 · Windows 10 and 11 · 12 MB · Free tier</p>
    <img src="/img/app.png" alt="Recorder panel and editor" width="1600" height="1000"
         class="relative mx-auto mt-16 w-full max-w-5xl rounded-xl border border-white/10 shadow-[0_40px_120px_-20px_rgba(124,92,255,.35)]
                [mask-image:linear-gradient(to_bottom,#000_70%,transparent)]">
  </section>

  <section id="pricing" class="mx-auto max-w-5xl px-4 py-24">
    <h2 class="text-center text-4xl font-semibold tracking-tight">Simple pricing</h2>
    <div class="mt-12 grid gap-4 md:grid-cols-3">
      <article class="rounded-xl border border-[#1F2023] bg-[#111214] p-6">
        <h3 class="text-sm text-[#8A8F98]">Free</h3><p class="mt-2 text-3xl font-semibold">£0</p>
        <ul class="mt-6 space-y-2 text-sm text-[#8A8F98]"><li>✓ 5-minute recordings</li><li>✓ Local saves</li></ul>
        <a href="/download" class="mt-8 block rounded-lg border border-white/10 py-2 text-center text-sm">Download</a>
      </article>
      <article class="rounded-xl bg-white p-6 text-[#08090A]">
        <h3 class="text-sm text-neutral-500">Pro</h3><p class="mt-2 text-3xl font-semibold">£6 <span class="text-sm font-normal text-neutral-500">/ month</span></p>
        <p class="text-xs text-neutral-500">£60 billed yearly (save 2 months)</p>
        <ul class="mt-6 space-y-2 text-sm"><li>✓ Unlimited length</li><li>✓ Share links</li><li>✓ Custom domain</li></ul>
        <a href="/buy" class="mt-8 block rounded-lg bg-[#08090A] py-2 text-center text-sm text-white">Get Pro</a>
      </article>
      <article class="rounded-xl border border-[#1F2023] bg-[#111214] p-6">
        <h3 class="text-sm text-[#8A8F98]">Team</h3><p class="mt-2 text-3xl font-semibold">£10 <span class="text-sm font-normal text-[#8A8F98]">/ user / month</span></p>
        <ul class="mt-6 space-y-2 text-sm text-[#8A8F98]"><li>✓ Everything in Pro</li><li>✓ Shared library</li></ul>
        <a href="/contact" class="mt-8 block rounded-lg border border-white/10 py-2 text-center text-sm">Contact us</a>
      </article>
    </div>
    <p class="mt-6 text-center text-xs text-[#8A8F98]">Prices shown in GBP; local currency and tax are calculated at checkout (UK VAT / EU VAT / US sales tax).</p>
  </section>
</body>
```
**Adapting it:** prices are placeholders; show tax-inclusive prices where the law expects it (UK and EU consumer sales) and tax-exclusive with a note in the US; see [[Accessibility Checklist]] for contrast of the gradient text (keep the plain-text fallback colour readable).

## FAQ
**Dark or light for a landing page?** Dark suits developer tools, launchers, games and AI; light/warm suits finance, scheduling, docs and B2B. Match the product's own default theme.

**How big should the headline be?** 48–72px on desktop for most; 96px only for a single short line (Vercel). Use `clamp()` so mobile lands at 36–44px.

**Do I need a logo strip?** Only with real customers or press. New products: show download counts, ratings or a short real quote instead.

**How many pricing plans?** 3 is easiest to compare; 4 when there is a free plan plus three paid tiers. Always add a full comparison table below (Cursor, Linear).

**Where does the changelog go?** A dedicated page, plus a "Latest" chip in the hero (Plain) and a 3–4 item strip near the end of the homepage (Linear).

**Should the hero have a video?** A short muted loop of the real product works; put a static poster first and respect `prefers-reduced-motion`.

**How do I avoid looking like a template?** One owned element: a colour (Supabase green), a motif (Linear rings, Sanity dither, Vercel crosshairs), or a typeface (Cal Sans). Everything else stays plain.

## Pitfalls
- **Gradient everywhere.** Fix: one gradient phrase or one glow per section.
- **Fake product screenshots.** Fix: use the real build; refresh when the UI changes.
- **Low-contrast grey sub text on dark.** `#5A5A5A` on `#08090A` fails. Fix: at least `#8A8F98`.
- **Hero with 3 CTAs.** Fix: one filled, one ghost.
- **Pricing without the yearly maths.** Fix: "£60 billed yearly" under the monthly price, and state seat costs.
- **Testimonials without sources.** Fix: name, role and where it was said.
- **Animated marquees that ignore reduced-motion.** Fix: `@media (prefers-reduced-motion: reduce){animation:none}`.

## Unverified / changes fast
- Screens reflect each site on the capture date (SaaSFrame captures span 2020–2026; SaaS Landing Page captures for Linear and Resend are from 2023–2024 uploads). Live sites change often.
- Plan names and prices visible in the images (Vercel, Raycast, Clerk, Supabase, Cal.com, Cursor, Attio, Lightdash, Stripe, Framer, Folk) are not current pricing; check each product's pricing page before quoting.
- Typeface names are identified by eye unless the brand documents them.
- Tax-display rules in the worked example are a general guide (**unverified** for specific jurisdictions); check local consumer law.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — pricing page, about/updates/changelog blueprints.
- [[Web Apps and PWAs Build Guide]] and [[Tailwind CSS v4 and Component Libraries]] — building the site.
- [[Animation and Cool Effects on the Web]] — glows, marquees, scroll effects.
- [[Free vs Pro Feature Splits]] — what goes in each pricing tier.
- Stripe's and Vercel's design systems are not public as code; Geist (Vercel's font, OFL) is at vercel.com/font (checked 2026-11-30, **licence unverified** for redistribution beyond OFL terms).

## Sources
- SaaSFrame product pages, e.g. https://www.saasframe.io/saas/raycast, /saas/vercel, /saas/clerk, /saas/supabase, /saas/framer, /saas/attio, /saas/neon, /saas/campsite, /saas/superlist (checked 2026-11-30).
- SaaS Landing Page full-length captures: https://saaslandingpage.com/linear/ and https://saaslandingpage.com/resend/ (checked 2026-11-30).
- Hex values: median-cut colour count of each image (2026-11-30); accents by eye where marked.

## Related
- [[UI References MOC]] · [[Sleek SaaS and Web App UI References]] · [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]]
- [[Web and SaaS UI References]] · [[UI Inspiration Galleries]] · [[UI Trends 2025-2026]]
- [[Visual Design Fundamentals]] · [[Fonts & Typography]] · [[Colour & Palette Tools]]
