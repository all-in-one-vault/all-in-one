---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, teardown, monetisation]
source: claude-chat
cssclasses: [sec-teardowns]
type: guide
summary: "How 30+ torn-down apps charge: licence models with Nov 2026 prices (Steam one-time, one-time + updates, freemium limits, usage pools, cosmetics), trial lengths, when to show an upgrade prompt, a spec for the upgrade sheet, what backfired, and entitlement/licence code notes — plus upgrade prompts on Roblox (PromptGamePassPurchase, idempotent ProcessReceipt), Discord bots (limit-hit reply), mobile and web paywall screens, extensions and Steam games, a 10-point monetisation quality bar and common AI mistakes."
use-when: ["choosing a licence model for a desktop utility", "deciding trial length and risk reversal", "designing an upgrade prompt or paywall sheet", "planning a price rise", "pricing AI usage or credits"]
level: intermediate
---

# Paywalls and Upgrade Prompts in Desktop Apps

> [!summary] TL;DR
> - First paid Windows utility: **cheap one-time on Steam** ($4.99–$6.99, gaming) or **one-time + 1 year of updates + optional renewal** (CleanShot $35 / $19, general desktop).
> - **Prompt when the user reaches for more** (limit hit, locked control, export, quality ceiling) — never at launch or in session one.
> - **Trials build habit** (Bartender 4 weeks); **reminders before charging build trust** (Strava, 2 days before).
> - AI and cloud features use **usage pools with a $20 anchor and $100/$200 power tiers** (Claude, ChatGPT, Cursor, Copilot) — show usage in a plain unit.
> - **Price rises need new value, grandfathering or a loyalty discount** — 1Password (+33%) and Bitwarden (Premium $10 → $19.80) both drew backlash in 2026.
> - **Never take away or worsen a free feature**; publish prices plainly.

## Use this note when
- You're choosing how to charge, how long the trial is, or when to ask for money.
- You're designing the upgrade sheet or the "updates expired" screen.
- **Read instead:** [[Pricing Models for Desktop Utilities]] and [[Free vs Pro Feature Splits]] for strategy; [[Where to Sell Desktop Software]] for stores; [[Licensing and Anti-Piracy]] for keys; [[Dark Patterns and Ethical Monetization]] for what not to do; [[Monetisation and Payments]] for mobile/web payments.

How the torn-down apps ask for money: the licence model, the trial, the moment and shape of the upgrade prompt, and what backfires. Pricing strategy itself lives in [[Pricing Models for Desktop Utilities]] and [[Free vs Pro Feature Splits]]; stores and payment providers in [[Where to Sell Desktop Software]]; licence keys and piracy in [[Licensing and Anti-Piracy]]; security-app specifics in [[Selling a Security App]].

**Marks:** prices checked on vendor pages on 27 Nov 2026 — Black Friday week, so some are sale prices (noted). (v) verified · (3p) third-party · (gk) general knowledge.

---

## 1. Licence models seen in the teardowns

