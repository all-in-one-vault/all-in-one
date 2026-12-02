---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, selling, freemium]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "Concrete Free/Pro feature tables for a screenshot tray tool, a notes app with sync, a Discord bot, a habit tracker, a productivity tool and an AI-feature app, plus trial mechanics, honest upgrade-prompt copy, and a C# feature-gate class wired to the licence state."
use-when: ["deciding which features go in Free and which in Pro", "writing upgrade prompts", "adding a Pro trial to a desktop app", "gating features in code from a licence state", "checking a split doesn't hold the user's data hostage"]
stack: [csharp, dotnet, wpf]
level: intermediate
verified: 2026-11-27
---

# Free vs Pro Feature Splits

> [!summary] TL;DR
> - **Free is the one-off action; Pro is the remembered automation** (Process Lasso pattern: changing a running process is free, saved "Always" rules are Pro).
> - Free must be **genuinely useful** — it's your marketing. A crippled free tier gets called trialware.
> - **Screenshot tray tool:** Pro = unlimited per-app capture rules, all monitors, scheduled captures, auto-detect games, capture overlay.
> - **Any app that holds user data (notes, journals, vaults):** never gate access, export or core security; Pro = built-in sync, attachments, version history, sharing.
> - **Prompt at the moment of intent**, show the price, say what stays free, one prompt per feature per session.
> - Gate features in **one place in code** (a feature-gate class reading the licence state), not scattered `if (IsPro)` checks.

## Use this note when

- You're designing the Free/Pro line before launch.
- You're writing upgrade prompts or a trial.
- You're implementing feature gating.

Read instead:
- Price and model → [[Pricing Models for Desktop Utilities]], [[Subscriptions vs One-Time vs Lifetime Deals]].
- Licence enforcement → [[Licensing and Anti-Piracy]].
- Paywall UI patterns from real apps → [[Paywalls and Upgrade Prompts in Desktop Apps]].
- Measuring conversion → [[Analytics and Metrics for a Paid Desktop App]].

Concrete splits for several common kinds of app, plus upgrade-prompt copy. Pricing context is in [[Pricing Models for Desktop Utilities]], enforcement in [[Licensing and Anti-Piracy]], and measuring conversion in [[Analytics and Metrics for a Paid Desktop App]].

## Principles

1. **Free must be genuinely useful.** It's your marketing channel (reviews, Reddit posts, YouTube mentions). A crippled free tier gets called "trialware".
2. **Pro means automation, convenience, scale and power-user control.** It doesn't mean "the core feature works properly".
3. **Never gate safety or access to the user's data.** This matters most for apps that store things people can't recreate: notes, journals, credentials, habit history.
4. **Process Lasso's pattern is worth copying.** Its core features stay free indefinitely. The free version can change a *running* process ("current only"), but saved, persistent "Always" rules need Pro. Pro also removes a startup reminder and adds auto-updates and premium support. In short: the one-off action is free, the *remembered* automation is paid.
5. **Data-app pattern (Bitwarden, Obsidian):** the core app and the user's own data are free with no item limit. Paid adds convenience on top: Bitwarden adds a TOTP authenticator, file attachments, emergency access and reports for $19.80/yr; Obsidian keeps the app and local notes free and sells Sync and Publish as add-ons.

## Windows tray tool: screenshot and clip tool

Comparable free tools exist (Windows Snipping Tool, ShareX, Greenshot), so Free has to match them and Pro has to save time. (Competitor feature sets not researched here.)

| Feature | Free | Pro |
|---|---|---|
| Region / window / full-screen capture | Yes | Yes |
| Capture hotkeys | Yes (1 hotkey) | Unlimited hotkeys |
| **Per-app auto rules** (save folder, format and naming applied when app.exe has focus) | 1–2 rules | Unlimited |
| Multi-monitor capture | Primary only | All displays |
| Annotation (arrows, blur, text) | Basic | Advanced tools + presets |
| Preset sharing / importing community presets | Import only | Export + share |
| Scheduled / interval captures | No | Yes |
| Auto-detect new games from Steam/Epic libraries (one folder per game) | No | Yes |
| Start with Windows, tray icon | Yes | Yes |
| Capture overlay / counter | No | Yes |
| Updates | Manual | Auto-update |
| Support | Community Discord | Priority email |

