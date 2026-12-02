---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [app-building, teardown, messaging, community, bots, social]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of messaging and community platforms beyond Discord (Slack, Telegram, WhatsApp, Signal, Reddit, Bluesky) covering business models, 2025-2026 numbers, community structures, moderation models, bot and app platforms (Slack apps, Telegram bots and Stars payments, WhatsApp Business), what to steal for in-app community features, a community-feature quality bar, recipes for threaded replies, karma-style reputation and a Telegram Stars bot payment, applied to a Roblox game community and a SaaS help community."
use-when: ["adding chat, threads, channels or a community area to an app or game", "deciding where a game or app's community should live (Discord, Reddit, Telegram, in-app)", "building a bot for Slack or Telegram instead of or as well as Discord", "designing reputation, voting or moderation for user content", "choosing a monetisation model for a bot on a messaging platform"]
stack: [typescript, slack-bolt, telegram-bot-api, postgres, discord-js]
level: intermediate
---

# Messaging and Community Platform Teardowns

> [!summary] TL;DR
> - **Each platform has one structural idea worth copying:** Slack = channels + threads for work; Telegram = huge broadcast channels + powerful bots; WhatsApp = communities built on phone contacts; Signal = privacy as the product; Reddit = topic communities with voting and volunteer moderators; Bluesky = open protocol with composable moderation and custom feeds.
> - **Where should your community live?** Discord for games and real-time chat; Reddit for searchable discussion and discovery; Telegram for broadcast-heavy and international audiences; Slack for B2B/developer communities; in-app for anything that must be safe for children or tied to your product's data.
> - **Bot platforms differ a lot:** Slack apps (Block Kit, workspace OAuth), Telegram bots (open API, **Stars (XTR) required for digital goods**), WhatsApp Business (paid per conversation via Meta's platform). Discord remains the gaming default — see [[Discord Bot Teardowns - What the Top Bots Do Right]].
> - **2025–2026 signals (3p):** Reddit reached ~116M daily active uniques in Q3 2025 and reported ~515M weekly active uniques in Q3 2026; Bluesky passed ~46M registered accounts by Aug 2026 while daily activity fell; Slack's free plan keeps 90 days of visible history and deletes data older than one year (since 2024-08-26).
> - **Moderation is the product.** Reddit's volunteer mods, Bluesky's stackable labelers and Telegram's light-touch model each produce a different community; decide yours before launch ([[Community and Moderation Psychology]]).

## Use this note when

- You are adding social or community features (chat, comments, threads, voting, channels) to an app, website or game.
- You are deciding where your game's or app's community should live.
- You want a bot on Slack or Telegram, or a WhatsApp integration, and need to know the platform's model and money rules.
- **Read instead:** Discord itself → [[Gaming and Social App Teardowns]] (Discord teardown) and [[Discord Bot Teardowns - What the Top Bots Do Right]]; community psychology and moderation → [[Community and Moderation Psychology]]; building a Roblox community → [[Building a Roblox Community - Groups, Discord and Update Cadence]]; realtime backends → [[API Styles and Realtime]]; notification backends → [[Notification System Backend - Inbox, Preferences and Fan-out]].

**Block order:** What it is · Who uses it · Business model & numbers · Core loop · Community structure · Hook features (with psychology) · Moderation model · Bot/app platform · What to steal · What to avoid. Marks: (v) official page, (3p) third-party, (gk) general knowledge, **unverified**. Checked 2026-12-01.

---

## Comparison table

| Platform | Structure | Business model | Moderation model | Bot/app platform | Best community fit |
|---|---|---|---|---|---|
| Slack | Workspaces → channels → threads | Per-seat SaaS; free plan with 90-day history (v) | Admins; enterprise controls | Slack apps, Block Kit, Bolt SDKs (gk) | B2B, developer, creator-business communities |
| Telegram | Chats, groups (up to very large), broadcast channels, topics | Premium subscription, ads in big channels, Stars, TON ecosystem (gk) | Light; admins and platform takedowns | Open Bot API; Mini Apps; **Stars for digital goods** (v) | Broadcast audiences, international, crypto/tech |
| WhatsApp | Contacts → chats, groups, Communities, Channels | Business messaging fees; ads in Updates tab (gk) | E2EE; report flows; group admins | WhatsApp Business Platform (paid, Meta) (gk) | Local groups, customer support, family |
| Signal | Contacts → chats, groups | Non-profit, donations (gk) | E2EE; minimal metadata | No official bot platform (gk) | Privacy-first groups |
| Reddit | Subreddits → posts → threaded comments, votes | Ads, Reddit Premium, data licensing (gk) | Volunteer mods + sitewide rules + automod | Devvit (developer platform for apps/games inside Reddit, gk) | Searchable discussion, game wikis, discovery |
| Bluesky | Open AT Protocol; follows, custom feeds, lists, labelers | VC-funded; subscriptions planned/announced (gk) | **Composable**: user-chosen labelers + platform moderation | Open protocol; anyone can build feeds/clients/bots | Open-source/dev and journalist circles |

---

## Slack

**What it is.** Workplace messaging: workspaces with channels, threads, huddles (audio/video), canvases, lists, and thousands of integrations (gk). Owned by Salesforce.

**Who uses it.** Companies, developer communities, creator businesses, some open-source projects.

**Business model & numbers.** Per-seat subscriptions (Pro, Business+, Enterprise Grid, gk). **Free plan (v):** full access to the past **90 days** of message and file history; since **2024-08-26**, data older than one year is deleted on free workspaces (owners can choose 90-day deletion); paid plans keep history.

**Core loop.** Notification → open channel or thread → reply/react → work continues. The habit cue is work itself.

**Community structure.** Channels are public or private; threads keep side discussions out of the main flow; Slack Connect links workspaces of different companies.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Threads | Keeps channels readable; replies stay in context | Reduced cognitive load |
| Emoji reactions as lightweight replies and workflows | Acknowledge without noise | Social signalling |
| Integrations (GitHub, Jira, alerts) | Work comes to you | Habit; centrality |
| Huddles | Low-friction voice | Presence; relatedness |
| Free-plan history limit | Visible reason to upgrade for growing teams | Loss aversion |

**Moderation model.** Admin-controlled; workspace owners set rules; enterprise compliance exports.

**Bot/app platform (gk).** Slack apps with OAuth per workspace, slash commands, Block Kit UI (JSON layouts with buttons, selects, modals), event subscriptions, Socket Mode for apps without a public URL, Bolt SDKs (JavaScript, Python, Java). Distribution via the Slack Marketplace.

**What to steal.**
- **Threads with "also send to channel"** for any community feature with replies. **M**.
- **Reactions as workflow** (✅ = done, 👀 = looking) in bots and dashboards. **S**.
- **Socket Mode-style development** (no public URL needed) for bot frameworks you build. **M**.

**What to avoid.** For free communities, Slack's history limits mean knowledge disappears — big open communities often move to Discord or forums for that reason (gk).

---

## Telegram

**What it is.** Cloud-based messenger with groups, very large supergroups, broadcast channels, topics in groups, and a powerful bot and Mini App platform (gk).

**Who uses it.** Hundreds of millions of monthly users globally, strong in Eastern Europe, Middle East, South and Southeast Asia (gk; Telegram has announced 900M–1B MAU milestones in 2024–2025, **unverified** exact figures).

**Business model (gk).** Telegram Premium subscription, sponsored messages in large channels, Telegram Stars (in-app currency bought via Apple/Google IAP or @PremiumBot), Fragment marketplace for usernames, TON blockchain ties.

**Community structure.** Channels for one-to-many broadcast (followers can react and comment in linked discussion groups); supergroups with topics (forum-like); public usernames and links make discovery easy.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Broadcast channels with view counts and reactions | Creators reach audiences directly | Status; social proof |
| Bots with inline keyboards, payments, Mini Apps (web apps inside Telegram) | Apps without app stores | Low friction |
| Cloud sync across devices, large file sharing | Utility | Reduced effort |
| Stickers and custom emoji ecosystem | Self-expression | Identity |
| Topics in groups | Big groups stay organised | Order; belonging |

**Moderation model.** Light-touch by design; group admins moderate; platform removes illegal content after reports and legal pressure. Telegram's founder was detained in France in August 2024 in an investigation relating to platform moderation (gk); Telegram subsequently said it would share more data with authorities in response to valid legal requests (gk). Treat moderation as your own job in any Telegram community.

**Bot/app platform (v for payments).** The Bot API is open and free. For **digital goods and services, bots must use Telegram Stars** (currency code `XTR`); a payment provider token is only needed for physical goods. Users buy Stars through Apple/Google in-app purchases or @PremiumBot. Withdrawal of earned Stars has been offered via Fragment (check current terms). Mini Apps run web apps inside Telegram.

**What to steal.**
- **Broadcast channel + linked discussion group**: one-way announcements with a separate place for replies. Great for game update posts. **S–M**.
- **Inline keyboards** (buttons under messages) — same idea as Discord components. **S**.
- **Mini Apps**: a web view inside chat for anything a message can't do (shops, dashboards). **M–L**.

**What to avoid.** Building a children's community on Telegram — weak age controls and light moderation (gk).

### Recipe: Telegram bot selling a digital item with Stars (TypeScript, grammY)

Not run — check before use. Uses the Bot API methods `sendInvoice`, `answerPreCheckoutQuery` and the `successful_payment` update.

```ts
import { Bot } from "grammy";

const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN!); // from env, never hard-coded

bot.command("buy", async (ctx) => {
  await ctx.api.sendInvoice(
    ctx.chat.id,
    "Pro theme pack",                       // title
    "Unlock 12 extra themes for the bot.",  // description
    `theme-pack:${ctx.from!.id}`,          // payload (your own reference)
    "XTR",                                  // currency: Telegram Stars for digital goods
    [{ label: "Theme pack", amount: 50 }],  // 50 Stars
    // provider_token omitted/empty for Stars
  );
});

bot.on("pre_checkout_query", async (ctx) => {
  // Validate the payload and stock here; must answer within 10 seconds.
  const ok = ctx.preCheckoutQuery.invoice_payload.startsWith("theme-pack:");
  await ctx.answerPreCheckoutQuery(ok, ok ? undefined : { error_message: "This item is no longer available." });
});

bot.on("message:successful_payment", async (ctx) => {
  const p = ctx.message.successful_payment;
  // Store p.telegram_payment_charge_id for refunds (refundStarPayment) and grant the item idempotently.
  await grantThemePack(ctx.from.id, p.telegram_payment_charge_id);
  await ctx.reply("Theme pack unlocked. Use /themes to pick one.");
});

async function grantThemePack(userId: number, chargeId: string) {
  // INSERT ... ON CONFLICT (charge_id) DO NOTHING — idempotent grant
}

bot.start();
```

Check the current Bot API docs for parameter order (it changes between library versions) and for refund rules.

---

## WhatsApp

**What it is.** Meta's end-to-end encrypted messenger with groups, Communities (groups of groups), Channels (one-way broadcasts in the Updates tab), Status, and the WhatsApp Business app and Platform (gk).

**Who uses it.** Over 2 billion users (gk); dominant in much of Europe, Latin America, Africa and South Asia.

**Business model (gk).** Paid business messaging via the WhatsApp Business Platform (per-conversation or per-message pricing set by Meta by country and category), ads and subscriptions in the Updates tab (announced 2025, gk), click-to-WhatsApp ads.

**Community structure.** Groups are built on phone contacts; Communities group related groups under an announcement group; Channels are one-to-many with follower privacy.

**Hook features.** Phone-number identity (everyone's already there), E2EE trust, voice notes, Status, Communities for schools/neighbourhoods.

**Bot/app platform (gk).** WhatsApp Business Platform (Cloud API) via Meta or Business Solution Providers; template messages must be pre-approved for business-initiated conversations; strict opt-in rules; pricing per country.

**What to steal.** **Announcement-only parent group + many small groups** (Communities) — a good model for clubs, classes and guilds. **M**.

**What to avoid.** Building marketing-heavy flows; WhatsApp enforces opt-in and quality ratings that throttle spammy senders (gk).

---

## Signal

**What it is.** A non-profit, open-source, end-to-end encrypted messenger (Signal Foundation) (gk).

**Business model.** Donations; no ads, no data business (gk).

**Hook features.** Privacy as the product (Signal Protocol, sealed sender, minimal metadata), disappearing messages, usernames so phone numbers can stay private (added 2024, gk).

**What to steal.** **Privacy explanations in plain words** and **disappearing content defaults** for sensitive features. See [[Accessibility and UX of Security Apps]].

**What to avoid.** Expecting bots: Signal has no official bot platform (gk), so it's not a community-automation target.

---

## Reddit

**What it is.** Topic communities (subreddits) with posts, threaded comments and voting; volunteer moderators; strong search presence (gk).

**Who uses it.** Very broad; important for games (each big game has a subreddit), tech, hobbies.

**Numbers (3p, checked 2026-12-01).** About **116 million** daily active uniques in Q3 2025 and ~444M weekly active uniques; press coverage of Q3 2026 reported ~**515 million** weekly active uniques (+16% year on year) and ~130M daily active uniques, with Reddit warning daily users could dip in Q4 2026.

**Business model (gk).** Ads, Reddit Premium, data licensing deals with AI companies (2024), developer platform.

**Community structure.** Subreddits with their own rules, flairs, wikis, automod; up/downvotes order content; "karma" as reputation.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Voting decides what rises | Community curation; cheap participation | Agency; social proof |
| Threaded comments with collapse | Deep discussion stays readable | Order |
| Karma | Visible reputation | Status; competence |
| Flair | Identity in a community | Belonging |
| Wiki + pinned posts | Durable knowledge (FAQs, tier lists) | Reduced effort |
| AMAs | Developers meet players | Relatedness; trust |

**Moderation model.** Volunteer moderators with AutoModerator rules, plus sitewide policies and admins. The 2023 API pricing changes caused a large moderator protest and the shutdown of third-party apps like Apollo (gk) — a warning about platform dependency for tool builders.

**Bot/app platform.** Reddit's Devvit lets developers build apps and games that run inside Reddit posts (gk; check current status and payments programme).

**What to steal.**
- **Votes + threaded replies + collapse** for any Q&A or feedback board. **M**.
- **Flair** (user-chosen tags) for identity in game communities. **S**.
- **Pinned wiki** generated from top answers. **M**.

**What to avoid.** Building a business on another platform's free API: Reddit's 2023 change shows how quickly terms can change.

---

## Bluesky

**What it is.** A microblogging app built on the open AT Protocol: portable identity (domain handles), custom algorithmic feeds anyone can build, and composable moderation via labelers (gk).

**Numbers (3p, checked 2026-12-01).** About **40 million** registered users by 2025-10-31; ~41.4M at the end of 2025; nearly **46 million** registered by August 2026. Third-party estimates show mobile daily active users declining (~3M in July 2026, −25.6% year on year). Registered accounts are not active users.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Custom feeds (anyone can build and share one) | Users choose their algorithm | Autonomy |
| Labelers (subscribe to moderation services) | Users choose their moderation | Autonomy; safety |
| Starter packs (curated follow lists) | New users fill their feed in one tap | Reduced cold start |
| Domain handles | Verified-ish identity | Trust; status |
| Open protocol | Exit option; third-party apps | Trust |

**What to steal.**
- **Starter packs** for any social product's cold start: one tap to follow a curated set. **S–M**.
- **User-selectable feeds and filters** instead of one opaque algorithm. **M–L**.
- **Composable moderation**: let communities add their own label lists or blocklists. **L**.

**What to avoid.** Assuming registered users equals an active community; measure activity.

---

## Where should a community live? (decision guide)

| If your product is... | Primary home | Secondary | Why |
|---|---|---|---|
| A Roblox game (young audience) | In-game social + Roblox group | Discord (13+ only) | Many players under 13; Discord's minimum age is 13 |
| A PC/indie game | Discord | Subreddit + Steam forums | Real-time chat; searchable discussion |
| A mobile casual game | In-app teams/clans | Facebook groups (genre norm) or Discord | Players stay in the app |
| A developer tool / SaaS | GitHub Discussions or a forum | Discord or Slack | Searchable answers matter more than chat |
| A B2B product | Slack Connect / community Slack | Forum | Customers already live in Slack |
| An international or broadcast-heavy audience | Telegram channel | Discord | Broadcast + reach in some regions |
| A local club or school group | WhatsApp Community | — | Everyone has it; phone-based |
| A privacy product | Forum + Signal for staff | — | Matches the product's promise |

## Cross-cutting patterns to steal for in-app community features

| Pattern | From | Effort | Notes |
|---|---|---|---|
| Threads with "also send to channel" | Slack | M | Keeps chat readable |
| Reactions as lightweight replies | Slack, Telegram | S | Reduce "+1" noise |
| Broadcast + discussion split | Telegram, WhatsApp Channels | S–M | Announcements stay clean |
| Voting + collapse | Reddit | M | Needs anti-brigading |
| Reputation (karma) with decay or caps | Reddit | M | Avoid farming |
| Flair / tags | Reddit | S | Identity |
| Starter packs | Bluesky | S–M | Cold start |
| User-chosen filters/feeds | Bluesky | M–L | Autonomy |
| Communities of groups | WhatsApp | M | Clubs, guilds, classes |
| Mini apps inside chat | Telegram | M–L | Rich UI where people talk |

## Moderation models compared

| Model | Platform | Strength | Weakness | Copy it when |
|---|---|---|---|---|
| Admin-owned spaces | Slack, Discord servers | Clear authority; enterprise controls | Depends on each owner's effort | Private or company communities |
| Volunteer moderators + automod + sitewide rules | Reddit | Scales to millions; local norms | Mod burnout; protests when platform changes tools | Topic communities with engaged regulars |
| Light-touch platform, admin groups | Telegram | Freedom, speed | Abuse and illegal content risk; weak child safety | Broadcast-first, adult audiences |
| E2EE with user reports | WhatsApp, Signal | Privacy | Platform can't see content; relies on reports and metadata | Private groups where privacy matters most |
| Composable labelers + platform baseline | Bluesky | User choice; community-built safety | Complexity; uneven coverage | Products with diverse audiences and power users |
| Central pre-moderation | Children's platforms (gk) | Safety | Slow, expensive | Under-13 audiences |

Psychology for each is in [[Community and Moderation Psychology]] (graduated sanctions, visible norms, Ostrom's principles).

## Build recipe: Slack app that posts unanswered questions with a "Claim" button (Bolt for JavaScript)

Not run — check before use. Uses Socket Mode so no public URL is needed during development.

```ts
import { App } from "@slack/bolt";

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,        // from env, never hard-coded
  appToken: process.env.SLACK_APP_TOKEN,     // for Socket Mode
  socketMode: true,
});

export async function postUnanswered(channel: string, q: { id: string; title: string; url: string }) {
  await app.client.chat.postMessage({
    channel,
    text: `Unanswered: ${q.title}`, // fallback text for notifications and screen readers
    blocks: [
      { type: "section", text: { type: "mrkdwn", text: `*Unanswered question*\n<${q.url}|${q.title}>` } },
      { type: "actions", elements: [
        { type: "button", text: { type: "plain_text", text: "Claim" }, action_id: "claim_q", value: q.id, style: "primary" },
      ] },
    ],
  });
}

app.action("claim_q", async ({ ack, body, client, action }) => {
  await ack();
  const user = body.user.id;
  const qid = (action as { value: string }).value;
  // Mark as claimed in your DB (idempotent), then update the message so others see it.
  if (body.type === "block_actions" && body.message && body.channel) {
    await client.chat.update({
      channel: body.channel.id,
      ts: body.message.ts,
      text: `Claimed by <@${user}>`,
      blocks: [{ type: "section", text: { type: "mrkdwn", text: `✅ Claimed by <@${user}> · question ${qid}` } }],
    });
  }
});

await app.start();
```

The same "claim" pattern works as a Discord button ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]) and as a Telegram inline keyboard.

## What great looks like (community feature quality bar)

1. Posting, replying and reacting each take one action; threads keep context.
2. Reports, blocks and mutes are reachable in two taps from any message.
3. Moderators have queues, bulk actions and logs; rules are visible.
4. New users see a starter experience (pinned guide, starter pack, welcome channel), not an empty feed.
5. Notifications are per-thread and per-channel controllable; defaults are quiet.
6. Reputation can't be farmed cheaply (rate limits, diminishing returns).
7. Age-appropriate defaults (private by default for minors; no DMs from strangers).
8. Search works across history; knowledge doesn't disappear.
9. Export and deletion work for each user's content.
10. Clear policy for where official announcements live.

## Build recipe: threaded replies and karma (PostgreSQL)

Not run — check before use.

```sql
CREATE TABLE posts (
  id bigserial PRIMARY KEY,
  community_id bigint NOT NULL,
  author_id bigint NOT NULL,
  parent_id bigint REFERENCES posts(id),      -- NULL = top-level post
  root_id bigint,                              -- top-level ancestor for fast thread loads
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  score int NOT NULL DEFAULT 0,
  removed boolean NOT NULL DEFAULT false
);
CREATE INDEX ON posts (root_id, created_at);
CREATE INDEX ON posts (community_id, created_at DESC) WHERE parent_id IS NULL;

CREATE TABLE votes (
  post_id bigint NOT NULL REFERENCES posts(id),
  voter_id bigint NOT NULL,
  value smallint NOT NULL CHECK (value IN (-1, 1)),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, voter_id)
);

-- Karma with diminishing returns: each post contributes at most +50, and votes in the first 24h count fully.
CREATE VIEW user_karma AS
SELECT p.author_id,
       sum(LEAST(50, GREATEST(-10, p.score))) AS karma
FROM posts p
WHERE NOT p.removed
GROUP BY p.author_id;

-- Load a thread (root + all replies), ordered so the client can build the tree.
-- $1 = root post id
SELECT id, parent_id, author_id, body, score, created_at
FROM posts
WHERE (id = $1 OR root_id = $1) AND NOT removed
ORDER BY created_at;
```

"Best" ordering for replies: rank by the lower bound of the Wilson score interval of upvotes vs downvotes (the approach Reddit described publicly for its "best" sort, gk); Wilson code is in [[Engagement Metrics and Benchmarks]].

## Worked example: community plan for a Roblox simulator

**Audience:** mostly 9–14.

| Need | Platform choice | Spec |
|---|---|---|
| Announcements | Roblox group shout + in-game "news" board | Readable by everyone, including under-13s |
| Discussion for 13+ | Discord server | Linked from the game page only where Roblox's link policies allow; age-appropriate rules |
| Searchable guides | Fandom wiki or subreddit | Tier lists and FAQs; pinned |
| In-game social | Quick emotes, trade requests, server events | Works without chat after age checks |
| Broadcast to older players in some regions | Telegram channel (optional) | Only if analytics show demand |

**Steals:** Telegram's broadcast + discussion split (Discord `#announcements` read-only + `#update-discussion`), Reddit flair (Discord roles chosen by players for favourite pet), Bluesky starter packs (an in-game "follow these 5 builders" list for a building mode). See [[Building a Roblox Community - Groups, Discord and Update Cadence]].

## Worked example 2: a help community for a SaaS product

**Goal:** reduce support tickets by letting users answer each other, with answers searchable.

1. **Home:** a forum (Discourse or GitHub Discussions) as the source of truth; Slack or Discord for real-time chat links to forum threads for anything answered twice.
2. **Votes + accepted answer** (Reddit/Stack Overflow style), with Wilson "best" sort.
3. **Flair:** "Customer", "Staff", "Community expert" badges earned by accepted answers (karma with caps).
4. **Starter pack:** pinned "Start here" with the top 10 threads, generated weekly by score.
5. **Slack Connect** for enterprise customers only.
6. **Bot:** a Slack app that posts new unanswered forum threads into a staff channel with "Claim" buttons (Block Kit), and posts back the accepted answer.

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Putting a kids' game community only on Discord | Under-13s can't join | In-game and Roblox group first |
| Flat comments without threads | Unreadable at scale | Threads + collapse |
| Raw upvote counts for ordering | Old posts dominate; small samples noisy | Wilson lower bound or time-decayed scores |
| Uncapped karma | Farming, spam | Caps, rate limits |
| Using a Telegram provider token for digital goods | Against Telegram's payment rules | Stars (`XTR`) |
| Sending WhatsApp marketing without opt-in | Blocks and quality throttling | Opt-in and approved templates |
| Building on a free third-party API with no plan B | Terms can change (Reddit 2023) | Own your core data; export paths |

## Pitfalls

- **Community fragmentation**: too many places, none lively. Pick one primary home.
- **Moderator burnout**: give volunteers tools and recognition.
- **Knowledge loss** in chat platforms with history limits or poor search.
- **Platform policy changes** on bots and payments.
- **Different minimum ages** per platform (Discord 13+, WhatsApp 13+ in many regions / 16+ in the EU historically, gk) — check current terms.

## FAQ

**Discord or Telegram for a game community?** Discord for most games (voice, roles, bots, gaming culture); Telegram if your audience is in regions where it dominates or you mainly broadcast.

**Is Slack good for a free open community?** It works for developer communities but free-plan history limits make knowledge disappear; many choose Discord or forums.

**Can a Telegram bot sell digital items with a normal payment provider?** No — digital goods must use Stars (`XTR`); providers are for physical goods.

**Should I build my own in-app chat?** Only if you need it (children's safety, product data integration). Otherwise use a platform and link out.

**How do I stop vote manipulation?** Account age and activity thresholds, rate limits, detection of vote rings, and hiding scores for the first hour.

**Is Bluesky worth it for marketing?** It's strong in some developer and journalist circles; activity is lower than registered numbers suggest. Test before committing.

## Unverified / changes fast

- Telegram MAU figures, Premium features, sponsored message details and Fragment withdrawal terms are gk / **unverified**.
- WhatsApp Business pricing changes by country and category; check Meta's pricing pages.
- Reddit and Bluesky figures are third-party reports of company data (checked 2026-12-01).
- Platform minimum ages vary by country and change; check each platform's terms.
- Devvit capabilities and payments are **unverified**.

## Real-world references

- [[Community and Moderation Psychology]] · [[Discord Bot Teardowns - What the Top Bots Do Right]] · [[Building a Roblox Community - Groups, Discord and Update Cadence]]
- Telegram Bot API (Stars payments): https://core.telegram.org/bots/payments-stars
- Slack free plan history: https://slack.com/help/articles/29414264463635
- AT Protocol: https://atproto.com/

## Sources

- https://slack.com/help/articles/29414264463635-Updates-to-message-and-file-history-on-free-workspaces — 90-day access, deletion of data older than one year from 2024-08-26 (checked 2026-12-01).
- https://core.telegram.org/bots/payments-stars and https://telegram.org/blog/telegram-stars — Stars required for digital goods, XTR, purchase routes (checked 2026-12-01).
- https://searchengineland.com/guide/reddit-users and https://www.socialmediatoday.com/news/reddit-posts-revenue-increase-more-users-q3-2025/804342/ — Reddit Q3 2025 DAUq/WAUq (3p, checked 2026-12-01).
- https://www.ibtimes.co.uk/reddit-website-visits-search-referrals-user-growth-1831930 — Q3 2026 weekly users (3p, checked 2026-12-01).
- https://techcrunch.com/2026/08/11/blueskys-active-user-base-is-shrinking-as-its-focus-expands-beyond-the-app/ — Bluesky ~46M registered, falling activity (3p, checked 2026-12-01).
- https://www.socialpilot.co/blog/bluesky-statistics/ — Bluesky 2025 milestones (3p, checked 2026-12-01).

## Related

- [[App Teardowns MOC]] · [[Gaming and Social App Teardowns]] · [[Consumer and Cool App Teardowns]] · [[Feature Ideas Bank]] · [[UI Patterns That Keep Users]]
- [[Community and Moderation Psychology]] · [[Competition, Leaderboards and Social Comparison]] · [[Designing for Children and Teens - Developmental Psychology]]
- [[Discord Bots Build Guide]] · [[API Styles and Realtime]] · [[Notification System Backend - Inbox, Preferences and Fan-out]]
- [[Developer Platform and SaaS Teardowns]] · [[Mobile Game Teardowns]]
