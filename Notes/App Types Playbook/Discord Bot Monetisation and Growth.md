---
created: 2026-11-30
updated: 2026-11-30
tags: [software, app-types, discord, bots, monetisation, growth, premium-apps]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "How Discord bots make money and grow in 2026: Premium Apps (SKUs, user/guild subscriptions, durable and consumable purchases, entitlements, 15%/30% platform fee tiers, payouts, US/UK/EU eligibility, the price-parity Monetization Requirements), Patreon/Ko-fi models, what to put behind premium, verification and the 10,000-user intent review, App Directory and top.gg listings, voting rewards, growth loops and support servers, with code and tax pointers."
use-when: ["adding premium features or subscriptions to a Discord bot", "checking Discord Premium Apps fees, payout rules and eligibility", "deciding between Premium Apps, Patreon, Ko-fi or your own Stripe checkout", "listing a bot on the App Directory, top.gg or discord.bots.gg", "planning growth loops, vote rewards and a support server for a bot"]
stack: [discord, discordjs, discord-py, stripe, patreon]
level: intermediate
verified: 2026-11-30
---

# Discord Bot Monetisation and Growth

> [!summary] TL;DR
> - **Premium Apps** is Discord's built-in store for apps: **user subscriptions**, **guild (server) subscriptions**, **durable** one-time purchases and **consumables**, all represented as **entitlements** your bot checks. Shown on the app profile Store, in a **Premium button** (button style 6) and in store/SKU embeds.
> - **Fees (Monetization Terms, effective 2024-06-06, checked 2026-11-30):** platform fee **15% (Growth Tier)** until your developer team's Premium Apps reach **$1,000,000** in total payments, then **30% (Standard Tier)**; plus a **6% payment processing fee** on desktop/browser and transaction fees as applicable. Discord collects and remits sales tax/VAT. First payout at **$100**, later payouts from **$25**, paid within about 45 days after month end through Stripe.
> - **Eligibility:** verified app owned by a **team**; slash commands (or approved Message Content); Terms and Privacy Policy links; team owner **18+**; verified emails and **2FA**; payouts set up; based in the **US, UK or EU** only.
> - **Monetization Requirements (effective 2024-10-07):** if you sell paid features for your app, offerings that Premium Apps supports must also be purchasable through Discord **at a price no higher** than elsewhere. Patreon, Ko-fi or your own Stripe can stay, but not as the only or cheaper route for supported offerings.
> - **Charge for scale, customisation and convenience** (more panels, custom branding, multipliers, longer history, white-label), never for the core job.
> - **Growth:** App Directory listing (200-char summary, up to 5 tags, media), top.gg/discord.bots.gg listings with vote rewards, a support server, public web pages (leaderboards, events), visible bot output in servers, and user-installable commands that travel with users.

## Use this note when
- You're adding paid features, subscriptions or items to a bot, or comparing Premium Apps with Patreon/Ko-fi/Stripe.
- You're preparing for verification, the privileged-intent review, or an App Directory listing.
- You want a growth plan: listings, votes, support server, referral loops.
- Wrong note?
  - Build/host basics and intent rules in detail: [[Discord Bots Build Guide]].
  - What features to offer: [[Discord Bot Features That Make a Great Bot]].
  - How the top bots charge and retain: [[Discord Bot Teardowns - What the Top Bots Do Right]].
  - Premium button and store embeds in message layouts: [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].
  - Selling software in general, tax and pricing: [[Selling Apps MOC]].

Part of [[App Types Playbook MOC]].

---

## 1. Discord Premium Apps

### What you can sell

| SKU type | Who gets it | Typical use | Notes |
|---|---|---|---|
| **Subscription, user** | The buyer only | Personal perks in any server: bigger inventory, cosmetics, AI quota, no cooldowns | Works well with user-installed apps |
| **Subscription, guild** | Every member of the server it was bought for | Server features: more panels, custom branding, multipliers, longer logs | The classic "premium server" model (MEE6/Carl-bot style) |
| **One-time, durable** | The buyer, forever | Lifetime unlock, a permanent cosmetic, a feature pack | Check entitlement; never expires |
| **One-time, consumable** | The buyer, until used | Currency packs, boosts, extra rolls | Your bot marks it consumed after granting |

Monetization covers **bots and Activities**.