Notes:
- Per-app automation is the natural Pro hook. It mirrors Lossless Scaling's "Game Profiles" selling point and Process Lasso's saved rules.
- Capture through the Windows Graphics Capture API; avoid anything that injects into game processes. Advertise anti-cheat compatibility as a feature. Lossless Scaling's page is careful to say compatibility with online games can't be guaranteed.

## App that holds user data: notes app with sync

The same rules apply to journals, recipe boxes, habit history and credential vaults: the user's data is never the paywall.

| Feature | Free | Pro |
|---|---|---|
| Unlimited notes, local storage (optionally encrypted) | Yes | Yes |
| Search, tags, Markdown editor | Yes | Yes |
| Import from other apps (Markdown, Evernote ENEX, Notion export) | Yes | Yes |
| **Export your notes** | **Always free** | Yes |
| Devices | Unlimited if local; 1 sync target | Unlimited sync |
| Sync | Manual file sync (your own OneDrive/Dropbox folder) | Built-in end-to-end encrypted sync |
| Attachments (images, PDFs) | Small size cap | Large files |
| Version history | Last 24 hours | 1 year |
| Account 2FA / passkey sign-in | Free (it's a security feature) | Yes |
| Publish a note to the web | No | Yes |
| Shared notebooks | 1 person | Team/family |
| Themes, templates | Basic | Advanced |
| Support | Docs | Priority |

Rules for this one:
- Security features that protect *everyone* (strong encryption, 2FA on the account, passkeys) should lean free. Convenience features go in Pro.
- If the licence lapses, notes must still open read-only and export. Say so on the pricing page; it builds trust.
- If you advertise encryption, publish a short security model page, and consider an independent audit for security-focused apps before charging (cost not researched; see [[Selling a Security App]]).

## Productivity tool template

- **Free:** the core workflow, a limited number of saved items/projects, manual actions.
- **Pro:** unlimited items, automation/rules, sync, themes, scripting/CLI, priority support.

## Discord bot template

- **Free:** core moderation or economy commands in any number of servers, sensible rate limits.
- **Pro (per server, monthly):** custom branding/embeds, higher limits (queue length, auto-mod rules, economy items), dashboard analytics, priority hosting. Bill per server, because cost grows with server activity, not with the person who paid.

### Discord bot split in detail

Server owners pay; members use. Gate by **server entitlement** for server features and by **user entitlement** for personal perks. Never gate safety (moderation basics, raid protection, logging of bans).

| Feature | Free | Premium (per server) | Premium (per user) |
|---|---|---|---|
| Core moderation (ban/kick/timeout, automod basics) | Yes | Yes | — |
| Raid/anti-spam protection | Yes (safety) | Advanced tuning | — |
| Tickets / logging channels | 1 panel, 7-day log retention | Unlimited panels, 90-day retention, transcripts | — |
| Custom bot name/avatar per server | No | Yes | — |
| Levels / economy | Default rules | Custom rewards, multipliers, role rewards | Profile cosmetics |
| Music / media (if any) | Queue 25 | Queue 500, 24/7 mode | — |
| Dashboard analytics | Last 7 days | 12 months | — |
| Rate limits | Shared | Priority shard / higher limits | — |

Full model comparison (Premium Apps vs website checkout, pricing, growth loops): [[Discord Bot Monetisation and Growth]]. Command and component design for premium prompts: [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

### Code: Discord Premium Apps entitlement gate (discord.js)

Not run — check before use. TypeScript, discord.js v14.16 or later (premium buttons). SKU ids are placeholders from the Developer Portal. Checks the entitlements Discord attaches to each interaction; for website purchases, look up your own entitlement table as well.

```ts
// premium.ts
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
  type ChatInputCommandInteraction,
} from "discord.js";

const GUILD_SKU = "000000000000000000";     // server subscription SKU id (placeholder)
const USER_SKU  = "111111111111111111";     // personal subscription SKU id (placeholder)

// Your own DB lookup for website (MoR) purchases; return true if active.
async function hasWebEntitlement(guildId: string | null, userId: string): Promise<boolean> {
  return false; // replace with a query against your entitlements table
}

export async function isPremium(i: ChatInputCommandInteraction, scope: "guild" | "user"): Promise<boolean> {
  const sku = scope === "guild" ? GUILD_SKU : USER_SKU;
  const fromDiscord = i.entitlements.some((e) => e.skuId === sku && e.isActive());
  return fromDiscord || (await hasWebEntitlement(scope === "guild" ? i.guildId : null, i.user.id));
}

export async function requirePremium(i: ChatInputCommandInteraction, scope: "guild" | "user", what: string) {
  if (await isPremium(i, scope)) return true;
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setStyle(ButtonStyle.Premium).setSKUId(scope === "guild" ? GUILD_SKU : USER_SKU),
  );
  await i.reply({
    content: `${what} is part of Premium. Free features keep working as before.`,
    components: [row],
    ephemeral: true,                        // never shame users in public channels
  });
  return false;
}

// usage inside a command handler:
// if (!(await requirePremium(interaction, "guild", "Ticket transcripts"))) return;
```

Handle the `entitlementCreate`, `entitlementUpdate` and `entitlementDelete` gateway events to keep caches and your own table in sync, and test with test entitlements before going live.

### SaaS / web app tiers (Good / Better / Best)

| Dimension | Free | Starter | Pro | Team / Business |
|---|---|---|---|---|
| Core workflow | Yes, with a usage cap | Yes | Yes | Yes |
| Usage limit (projects, records, API calls) | Small | Medium | Large | Pooled / custom |
| Integrations | 1 | 3 | All | All + SSO |
| Collaboration | Solo | Solo | 3 seats | Per-seat, roles, audit log |
| Data export | Always | Always | Always | Always + API |
| Support | Docs | Email | Priority | SLA |

Rules: one value metric drives the upgrade (seats, projects, usage); SSO and audit logs go in the business tier because businesses need them ([[Selling to Businesses]]); show annual pricing with an honest saving. For pricing-page layouts see [[Sleek SaaS and Web App UI References]] and [[Sleek Landing Page and Marketing Site References]].

## Habit tracker or workout app template (mobile)

- **Free:** unlimited check-ins for a handful of habits, streaks, local reminders, full history export.
- **Pro:** unlimited habits, advanced stats and charts, widgets, cloud backup and sync, Apple Health / Health Connect import. Sold through the store's in-app purchase ([[In-app Purchases and Subscriptions]]).

## App with AI features

AI calls cost you money per use, so the split is about **quota**, not just features. See [[Keys, Cost Control and Abuse Prevention for Paid Apps]].

| Feature | Free | Pro |
|---|---|---|
| Local, non-AI core | Yes | Yes |
| AI actions | Small monthly quota (e.g. 20) or bring-your-own-key | Larger quota or unlimited with fair use |
| Model choice | Default small model | Choice of larger models |
| History / sync of AI results | Local only | Synced |
| Own API key option | Yes (costs you nothing) | Yes |

Rule: never let a free tier create unbounded cost. Rate-limit on the server, not in the client.

## Game or Roblox experience (for comparison)

Games split differently: the "Free" tier is the whole game, and paid items must not break fairness or policy.
- Premium PC game: demo (first level or time-limited) vs full game.
- Roblox: free to play; game passes for permanent perks (2× speed, VIP area), developer products for consumables. Follow [[Monetisation Policy, Safety and Age Rules]] and avoid pay-to-win anger ([[Dark Patterns and Ethical Monetization]]).

### Roblox: what to sell without breaking fairness

| Item type | Good examples | Avoid |
|---|---|---|
| Game pass (permanent) | VIP area, cosmetic trails, 2× speed in a solo simulator, extra inventory slots, auto-collect | Damage boosts in PvP, one-tap win items |
| Developer product (consumable) | Currency packs, temporary boosts in PvE, revives | Random paid items without odds disclosure and age checks |
| Subscription | Monthly perks bundle (daily rewards, cosmetic of the month) | Taking away bought items when a sub ends |
| Private servers | Cheap private servers for friend groups | Charging for features that should be free for safety (report/block) |

Server-side check, never trust the client: `MarketplaceService:UserOwnsGamePassAsync` for passes (cache per session), `ProcessReceipt` for products. Policy detail: [[Monetisation Policy, Safety and Age Rules]].

## Code: one feature gate for the whole app

Not run — check before use. C# (.NET 8), uses `LicenseState` from [[Licensing and Anti-Piracy]].

```csharp
// FeatureGate.cs
public enum Feature
{
    AppRules, MultiMonitor, Schedules, AutoDetectGames, Overlay, AdvancedAnnotations, PresetExport, AutoUpdate
}

public sealed class FeatureGate
{
    private readonly Func<LicenseState> _state;          // e.g. () => licenseClient.Evaluate()
    public FeatureGate(Func<LicenseState> state) => _state = state;

    public bool IsPro => _state() is LicenseState.Pro or LicenseState.ProGrace;

    // Free limits live here and nowhere else.
    public int MaxAppRules     => IsPro ? int.MaxValue : 2;
    public int MaxHotkeys      => IsPro ? int.MaxValue : 1;

    public bool Allows(Feature f) => IsPro || f switch
    {
        Feature.AppRules => true,          // allowed, but capped by MaxAppRules
        _ => false,
    };

    /// <summary>Returns null if allowed, otherwise the prompt id to show (for analytics and copy lookup).</summary>
    public string? Check(Feature f, int currentCount = 0) => f switch
    {
        Feature.AppRules when currentCount >= MaxAppRules => "prompt_rules_limit",
        Feature.MultiMonitor when !IsPro => "prompt_second_display",
        Feature.Schedules when !IsPro => "prompt_schedules",
        _ when !Allows(f) => "prompt_generic",
        _ => null,
    };
}

// Usage in a view model:
// var prompt = gate.Check(Feature.AppRules, rules.Count);
// if (prompt is not null) { upgradePrompts.Show(prompt); telemetry.Track("upgrade_prompt_shown", prompt); return; }
// rules.Add(newRule);
```

Why one class: when you change the split (an experiment, a new tier), you edit one file, and every prompt id doubles as an analytics label.

## Trial mechanics (if you add one)

| Option | How | When to use it |
|---|---|---|
| **No trial, generous free tier** | Free forever; Pro unlocks with a key | Default for a cheap tray tool (Steam's 2-hour refund already works as a trial there) |
| **Pro trial inside the free app** | "Try Pro for 7 days" button. Store the start date in a **signed** file from your server, so reinstalling doesn't reset it | Productivity tool, where Pro value only shows after setup |
| **Time-limited full app** | 14-day trial, then read-only | Avoid for apps holding user data. Read-only *is* acceptable, but never lock the user out of their notes or records |

Whatever you choose, show the end date in the app, remind the user once (2 days before), and fall back to **Free** at the end, never to "unusable".

## Upgrade prompt copy (honest, non-pushy)

Show prompts **at the moment of intent**, when the user tries a Pro feature. Don't show them on a timer. Each prompt says what they tried, what Pro gives, the price, and an easy dismiss.

**Screenshot tool, user adds a 3rd per-app rule:**
> **Rules for every app**
> Free covers 2 auto-rules. Pro lets you add unlimited apps and games, each saving to its own folder automatically.
> Pro is £5.99 / $6.99 / €6.99 once, for 3 PCs, with free updates for v1.
> [Unlock Pro]  [Not now]

**Screenshot tool, second monitor detected:**
> **Your second display isn't included in captures yet.**
> Pro captures every monitor, together or one at a time, with its own hotkey.
> [See Pro]  [Keep primary only]

**Notes app, user turns on sync on a second device:**
> **Your notes on every device**
> Built-in encrypted sync is part of Pro (£24.99 / $29.99 / €27.99 a year, or £59 lifetime). Your notes stay free on this PC, and you can always export them.
> [Upgrade]  [Maybe later]

Show the price in the buyer's currency; the MoR's localised checkout does the rest ([[Localising the Store Page and Pricing]]).

**Productivity tool, hits the saved-items limit:**
> **You've saved 20 snippets: the Free limit.**
> Pro removes the limit and adds sync between PCs. Everything you've saved stays put either way.
> [Go Pro]  [Manage snippets]

**After an update (in the "What's new" panel, once per version):**
> New in 1.4: scrolling capture (Pro). Thanks to everyone in Discord who asked for it.

Copy rules:
- One prompt per feature per session at most. "Not now" means not again **today**.
- Never use fake urgency ("Only 2 hours left!") unless it's true, and even then avoid it in-app.
- Say what stays free. Reassurance converts better than threats and keeps reviews kind.
- Put the price in the prompt. A hidden price feels like a trap.
- Track `upgrade_prompt_shown` and `upgrade_clicked` per prompt (see [[Analytics and Metrics for a Paid Desktop App]]).

## Decision guide

| Question | Answer |
|---|---|
| Is this feature why people install the app? | **Free** (in a usable form) |
| Does it save time once set up (automation, rules, schedules)? | **Pro** |
| Does it protect the user's safety or data? | **Free** |
| Does it cost you money per use (cloud, AI)? | **Pro**, or a small free quota |
| Is it for power users (scripting, CLI, export formats)? | **Pro** |
| Would a reviewer call Free a trial without it? | Move it to Free |

## Delivering Free and Pro on each channel

The split only works if every channel can sell the upgrade. How the example projects do it:

| Channel | Free | Pro unlock | Notes |
|---|---|---|---|
| **Own site** | Direct download (signed installer) | MoR checkout → licence key emailed → pasted into the app | Full control of the prompt; fees as in the worked example below |
| **Steam** | Not used for the tray tool (Steam copy is the full Pro app at $6.99) | The purchase *is* Pro; Steam ownership check replaces the key | A free base app plus a paid "Pro" DLC is another Steam pattern (**unverified** whether that suits a utility; check Steamworks DLC rules) |
| **Microsoft Store** | Free listing | Pro bought through your own MoR, so Microsoft takes **0%** (own-commerce option) | Check the Store's current rules on third-party commerce for Win32 apps before launch; see [[Where to Sell Desktop Software]] |
| **GitHub releases** | Free build | Same key as own site | Good for reach among power users |

Rules:
- One licence format across channels, so a buyer who switches PC (or from Store to direct install) keeps Pro ([[Licensing and Anti-Piracy]]).
- The Steam copy must not be a worse deal than buying direct: Steam at $6.99 and direct at £5.99 / $6.99 / €6.99 keeps them roughly level.
- The prompt should open the right checkout for the channel the app was installed from. Don't show a web checkout inside a Steam copy.

## Worked example

Rough funnels for the example projects. Payouts use the shared fees as of 2026-11-28 (Paddle's % applies to the checkout total; confirm in your payout report; £1 = $1.27 assumed). Upgrade rates are **illustrations**, not measured benchmarks.

**Screenshot tray tool (Free + Pro £5.99 / $6.99 / €6.99 one-time)**

| Step | Number | Notes |
|---|---|---|
| Free installs in a month | 2,000 | From GitHub, Microsoft Store and the site |
| Hit a Pro limit (3rd rule, 2nd monitor, schedule) | 25% → 500 | Track `upgrade_prompt_shown` |
| Clicked the prompt | 30% → 150 | Track `upgrade_clicked` |
| Bought | 40% → 60 | ≈ 3% of installs |
| Payout per sale, UK buyer (Paddle) | ≈ £4.30 | £5.99 − £1.00 VAT (20%) − £0.30 − £0.39 |
| Payout per sale, US buyer | ≈ $6.14 (≈ £4.83) | $6.99 − $0.35 − $0.50; any state sales tax is added on top and remitted by the MoR |
| Payout per sale, German buyer | ≈ €5.06 | €6.99 − €1.12 VAT (19%) − €0.35 − ≈ €0.46 |
| **Month's payout** | **≈ £258** if every buyer paid like the UK row | A US-heavy mix pays more per sale, a high-VAT EU mix slightly less; before tax |

Plus Steam sales of the full app at $6.99 → $4.89 ≈ £3.85 each. Paddle wants bespoke pricing under $10, so confirm the real per-sale fee on the £5.99 product before relying on £4.30.

What to change if the numbers are off:
- Few users hit a limit (under 10%)? The Free tier may be too generous for heavy users, or the Pro hooks are features nobody needs. Look at which prompt ids fire.
- Many clicks, few purchases? The checkout or the price is the problem, not the split.
- Lots of refunds? People expected Pro to do something it doesn't; fix the prompt copy.

**Notes app with sync (Free local notes; Pro £24.99 / $29.99 / €27.99 a year or £59 lifetime)**

| Step | Number | Notes |
|---|---|---|
| Active free users | 1,000 | Local notes, cost you nothing to serve |
| Upgrade within 90 days | 4% → 40 | Most from sync, attachments and version-history prompts |
| Mix | 70% yearly (28), 30% lifetime (12) | Track per plan |
| Yearly payout | 28 × £19.18 = £537 | UK buyers: £24.99 − £4.17 VAT − £1.64 Paddle (a US buyer at $29.99 pays out ≈ $27.99 ≈ £22.04, as no VAT comes out) |
| Lifetime payout | 12 × £45.83 = £550 | UK buyers: £59 − £9.83 VAT − £3.34 Paddle |
| **First 90 days** | **≈ £1,087** | Renewals add £19.18 per retained yearly user each year |

Cost check: built-in sync is the one Pro feature with a running cost. At £0.10 per Pro user per month, 40 users cost £4 a month, so the split covers its own servers.

Tax set-aside on profit depends on where you live: UK about 26% (20% income tax + 6% Class 4 NI for a basic-rate sole trader in England, see [[UK Tax and Business Basics for Selling Software]]); US about 15.3% self-employment tax plus federal and state income tax, often 25–30% in total; EU countries vary widely (check your national rules or a local accountant). Not tax advice.

**Second worked example: a Discord ticket bot's split, tested on real servers**

A ticket bot in 1,500 servers adds Premium at **$4.99/month per server**. First split put "ticket transcripts" in Premium and left everything else free.

| Week | Observation | Change |
|---|---|---|
| 1–2 | `prompt_transcripts` shown in 220 servers; 9 bought (4.1%) | — |
| 3 | Support tickets: admins want more than 1 ticket panel; 60 servers hit the panel limit | Panels: Free 1 → Premium unlimited, prompt at the moment of creating panel 2 |
| 4–6 | Panel prompt shown in 140 servers; 17 bought (12.1%); refunds 0 | Keep |
| 7 | One reviewer calls 7-day log retention "a trial" | Free retention to 14 days; Premium 90 days |
| Total after 8 weeks | 31 paying servers × $4.99 = $154.69 gross | ≈ $124 on Premium Apps (6% processing, then 15% platform fee); ≈ $132 on an MoR at 5% + 50¢ |

Lessons: the best Pro hook is the limit people hit while already succeeding (a second panel means the server is growing), and safety features stay free. Prompts are ephemeral, appear once per command per day, and show the price.

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Putting the core feature behind Pro | Free solves the main problem once; Pro saves time or scales |
| Gating export, data access or security features | Always free; lapsed licence falls back to Free with read and export |
| Checking `isPro` in the client only (web, Roblox, bots) | Check on the server: API, `ProcessReceipt`, interaction entitlements |
| Charging per user for a Discord server feature | Charge the server (guild entitlement) for server features |
| Public "upgrade" messages in Discord channels | Ephemeral replies, once per command per day |
| Pay-to-win passes in competitive Roblox games | Cosmetics, convenience and PvE boosts only |
| Unlimited free AI calls | Small quota or bring-your-own-key; rate limit server-side |
| No analytics on prompts | Track prompt id shown/clicked/bought per feature |

## What great looks like

A Free/Pro split is ready to ship when:
- [ ] A reviewer would call Free a real product, not a demo (test: could you recommend Free to a friend?).
- [ ] Every gated feature passes the decision guide (automation, scale, running cost or power use).
- [ ] Gating lives in one place and is enforced server-side wherever a server exists.
- [ ] Every prompt has a price, a "stays free" line, a dismiss, and an analytics id.
- [ ] Lapsed, refunded and charged-back states fall back to Free without data loss.
- [ ] The split is published on the pricing page and matches what each channel (site, Steam, store, Discord, Roblox) sells.

## Pitfalls

| Mistake | Fix |
|---|---|
| Gating the core feature | Free must solve the main problem once |
| Gating export in an app that holds user data | Export is always free; lapsed = read-only + export |
| Timer-based nag popups | Prompt only at the moment of intent |
| Hiding the price | Put it in the prompt |
| Trials reset by reinstalling | Store the trial start in a server-signed file |
| `if (IsPro)` scattered everywhere | One feature-gate class |
| Changing the split for existing buyers | Existing Pro owners keep everything they paid for |
| Pro feature that hooks games | Anti-cheat risk; keep to documented Windows APIs such as Windows Graphics Capture ([[Anti-Cheat Compatibility Checklist]]) |

## Checklist

- [ ] Free solves the main problem on its own
- [ ] Split table published on the pricing page
- [ ] Data-holding apps: export and access to the user's data never gated
- [ ] Prompts written for each gated feature, with price and "stays free" line
- [ ] Prompt ids tracked (`upgrade_prompt_shown`, `upgrade_clicked`)
- [ ] Lapsed/refunded state falls back to Free, settings kept
- [ ] Trial (if any) can't be reset by reinstall

## Key takeaways

- Free is the one-off action; Pro is the remembered automation.
- Tray tool: per-app rules, multi-monitor and scheduling are Pro.
- Data-holding apps: never gate export or access; gate sync, attachments, history and sharing.
- Prompt at the moment of intent, show the price, say what stays free.

## FAQ

**How generous should a free tray-tool tier be?**
Enough to replace the built-in tool for everyday use: every capture mode, one hotkey and 2 auto-rules. Pro is for people with several apps or monitors who want it to happen automatically. If reviewers call Free a demo, move something back.

**Can an app lock the user's data when Pro lapses?**
Don't do it. Consumer law in the UK (Consumer Rights Act 2015), the EU (Digital Content Directive) and US state consumer-protection rules all expect digital content to stay as described for what was paid, and the user's own data is not yours to withhold; in practice a lapsed licence should fall back to Free with read and export intact. Not legal advice; see [[Legal and Ops for Indie Software]].

**Should security features like account 2FA or passkey sign-in be free?**
Yes, lean free. Features that make every user safer protect your reputation; a breach of a free user still hurts you. For security-focused products see [[Selling a Security App]].

**Trial or free tier?**
A free tier for a cheap tray tool (Steam's 14 days / under 2 hours refund rule already works as a trial there). For a sync or subscription app, a free tier plus an optional 14-day Pro trial works, because sync only shows its value after setup.

**How many upgrade prompts are too many?**
One per feature per session, and "Not now" silences it for the day. Never on a timer. Track shown vs clicked per prompt id and remove prompts that annoy without converting ([[Paywalls and Upgrade Prompts in Desktop Apps]]).

**Can I move a Pro feature to Free later?**
Yes, that's always safe and earns goodwill. Moving a Free feature into Pro is the risky direction: existing users will see it as a downgrade, so only apply it to new installs or grandfather current users ([[Post-Launch Updates and Pricing Changes]]).

**Does the split need to match on Steam?**
The Steam copy of the tray tool is the full Pro app at $6.99, so there's no split to match. If you ever publish a free Steam version, the Pro DLC must give the same features as a direct Pro key.

**How do I stop people sharing one Pro key?**
Don't over-engineer it for a £5.99 app. Allow 3 PCs, activate online once, and revoke keys that show up on hundreds of machines ([[Licensing and Anti-Piracy]]).
**Should a Discord bot charge per server or per user?**
Per server for features that change how the server works (panels, logging, custom branding); per user for personal perks (profile cosmetics). Many bots offer both. See [[Discord Bot Monetisation and Growth]].

**What's the SaaS equivalent of "remembered automation"?**
Integrations, scheduled jobs, team features and higher usage limits. Keep the core workflow and data export in every tier.

## Unverified / changes fast

- Competitor feature sets for screenshot tools were not researched.
- Independent security audit costs for apps holding sensitive data were not researched.
- Bitwarden's paid feature list and price ($19.80/yr) were from the earlier 2026-11 pass.
- Upgrade rates in the worked example (3% of installs, 4% of active users) are illustrations, not benchmarks.
- Whether a free Steam base app with a paid Pro DLC is accepted for a software (non-game) title was not checked (**unverified**).
- discord.js premium-button API (`ButtonStyle.Premium`, `setSKUId`) is from v14.16-era docs as remembered; confirm against the current discord.js guide.
- Discord ticket-bot conversion numbers in the second worked example are illustrations.

## Real-world references

- [[Screen Blueprints - Common App and Web Screens]] — paywall, pricing and settings screen layouts.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — open-source desktop and gaming tools your Free tier competes with.
- [[Reference Repos - Security and Password Apps]] — how open-source security apps split free and paid.
- [[Platform Policies and Guidelines Directory]] — Steam, Microsoft Store and MoR rules on in-app upgrades.
- Process Lasso free vs Pro: https://bitsum.com/?p=4708
- Bitwarden plans: https://bitwarden.com/pricing/
- Steam refunds (14 days, under 2 hours): https://store.steampowered.com/steam_refunds/
- Paddle pricing (5% + 50¢; bespoke under $10): https://www.paddle.com/pricing

## Sources

- https://bitsum.com/?p=4708
- https://bitwarden.com/pricing/
- https://store.steampowered.com/app/993090/
- https://store.steampowered.com/steam_refunds/
- https://cleanshot.com/pricing — student discount and hybrid model (2026-11, earlier pass)
- https://www.paddle.com/pricing — 5% + 50¢, bespoke pricing under $10 (shared fact sheet, 2026-11-28)
- https://discord.com/developers/docs/monetization/implementing-app-subscriptions — entitlements and premium buttons (not fetched this pass).
- https://create.roblox.com/docs/production/monetization/game-passes — pass ownership checks (not fetched this pass).

## Related

- [[Selling Apps MOC]]
- [[Pricing Models for Desktop Utilities]]
- [[Subscriptions vs One-Time vs Lifetime Deals]]
- [[Licensing and Anti-Piracy]]
- [[Paywalls and Upgrade Prompts in Desktop Apps]]
- [[Analytics and Metrics for a Paid Desktop App]]
- [[Selling a Security App]]
- [[In-app Purchases and Subscriptions]]
- [[Anti-Cheat Compatibility Checklist]]
- [[Discord Bot Monetisation and Growth]]
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]
- [[Sleek SaaS and Web App UI References]]
- [[Monetisation Policy, Safety and Age Rules]]
