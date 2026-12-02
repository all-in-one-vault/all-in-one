---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [tools, assets, icons, ui-kits, licences]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Paid icon sets and UI kits (Untitled UI, Streamline, Central Icons, Tailwind Plus, shadcnblocks, Flowbite Pro): 2026 prices, seat rules, what the licences allow in a paid app or SaaS, the resale and open-source bans, and how to use them in WPF, WinUI, web, Roblox, Godot and Unity."
use-when: ["deciding whether a paid UI kit or icon set is worth buying", "checking if a kit's licence allows a paid desktop app, SaaS or client work", "avoiding licence breaches when open-sourcing a project built on a paid kit", "choosing between Tailwind Plus, shadcnblocks, Untitled UI and Flowbite Pro", "getting paid icon SVGs into XAML, Roblox or a game engine"]
stack: [web, react, tailwind, figma, wpf, winui, electron, roblox, godot, unity]
level: intermediate
---

# Paid Icon and UI Kits

When the free sets in [[Icon Libraries]] and the free components in [[Tailwind CSS v4 and Component Libraries]] aren't enough, these are the paid kits solo devs actually buy. The licences all allow paid end products, and all ban the same three things: **reselling the kit as a kit, putting the source in a public repo, and sharing a seat**.

> [!summary] TL;DR
> - **Best value icon set:** **Central Icons** ($79 single seat, 2,000+ symbols × 30 variants) or **Untitled UI Icons PRO** ($59 one-time, 4,600+ icons). Both checked 2026-11-28.
> - **Best Figma + React kit:** **Untitled UI PRO** (Figma $129, React $349, one-time, lifetime updates; Black Friday prices). Licence allows paid apps and SaaS but **bans exposing raw source** and **any public repo**.
> - **Tailwind blocks:** **Tailwind Plus** ($299 personal one-time per third-party listings, **unverified**; Tailwind joined Shopify on 2026-09-09, so check it's still on sale). **shadcnblocks** ($89–$239 one-time, sale prices) is the cheaper shadcn/ui-native option.
> - **Streamline** is a **subscription** ($29/month all access, $19 icons only); free plan needs **attribution** and exports Pro sets only as small PNGs. Assets used in a project stay licensed after you cancel.
> - **Flowbite Pro**: official pricing page refused automated access; third-party figures range $149–$279 (**unverified**).
> - **Open-source warning:** you can't publish an app built on any of these kits to a public GitHub repo with the kit's source inside. Keep the kit files in a private package or Git LFS.

## Use this note when
- A free set doesn't have the icons you need, or you want one consistent style with 30 variants.
- You're about to pay for a UI kit and want to know if the licence covers a paid desktop app, a SaaS, client work or an open-source project.
- Wrong note? Free icon sets: [[Icon Libraries]]. Free component libraries (shadcn/ui, Radix, daisyUI): [[Tailwind CSS v4 and Component Libraries]]. Licence basics: [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]. Design tool seats (Figma): [[Design & Prototyping Tools]].

## Icon sets compared

| Set | Price (2026-11) | Model | Seats | Size | Formats | Paid app / SaaS? | Attribution | Key limits |
|---|---|---|---|---|---|---|---|---|
| **Central Icons** (Iconists) | **Single $79**, **Team $179**, **Enterprise $499**, **Ultimate $1,999** | Ultimate is one-time; others not stated on page (**unverified** lifetime) | 1 / 5 / unlimited / unlimited | 2,000+ symbols × 30 variants (60,000+) | SVG, React, React Native, Solid.js, Figma and Framer plugins | Yes, unlimited if the end product uses **one style** | No | Mixing styles on Single/Team/Enterprise: **max 500 icons per style per product, 15,000 total**. Ultimate removes this. UI kits or design systems for **resale** capped at 500 icons per style even on Ultimate |
| **Untitled UI Icons** | **Free** (1,100+ line icons, Figma only); **PRO SOLO $59** (was $79); **PRO STUDIO $169** (was $199) | One-time, lifetime updates | 1 / up to 8 | PRO: 4,600+ (line, solid, duocolor, duotone) | Figma; PRO adds SVG, IconJar, private npm, editable masters | Yes | No | Standard licence: no resale as icon packs or UI kits, no exposing source |
| **Streamline** | **Free**; **Icons $19/month**; **Full access $29/month**; Elements $9; Illustrations $19; **Lifetime** (price on /lifetime, **unverified**); yearly ≈ 50% off | Subscription (or lifetime) | Per seat | 360,000+ icons, illustrations, elements | SVG, PNG, Figma plugin, API/MCP (free: 1,000 assets/week) | Yes on **every** plan, incl. Free | **Free plan: credit/link required.** Paid: none | Free exports Pro sets only as PNG ≤ 48 px. **Per-project caps:** 100 icons, 50 illustrations, 50 elements. Embedding/sublicensing only via Enterprise. Used assets stay licensed after cancelling |
| **Phosphor / Lucide / Fluent** (for contrast) | Free | MIT/ISC | — | 1,500–9,000 | SVG, fonts, packages | Yes | No (keep licence text) | None that matter. See [[Icon Libraries]] |

### Other paid or freemium sets (re-checked via search 2026-11-28)

| Set | Price signal | Attribution on free tier | Paid licence notes |
|---|---|---|---|
| **Font Awesome Pro** | Pro Lite $60, **Pro $120**, Pro Max $600 per year; Pro+ tiers $75/$150/$750 with FA7 (Wikipedia summary — official page not fetched, **unverified**) | Free set: CC BY 4.0 icons, credit kept in files | Subscribing grants a **perpetual** licence to Pro icons you have; cancelling ends updates and hosted kits |
| **Flaticon / Freepik Premium** | Premium about $14.50/month on annual billing per one 2026 review; Freepik reportedly rebranded as Magnific on 2026-04-28 (**unverified**) | **Yes** — visible credit like "Designed by Freepik" with a link | Premium, Premium+ and Pro need no attribution; re-downloading as a free user puts the item back under Free terms |
| **Icons8** | Subscription (**unverified** 2026 price) | Yes, link required | Paid removes link |
| **Noun Project** | Subscription (**unverified**) | CC BY credit | Paid gives royalty-free, no credit |

**Rule of thumb:** pay for an icon set only when you need **many variants of one consistent style** (e.g. line + solid + duotone at matching weights) or **specific coverage** the free sets lack. Phosphor already gives 6 weights free.

## UI kits compared

| Kit | Price (2026-11) | Model | Seats | What you get | Paid app / SaaS / client work | Hard bans |
|---|---|---|---|---|---|---|
| **Untitled UI PRO (Figma)** | Free tier; **SOLO $129** (was $149), **STUDIO $399** (8 users), **BUSINESS $999** (20), **ENTERPRISE $2,499** | One-time, lifetime updates | As listed | 10k+ components, variables + dark mode, 420+ page examples, 2,000+ icons | **Yes**: unlimited end products for you or clients, incl. one-time and subscription products | Reselling or giving away UI kits, templates, themes or starter kits built on it (even modified); sharing files with unlicensed users; group buys |
| **Untitled UI PRO (React)** | Free tier (open-source components, CLI); **SOLO $349** (was $499), **STUDIO $999**, **BUSINESS $2,499**, **ENTERPRISE $8,999** | One-time, lifetime updates | As listed | 5k+ components and sections, 250+ page examples, Tailwind v4.3, Figma sync | **Yes**, as long as **source files (JSX, Tailwind, Figma) are not exposed** | **No open-source repos** with PRO source; only components the docs mark MIT can go public. Enterprise purchases on/after 2026-06-14 use a separate EULA |
| **Tailwind Plus** (ex Tailwind UI) | **Personal $299** one-time; Team ~$779–$979 (25 seats) — third-party figures, **unverified** | One-time, lifetime access (historically) | 1 / 25 | UI blocks (marketing, app UI, e-commerce), templates, **Catalyst** React UI kit, vanilla JS support (added 2025-07-25) | Yes for end products, SaaS and client work (historical licence, **unverified** 2026 wording) | Reselling templates/themes/UI kits, redistributing components (**unverified** 2026 wording). Tailwind Labs **joined Shopify on 2026-09-09**; one 2026 source says new sales stopped — **unverified** |
| **shadcnblocks** | **Pro $89** (reg. $149), **Premium $179** (reg. $299), **Elite $239** (reg. $399); Team plan exists; CMS add-ons $227 sale | One-time, lifetime access | 1 user per plan | Pro: 2,241+ components, 3,334+ blocks; Premium adds 23 templates, Figma kit, admin kit; Elite adds 97+ pages and page builder | **Yes**: unlimited end products for your company and clients | Reselling components, building competing products; full terms at /license (not read) |
| **Flowbite Pro** | Third-party figures: developer licence ~$279 (Gumroad listing), "from $149" (tracker) — **unverified** | One-time (**unverified**) | Personal / team (**unverified**) | Figma design system, 450+ Tailwind blocks, admin dashboard (**unverified** counts) | Yes for end products (**unverified**) | Reselling as templates (**unverified**). Official page returned HTTP 403 to automated fetch on 2026-11-28 |

Prices are **Black Friday 2026** where marked "was"; normal prices return after the sale (most 2026 Black Friday offers seen on 2026-11-28 end around 2026-12-01, **unverified** per kit).

## What the licences have in common

| Question | Answer for all six (unless noted) |
|---|---|
| Can I sell a desktop app or SaaS whose UI uses the kit? | **Yes** |
| Can I build client websites with it? | **Yes** (Untitled UI, shadcnblocks explicitly; others historically) |
| Can I sell a template, theme, starter kit or UI kit built from it? | **No** |
| Can I put the kit's source in a public GitHub repo? | **No** (Untitled UI explicitly bans open-source repos; others ban redistribution) |
| Can my app be open source if it uses the kit? | Only if the kit's files stay out of the public repo (private npm package, Git submodule to a private repo, or the kit's MIT-marked free parts only) |
| Can two people share one seat? | **No** (Untitled UI bans credential sharing and group buys; Central counts seats) |
| Do I keep rights after cancelling? | One-time kits: yes, forever. **Streamline:** assets used in a project stay licensed; you lose access to new downloads |
| Do I need to credit them? | No on paid plans. **Streamline Free: yes** |