| Model | How it works | Example (price) | Good for |
|---|---|---|---|
| **Cheap one-time on Steam** | Pay once; Steam handles payment, updates, reviews, refunds | Wallpaper Engine $4.99 (v), Lossless Scaling $6.99 (v) | Gaming utilities |
| **One-time on an app store** | Perpetual licence via the store | Magnet $4.99 Mac App Store, "no subscription" (v); Things Mac ~$49.99 regular ($34.99 on 30% sale) (v) | Single-purpose polished tools |
| **One-time + 1 year of updates + optional renewal** | Keep the version forever; renew to keep getting updates | CleanShot Basic $35 regular ($24.50 on sale), renewal $19/yr (v) | Desktop tools with steady updates |
| **One-time per major version** | Licence covers a major version; paid upgrade to the next | Bartender 7 (all v7 updates) (v); Sublime Text personal licences cover a major version, v4 needed a paid upgrade (v) | Mature tools with big releases |
| **One-time + optional subscription** | App licence plus a sub for cloud/pro tools | CleanShot + Pro $5/user/mo yearly; Bartender 7 + Bartender Pro (v) | Tools with a server-side extra |
| **Lifetime supporter** | One big payment for everything forever | Bartender Mega Supporter (now includes Pro) (v); Obsidian Catalyst $25 (v) | Fans; early cash |
| **Freemium with limits** | Free is useful but capped | Raycast Free (3-month clipboard, no AI) → Pro $10/mo or $96/yr (v); Todoist 5 projects → Pro $5/mo yearly (v); Linear 250 issues → Basic $10/user/mo (v) | Daily-use tools |
| **Free app + paid service** | Charge for what costs you money | Obsidian Sync $4/mo yearly, Publish $8/site/mo (v) | Local-first tools |
| **Subscription only** | No free tier; trial | 1Password $3.99/mo yearly, 14-day no-card trial (v) | Security with ongoing service |
| **Cosmetics / identity tier** | Pay for looks, not power | Discord Nitro Basic $2.99/mo (v) | Social/gaming |
| **Bundle** | Included in a bigger subscription | CleanShot in Setapp (v); Clipchamp Premium in Microsoft 365 (v) | Reach |
| **Usage pools by tier** (new) | Same features, more usage per tier | Cursor Plus $8 / Premium $30 / Super $100 / Ultra $200 (v); Claude Pro $20 / Max $100 / Ultra $200 (v); ChatGPT Go $8 / Plus $20 / Pro $200 (v launch post) | AI, cloud processing |
| **Metered credits in plain money** (new) | Credits with a published value | GitHub Copilot: 1 AI credit = $0.01; Pro $10 includes $15 of credits (v) | Anything with variable cost |
| **Quantity-gated creator tier** (new) | Free core, caps on automations/storage/AI | Streamlabs Ultra from $15.75/mo: 10 vs 5 automations, 10 GB vs 1 GB, multistream (v) | Creator tools |
| **Cheap annual security sub** (new) | Low yearly price as the anchor | Bitwarden Premium $19.80/yr, Families $47.88/yr for 6 (3p); Proton Pass Plus ~$1.99/mo yearly (v) | Security with a free tier |
| **Free software, paid hardware** (new) | Software is the hardware's support act | Razer Synapse, G HUB (v pages) | Not for indies — but explains why vendor apps are bloated |

---

## 2. Trials and risk reversal

| Approach | Example | Notes |
|---|---|---|
| Long free trial | Bartender 7 **4 weeks** unlimited (v) | Lets a habit form before asking |
| Short trial for the sub | Bartender Pro **14 days** (v); Medal Premium **14 days** (v) | |
| No-card trial | 1Password **14 days, no credit card** (v) | Higher starts, lower conversion (industry pattern) |
| Card-up-front trial with reminder | Strava **30 days**, reminder **2 days before** it ends (v) | The reminder is a trust signal — copy it |
| Long free intro for new users | Spotify Premium **3 months free** (v) | Only works with high LTV |
| No trial, money-back | CleanShot **30-day money-back** (v); Sublime Text **30-day refund** (v) | Simple for one-time licences |
| Platform refund as trial | Steam refunds within **14 days and under 2 hours** played (v) | Your wow must land inside 2 hours |
| First-year promo price | 1Password $2.99/mo for year one, then $3.99 (v) | Watch renewal backlash |
| Student / education discount | Raycast **50% off Pro** (v); CleanShot **30% off** (v); Strava student **50% off** (v); Streamlabs **50% for up to two years** (v) | Cheap goodwill |
| Loyalty discount on a price rise | Bitwarden: one-time **25% off** first renewal at the new price (3p) | Softens the headline |
| Grandfathered legacy plans | Cursor keeps legacy Pro/Pro+/Ultra for existing subscribers (v) | Lets you change plans without churn |
| Annual discount | Claude Pro $17/mo yearly vs $20 monthly; Cursor annual ≈ 10 months' price (v) | Yearly retains better (RevenueCat data below) |

**Data point (mobile, use with caution for desktop):** RevenueCat's 2025 report: 17–32-day trials convert at a median **45.7%**; about **80–90% of trials start on install day**; hard paywalls convert downloads to paid at **12.1%** vs **2.2%** for freemium but refund more (**5.8%** vs 3.4%); year-one retention is **44.1%** for yearly plans vs **17.0%** for monthly. Lesson that likely transfers: **the first session is where the decision happens, and yearly plans retain far better.**

---

## 3. When to show an upgrade prompt