*(Screenshot `discord-bot-monetisation-and-growth-01-discord-monetization-overview-illustration.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/eCuA2RUd7jZAoO2Y/images/monetization/overview.png -->

> [!example]- Spec: Premium Apps overview illustration
> **What:** Discord docs hero showing an app profile, an item card and a subscription card floating in 3D.
> **Layout:** Three tilted cards: left, app profile "Sandscape" with APP tag, "2 Mutual Servers", blurple "Store" button and bio; middle, "Gold Pack" item card with coin image and "Buy for $2.99"; right, "Camel Club" subscription card "Subscribe for $2.99 / Mo" with benefit list. Glassy blurple orbs around.
> **Palette:** `#2B2D31` cards (est.), `#5865F2` buttons, warm desert artwork.
> **Type:** Discord UI.
> **Components:** App profile Store button, item card, subscription card.
> **Why it works:** Shows the three places users buy: profile, items, subscriptions.
> **Rebuild:** Every SKU needs an image, a short name and 3–5 benefit lines.

Source: [Discord docs: App monetization overview](https://docs.discord.com/developers/platform/app-monetization)

*(Screenshot `discord-bot-monetisation-and-growth-02-app-shop-with-bronze-silver-and-gold-server-subscr.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/eCuA2RUd7jZAoO2Y/images/monetization/multisub.png -->

> [!example]- Spec: App Shop, multiple guild subscription tiers
> **What:** The in-client App Shop modal for "Sandscape" showing three server subscription tiers.
> **Layout:** Modal over Discord: header "App Shop"; banner with app avatar, name and tagline over a desert image; "Server Subscriptions" heading; three equal columns (Bronze, Silver, Gold) each with a character image, blurple "Subscribe for $2.99 / $3.99 / $4.99 / Month", one-line pitch, "EXCLUSIVE TO THIS PLAN" list of 5 benefits with emoji, "+ 10 more benefits".
> **Palette:** `#1E1F22` modal (est.), `#2B2D31` cards, `#5865F2` buttons.
> **Type:** Discord UI; bold tier names.
> **Components:** Tier cards, benefit lists with emoji, subscribe buttons.
> **Why it works:** Good-better-best tiers side by side with the same benefit categories increasing.
> **Rebuild:** Keep 2–3 tiers; benefit lines are short and parallel ("1 / 2 / 3 liter of water"); set emoji per benefit in the SKU settings.

Source: [Discord docs: Managing SKUs](https://docs.discord.com/developers/monetization/managing-skus)

*(Screenshot `discord-bot-monetisation-and-growth-03-app-shop-items-grid.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/eCuA2RUd7jZAoO2Y/images/monetization/premium-items.png -->

> [!example]- Spec: App Shop items (one-time purchases)
> **What:** The App Shop "Items" grid with six one-time purchases.
> **Layout:** 3×2 grid of item cards: large photo (gold pack, double gold pack, gold bundle, pile of gold, buried treasure chest, mega gold chest), bold name, two-line description, "1/1 Available" and a blurple "Buy for $X.99" button.
> **Palette:** Warm gold photography on `#2B2D31` cards.
> **Type:** Discord UI.
> **Components:** Item cards with availability and buy buttons.
> **Why it works:** Price ladder from small to big packs; images carry the perceived value.
> **Rebuild:** Price ladder like $2.99 / $4.99 / $9.99 / $19.99; same art style across items.

Source: [Discord docs: Managing SKUs](https://docs.discord.com/developers/monetization/managing-skus)

*(Screenshot `discord-bot-monetisation-and-growth-04-premium-features-benefit-list-for-a-subscription.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/eCuA2RUd7jZAoO2Y/images/monetization/sku-benefits.png -->

> [!example]- Spec: SKU benefits list
> **What:** "Premium Features — $2.99/month — Upgrade" card listing six benefits.
> **Layout:** Header row (app avatar, title, price, blurple Upgrade); 2×3 grid of benefits, each with emoji, bold title and one-line description (Up To 500 Custom Commands; Advanced Custom Commands; Social Channel Stat Counter; Restricted Channels; Welcome and Goodbye Messages; Automatic role for new users).
> **Palette:** `#2B2D31`, `#5865F2`.
> **Type:** Discord UI.
> **Components:** Benefit grid.
> **Why it works:** Benefits read as outcomes, each with a visual anchor.
> **Rebuild:** Max ~6 benefits per SKU card; lead with the most-wanted one.

Source: [Discord docs: Managing SKUs](https://docs.discord.com/developers/monetization/managing-skus)

*(Screenshot `discord-bot-monetisation-and-growth-05-editing-a-benefit-emoji-for-a-sku.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/eCuA2RUd7jZAoO2Y/images/sku-custom.webp -->

> [!example]- Spec: Edit benefit emoji (developer portal)
> **What:** Portal dialog "Edit Emoji" for a SKU benefit.
> **Layout:** Two fields: "UNICODE EMOJI OR CUSTOM EMOJI NAME" (DOGGOLUL) and "OPTIONAL CUSTOM EMOJI ID" (snowflake); Cancel / Set Emoji.
> **Palette:** Portal dark `#36393F`, `#5865F2`.
> **Type:** Small caps labels.
> **Components:** Form dialog.
> **Why it works:** Custom emoji let benefits match the bot's brand.
> **Rebuild:** Upload app emoji first (app-owned emoji), then reference by name and ID.

Source: [Discord docs: Managing SKUs](https://docs.discord.com/developers/monetization/managing-skus)

*(Screenshot `discord-bot-monetisation-and-growth-06-sku-embed-for-a-user-subscription.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/eCuA2RUd7jZAoO2Y/images/monetization/sku_embed.png -->

> [!example]- Spec: SKU link embed
> **What:** The card Discord renders when a SKU link is posted in chat.
> **Layout:** Small header "SANDSCAPE" with link icon; app avatar; "Camel Pack" + "User subscription"; grey "Details" and blurple "Subscribe for $4.99 / Month" buttons.
> **Palette:** `#2B2D31`, `#4E5058`, `#5865F2`.
> **Type:** Discord UI.
> **Components:** Rich link embed with purchase button.
> **Why it works:** Sharing a link in your support server or announcements creates a buyable card.
> **Rebuild:** Copy the SKU link from the Developer Portal (**unverified** exact URL format) and post it in announcements.

Source: [Discord docs: Managing SKUs](https://docs.discord.com/developers/monetization/managing-skus)

*(Screenshot `discord-bot-monetisation-and-growth-07-store-link-embed.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/eCuA2RUd7jZAoO2Y/images/monetization/store_embed.png -->

> [!example]- Spec: Store link embed
> **What:** Card for an app's whole store: "Sandscape Store — 1 Subscription, 2 Items" with "Open Store".
> **Layout:** Header, avatar, name, counts, blurple button right.
> **Palette:** As above.
> **Type:** Discord UI.
> **Components:** Store embed.
> **Why it works:** One link that lists everything.
> **Rebuild:** Pin it in `#premium` of your support server.

Source: [Discord docs: Managing SKUs](https://docs.discord.com/developers/monetization/managing-skus)

*(Screenshot `discord-bot-monetisation-and-growth-08-premium-button-in-a-message.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/eCuA2RUd7jZAoO2Y/images/monetization/premium-button.png -->

> [!example]- Spec: Premium button
> **What:** A single blurple button "🎁 Blue Gem Pack Subscription - $4.99".
> **Layout:** Full-label button with shop icon; label generated from the SKU (you can't set label, emoji or URL).
> **Palette:** `#5865F2`.
> **Type:** Discord UI.
> **Components:** Button style 6 (Premium) with `sku_id`.
> **Why it works:** Purchase happens without leaving Discord.
> **Rebuild:** Show it where a limit is hit ("Free servers get 1 panel") in an ephemeral reply.

Source: [Discord docs: Managing SKUs](https://docs.discord.com/developers/monetization/managing-skus)

*(Screenshot `discord-bot-monetisation-and-growth-09-app-profile-with-store-button.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/sE9HKfrfcohZiTYN/images/monetization/botuser-profile.png -->

> [!example]- Spec: Bot profile with Store button
> **What:** Discord client with the app's profile popout open.
> **Layout:** Full Discord window; popout over the member list: banner, avatar, "Sandscape" + APP tag, "Add App" and blurple "Store" buttons, About Me, Member Since, Roles, Note.
> **Palette:** Discord dark; `#5865F2` Store.
> **Type:** Discord UI.
> **Components:** Profile popout with Add App + Store.
> **Why it works:** Every user who clicks the bot sees a path to buy.
> **Rebuild:** Fill About Me (400 chars) with what the bot does and how to start, not only "premium!".

Source: [Discord docs: Managing SKUs](https://docs.discord.com/developers/monetization/managing-skus)

### Fees and payouts (checked 2026-11-30)

| Item | Value | Source |
|---|---|---|
| Platform fee, Growth Tier | **15%** until the team's Premium Apps total **$1,000,000** in payments (from 2024-06-04) | Monetization Terms, Schedule 1 |
| Platform fee, Standard Tier | **30%** after that | Monetization Terms |
| Payment processing fee (desktop and browser) | **6%** | Monetization Terms |
| Transaction fees | "As applicable" | Monetization Terms |
| Mobile purchases | Terms say mobile transactions "not currently available"; app-store fees would be added to the price if offered | Monetization Terms (dated 2024-06-06, **may be outdated**) |
| Taxes | Paid by the buyer; Discord assesses, collects and remits sales tax/VAT/GST where required | Premium Apps FAQ, Monetization Terms |
| First payout | After **$100** earned (net of processing and transaction fees), then a review | Payouts article, enabling-monetization docs |
| Later payouts | Balances of **$25+**; smaller balances roll over | Payouts article |
| Timing | Within about **45 days** after the end of each calendar month | Payouts article |
| Payout provider | Stripe; currency conversion fees may apply | Monetization Terms |

**Worked fee example (from Discord's FAQ, restated):** $100 of sales with 8% sales tax: the buyer pays $108. Payment processing 6% of $108 = $6.48, leaving $93.52 net. With the 15% Growth Tier platform fee, the developer receives **85% of $93.52 = $79.49**.

**Comparison:** Patreon and Ko-fi charge their own platform fees plus payment processing; your own Stripe checkout is cheapest per sale (about 1.5–3% + fixed fee, region dependent) but you handle VAT/sales tax yourself or via a merchant of record. See [[Payment Providers Compared - Fees Table]].

### Eligibility (checked 2026-11-30)

**App:** verified; owned by a developer **team**; uses slash commands or has approved Message Content intent; links to Terms of Service and a Privacy Policy describing data collected and shared; no harmful or offensive language in name, description, commands or role connection metadata.
**Team:** owner at least **18**; verified emails; **2FA** on.
**Payouts:** valid payout method through Stripe onboarding (team owner only); agree to the Monetization Terms and Developer Policy.
**Location:** **United States, European Union or United Kingdom** only.

### Monetization Requirements (price parity)
From **2024-10-07**, Discord's Developer Policy requires developers who offer paid capabilities for their apps to support purchase of those offerings **through Premium Apps at a price no higher** than other payment options, where Premium Apps can implement the offering. You don't have to drop existing tiers or migrate existing paying customers. Non-compliance can lose you features such as discovery and privileged intents.

**What this means in practice:**
- A Patreon tier that unlocks premium on a server must have a Premium Apps guild subscription equivalent at the same or lower price.
- A cheaper "buy on our website" price for the same feature breaks the rule.
- Offerings Premium Apps can't model (e.g. enterprise contracts, custom development, white-label hosting) are outside it; check the policy text for your case.

### Implementing entitlements

**Model:** store nothing about purchases yourself except a cache. Discord is the source of truth: check `interaction.entitlements` (included on every interaction) or list entitlements via REST; listen for `ENTITLEMENT_CREATE/UPDATE/DELETE` gateway events (or webhook events) to react to purchases, renewals and cancellations.

Not run — check before use. (discord.js 14 names from memory: `ButtonStyle.Premium`, `setSKUId`, `interaction.entitlements`, `Events.EntitlementCreate`; verify in your version's docs.)
```ts
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, Events, MessageFlags,
  type ChatInputCommandInteraction, type Client,
} from "discord.js";

const GUILD_PREMIUM_SKU = process.env.GUILD_PREMIUM_SKU_ID!;   // from Developer Portal > Monetization > SKUs
const FREE_PANEL_LIMIT = 1;

function hasGuildPremium(i: ChatInputCommandInteraction): boolean {
  // Entitlements on the interaction cover the user and, for guild SKUs, the guild it was invoked in.
  return i.entitlements.some(e => e.skuId === GUILD_PREMIUM_SKU && e.isActive());
}

export async function createPanel(i: ChatInputCommandInteraction, currentPanels: number) {
  if (currentPanels >= FREE_PANEL_LIMIT && !hasGuildPremium(i)) {
    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setStyle(ButtonStyle.Premium).setSKUId(GUILD_PREMIUM_SKU),   // no label/emoji/customId allowed
    );
    return i.reply({
      content: `Free servers can have ${FREE_PANEL_LIMIT} ticket panel. Premium unlocks unlimited panels, support hours and ratings.`,
      components: [row],
      flags: MessageFlags.Ephemeral,
    });
  }
  // ...create the panel
}

export function wireEntitlementEvents(client: Client) {
  client.on(Events.EntitlementCreate, e => console.log("purchase", e.skuId, e.guildId ?? e.userId));
  client.on(Events.EntitlementUpdate, (_old, e) => console.log("renewal/cancel", e.skuId, e.endsAt));
  client.on(Events.EntitlementDelete, e => console.log("refund/removed", e.skuId));
}
```

**Consumables:** after granting the item (e.g. adding 1,000 coins in your DB), mark the entitlement consumed: `POST /applications/{application_id}/entitlements/{entitlement_id}/consume`. Grant and consume in one transaction-like step, and make it idempotent (store the entitlement ID you've processed) so a retry doesn't double-grant.

Not run — check before use.
```python
# discord.py 2.4+ (names from memory; verify): premium button and consumable handling
import discord
from discord import app_commands

GEM_PACK_SKU = 123456789012345678   # placeholder SKU ID

@app_commands.command(name="gems", description="Buy or redeem gem packs")
async def gems(interaction: discord.Interaction):
    owned = [e for e in interaction.entitlements if e.sku_id == GEM_PACK_SKU and not e.consumed]
    if not owned:
        view = discord.ui.View()
        view.add_item(discord.ui.Button(style=discord.ButtonStyle.premium, sku_id=GEM_PACK_SKU))
        await interaction.response.send_message("Gem packs add 500 gems.", view=view, ephemeral=True)
        return
    await interaction.response.defer(ephemeral=True, thinking=True)
    for ent in owned:
        if await already_processed(ent.id):        # your DB: idempotency guard
            continue
        await add_gems(interaction.user.id, 500)   # your DB
        await mark_processed(ent.id)
        await ent.consume()
    await interaction.followup.send(f"Added {500 * len(owned)} gems.", ephemeral=True)
```

**Testing:** the Developer Portal and API let you create **test entitlements** for your team members without paying (`POST /applications/{id}/entitlements` with `owner_type` user or guild). Delete them after testing. Team members can also make test purchases (**unverified** current flow).

**Old pattern to avoid:** the `PREMIUM_REQUIRED` interaction response (type 10) was deprecated in favour of premium buttons (from memory; check the changelog).

---

## 2. Patreon, Ko-fi and your own checkout

| Route | How it unlocks | Pros | Cons |
|---|---|---|---|
| **Premium Apps** | Entitlements on interactions | In-client purchase, Discord handles tax, required for parity | US/UK/EU devs only; verification and team needed; 15–30% + 6% |
| **Patreon** | Patreon's Discord integration gives a role in your support server; bot checks role or uses Linked Roles; or Patreon API/webhooks map patrons to servers | Familiar to creators; tiers and community posts | Extra fees; role-based checks only work in your server; must also offer Premium Apps for supported offerings (parity) |
| **Ko-fi** | Webhook on payment → your bot grants premium for a server/user ID entered at checkout | Simple, low fees for donations/memberships | Manual mapping; same parity rule |
| **Own Stripe / merchant of record** | Web dashboard checkout tied to Discord OAuth login; webhook grants premium | Cheapest per sale, full control, annual plans, coupons | You handle VAT/sales tax unless using a merchant of record; parity rule applies |
| **Donations only** | No unlocks | No policy friction | Low revenue |

**Server-ID mapping pattern (Stripe/Ko-fi):** user logs into your dashboard with Discord OAuth (`identify guilds`), picks a server where they have Manage Server, pays; the webhook stores `premium_guilds(guild_id, plan, expires_at, source)`. The bot checks this table **and** Discord entitlements.

Where it lands: [[Monetisation and Payments]], [[Subscriptions vs One-Time vs Lifetime Deals]], [[Licence Server and Activation Backend]].

---

## 3. What to put behind premium

**Principle:** free = the bot's core job, done well, for a normal server. Premium = **more**, **mine** (branding), **faster**, **longer**, **smarter**. See [[Free vs Pro Feature Splits]].

| Category | Free | Premium (server) | Premium (user) |
|---|---|---|---|
| Limits | 1–3 panels/feeds/custom commands | Unlimited or high caps | — |
| Customisation | Default colours/backgrounds | Custom embeds, welcome/rank backgrounds, bot nickname/avatar per server, white-label | Profile card backgrounds, badges |
| History and data | 7–30 days logs/stats | 1 year history, exports (CSV) | Personal stats history |
| Automation | Basic rules | Advanced rules, schedules, conditions | — |
| Speed and quotas | Normal cooldowns, small AI quota | Higher AI quota for the server | Reduced cooldowns (games: cosmetic or convenience, not power) |
| Support | Community support | Priority support channel | — |
| Instances | One bot | Extra instances (Jockie-style music, separate support bots) | — |

**Don't paywall:** basic moderation actions, the first welcome message, role panels at small scale, anything safety-related (anti-raid basics, reporting). Paywalling safety earns bad reviews and policy attention.

**Games and economies:** sell cosmetics, convenience and extra content; avoid selling power in competitive shared games and avoid anything that looks like gambling with purchased currency. Keep currency non-cashable. Check Discord's Monetization Policy and age rules; see [[Monetisation Policy, Safety and Age Rules]] for the comparable Roblox rules and [[Discord Bot Features That Make a Great Bot]] (economy section).

**Pricing anchors (unverified, competitor-reported 2026):** generalist bots charge roughly $3–12 per server per month; lifetime deals exist (MEE6 reported about $499.95 for all servers). Use Discord's tier examples ($2.99/$3.99/$4.99) as a starting ladder and test ([[Pricing Experiments and A-B Tests for a Solo Product]]).

---

## 4. Verification and the privileged-intent review

Two separate gates since the 2026-06-10 change (details in [[Discord Bots Build Guide]]):

| Gate | Trigger | What it involves | Notes |
|---|---|---|---|
| **App verification** | Historically: required to grow past **100 servers**, apply from **75+** | Identity verification of the team owner (via Stripe), app details, policies | 2026 pages confirm verification is separate from intent review; whether the 100-server cap is unchanged was **not confirmed**. Also required for monetisation and App Directory |
| **Privileged intent review** | **10,000+ unique users** who can access the app | Justify Message Content, Server Members, Presence | 90 days to apply after notice; annual re-application; apps keep growing during review |

**Prepare early:** Terms and Privacy Policy URLs; a clear data-retention statement per feature; a short screen recording of each feature that uses a privileged intent; slash-command alternatives ready for anything that reads message text. Third-party reports in 2026 say bots are being pushed off prefix (message) commands entirely (Arcane's changelog: message commands stop 2026-12-01; **unverified** as a platform-wide rule).

---

## 5. Listings: App Directory, top.gg and discord.bots.gg

### Discord App Directory (and App Launcher)

Requirements: verified app (team owner identity and application verification), then the Discovery Status checklist in the portal; after enabling, the app can take **up to 24 hours** to appear (checked 2026-11-30).

**Listing fields and advice (Discord's best practices):**
- **General Information description:** max **400** characters; shows on the bot's profile.
- **App Directory summary:** max **200** characters; shown in search results. Open with the problem you solve.
- **Expanded description:** markdown; lead with value, then how to get started after installing.
- **Tags:** up to **5**, as search keywords.
- **Media:** as many images/GIFs of commands working inside a server as you can, plus a short video.
- **Support server link**, privacy policy, terms; keep the profile updated when features change.

*(Screenshot `discord-bot-monetisation-and-growth-10-app-description-field-in-the-developer-portal.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/sE9HKfrfcohZiTYN/images/discovery/app-description.png -->

> [!example]- Spec: Developer Portal description field
> **What:** "DESCRIPTION (MAXIMUM 400 CHARACTERS)" field with helper text and example text about a bakery bot.
> **Layout:** Label, helper line ("Your description will appear in the About Me section of your bot's profile"), textarea.
> **Palette:** Portal dark, blurple focus ring.
> **Type:** Small caps label.
> **Components:** Textarea with limit in the label.
> **Why it works:** The limit is in the label, so writers plan for it.
> **Rebuild:** Write 2 sentences: what it does + first command to try.

Source: [Discord docs: Discovery best practices](https://docs.discord.com/developers/discovery/best-practices)

*(Screenshot `discord-bot-monetisation-and-growth-11-weak-app-summary-example.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/sE9HKfrfcohZiTYN/images/discovery/summary-bad.png -->

> [!example]- Spec: Summary, weak example
> **What:** Summary field with "Baker Bot makes your server better and more fun!" (48/200).
> **Layout:** Label "Summary*", helper "Give us a short summary of your app. This will appear in search and on your profile page.", textarea with counter.
> **Palette:** Portal dark.
> **Type:** Discord UI.
> **Components:** Textarea + counter.
> **Why it works (as a bad example):** Vague; says nothing about what the bot does.
> **Rebuild:** Avoid "better and more fun"; name the feature.

Source: [Discord docs: Discovery best practices](https://docs.discord.com/developers/discovery/best-practices)

*(Screenshot `discord-bot-monetisation-and-growth-12-strong-app-summary-example.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/sE9HKfrfcohZiTYN/images/discovery/summary-good.png -->

> [!example]- Spec: Summary, strong example
> **What:** "Manage your bakery within your own server. Designate server members to different bakery-themed roles and bake some bread together!" (130/200).
> **Layout:** Same field.
> **Palette:** Portal dark.
> **Type:** Discord UI.
> **Components:** Textarea + counter.
> **Why it works:** Concrete verbs (manage, designate, bake), uses the space, tells you what you'll do.
> **Rebuild:** Template: "[Verb] [thing] in your server. [Second concrete action]. [Social payoff]."

Source: [Discord docs: Discovery best practices](https://docs.discord.com/developers/discovery/best-practices)

*(Screenshot `discord-bot-monetisation-and-growth-13-app-directory-tags-field.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/sE9HKfrfcohZiTYN/images/discovery/tags.png -->

> [!example]- Spec: Tags field
> **What:** "TAGS (MAXIMUM 5)" with chips fun ×, social ×, utility ×, cooking ×.
> **Layout:** Label, helper, chip input.
> **Palette:** Portal dark, chip `#4E5058`.
> **Type:** Small caps label.
> **Components:** Tag chips.
> **Why it works:** Tags are search keywords; mix one category word with specific nouns.
> **Rebuild:** e.g. `tickets`, `support`, `forms`, `moderation`, `utility`.

Source: [Discord docs: Discovery best practices](https://docs.discord.com/developers/discovery/best-practices)

*(Screenshot `discord-bot-monetisation-and-growth-14-activities-hero-showing-in-call-games.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/F-7joMWagXLYlI0g/images/activities/activities-hero.png -->

> [!example]- Spec: Activities hero
> **What:** Discord docs hero showing an Activity (3D mini-golf "Putt Party") in a voice call, plus a phone showing a word game.
> **Layout:** Desktop Discord window with channel list left, game in the centre stage with scorecard and participant tiles; phone screenshot right.
> **Palette:** Bright game colours on Discord dark.
> **Type:** Discord UI.
> **Components:** Activity frame, participant strip, mobile view.
> **Why it works:** Activities are the richest surface for monetised games (same Premium Apps SKUs).
> **Rebuild:** If your bot is a game, consider an Activity for the main experience and the bot for notifications.

Source: [Discord docs: Activities overview](https://docs.discord.com/developers/activities/overview)

### top.gg

- The largest third-party bot list; ranking and visibility depend heavily on **votes** (from memory, also auctions/ads for promoted placement, **unverified** current products).
- Users can vote periodically (commonly every **12 hours**, **unverified** as an official rule). Weekend votes count **double** (`weight 2` / weekend flag in webhooks).
- **Vote webhooks** notify your bot of each vote. The v1 system sends `vote.create` events with signature verification and the next allowed vote time; your endpoint must return 2xx within **5 seconds**. Run the receiver separately from the gateway process so restarts don't lose votes, and dedupe by event ID.
- Listings: long description (markdown/HTML), banner, tags, support server link, invite link; keep server count updated through their API.

**Vote rewards that work:** small, cosmetic or convenience rewards (a crate, 2× XP for 12 h, bonus daily coins); double on weekends; a "vote streak" bonus. Don't DM-spam vote reminders (opt-in only). Don't gate core features behind voting.

Not run — check before use.
```ts
// Minimal top.gg v1 vote webhook receiver (Express). Header and signature scheme: check docs.top.gg for v1.
import express from "express";
import crypto from "node:crypto";

const app = express();
app.post("/topgg", express.raw({ type: "application/json" }), async (req, res) => {
  const sig = req.header("x-topgg-signature") ?? "";                    // header name: verify in docs (unverified)
  const mac = crypto.createHmac("sha256", process.env.TOPGG_WEBHOOK_SECRET!).update(req.body).digest("hex");
  if (!sig || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(mac))) return res.sendStatus(401);
  res.sendStatus(204);                                                    // reply fast (< 5 s), then process
  const evt = JSON.parse(req.body.toString("utf8"));
  if (await seen(evt.id)) return;                                         // idempotency
  const multiplier = evt.data?.weight ?? 1;                               // 2 on weekends
  await grantVoteReward(evt.data.user.id, multiplier);                    // your DB; optional thank-you if opted in
});
app.listen(process.env.PORT ?? 3001);
declare function seen(id: string): Promise<boolean>;
declare function grantVoteReward(userId: string, mult: number): Promise<void>;
```

### discord.bots.gg and others
- **discord.bots.gg** (Discord Bots): a long-running list with an API for posting server counts; smaller audience than top.gg, good for SEO (details from memory).
- Others: **discordbotlist.com**, **discords.com**, **botlist.me** and language-specific lists. List on 2–4 and keep descriptions consistent.
- Avoid paid "vote services" or fake votes; lists ban bots for vote manipulation.

---

## 6. Growth loops

| Loop | How it works | Examples | Build notes |
|---|---|---|---|
| **Visible output** | The bot's messages show its name/avatar in active channels; others ask "what bot is that?" | Pokétwo spawns, Apollo event cards, MEE6 level-ups | Make output attractive and branded; add a small "Add to your server" link button on shareable outputs (not on every message) |
| **Public web pages** | Leaderboards, event pages, transcripts, stats pages indexed by search | MEE6 leaderboards, Apollo "View on web" | SEO-friendly pages with an "Add bot" CTA; let servers opt out |
| **Cross-server users** | Members of server A see the bot in server B and invite it to their own server | All big bots | Global profiles/collections make users ask their admins to add the bot |
| **User-installable commands** | Users install the app to their account and use commands anywhere (DMs, any server allowing external apps) | Utility and fun bots | `integration_types: [0, 1]`; commands that make sense outside a server |
| **Import / switching tools** | Import levels, configs or data from a competitor | Arcane XP import | One-click import page; publish "switch from X" guides |
| **Support server as community** | Users join for help, stay for updates, betas, giveaways | Every successful bot | `#announcements` (follow-able), `#changelog`, `#suggestions`, `#support` forum, premium channel |
| **Vote rewards** | Users vote for perks → list ranking → more installs | Dank Memer, OwO, many | Weekend double; opt-in reminders |
| **Referral rewards** | Admin who adds the bot to N servers, or users who invite it, earn perks | Some economy bots | Hard to attribute; reward only verified installs (count guilds where the inviter is owner/admin) |
| **Content and creators** | YouTube/TikTok setup guides, Reddit posts in server-owner communities | Big bots' tutorials | Short "set up tickets in 60 seconds" videos; [[Affiliate and Creator Partnerships]] |
| **Partnerships** | Bundled with server templates, game communities, streamer servers | Event bots in gaming communities | Offer free premium to large reference servers in return for a case study |

### Support server checklist
- [ ] `#welcome` with what the bot does and the 3 first commands
- [ ] `#announcements` as an **Announcement channel** (servers can follow it)
- [ ] `#changelog` with dates and "what changed for you"
- [ ] `#support` as a **forum** with tags (bug, question, billing) and a pinned FAQ
- [ ] `#suggestions` with voting (dogfood your own bot)
- [ ] `#status` / link to a status page
- [ ] Premium role and channel (via entitlement check or Linked Roles)
- [ ] Clear moderation rules; staff roles; no DMs from staff about payments (scam prevention)

### Metrics to watch
- **Installs per day** and **removals within 24 h / 7 days** (setup failure signal).
- **Setup completion rate** (wizard finished, first panel created).
- **Weekly active servers** (servers with at least one command or interaction).
- **Commands per active server** and top commands.
- **Premium conversion** (premium servers / active servers; 1–3% is a common range for freemium tools, **unverified** for bots) and churn.
- **Support load** (tickets per 1,000 servers).
See [[Analytics Crash Reporting and Experiments]] and [[Measuring Retention for Desktop Utilities]].

---

## 7. Tax and legal pointers (UK / US / EU)

- **Premium Apps:** Discord assesses, collects and remits sales tax/VAT/GST on purchases. You still owe **income tax** (and possibly self-employment or corporation tax) on payouts in your country, and must keep records of payouts and fees.
- **Selling directly** (Stripe, own checkout): you are the seller. Digital services generally owe VAT where the **buyer** is (EU VAT OSS, UK VAT on digital services to UK consumers) and US sales tax depends on state nexus rules. Consider a merchant of record (Paddle, Lemon Squeezy and others) to handle it.
- **Patreon/Ko-fi:** check each platform's current tax handling; they may or may not act as merchant of record for your country.

| Region | Start here |
|---|---|
| UK | [[UK Tax and Business Basics for Selling Software]] |
| US | [[US Sales Tax Deep Dive for Selling Direct]] |
| EU (and UK VAT on digital services) | [[VAT and Sales Tax for Software Sellers]] |
| All | [[Selling Apps MOC]] · [[Legal and Ops for Indie Software]] · [[Customer Support and Refunds Playbook]] |

**Also required:** Terms of Service and Privacy Policy (needed for verification and monetisation), GDPR/UK GDPR obligations for EU/UK users ([[GDPR and Data Protection for Small Apps]]), and consumer refund rules for digital content (EU/UK withdrawal rights; Discord's own refund policy applies to Premium Apps purchases, **unverified** details).

---

## Worked example: monetising a tickets bot

**Context:** a tickets bot in 900 servers, team-owned, verified, developer based in the EU.

1. **Free:** 1 panel, 3 categories, forms, transcripts kept 30 days, community support.
2. **Premium Apps guild subscription "Pro" at $4.99/month:** unlimited panels, support hours, ratings, 1-year transcripts, custom bot nickname per server.
3. **Premium Apps guild subscription "Business" at $14.99/month:** everything in Pro + staff analytics and SLA timers. White-label hosting (separate bot per customer) sold off-Discord as a custom contract (outside what Premium Apps can model; confirm against the policy).
4. **Off-Discord:** annual plans via the website at **the same or higher effective price** as Premium Apps for the same tier (parity).
5. **Upsell moments:** only when a limit is hit (2nd panel, support hours page), with an ephemeral message and a Premium button; a `/premium` command listing benefits; store link pinned in the support server.
6. **Net per Pro sub (Growth Tier):** $4.99 − 6% processing (about $0.30) = $4.69 net; 85% → about **$3.99** per month before your own income tax (VAT on top is paid by the buyer and remitted by Discord).
7. **Growth:** App Directory listing with 6 GIFs (panel creation, form, claim, close, transcript, dashboard); top.gg listing with vote reward "1 extra panel for 7 days" (server-level, opt-in); weekly "setup in 60 s" short video; import tool from another tickets bot's config export.
8. **Measure:** setup completion, active servers, conversion to Pro after 14 days, churn.

---

## FAQ

**Do I have to use Discord Premium Apps?**
If you sell paid features that Premium Apps can support, Discord's Monetization Requirements say they must also be purchasable through Premium Apps at a price no higher than elsewhere. You can keep other payment routes alongside.

**What does Discord take?**
15% platform fee for your team's first $1,000,000 in Premium Apps payments, 30% after; plus 6% payment processing on desktop/browser and any transaction fees. Taxes are paid by the buyer and remitted by Discord (Monetization Terms dated 2024-06-06, checked 2026-11-30).

**I'm outside the US, UK and EU. Can I monetise?**
Not through Premium Apps payouts at present. Options: donations, or a company/partner in an eligible region (seek local legal and tax advice). Watch Discord's docs for expansion.

**When do I get paid?**
After your first $100 (net of fees) and a review, then monthly for balances of $25 or more, within about 45 days of month end, via Stripe.

**Guild or user subscription?**
Guild for server features admins pay for; user for personal perks. Many bots offer both.

**Is top.gg worth it?**
For fun/game/economy bots, yes: votes drive ranking and installs. For B2B-style bots (tickets, moderation), the App Directory, SEO pages and word of mouth matter more.

**Can I reward votes with premium features?**
Small, temporary perks are common. Don't make core features vote-locked, and don't buy votes.

## Pitfalls
- Cheaper prices off-Discord than in Premium Apps (breaks the parity rule).
- Checking a Patreon role in your support server as the only premium check (users in other servers can't prove it); use entitlements or a dashboard mapping.
- Granting consumables twice on retries; store processed entitlement IDs.
- Not handling cancellations/refunds (`ENTITLEMENT_UPDATE` with `ends_at`, `ENTITLEMENT_DELETE`).
- Paywalling safety or the core job.
- Vote-reminder DM spam; fake votes.
- Waiting for 75 servers to write a privacy policy; verification and monetisation both need it.
- Forgetting income tax on payouts because "Discord handles tax" (it handles sales tax/VAT on the purchase only).

## Checklist
- [ ] Team-owned app; owner 18+, verified email, 2FA; based in US/UK/EU for Premium Apps
- [ ] Verified app; ToS and Privacy Policy linked in the portal
- [ ] SKUs created with images, benefits and emoji; prices set with parity across channels
- [ ] Entitlement checks on every premium path; events handled for create/update/delete
- [ ] Consumables idempotent and consumed after grant
- [ ] Premium button shown only where a limit is hit; `/premium` command explains benefits
- [ ] App Directory profile: 200-char summary, ≤ 5 tags, GIFs/video, support server link
- [ ] Listings on top.gg (vote webhook + rewards) and 1–2 other lists; server counts posted
- [ ] Support server with announcements, changelog, forum support, status
- [ ] Metrics: installs, early removals, setup completion, active servers, conversion, churn
- [ ] Tax set-up for income from payouts; records kept ([[Selling Apps MOC]])

## Quick reference

| Thing | Value (checked 2026-11-30) |
|---|---|
| SKU types | Durable, consumable, user subscription, guild subscription |
| Premium button | Button style 6 with `sku_id`; no label, emoji, url or custom_id |
| Platform fee | 15% Growth Tier until $1M team total, then 30% |
| Processing fee | 6% desktop/browser |
| Payouts | First at $100, then ≥ $25; ~45 days after month end; Stripe |
| Eligible regions | US, UK, EU |
| Parity rule | Effective 2024-10-07; Premium Apps price no higher than other options |
| App Directory | Summary ≤ 200 chars; description ≤ 400; tags ≤ 5; up to 24 h to appear |
| Intent review | 10,000 unique users; 90 days to apply; annual |
| top.gg webhook | Respond 2xx within 5 s; weekend votes weight 2 |

---

## Unverified / changes fast
- Whether **mobile purchases** of Premium Apps are now available (the Monetization Terms text dated 2024-06-06 says not).
- Whether the **100-server verification cap** still applies after the 2026-06-10 separation of reviews.
- discord.js/discord.py method names for entitlements and premium buttons (from memory).
- Test-purchase flow for team members; SKU/store link URL formats.
- top.gg: the 12-hour vote interval, promoted-placement products, exact v1 webhook header names.
- discord.bots.gg API details; other lists' current status.
- Bot pricing anchors (competitor-reported); 1–3% freemium conversion range for bots.
- Arcane's claim that message commands stop working for all bots from 2026-12-01.
- `PREMIUM_REQUIRED` (type 10) response deprecation date.

## Real-world references
- Discord App Monetization overview: https://docs.discord.com/developers/platform/app-monetization
- Enabling monetization: https://docs.discord.com/developers/monetization/enabling-monetization
- Managing SKUs (all store images above): https://docs.discord.com/developers/monetization/managing-skus
- Discovery best practices: https://docs.discord.com/developers/discovery/best-practices
- top.gg docs: https://docs.top.gg/ · discord.bots.gg: https://discord.bots.gg/
- Dyno account membership page and Tickets white-label in [[Discord Bot Teardowns - What the Top Bots Do Right]].

## Sources
- https://support.discord.com/hc/en-us/articles/5330075836311 — Monetization Terms (effective 2024-06-06): Growth Tier 15% to $1,000,000, Standard 30%, 6% processing, tax collection and remittance, $100 first payout and $25 thereafter (checked 2026-11-30).
- https://support-dev.discord.com/hc/en-us/articles/17299902720919 — Premium Apps payouts: 85% after fees for first $1M, 45-day payout timing, $100/$25 thresholds (checked 2026-11-30).
- https://support-dev.discord.com/hc/en-us/articles/23810643331735 — Premium Apps FAQ: Monetization Requirements effective 2024-10-07, price parity, worked fee example, taxes paid by buyer (checked 2026-11-30).
- https://docs.discord.com/developers/monetization/enabling-monetization — eligibility list, US/UK/EU, $100 threshold and review (checked 2026-11-30).
- https://docs.discord.com/developers/monetization/overview — SKU types, entitlements, bots and Activities (checked 2026-11-30).
- https://docs.discord.com/developers/components/reference — Premium button style 6 with `sku_id` (checked 2026-11-30).
- https://docs.discord.com/developers/discovery/enabling-discovery and /discovery/best-practices — verification prerequisite, 24 h, 400/200 chars, 5 tags, media advice (checked 2026-11-30).
- https://discord.com/blog/updated-requirements-to-how-apps-access-data-in-servers and https://support-dev.discord.com/hc/articles/40281523410967 — 10,000-user intent review, separated from verification (checked 2026-11 via search).
- https://docs.top.gg/webhooks/overview.md and https://support.top.gg/support/solutions/articles/73000548596-what-is-voting- — vote webhooks, weekend weight, 5 s response (checked 2026-11-30 via search).

## Related
- [[Discord Bots Build Guide]] · [[Template - Discord Bot]]
- [[Discord Bot Features That Make a Great Bot]] · [[Discord Bot Teardowns - What the Top Bots Do Right]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]
- [[Selling Apps MOC]] · [[Free vs Pro Feature Splits]] · [[Subscriptions vs One-Time vs Lifetime Deals]] · [[Payment Providers Compared - Fees Table]]
- [[VAT and Sales Tax for Software Sellers]] · [[UK Tax and Business Basics for Selling Software]] · [[US Sales Tax Deep Dive for Selling Direct]]
- [[Monetisation and Payments]] · [[Building an Audience Before Launch]] · [[Affiliate and Creator Partnerships]]
- [[App Types Playbook MOC]]