## Getting paid icons and kits into each stack

| Stack | How |
|---|---|
| **React / Next.js / Electron renderer** | Install the private npm package (Untitled UI PRO, Central) with an `.npmrc` token stored as a CI secret, never committed: `//npm.example.com/:_authToken=${NPM_TOKEN}`. For Tailwind Plus / shadcnblocks, copy the block code into `components/` (shadcn style) and keep the repo **private** |
| **Plain web** | Export SVG sprite (`<symbol>`), reference with `<svg><use href="/icons.svg#name"/></svg>` |
| **WPF** | Export SVG → convert to `Geometry`/`DrawingImage` with **SvgToXaml** or **SharpVectors**; put them in a `ResourceDictionary` (`Icons.xaml`) and reference `{StaticResource Icon.Settings}` in a `Path`. Set `Fill="{DynamicResource TextBrush}"` so icons follow theme |
| **WinUI 3** | Use `PathIcon` with the SVG `d` data, or `ImageIcon` with `SvgImageSource`. Keep Fluent System Icons for system-style glyphs so the app still feels native ([[Modern Windows Look and Fluent Design]]) |
| **Roblox** | Export PNG at 2× the display size (e.g. 96 px for a 48 px button), white glyph on transparent, then tint with `ImageColor3`. Pack many icons into one **sprite sheet** and use `ImageRectOffset`/`ImageRectSize` to save asset loads. Upload via Asphalt/Tarmac ([[Roblox Dev Tooling]]). Uploading the icons as images is fine — you're not redistributing the set — but **don't publish them to the Creator Store** as a free icon pack |
| **Godot 4** | Import SVGs directly; set import scale for HiDPI. Use as `TextureRect` or `Button.icon`. Tint via `modulate` |
| **Unity 6** | Import PNG as Sprite (2D and UI) or use the **Vector Graphics** package for SVG; build a Sprite Atlas. For UI Toolkit, SVG can be used as `VectorImage` |