| Trigger | Example | Prompt style |
|---|---|---|
| **Limit hit** | Raycast clipboard beyond 3 months; Todoist 6th project; Linear 251st issue | Inline card at the limit: what's capped, the Pro amount, one button |
| **Locked feature touched** | Custom themes (Raycast Pro), colour themes (Nitro) | "PRO" chip on the control; click opens a sheet with a preview of the feature |
| **Export watermark** | Medal free downloads | Small "Remove watermark" link next to Export |
| **Quality ceiling** | Medal 1080p / 20-minute uploads; Clipchamp 4K export in Premium | Option visible but marked Pro |
| **Value moment** | After a celebration, a recap, a successful fix | Gentle "Support / Go Pro" link — never a blocking modal |
| **Trial ending** | Strava's 2-day reminder | Email/notification + in-app chip "3 days left" |
| **Updates expiring** | CleanShot after 1 year | "Your updates ended on…; renew for $19 to get v X" in the About/update screen |
| **Seasonal sale** | Black Friday 30% off (Things, CleanShot) | Banner in the update dialog or site, not a popup on launch |
| **Usage running low** (new) | AI credits / weekly pool at 80% | Usage meter turns amber; sheet explains reset date and next tier |
| **Quantity cap** (new) | Streamlabs 6th automation, cloud storage full | Inline "You've used 5 of 5" with upgrade link |

**Rule of thumb:** prompt **at the moment the user reaches for more**, not at launch, and never during the first session of a desktop utility unless it's the trial screen itself.

---

## 4. Anatomy of a good upgrade sheet (spec)

- **Size:** 480–560 px wide modal sheet or a right-side panel; 8 px radius on Windows 11 (v).
- **Top:** the specific thing they just tried ("Unlimited clipboard history"), with a live preview or screenshot.
- **Middle:** 3–5 benefit bullets, the first one being the one they reached for.
- **Price block:** yearly first with monthly equivalent, monthly second; show the real total ("$96 billed yearly"). If there's a one-time option, show it prominently — one-time is a selling point for utilities.
- **Risk reversal line:** "14-day free trial" / "30-day money-back" / "Cancel anytime from Settings".
- **Buttons:** one primary ("Start free trial" / "Buy Pro"), one quiet "Not now". Esc closes.
- **Footer:** "Restore purchase / Enter licence key".
- **Never:** countdown timers that reset, pre-ticked add-ons, hidden monthly price.

---

## 5. What backfires (with examples)

| Anti-pattern | Example | What happened |
|---|---|---|
| Paywalling a feature that used to be free | Strava Year in Sport → subscribers only; CapCut captions → Pro | Public backlash (sources in [[Consumer and Cool App Teardowns]]) |
| Worsening the free tier to push the sub | Duolingo hearts → energy (drains on every exercise) | Petitions, "I quit" articles, negative polls (3p) |
| Price rise without clear new value | 1Password Individual $35.88 → $47.88/yr (+33%) from 27 Mar 2026 | Users weighed Apple Passwords/Bitwarden; others accepted it citing added features (TidBITS) |
| Monetisation crowding the core | Discord shop/Quests push | "Growing monetisation" criticism (3p) |
| Hidden prices | Bartender and Medal pages didn't show prices to the fetch (v); Superhuman monthly prices unpublished | Users and comparison sites fill the gap with wrong numbers |
| Login walls before value | GeForce Experience login (gk) | NVIDIA App made login optional (v) |
| Ads + resource use in a game tool | Medal reviews mention more ads and CPU/GPU load (3p) | Reviews blame the free tier |
| Price doubling | Bitwarden Premium $10 → $19.80/yr (Jan 2026) | "Doubles price" headlines despite the low absolute price (3p) |
| Repeated plan overhauls | Cursor moved to Plus/Premium/Super/Ultra with legacy plans closed (v) | Confusion; grandfathering limited churn (inference) |
| Vague usage limits | "5x more usage" wording across AI plans | Users can't predict cost; prefer GitHub's $0.01-per-credit clarity |
| Ads in a cheap tier | ChatGPT Go "may include ads" (v) | Acceptable for a consumer chatbot; risky for a utility users rely on (inference) |

---

## 6. Implementation notes (solo dev)

| Piece | How | Effort |
|---|---|---|
| Entitlements | `entitlement{plan, expires_at?, updates_until?, features[]}` cached locally; check through one `IsEnabled(feature)` function | S |
| Licence keys | Signed licence file (Ed25519) containing email, plan, `updates_until`; verify offline with the public key in the app | S–M |
| Store/payments | Steam (gaming), Microsoft Store, or a merchant of record (Paddle / Lemon Squeezy) for tax handling — see [[Where to Sell Desktop Software]] and [[VAT and Sales Tax for Software Sellers]] | M |
| Trial clock | Store trial start signed + server time when online; don't fight determined pirates — see [[Licensing and Anti-Piracy]] | S |
| "Updates until" model | Compare build date with `updates_until`; older builds keep working forever | S |
| Upgrade sheet | One reusable component taking `{feature_id, title, preview, bullets}` | S |
| Prompt frequency cap | `prompts_shown{feature, ts}`; max one non-blocking prompt per session, none in session one | S |
| Grandfathering | `price_cohort` on the licence; honour old price for existing customers | S |
| Usage metering | `usage{period_start, units_used, units_included}`; server-side for cloud/AI; client shows a meter | M |
| BYOK | user key stored with DPAPI/Credential Manager; requests go direct to provider | S (see [[Keys, Cost Control and Abuse Prevention for Paid Apps]]) |