## Decision guide

| If… | Then |
|---|---|
| Solo Windows utility, native look | Don't buy anything: **Fluent System Icons** (MIT) + WinUI. See [[Icon Libraries]] |
| Web SaaS on Tailwind + shadcn/ui | Free shadcn/ui first; buy **shadcnblocks Pro** ($89 sale) for marketing blocks if you need many pages fast |
| You design in Figma first and want design + code in sync | **Untitled UI PRO** Figma + React |
| You need one big, consistent icon family across app, site and store art | **Central Icons Single** ($79), stick to **one style** to avoid the 500-per-style cap |
| You want thousands of icons + illustrations for many small projects | **Streamline** yearly, but watch the **100 icons per project** cap |
| Your project is open source | Use MIT kits only (shadcn/ui, Untitled UI's MIT components, Phosphor, Lucide) |
| You plan to sell templates or a starter kit | None of these. Build from MIT parts and your own design |

## Worked example — website and account portal for a recipe-planner SaaS on a paid kit

Goal: a marketing site, pricing page, docs and a small account portal (sign in, manage subscription, export recipes) for a paid recipe-planner web app, in Next.js + Tailwind v4.

1. **Decide whether to pay at all.** shadcn/ui (MIT) + Lucide (ISC) can do the portal. The marketing pages are where a kit saves days. Budget: under $150.
2. **Pick.** **shadcnblocks Pro** at the Black Friday price of $89 (regular $149, checked 2026-11-28): one-time, one user, unlimited end products for your company. Its blocks are shadcn-native, so the portal stays on free components.
3. **Licence check before purchase.** Read `/license` (the earlier pass didn't): confirm "end product" covers a SaaS/portal, confirm no attribution, confirm reselling blocks and competing kits are banned. Save the page as PDF to `docs/licences/shadcnblocks-2026-11-28.pdf` with the order number (not the card details).
4. **Repo hygiene.** The site repo is **private**. If you ever open-source the app itself, the website lives in a separate private repo, so the kit never lands in public history. Add `components/blocks/` to a CODEOWNERS rule as "licensed — do not copy to public repos".
5. **Icons.** Lucide for UI icons (free, ISC). The app's own logo and the hero illustration are own work or Firefly-generated with provenance (see [[AI Tools for Devs & Artists]]).
6. **Fonts.** Inter and Geist self-hosted (OFL) — see [[Fonts & Typography]].
7. **Build and export.** Copy the needed blocks (hero, features grid, pricing table, FAQ, footer) into `components/blocks/`, restyle to brand tokens (`#7C4DFF` accent, dark surface `#101018`), delete unused blocks.
8. **Ship.** `CREDITS.md` lists "shadcnblocks Pro — commercial licence, 1 seat, purchased 2026-11-28" even though no credit is required. The site's `/licenses` page lists the MIT/ISC/OFL items only (a paid kit's licence isn't something users need to see).
9. **Don't later** turn this site into a "SaaS landing template" for sale — that's the banned template use.

## What great looks like (acceptance checklist)

- [ ] **The purchase is justified in writing:** which free option was tried, what it lacked (coverage, variants, design-code sync), and hours saved vs price.
- [ ] **Licence read before paying**, saved as PDF with date, plan, seat count and order number (never card details).
- [ ] **Kit restyled to the product's tokens** — the result shouldn't look like the kit's demo (users and reviewers recognise Untitled UI/Tailwind Plus defaults).
- [ ] **Only used parts shipped:** unused blocks/icons deleted; icon imports tree-shaken.
- [ ] **No kit source in any public place:** repo history, npm package, Docker image layers, source maps, mod kits, Figma Community.
- [ ] **Seats = humans** who open the files, including freelancers and contractors.
- [ ] **Accessibility kept or improved:** focus states, contrast and keyboard behaviour checked — kits vary, and restyling often breaks contrast ([[Colour & Palette Tools]], [[Component State Matrix]]).
- [ ] **Exit plan:** if the vendor disappears or changes terms, the downloaded files and licence copy are archived privately.

## Kit evaluation rubric (score before buying)

| Criterion | Weight | What to check |
|---|---|---|
| Stack fit | High | Same framework/version (React 19, Tailwind v4, shadcn registry format, Figma variables) |
| Licence fit | High | End product type (SaaS, desktop, game, client work), open-source plans, seat count |
| Accessibility | High | Keyboard focus, ARIA patterns (Radix/React Aria under the hood?), contrast of defaults |
| Coverage | Medium | Does it have the 10 screens actually needed (auth, settings, billing, tables, empty states)? |
| Customisability | Medium | Tokens/variables, not hard-coded colours; dark mode included |
| Update cadence | Medium | Changelog in the last 6 months; migration notes for major versions |
| Bundle impact | Medium | Extra dependencies (animation libs, chart libs) |
| Vendor risk | Low–Medium | Company size, acquisitions (e.g. Tailwind Labs joining Shopify), refund policy |

Buy if the high-weight rows are all "yes" and the kit saves more than ~2 days of work at the team's day rate.

## Questions to answer from the licence (or ask the vendor)

1. Is the licence **perpetual** or tied to an active subscription?
2. What counts as an **end product**, and is there a cap (users, projects, revenue)?
3. Is **client work** allowed, and does the client need their own licence to edit later?
4. Can the product be **open source**, and how must the kit files be kept out?
5. Is a **template/starter kit/theme** for sale banned (almost always yes)?
6. Are **AI tools** allowed to read the kit (e.g. pasting components into an AI assistant or training)? Some EULAs now restrict AI training — Unity's Asset Store terms bar using Asset Store content to train AI models without consent (searched 2026-12-01).
7. How many **seats**, and are contractors covered?
8. Is **attribution** required on any tier?
9. What happens on **refund** — must files be deleted?

## Keeping paid files private (patterns)

| Pattern | How | Good for |
|---|---|---|
| Private repo | Whole app private | Most closed-source products |
| Private npm package | Vendor's registry, token in CI secrets | Untitled UI PRO React, Central Icons |
| Private Git submodule | `git submodule add git@github.com:you/ui-kit-private.git src/kit` | Open-source app with a private UI layer (public builds then can't compile — document it) |
| Build-time fetch | CI downloads the kit from private storage before build | Open-source app whose official builds use the kit; forks use free fallbacks |
| Free fallback | Abstract icons behind an `<Icon name>` component that maps to Lucide when the paid set is absent | Open-source + paid look for official builds |

### `.npmrc` with a CI secret (not run — check before use)

```ini
# .npmrc (committed) — the token comes from the environment, never written here
@untitledui:registry=https://npm.example-vendor.com/
//npm.example-vendor.com/:_authToken=${VENDOR_NPM_TOKEN}
```

```yaml
# GitHub Actions step
- run: npm ci
  env:
    VENDOR_NPM_TOKEN: ${{ secrets.VENDOR_NPM_TOKEN }}
```

Registry host and scope are placeholders — use the ones in the vendor's install docs.

### Icon abstraction with a free fallback (React, not run — check before use)

```tsx
// src/ui/Icon.tsx
import * as Lucide from "lucide-react";
import type { ComponentType, SVGProps } from "react";

type IconName = "settings" | "user" | "download";
const fallback: Record<IconName, ComponentType<SVGProps<SVGSVGElement>>> = {
  settings: Lucide.Settings, user: Lucide.User, download: Lucide.Download,
};

// Paid set is resolved at build time via an alias (vite.config: resolve.alias["@paid-icons"])
let paid: Partial<Record<IconName, ComponentType<SVGProps<SVGSVGElement>>>> = {};
try { paid = (await import("@paid-icons/map")).default; } catch { /* open-source build: no paid icons */ }

export function Icon({ name, ...props }: { name: IconName } & SVGProps<SVGSVGElement>) {
  const C = paid[name] ?? fallback[name];
  return <C aria-hidden="true" width={20} height={20} {...props} />;
}
```

Note the wildcard `import * as Lucide` defeats tree-shaking in some bundlers; in production list named imports instead. Top-level `await` needs an ES2022 target.

## Game UI kits (Unity, Godot, Roblox, itch.io)

| Source | Typical price | Licence | Watch-outs |
|---|---|---|---|
| **Unity Asset Store GUI packs** (e.g. casual/mobile GUI kits, Layer Lab-style packs) | $10–$60 one-time | Unity Asset Store EULA (Standard): per-seat for "Tools", per-entity for "Art" (**unverified** current category rules); embedded use in games OK | No raw-file redistribution; no AI training on the content without consent (Unity terms, 2026); check whether the pack includes fonts with their own licence |
| **itch.io UI packs** (Kenney UI Pack is CC0 and free; many paid pixel UI packs $2–$15) | Free–$15 | Per pack: CC0, CC BY, or custom "use in games, no resale" | Read each pack's text; some forbid NFT/AI use or require credit |
| **Fab (Epic) UI packs** | Free–$50 | Fab Standard License: any engine, no standalone redistribution | Older Unreal-only items may differ |
| **Godot Asset Library themes** | Free | Usually MIT | Code licence may differ from art licence |
| **Roblox Creator Store UI models** | Free or USD (models $2.99–$249.99 since paid models launched) | Roblox terms; usable on Roblox only | Strip scripts, check for `require()` backdoors ([[Free Models, Plugins and Backdoors - Staying Safe]]) |
| **GraphicRiver / Envato Elements game GUI** | Per item / subscription | Envato licences (Elements: register each project) | Elements downloads must be registered to the project before release |

For Roblox-style cartoon menus, a SaaS kit is the wrong tool — use the house styles and [[Sleek Game and Roblox UI References]], [[Game Menus Shops and Inventory References]].

## Second worked example — buying a GUI kit for a Unity mobile puzzle game

1. **Need:** main menu, level select, shop, settings, pause, win/lose popups — 20 screens in a consistent casual style, in 1 week.
2. **Options weighed:** Kenney UI Pack (CC0, free) — coherent but generic; a $35 Asset Store casual GUI kit with 300+ sprites, PSD sources and demo scenes; commissioning (~10× the cost).
3. **Licence check:** Asset Store EULA allows embedding in a shipped game; files can't be redistributed raw; AI training on them is banned without consent. Kit's included font is OFL (confirmed in its readme) — ship `OFL.txt`.
4. **Purchase** recorded: invoice number, date, seat count in `docs/licences/`.
5. **Repo:** private. If the game's code is ever open-sourced, `Assets/ThirdParty/GUIKit/` is excluded and replaced with Kenney placeholders.
6. **Restyle:** hue-shift the panels to the game's palette, replace the default title font with the game's display font, add custom icons for power-ups — so the store page doesn't look like twenty other games using the same kit.
7. **Pipeline:** Sprite Atlas per screen group; 9-slice borders set in the Sprite Editor; TextMeshPro font assets with fallback ([[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]).
8. **Accessibility:** buttons ≥ 48 dp, text ≥ 14 pt equivalent, colour + icon for locked/unlocked levels.
9. **Credits:** kit author named in the credits screen as goodwill (not required).

## Common AI mistakes with paid kits

| Mistake | Fix |
|---|---|
| Copy-pasting paid kit code into a public GitHub example or gist | Keep it private; publish only your own code |
| Claiming "MIT" for a paid kit because it uses Tailwind/shadcn | The kit's own licence governs its files |
| Using Black Friday "now" prices as normal prices | Note the regular price |
| Recommending Tailwind Plus without checking it's still sold after the Shopify move | Check the official page first |
| Suggesting one seat for a team | Count humans |
| Shipping the kit's demo look unchanged | Restyle to the brand's tokens |
| Feeding a whole kit into an AI tool to "convert" it to another framework and selling the result | Usually a derivative-template breach |

## Pitfalls
- **Committing a paid kit to a public repo.** This is the most common breach. Add the kit folder to `.gitignore` or keep it in a private package; check old commits too (history counts).
- **Leaking the npm token.** Private npm tokens in a committed `.npmrc` let anyone install the kit. Use environment variables in CI and rotate a token that leaks.
- **Buying SOLO for two people.** Seats are per person; upgrade (Untitled UI discounts what you already paid).
- **Mixing many Central styles in one product on a Single licence.** Over 500 icons per style per product breaks the terms; Ultimate removes it.
- **Hitting Streamline's per-project caps** (100 icons) without noticing. Count what you ship.
- **Using Streamline Free without credit.** Free requires a link to the creator.
- **Selling a "Notion template" or "dashboard starter" built on Tailwind Plus/Untitled UI/shadcnblocks.** That's a template product, banned by all of them.
- **Paying for a kit you'll fight.** Kits encode one visual style. If your brand is cartoon/game-like (Roblox simulator UI), a SaaS kit won't fit. Use the house Roblox styles instead.
- **Assuming Black Friday prices are normal.** "Was" prices return after the sale.

## Checklist
- [ ] Licence PDF/page saved to `docs/licences/` with purchase date, plan and seat count.
- [ ] Kit source is **not** in any public repository or downloadable mod kit.
- [ ] npm tokens live in CI secrets, not in the repo.
- [ ] Seats match the number of people opening the files.
- [ ] Central: one style per product, or Ultimate licence.
- [ ] Streamline: per-project counts under the caps; credit present if on Free.
- [ ] `CREDITS.md` lists the kit even though credit isn't required.

## FAQ

**Can I use a paid UI kit in a Roblox game?** Licence-wise usually yes (it's an end product), but SaaS kits look wrong in simulator UI. Paid icon PNGs inside your game are fine; publishing them as a Creator Store icon pack is redistribution.

**Can I open-source my app if it uses Untitled UI PRO?** Only if the PRO source isn't in the public repo. Untitled UI explicitly bans open-source repos with PRO files; keep them in a private package or use only its MIT-marked parts.

**Do one-time kits stay mine if the company stops selling them?** The licence you bought stays valid under its terms; you may lose updates or downloads. Keep a local copy of the files and the licence page.

**Is Font Awesome Pro a subscription or a purchase?** A yearly subscription (about $120 for Pro, **unverified**) that grants a perpetual licence to the Pro versions you have when you stop paying.

**Do I need to credit Flaticon icons?** On the free tier, yes — a visible "Designed by Freepik"-style credit with a link. Premium removes it.

**Can my freelancer use my kit seat to build my site?** No; seats are per person. Buy a seat for them, or have them use their own licence and confirm it covers client work.

**Is a Black Friday price the real price?** No. The "was" price returns after the sale (most 2026 offers end around 2026-12-01, **unverified** per kit).

**Are paid kits worth it for a game?** For mobile/casual Unity or Godot games, a $20–$60 GUI kit often is, if restyled. For Roblox, kits from SaaS vendors don't fit; Creator Store UI models are Roblox-only and must be checked for scripts.

**Can I paste a paid component into an AI assistant to adapt it?** Using it for your own end product is usually fine, but check the licence for AI clauses; some marketplaces (Unity Asset Store) ban using content to *train* AI models without consent.

**What if the vendor is acquired or stops selling?** Your licence normally continues under the terms you bought; archive the files and licence page privately in case downloads disappear.

## Unverified / changes fast
- Unity Asset Store EULA seat/entity rules for Tools vs Art categories (AI-training restriction confirmed via search 2026-12-01).
- **Tailwind Plus** current price, team seat count and whether new sales are still open after the Shopify announcement (2026-09-09); licence wording (the licence page needed a login on 2026-11-28).
- **Flowbite Pro** prices and licence (official page returned 403).
- **Central Icons** whether Single/Team/Enterprise are one-time or recurring.
- **Streamline Lifetime** price; yearly prices.
- **shadcnblocks** full licence page and Team price.
- All "was / now" prices are Black Friday 2026 sale prices.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — open web apps built on free shadcn/Tailwind parts, for comparison before buying.
- [[Web and SaaS UI References]] — what polished SaaS UIs look like, kit or no kit.
- [[Open Source, Closed Source and Licences]] — why kit source can't go into a public repo.
- [[UI Inspiration Galleries]] — browse before you buy a visual style.
- Untitled UI licence: https://www.untitledui.com/license
- Streamline pricing and licence: https://www.streamlinehq.com/pricing
- shadcnblocks pricing: https://www.shadcnblocks.com/pricing
- Font Awesome licence: https://fontawesome.com/license

## Sources
- Font Awesome Pro tiers and Freepik/Flaticon attribution rules: re-checked via search 2026-11-28 (Wikipedia summary; Freepik plan docs) — https://en.wikipedia.org/wiki/Font_Awesome , https://www.freepik.com/pricing
- Untitled UI pricing: https://www.untitledui.com/pricing — Figma, React and Icons tiers, one-time payments, seats (checked 2026-11-28)
- Untitled UI licence: https://www.untitledui.com/license — allowed end products, resale and open-source bans, seat rules, Enterprise EULA from 2026-06-14 (2026-11-28)
- Streamline pricing: https://www.streamlinehq.com/pricing — plans, free attribution rule, per-project caps, post-cancellation rights (2026-11-28)
- Central Icons: https://iconists.co/central — counts, tiers, one-style rule, 500-per-style cap (2026-11-28)
- shadcnblocks pricing: https://www.shadcnblocks.com/pricing — tiers, counts, one-time, licence FAQ (2026-11-28)
- Tailwind blog: https://tailwindcss.com/blog — "Tailwind is joining Shopify" (2026-09-09), Tailwind UI → Tailwind Plus (2025-03-04) (2026-11-28)
- Tailwind Plus price (third-party): https://toolradar.com/tools/tailwindcss/pricing , https://devtoolpicks.com/blog/best-tailwind-plus-alternatives-indie-hackers-2026 (2026-11-28, **unverified**)
- Flowbite Pro (third-party): https://flowbite.gumroad.com/l/uyrjh , https://www.xpay.sh/saas-pricing/flowbite/ (2026-11-28, **unverified**)
- Unity Asset Store terms (AI-training ban without consent), searched 2026-12-01: https://unity.com/legal/as-terms , https://support.unity.com/hc/en-us/articles/16455448218516-Can-I-use-assets-to-train-AI-models
- Roblox Creator Store paid models/plugins price ranges, searched 2026-12-01: https://create.roblox.com/docs/production/sell-on-creator-store
- Font Awesome 7 (released 2025-07; free icons CC BY 4.0 for SVG/JS, OFL for fonts, MIT for code; v6 now LTS), searched 2026-12-01: https://github.com/FortAwesome/Font-Awesome , https://en.wikipedia.org/wiki/Font_Awesome

## Related
- [[Icon Libraries]] · [[Tailwind CSS v4 and Component Libraries]] · [[Design Systems and Tokens]] · [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] · [[Photo and Illustration Libraries]] · [[Design & Prototyping Tools]]
- [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] · [[Open Source, Closed Source and Licences]] · [[Tools & Assets MOC]]
- [[Component State Matrix]] · [[Sleek SaaS and Web App UI References]] · [[Sleek Game and Roblox UI References]] · [[Free Models, Plugins and Backdoors - Staying Safe]]