---

## 7. Prices, currency and regional rules — UK, EU and US (new, 2026-11-28)

Most indie sellers show prices to buyers in several regions at once, and the rules differ by where the *buyer* lives. The rows below compare the UK, the EU and the US; other regions have their own rules.

| Topic | What to do | Why |
|---|---|---|
| Tax-inclusive display | Show **£ and € prices including VAT**; US prices before sales tax | UK/EU consumer price rules expect the total price; US buyers expect tax at checkout. A merchant of record (Paddle, Lemon Squeezy) handles the calculation — see [[VAT and Sales Tax for Software Sellers]] |
| Round local prices | £12, €14, $14.99 — not converted £11.37 | Converted odd prices look like a foreign shop; see [[Localising the Store Page and Pricing]] |
| Steam regional pricing | Accept Steam's suggested regional matrix as a start, then adjust | Steam suggests prices per currency from your USD base; very low regions attract key resellers (gk) |
| Subscription cancellation | Cancel in the same number of steps it took to subscribe; send a reminder before a free trial converts | UK DMCC Act 2024 subscription rules (commencement expected 2026 — **unverified** date), EU consumer rules and US state auto-renewal laws (e.g. California's) push this direction; the US federal "click-to-cancel" rule was vacated in 2025 (gk — **unverified**). Strava's 2-day reminder already complies in spirit |
| Digital content withdrawal right | At checkout, get explicit consent that delivery starts now and the 14-day withdrawal right is lost | UK Consumer Contracts Regulations / EU CRD; without it, buyers may claim a refund for 14 days. The US has no general statutory withdrawal right — your refund policy and the store's rules apply |
| Drip pricing | No mandatory fees revealed late | UK DMCC Act bans drip pricing (in force from April 2025 for unfair commercial practices — **unverified** exact scope); EU unfair-practices rules and US FTC/state junk-fee rules point the same way |
| Fake urgency | No resetting countdowns or "only 3 left" for software | Covered by [[Dark Patterns and the Law - Regulation Tracker]] |

**Price points that recur in Nov 2026 (summary of this note's teardowns):**

| Band | Typical items |
|---|---|
| $5–$7 one-time | Steam gaming utilities (Wallpaper Engine, Lossless Scaling), Magnet |
| $8–$10/month | Entry AI tiers (ChatGPT Go, Cursor Plus), Raycast Pro, Copilot Pro |
| $20/month | The AI "standard" anchor (Claude Pro, ChatGPT Plus) |
| $20–$50/year | Password managers (Bitwarden $19.80, 1Password $47.88) |
| $25–$50 one-time | Polished single-purpose desktop tools (CleanShot $35, Things ~$49.99) |
| $100–$200/month | AI power tiers (Claude Max/Ultra, ChatGPT Pro, Cursor Ultra) |

---

## 8. Upgrade prompt states (new)

A prompt component needs more states than "show" and "hide". Build these into one component so behaviour is consistent.

| State | Trigger | UI | Exit |
|---|---|---|---|
| `Hidden` | Default; first session; user in a game/fullscreen | Nothing | — |
| `Chip` | Pro control visible | 10–11 px "PRO" chip, accent outline, beside the control label | Click → `Sheet` |
| `InlineCard` | Limit reached ("3 of 3 rules") | Card in the list where the next item would go, one link | Dismiss (×) hides for 14 days |
| `Sheet` | User clicked a Pro control or the card | Section 4 spec | Buy / Trial / Not now (Esc) |
| `TrialBadge` | Trial active | Title-bar or Settings chip "Pro trial · 9 days left" | Becomes `TrialEnding` at 3 days |
| `TrialEnding` | 3 days and 1 day left | Chip turns amber; one notification at 3 days, one at 1 day | Ends → `Expired` |
| `Expired` | Trial over | Pro features revert gracefully; data kept read-only; one-time "Your trial ended — what you keep" sheet | Buy or ignore |
| `UpdatesEnded` | Build date > `updates_until` | About page line + update dialog note; app keeps working | Renew |
| `Owned` | Licence valid | "Pro" in About; no prompts ever | — |

**Frequency rules (spec):** at most one `Sheet` opened by the app per 7 days (user-opened sheets don't count); no prompts in session one; never while a fullscreen app or game is foreground; `Not now` three times on the same feature = stop prompting for that feature for 90 days.

## 9. Upgrade prompts beyond desktop: Roblox, Discord bots, mobile, web and extensions (new, 2026-12-01)

The same rules (value first, prompt at the moment of need, one quiet "Not now", no fake urgency) apply everywhere, but each platform has its own purchase mechanics. Platform details are general knowledge (gk) as of 2026-12-01 — check the official docs before building.

| Platform | Paid units (gk) | Where the prompt belongs | Platform rule to respect |
|---|---|---|---|
| **Roblox game** | game passes (one-time perks), developer products (repeatable), subscriptions, avatar items | at the moment a perk would help (shop near the action, a "2× speed" button on the slow task), never mid-combat | purchases granted server-side in `ProcessReceipt`, idempotent; paid random items show odds; age-appropriate design ([[Monetisation Policy, Safety and Age Rules]], [[Roblox Development MOC]]) |
| **Discord bot** | premium per server or per user (Discord's own app monetisation where available, or an external checkout) | inside the reply when a limit is hit ("3 of 3 ticket panels used"), with a premium button; and on the dashboard | never DM-spam upgrade offers; free tier must stay useful ([[Discord Bot Monetisation and Growth]]) |
| **Mobile app** | store in-app purchases and subscriptions | after the first win; on the locked feature; a paywall screen with the trial terms visible | App Store / Google Play billing rules and regional exceptions; clear trial end date; restore purchases button |
| **Web app / SaaS** | subscriptions and seats via a payment provider or merchant of record | at limits (projects, seats, history); billing page with plan comparison | tax-inclusive prices for UK/EU buyers; easy cancel ([[Payment Providers Compared - Fees Table]]) |
| **Browser extension** | external checkout; licence stored in extension storage | in the options page and when a Pro action is clicked | store policies on payments and remote code; no paywall on safety features |
| **Indie game (Steam)** | premium price, DLC, supporter packs | store page and main menu "Support the dev" | no pay-to-win in single-player achievements; refund window ([[Monetisation for Premium PC Games]]) |

### Roblox: prompt a purchase and grant it safely

Not run — check before use. The client asks; the server grants exactly once.

```lua
--!strict
-- Client (LocalScript): prompt when the player taps the "2x Growth" button.
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local GROWTH_PASS_ID = 0 -- your game pass id

script.Parent.Activated:Connect(function()
	MarketplaceService:PromptGamePassPurchase(Players.LocalPlayer, GROWTH_PASS_ID)
end)
```

```lua
--!strict
-- Server (Script): developer products are granted in ProcessReceipt, idempotently.
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")

local PRODUCTS: { [number]: (Player) -> boolean } = {
	[0] = function(player) -- your developer product id: 500 coins
		return PlayerData.addCoins(player, 500)  -- your data module; returns true when saved
	end,
}

MarketplaceService.ProcessReceipt = function(info)
	local player = Players:GetPlayerByUserId(info.PlayerId)
	if not player then return Enum.ProductPurchaseDecision.NotProcessedYet end
	if PlayerData.hasReceipt(player, info.PurchaseId) then          -- already granted: acknowledge again
		return Enum.ProductPurchaseDecision.PurchaseGranted
	end
	local grant = PRODUCTS[info.ProductId]
	if grant and grant(player) then
		PlayerData.recordReceipt(player, info.PurchaseId)           -- stored in the same save as the coins
		return Enum.ProductPurchaseDecision.PurchaseGranted
	end
	return Enum.ProductPurchaseDecision.NotProcessedYet              -- Roblox retries later
end
```

UI polish: show the price in Robux on the button, a short "what you get" line, and an instant thank-you pop after the grant (fired from the server). Full receipts guidance: [[Monetisation]] and [[DataStores, Session Locking and ProfileStore]].

### Discord bot: limit-hit upgrade inside the reply

Not run — check before use. Shows the limit, what Premium adds, and a link to your checkout; swap the link for Discord's premium button if you sell through Discord's own monetisation (check the current discord.js and Discord docs — **unverified** API names).

```js
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';

export async function replyLimitHit(interaction, { used, limit, feature, checkoutUrl }) {
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setLabel('See Premium').setStyle(ButtonStyle.Link).setURL(checkoutUrl),
  );
  return interaction.reply({
    flags: MessageFlags.Ephemeral,                 // only the admin sees the upsell
    content: `You've used ${used} of ${limit} ${feature} on the free plan. ` +
             `Premium raises this to 25 and adds custom branding. Existing ${feature} keep working.`,
    components: [row],
  });
}
```

### Mobile and web: a paywall screen that passes review and respects users

| Element | Spec |
|---|---|
| Headline | the feature they tapped, not "Go Premium" |
| Plans | yearly first with monthly equivalent and the real yearly total; monthly second |
| Trial terms | "7 days free, then £39.99/year. Cancel anytime in Settings." visible above the button, not in small print |
| Buttons | one primary; "Restore purchases"; a visible close (×) — hidden close buttons fail store review and trust (gk) |
| After purchase | unlock instantly, thank once, show what changed |
| Trial reminder | notify 2 days before conversion |

## 10. What great looks like — monetisation quality bar (new)

| # | Check | Pass |
|---|---|---|
| 1 | Free is genuinely useful | a free user can do the core job forever |
| 2 | Prompt at the moment of need | prompts appear only when a user reaches for a paid thing or hits a limit |
| 3 | Price is clear before the click | total price, period and trial end shown; tax-inclusive where required |
| 4 | Purchases are granted reliably | server-side, idempotent, retried; "Restore" exists |
| 5 | Cancel is as easy as subscribe | same number of steps; reminder before trial conversion |
| 6 | Nothing is taken away | existing users keep what they had when pricing changes (grandfathering) |
| 7 | No dark patterns | no resetting timers, no confirmshaming, no pre-ticked add-ons ([[Dark Patterns and the Law - Regulation Tracker]]) |
| 8 | Owners never see prompts | `Owned` state silences all upsells |
| 9 | Young audiences protected | no pressure tactics; odds shown on paid randomness |
| 10 | The paid line matches cost | usage-heavy features (AI, storage) are priced by usage |

## 11. Common AI mistakes when building paywalls

| Mistake | Fix |
|---|---|
| Granting purchases on the client | grant on the server after the platform confirms; idempotent by purchase id |
| Checking the licence only at startup | re-check on a schedule and offline grace period; cache the entitlement signed |
| Paywalling a feature that was free | grandfather existing users; add new value to the paid tier instead |
| Upsell modal on first launch | no prompts in session one |
| "PRO" badges on half the UI | chips only where a paid control actually sits; group Pro features |
| Prices hard-coded in the UI | read from the store/provider so regional prices and sales are correct |
| Forgetting "Restore purchases" | required on mobile; useful everywhere |

## Decision guide

| If your app is… | Charge with… | Trial / risk reversal | Example |
|---|---|---|---|
| A gaming utility with an instant visible effect | One-time $4.99–$9.99 on Steam | Steam's 2-hour refund | Wallpaper Engine, Lossless Scaling |
| A general Windows/Mac utility with steady updates | One-time + 1 year of updates, renewal ~55% of price | 30-day money-back | CleanShot |
| A daily-use tool where free is genuinely useful | Freemium with quantity/history limits + yearly Pro | Free tier is the trial | Raycast, Todoist |
| Local-first app with optional cloud | Free app + paid sync | Free app | Obsidian |
| Security tool with a server component | Low annual subscription, free tier | 14-day no-card or free tier | Bitwarden, 1Password |
| Feature with variable cost (AI, transcoding) | Usage pool or credits in plain money, BYOK option | Small free allowance | Copilot, Cursor |
| Social/gaming identity product | Cosmetics tier | Free core | Discord Nitro Basic |
| Roblox game | Game passes for permanent perks, developer products for repeatables, cosmetics | Free core loop; perks shown in context | see section 9 |
| Discord bot | Premium per server with higher limits and branding | Free tier forever; optional trial per server | see section 9 and [[Discord Bot Monetisation and Growth]] |

## Worked example

### Applying this note to a focus-timer tray tool and a notes web app

**A. Focus-timer tray tool (Windows) — model, prompts, sheet.**
- **Model:** one-time **$7.99 / £6.99 / €7.99** (tax-inclusive where the buyer's region expects it) on the Microsoft Store and direct via a merchant of record. No subscription. Rationale: no running costs, a daily habit tool, same band as Magnet and the cheap Steam utilities.
- **Free vs Pro:** Free = the timer, global start/pause hotkey, 3 presets, today's stats. Pro = unlimited presets, scheduled focus blocks, app/site blocking during sessions, 12-month stats history, Stream Deck keys.
- **Prompt points:** (1) adding a 4th preset shows an `InlineCard` in the presets list: "Free includes 3 presets. Pro: unlimited, plus scheduled focus blocks. $7.99 once." [Get Pro] [×]; (2) "PRO" chips on Schedule and Blocking; (3) nothing in session one, nothing while a focus session is running.
- **Sheet copy:** title "Unlimited presets and schedules" · preview: animated GIF of a scheduled block starting with distractions blocked · bullets: "Unlimited presets", "Schedule focus blocks", "Block distracting apps during a session", "Stream Deck keys" · price block "$7.99 once — yours forever, updates included" (local currency shown) · risk line "14-day money-back on direct purchases" · buttons [Buy] [Not now].
- **Reality check:** the "wow" (a first complete session with notifications held back) must happen in the first 25 minutes — before any prompt could appear.

**B. Notes web app / SaaS — model, trial, renewal.**
- **Model:** free plan (unlimited notes, one device, works offline) + **Pro $36 / £30 / €34 a year** for sync, sharing links and 1-year version history; optional **$89 one-time "local Pro"** for users who never want cloud (copies the one-time-for-local, sub-for-service split of Obsidian/CleanShot).
- **Trial:** 30-day Pro trial with **no card**, `TrialBadge` in Settings, notifications at 3 days and 1 day ("Sync stops on 12 Dec; your notes stay on this device").
- **Expiry behaviour:** sync pauses; local notes stay fully usable and exportable; never lock users out of their own data — that would be the worst possible backfire.
- **Price-rise rule:** any rise ships with a new feature, a 12-month grandfathered price for existing users and 60 days' notice by email (lesson from the 1Password and Bitwarden 2026 rises).

## Pitfalls
- **Prompting in the first session** — users haven't felt the value yet.
- **Blocking modals for upsells** — use inline cards and chips.
- **Selling unlimited AI at a flat price** — one heavy user wipes out the margin.
- **Trial without a reminder** — surprise charges become chargebacks.
- **Different prices in different places** (help centre vs pricing page) — keep one source of truth.
- **Hidden monthly price** — comparison sites invent one.
- **Licence checks that break offline** — a paid desktop tool must work offline with a signed licence.
- **Locking users out of their own data** when a trial or sub ends — revert features, keep data readable.

## FAQ

**Where should a Roblox game show its shop prompts?** Next to the action the perk improves (a 2× button by the slow task, a pass preview at the locked door), never mid-combat or on spawn. Grant on the server in `ProcessReceipt` and record the purchase id (section 9).

**How should a Discord bot upsell without annoying servers?** Only when an admin hits a limit, in an ephemeral reply, with existing setups kept working. No DMs, no upsell in public channels.

**What should my first paid Windows utility cost?** Gaming utilities: $4.99–$9.99 one-time on Steam. General utilities: $25–$40 one-time with a year of updates. See [[Pricing Models for Desktop Utilities]].

**Subscription or one-time?** One-time unless you have an ongoing cost (sync servers, AI, transcoding). Charge a subscription only for the part that costs you money, as Obsidian does with Sync.

**When is the first upgrade prompt allowed?** After session one, and only when the user reaches for more: a limit, a locked control, or an export. Never at launch and never during a game.

**How long should the trial be?** Long enough for the habit to form: 14–30 days for daily tools (Bartender 4 weeks). Gaming tools on Steam can rely on the 14-day/2-hour refund instead.

**Card up front or no card?** No card gets more starts and goodwill; card up front converts more but needs a reminder before charging (Strava, 2 days). For a solo seller, no card avoids most chargebacks.

**How do I raise prices without backlash?** Ship new value, grandfather existing users or give a loyalty discount, give notice, and explain the reason. See [[Post-Launch Updates and Pricing Changes]].

**How do I price an AI feature in a desktop app?** A small included allowance, a visible meter in a plain unit, and a BYOK option. See [[Keys, Cost Control and Abuse Prevention for Paid Apps]].

**Do I need to show tax-inclusive prices?** For UK and EU consumers, yes (VAT included); US buyers usually see sales tax added at checkout. A merchant of record calculates and remits it either way. See [[VAT and Sales Tax for Software Sellers]]; for UK-specific seller rules see [[UK Tax and Business Basics for Selling Software]].

## Unverified / changes fast
- Section 9 platform mechanics (Roblox passes/products/subscriptions, Discord app monetisation and premium buttons, store paywall review rules) are general knowledge as of 2026-12-01 — check official docs. Code in section 9 was not run.
- AI plan prices change monthly (checked 2026-11-27).
- Bitwarden's 2026 prices and loyalty discount come from third-party summaries.
- Bartender and Medal prices weren't shown to the fetch.
- RevenueCat data is mobile; desktop conversion rates may differ.
- UK DMCC Act subscription-contract commencement date and drip-pricing scope (section 7) — check GOV.UK before relying on them. US federal and state auto-renewal rules (section 7) are general knowledge — check the FTC and the buyer's state.
- Section 8 frequency rules are recommendations (spec), not measured results.

## Key takeaways

- For a first paid Windows utility: **cheap one-time on Steam** (gaming) or **one-time + 1 year of updates + optional renewal** (general desktop) are the cleanest models.
- **Trials build habit** (Bartender's 4 weeks); **reminders before charging** build trust (Strava).
- **Prompt when the user reaches for more** (limit hit, locked control, export) — never on launch.
- **Never take away or worsen a free feature**; gate new things.
- Publish prices plainly; hidden prices invite wrong numbers.

## Real-world references
- [[Indie Desktop App Case Studies]] — how real indie tools priced, launched and changed prices.
- [[Screen Blueprints - Common App and Web Screens]] — pricing page, upgrade sheet and settings screen layouts.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — modal sheet, toast and banner behaviour to reuse for prompts.
- [[Platform Policies and Guidelines Directory]] — Steam, Microsoft Store and app-store rules on in-app purchases.
- Steam refunds policy: https://store.steampowered.com/steam_refunds/
- RevenueCat State of Subscription Apps 2025: https://www.revenuecat.com/state-of-subscription-apps-2025/
- Paddle (merchant of record): https://www.paddle.com/ · Lemon Squeezy: https://www.lemonsqueezy.com/

## Sources

- https://www.raycast.com/pricing
- https://www.todoist.com/pricing
- https://linear.app/pricing
- https://obsidian.md/pricing
- https://cleanshot.com/pricing
- https://www.macbartender.com/
- https://magnet.crowdcafe.com/
- https://apps.apple.com/us/app/magnet/id441258766?mt=12
- https://apps.apple.com/us/app/things-3/id904280696?mt=12
- https://1password.com/pricing/password-manager
- https://tidbits.com/2026/02/25/should-1passwords-price-hike-push-you-to-apples-passwords/
- https://www.strava.com/subscribe
- https://www.spotify.com/us/premium/
- https://medal.tv/premium
- https://discord.com/nitro
- https://clipchamp.com/en/pricing/
- https://store.steampowered.com/app/431960/Wallpaper_Engine/
- https://store.steampowered.com/app/993090/Lossless_Scaling/
- https://store.steampowered.com/steam_refunds/
- https://www.sublimetext.com/sales_faq
- https://www.revenuecat.com/state-of-subscription-apps-2025/
- https://superhuman.com/plans/mail
- https://www.androidauthority.com/quitting-duolingo-energy-system-3599842/
- https://gaminghq.eu/2026/05/07/discord-users-slam-growing-monetization-nitro-push/
- https://www.trustpilot.com/review/medal.tv
- https://cursor.com/help/account-and-billing/pricing — usage pools, legacy plans (checked 2026-11-27)
- https://claude.com/pricing — Pro/Max/Ultra, annual price (checked 2026-11-27)
- https://openai.com/index/introducing-chatgpt-go and https://chatgpt.com/pricing — Go/Plus/Pro, ads (checked 2026-11-27)
- https://github.com/features/copilot/plans — AI Credits (checked 2026-11-27)
- https://streamlabs.com/ultra — Ultra price, caps, student discount (checked 2026-11-27)
- https://alternativeto.net/news/2026/1/bitwarden-enhances-premium-and-families-plans-with-more-security-features-and-raises-prices — Bitwarden rise (3p)
- https://proton.me/blog/proton-pass-price-change — Proton Pass price (v)

## Related
- [[Discord Bot Monetisation and Growth]] · [[Pricing Robux Products and DevEx Maths]] · [[Monetisation Policy, Safety and Age Rules]] · [[Sleek Mobile App UI References]]
- [[App Teardowns MOC]] · [[Feature Ideas Bank]] (section 10) · [[Paid Utility Teardowns]] · [[AI App Teardowns]]
- [[Pricing Models for Desktop Utilities]] · [[Free vs Pro Feature Splits]] · [[Post-Launch Updates and Pricing Changes]]
- [[Where to Sell Desktop Software]] · [[Licensing and Anti-Piracy]] · [[VAT and Sales Tax for Software Sellers]]
- [[Dark Patterns and Ethical Monetization]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]]
