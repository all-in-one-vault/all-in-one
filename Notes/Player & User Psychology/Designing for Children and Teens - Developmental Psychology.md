---
created: 2026-12-01
updated: 2026-12-01
tags: [psychology, children, teens, age-appropriate, safety, roblox]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "What children and teens can and can't do at each age (reading, motor skills, attention, money, risk, social sensitivity) and how that changes UI, onboarding, difficulty, rewards, social features and monetisation, with an age-band design table, Roblox 2026 age groups, UK/EU/US rules side by side, an age-band config in Luau and TypeScript, a parental gate, and worked examples for a Roblox game and a kids' learning app."
use-when: ["building a Roblox game, mobile app or website that children under 13 will use", "designing features for teens 13-17 (chat, streaks, leaderboards, purchases)", "choosing reading level, button sizes, session length or reward pacing for a young audience", "adding parental controls, age gates or age-band defaults", "checking a design against developmental limits before the legal review"]
stack: [roblox, luau, typescript, react-native, web]
level: intermediate
verified: 2026-12-01
---

# Designing for Children and Teens - Developmental Psychology

> [!summary] TL;DR
> - **Design by age band, not "kids".** Under 6, 6–8, 9–12 and 13–17 differ in reading, motor control, understanding of money and ads, impulse control and sensitivity to peers. The table in section 2 gives defaults per band.
> - **Under ~8, assume no reliable reading and limited understanding that ads persuade.** Use icons, voice and pictures; no text-only instructions; no ads disguised as content; no purchases without a parent.
> - **Ages 9–12 can read and plan but are highly reward-driven and poor at judging virtual money value.** Show real-world prices clearly, avoid random paid rewards, cap streak pressure.
> - **Teens are especially sensitive to peer evaluation and social reward.** Public counts (likes, ranks, followers), streaks with friends and late-night notifications have the biggest effect on them; the 2025–2026 rules (UK Children's Code and Ofcom codes, EU DSA Art. 28 guidelines, Roblox age checks) all push safer defaults here.
> - **Design for the child *and* the parent.** Parents decide installs and purchases; a clear parent dashboard and honest store page are part of the product.
> - **Legal floor is separate and mandatory.** Read [[Dark Patterns and the Law - Regulation Tracker]] and [[Monetisation Policy, Safety and Age Rules]]; this note covers the psychology behind those rules.

## Use this note when

- You are building a Roblox game (much of the audience is under 13 — see [[Roblox Audience and Virality]]), a kids' learning app, a family game, or a website or Discord community where teens are likely.
- You need defaults for text, buttons, sessions, rewards, social features and purchases for a young audience.
- You are writing a design brief and need to explain *why* a feature is or isn't appropriate for an age group.
- **Read instead:** the law → [[Dark Patterns and the Law - Regulation Tracker]]; Roblox's platform rules → [[Monetisation Policy, Safety and Age Rules]]; chat and moderation → [[Community and Moderation Psychology]]; general accessibility → [[Accessibility as Motivation and Retention]]; streak rules for minors → [[Habit and Streak Design]].

## 1. Development in one page

These are broad tendencies with big individual differences. Use them for defaults, not to judge individual children.

### 1.1 Cognitive development

- **Piaget's stages** (classic, partly revised by later research): preoperational (about 2–7: symbolic thinking, egocentric, struggles with others' perspectives), concrete operational (about 7–11: logical thinking about concrete things, conservation, classification), formal operational (about 11+: abstract and hypothetical reasoning). Modern research shows children can do more than Piaget thought in familiar contexts, but the order holds as a rough guide.
- **Executive function** (working memory, inhibition, planning) develops through childhood and into the mid-20s. The prefrontal cortex matures last, which affects impulse control and long-term planning.
- **Working memory** is small in young children (2–3 items at age 5–6, approaching adult levels in the teens; gk). Multi-step instructions fail.
- **Attention spans** for a single focused task grow with age; a common rule of thumb is a few minutes per year of age for sustained focus on an unfamiliar task (gk, rough).

### 1.2 Understanding money, ads and persuasion

- Research summarised by the American Psychological Association (2004 task force on advertising and children) found that children under about 8 generally do not understand the **persuasive intent** of advertising, and many younger children cannot reliably tell ads from content.
- Understanding of **virtual currency** value is weak through primary school: converting gems → coins → real money is hard even for adults (it is designed to be). Regulators cite this in loot-box and in-game currency decisions (EU consumer protection principles on in-game currencies, 2024–2025; see the law tracker).
- **Delayed gratification** improves with age; younger children choose small rewards now over larger rewards later more often (the "marshmallow test" literature, with later replications showing smaller effects than originally claimed).

### 1.3 Social and emotional development

- **Ages 6–12:** friendships become central; fairness and rules matter a lot ("that's not fair!"); comparison with peers grows.
- **Adolescence (about 10–19):** heightened sensitivity to social reward and peer evaluation. The **dual-systems model** (Steinberg; Casey) describes reward-sensitive brain systems maturing earlier than control systems, so risk-taking rises, especially **in front of peers** (Gardner and Steinberg 2005 driving-simulation study, gk).
- Teens show stronger brain responses to "likes" on their own photos in lab studies (Sherman et al. 2016, gk).
- **Identity formation** (Erikson): teens experiment with identity; avatars, usernames and customisation matter a lot.

### 1.4 Motor and perceptual development

- Fine motor control (precise taps, drags, small targets) is limited under ~7. Drag-and-drop and double-tap are hard for preschoolers; single taps on large targets work best.
- Reading: most children decode simple words by 6–7, read fluently around 8–9, but reading **speed** for in-game text stays below adult levels through primary school.
- Reaction times are slower in young children; timing windows tuned for adults feel unfair to them (see [[Difficulty, Flow and Frustration Design]]).

## 2. Age-band design defaults

| Area | Under 6 | 6–8 | 9–12 | 13–17 |
|---|---|---|---|---|
| **Instructions** | Voice + animation; zero required reading | Voice or icons + 3–5 word labels | Short sentences (≤ 12 words), icons | Normal copy; skip-able tutorials |
| **Touch targets** | ≥ 2 cm (~ 75–100 dp); single tap only | ≥ 60 dp; tap and simple drag | Adult sizes +20% | Adult sizes (44 pt / 48 dp min) |
| **Steps per task** | 1–2 | ≤ 3 | ≤ 5 with a progress hint | Normal |
| **Session design** | Natural stopping points every 5–10 min | 10–15 min chapters | 15–30 min sessions with save-and-quit | Player-controlled; no late-night pressure |
| **Failure** | No fail states, or instant retry with no loss | Instant retry; no progress loss | Checkpoints; small, visible losses only | Normal, with fair systems |
| **Rewards** | Immediate, frequent, sensory (sounds, stickers) | Immediate + collections | Collections, goals, cosmetics | Status, identity, mastery |
| **Randomness** | None paid; free surprise boxes okay | No paid random items | No paid random items (law in some places) | Clear odds; consider none paid |
| **Money** | No purchases in child UI; parent area only | Parent gate for every purchase | Clear real-money price, purchase confirmation, spend caps | Clear prices, spending history, no pressure timers |
| **Ads** | None, or clearly separated and non-personalised | Clearly labelled; no "reward ads" that mimic content | Labelled; no personalised ads (law: under-13 in US; under-18 in UK/EU for profiling) | Labelled; no profiling-based ads to minors (EU DSA Art. 28) |
| **Social** | None, or pre-set phrases only | Pre-set phrases, friends approved by parent | Filtered chat with friends; report button visible | Age-banded chat; easy block/mute/report; private by default |
| **Comparison** | None | Personal progress only | Friend boards; no public exact ranks outside games | Public optional; hide counts option |
| **Streaks/notifications** | None | Gentle, no loss framing | Forgiving streaks; no push by default | Push off at night; streak freezes; no FOMO copy |
| **Data** | Minimum; no profiling | Minimum; verifiable parental consent (US COPPA) | Same; parental consent under 13 (US) / 13–16 depending on EU country | High-privacy defaults (UK Children's Code) |

Sources for the legal parts: see section 5 and the law tracker. The design defaults are starting values from developmental research and children's-design guidelines (from knowledge), not legal requirements in themselves.

## 3. Feature-by-feature: what changes and why

### 3.1 Onboarding

- **Under 9:** show, don't tell. The first action should be a tap on a big, animated object that does something delightful. Read-aloud buttons (a speaker icon) next to any text.
- **9–12:** a short guided first task, then free play. Kids skip text; put key information in visuals and in the environment (a glowing path).
- **Teens:** like adults, but avatar/identity customisation early is a strong hook (identity formation).
- For Roblox specifically, see the beat-by-beat first 60 s in [[Onboarding Patterns That Work]].

### 3.2 Rewards and progression

- Younger children respond to **immediate, concrete** rewards (sounds, stars, stickers). Delayed rewards ("in 3 days") don't motivate them well.
- **Collections** are powerful from about 6 upward (sticker albums, Pokédex-style). Fine when collected through play; problematic when completed through paid random draws.
- **Variable rewards** (random drops) are engaging at every age. For children, keep randomness **free and in play**, never paid. Several countries treat paid random items as gambling-like for minors (Belgium; Brazil's 2025 rules; Roblox's own rules for paid random items) — see [[Dark Patterns and Ethical Monetization]].
- **Overjustification:** paying children (in points) for activities they already enjoy can lower intrinsic motivation (Lepper, Greene and Nisbett 1973, the "Magic Markers" study). In learning apps, reward progress and mastery, not every tap.

### 3.3 Difficulty

- Younger children need generous timing windows (roughly 1.5–2× adult windows), no permanent loss, and lots of visual cues.
- Teens enjoy challenge and mastery; standard difficulty design applies ([[Difficulty, Flow and Frustration Design]]).

### 3.4 Social features

| Risk | Age most affected | Design response |
|---|---|---|
| Contact from adult strangers | All minors | Age-banded chat, friends-only DMs by default, no location sharing |
| Peer pressure in trading | 8–14 | Trade confirmations with value preview, trade cooldowns, scam warnings |
| Public humiliation (low rank, being "noob") | 9–15 | Hide stats by default, kind defaults in text filters |
| Exclusion (group chats, private servers) | 9–15 | Easy invite links for friends; moderation tools for group owners |
| Like/follower counts | 12–17 | Option to hide counts (Instagram offered this from 2021, gk) |
| Late-night use | 12–17 | Quiet hours; no push notifications at night for minors |

### 3.5 Monetisation

The core problem: children under about 8 don't understand persuasion, and 9–12 year olds are poor at valuing virtual currency and resisting time pressure. So:

- **Show real money**, not only Robux/gems, in parent-facing areas.
- **No countdown timers on offers** for minors; "only 2 left" style scarcity is a dark pattern for anyone and worse for children.
- **No pay-to-skip on fail screens** in content aimed at under-13s.
- **Spending caps and purchase history** visible to parents.
- **Never** design an offer that targets "whales" without knowing their age.
- For Roblox: Roblox requires age-appropriate experience settings and prohibits certain mechanics; see [[Monetisation Policy, Safety and Age Rules]] and [[Pricing Robux Products and DevEx Maths]].

### 3.6 Notifications, streaks and "time well spent"

- Under-13: no push notifications by default; if any, parent-enabled.
- 13–17: no push between ~22:00 and ~07:00 local time by default; this matches the direction of the EU DSA Art. 28 guidelines and UK Ofcom/ICO guidance for minors (see law tracker).
- Streaks: forgiving by default (freezes, weekly targets), no guilt copy. See [[Habit and Streak Design]].
- Offer a visible "time played today" and a parent-settable daily limit.

## 4. Platform reality in 2026

### 4.1 Roblox

- Roblox requires an **age check (facial age estimation or ID) to access chat**, live globally from January 2026; users are assigned to age groups **under 9, 9–12, 13–15, 16–17, 18–20 and 21+**, and chat is limited to similar age groups unless users are Trusted Connections. Chat is off by default for under-9s unless a parent consents (Roblox newsroom, 2025-11 and 2026-01).
- Experiences carry **content maturity labels** and age guidelines; developers must fill in the questionnaire accurately (see [[Monetisation Policy, Safety and Age Rules]]).
- Implication for design: assume a meaningful share of players **cannot chat**. Use emotes, pings, pre-set quick messages and in-world signals for cooperation. Don't make chat necessary to play.

### 4.2 Discord

- Discord's minimum age is 13 (higher in some countries). From 2026, Discord moved toward **teen-by-default** settings globally, with age assurance to change them (see [[Community and Moderation Psychology]] and the law tracker for dates).
- Bots in servers with teens should avoid DMs by default, avoid NSFW features unless the channel is age-restricted, and offer `/privacy` options.

### 4.3 Mobile app stores

- Apple's Kids Category and Google Play's Families policy restrict ads, analytics SDKs and external links in apps for children (gk; check current policies in [[Platform Policies and Guidelines Directory]]).
- US state app-store age laws (Texas, Utah, others) add age signals from the store; see the law tracker.

## 5. Rules side by side (summary; the tracker has detail)

| Topic | UK | EU | US |
|---|---|---|---|
| Who counts as a child for data | Under 18 (Children's Code); consent age 13 for online services | Under 18 for DSA protections; GDPR consent age 13–16 by member state | COPPA: under 13 (verifiable parental consent); amended rule compliance from 2026-04-22 |
| Design duties | ICO Age Appropriate Design Code (15 standards: high privacy by default, no nudge techniques, geolocation off, etc.); Ofcom children's codes (from 2025-07-25) | DSA Art. 28 + 2025 guidelines (safer defaults, profiling ads banned for minors, engagement features) | FTC Act Section 5; state design codes (some blocked or in litigation) |
| Paid random items | No specific ban (guidance on loot boxes, industry principles) | Varies: Belgium treats as gambling; DFA proposal (2026-11) discusses | No federal ban; FTC actions on deceptive design (e.g., Epic 2022 settlement, gk) |

Always check the current state in [[Dark Patterns and the Law - Regulation Tracker]] before launch.

## 6. Code: age-band defaults and a parental gate

### 6.1 TypeScript: one config object drives defaults

Not run — check before use.

```ts
// ageBands.ts
export type AgeBand = "under6" | "6to8" | "9to12" | "13to17" | "adult" | "unknown";

export interface BandDefaults {
  minTouchDp: number;
  readAloud: boolean;
  maxWordsPerLabel: number;
  pushEnabledByDefault: boolean;
  quietHours: [number, number] | null; // local hours [start, end)
  publicProfile: boolean;
  publicLeaderboards: boolean;
  chat: "off" | "presets" | "friends-filtered" | "filtered";
  purchases: "parent-only" | "parent-gate" | "confirm+cap" | "normal";
  paidRandomItems: boolean;
  personalisedAds: boolean;
  dailyTimeReminderMin: number | null;
}

export const DEFAULTS: Record<AgeBand, BandDefaults> = {
  under6: { minTouchDp: 96, readAloud: true, maxWordsPerLabel: 2, pushEnabledByDefault: false,
    quietHours: [0, 24], publicProfile: false, publicLeaderboards: false, chat: "off",
    purchases: "parent-only", paidRandomItems: false, personalisedAds: false, dailyTimeReminderMin: 20 },
  "6to8": { minTouchDp: 64, readAloud: true, maxWordsPerLabel: 5, pushEnabledByDefault: false,
    quietHours: [19, 8], publicProfile: false, publicLeaderboards: false, chat: "presets",
    purchases: "parent-gate", paidRandomItems: false, personalisedAds: false, dailyTimeReminderMin: 30 },
  "9to12": { minTouchDp: 56, readAloud: false, maxWordsPerLabel: 12, pushEnabledByDefault: false,
    quietHours: [21, 7], publicProfile: false, publicLeaderboards: false, chat: "friends-filtered",
    purchases: "parent-gate", paidRandomItems: false, personalisedAds: false, dailyTimeReminderMin: 60 },
  "13to17": { minTouchDp: 48, readAloud: false, maxWordsPerLabel: 20, pushEnabledByDefault: true,
    quietHours: [22, 7], publicProfile: false, publicLeaderboards: true, chat: "filtered",
    purchases: "confirm+cap", paidRandomItems: false, personalisedAds: false, dailyTimeReminderMin: null },
  adult: { minTouchDp: 48, readAloud: false, maxWordsPerLabel: 40, pushEnabledByDefault: true,
    quietHours: null, publicProfile: true, publicLeaderboards: true, chat: "filtered",
    purchases: "normal", paidRandomItems: true, personalisedAds: true, dailyTimeReminderMin: null },
  // Unknown age: treat as a child until you know otherwise (UK Children's Code approach).
  unknown: { minTouchDp: 56, readAloud: false, maxWordsPerLabel: 12, pushEnabledByDefault: false,
    quietHours: [21, 7], publicProfile: false, publicLeaderboards: false, chat: "friends-filtered",
    purchases: "parent-gate", paidRandomItems: false, personalisedAds: false, dailyTimeReminderMin: 60 },
};

export function inQuietHours(band: AgeBand, localHour: number): boolean {
  const q = DEFAULTS[band].quietHours;
  if (!q) return false;
  const [start, end] = q;
  if (start === 0 && end === 24) return true;
  return start < end ? localHour >= start && localHour < end : localHour >= start || localHour < end;
}
```

`paidRandomItems: false` for adults in your product is a reasonable choice too; the table shows a legal-minimum style default, not a recommendation to add them.

### 6.2 Parental gate (mobile, not for security)

A parental gate stops young children from tapping into purchases or external links. It is **not** age verification. Apple's guidelines require a parental gate before links and purchases in Kids Category apps (gk).

Not run — check before use. React Native (Expo SDK current).

```tsx
import { useMemo, useState } from "react";
import { Modal, View, Text, Pressable, TextInput } from "react-native";

function makeQuestion() {
  const a = 6 + Math.floor(Math.random() * 7);  // 6..12
  const b = 3 + Math.floor(Math.random() * 7);  // 3..9
  const words = ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve"];
  return { text: `Grown-ups only: what is ${words[a]} times ${words[b]}?`, answer: a * b };
}

export function ParentalGate({ visible, onPass, onCancel }: {
  visible: boolean; onPass: () => void; onCancel: () => void;
}) {
  const q = useMemo(makeQuestion, [visible]);
  const [value, setValue] = useState("");
  const [tries, setTries] = useState(0);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: "#000a", justifyContent: "center", padding: 24 }}>
        <View style={{ backgroundColor: "white", borderRadius: 16, padding: 20 }}>
          <Text accessibilityRole="header" style={{ fontSize: 18, marginBottom: 12 }}>{q.text}</Text>
          <TextInput keyboardType="number-pad" value={value} onChangeText={setValue}
            accessibilityLabel="Answer" style={{ borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 18 }} />
          <View style={{ flexDirection: "row", gap: 12, marginTop: 16 }}>
            <Pressable onPress={onCancel} style={{ padding: 12 }}><Text>Cancel</Text></Pressable>
            <Pressable
              onPress={() => {
                if (Number(value) === q.answer) { setValue(""); setTries(0); onPass(); }
                else { setTries(t => t + 1); setValue(""); if (tries >= 2) onCancel(); }
              }}
              style={{ padding: 12, backgroundColor: "#2563eb", borderRadius: 8 }}>
              <Text style={{ color: "white" }}>Continue</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
```

Spelled-out numbers stop pre-readers; multiplication stops most young children. Older children will pass it — that's why purchases also need store-level parental controls.

### 6.3 Luau: age-aware defaults on Roblox

Not run — check before use. Roblox exposes some policy information through `PolicyService:GetPolicyInfoForPlayerAsync` (for example `ArePaidRandomItemsRestricted`, `IsSubjectToChinaPolicies`, `AllowedExternalLinkReferences`). Use these platform signals instead of asking players their age.

```lua
--!strict
local Players = game:GetService("Players")
local PolicyService = game:GetService("PolicyService")

type Defaults = { paidRandomItems: boolean, showExternalLinks: { string }, publicBoards: boolean }

local cache: { [Player]: Defaults } = {}

local function computeDefaults(player: Player): Defaults
	local ok, info = pcall(function()
		return PolicyService:GetPolicyInfoForPlayerAsync(player)
	end)
	if not ok or not info then
		-- Fail safe: most restrictive defaults.
		return { paidRandomItems = false, showExternalLinks = {}, publicBoards = false }
	end
	return {
		paidRandomItems = not info.ArePaidRandomItemsRestricted,
		showExternalLinks = info.AllowedExternalLinkReferences,
		publicBoards = true, -- genre norm on Roblox; friends tab still the default in menus
	}
end

Players.PlayerAdded:Connect(function(player)
	cache[player] = computeDefaults(player)
end)

Players.PlayerRemoving:Connect(function(player)
	cache[player] = nil
end)

return {
	Get = function(player: Player): Defaults
		return cache[player] or { paidRandomItems = false, showExternalLinks = {}, publicBoards = false }
	end,
}
```

Check the current `PolicyService` fields in the Roblox docs before use; the list has changed over time.

## Decision guide

| If your audience is... | Then... |
|---|---|
| Mostly under 9 | No chat, no paid randomness, no ads in child flow, voice + icons, parent area for everything else |
| Mostly 9–12 (typical Roblox simulator) | Filtered/preset communication, no paid random items, clear prices, forgiving streaks, friend boards |
| Mostly teens | Private by default, quiet hours, hide-counts option, easy block/report, no profiling ads, identity features |
| Mixed / unknown | Treat unknown as a child; ask platforms for age signals; age-band defaults with adult opt-outs after verification |
| Adults only but likely to attract teens (e.g., a Discord bot for gaming) | Assume teens: no NSFW by default, no gambling mechanics, DM opt-in |
| Educational for schools | Add teacher/parent dashboards, no public comparison, no streak pressure, data minimisation |

## What great looks like

- [ ] The design brief names the primary age band and lists the defaults from section 2 that apply.
- [ ] Every screen used by under-9s works without reading.
- [ ] Touch targets meet the band minimums; timing windows are widened for younger bands.
- [ ] No paid random items for minors; no timers or scarcity on offers shown to minors.
- [ ] Prices in parent-facing views are in real money; spending history is visible.
- [ ] Chat is not required to play; non-chat communication exists.
- [ ] Push notifications are off by default for under-13 and off at night for teens.
- [ ] Unknown-age users get child defaults.
- [ ] Parents have a clear dashboard or at least a page explaining what the product collects and sells.
- [ ] Legal review done against the tracker for each target market.

## Worked example: a Roblox pet-collecting game for ages 8–13

**Audience:** most players 9–12, some 13–15 (Roblox age groups 9–12 and 13–15).

| Area | Decision | Reason |
|---|---|---|
| Onboarding | Glowing path to the first egg; voice-like sound cues; 3-word labels | Many 9-year-olds skim text |
| Eggs | Free eggs hatch with random pets (in-play randomness). **Paid eggs show exact pet and odds are not needed because there is no randomness:** paid items are specific pets or cosmetic bundles | Roblox's paid random item rules and regional restrictions; child money understanding |
| Pricing | Price shown in Robux with a "≈ real money" note in the parent info page on the game's description | Parents decide |
| Trading | Trade window shows each pet's rarity and a value indicator; 10-second confirm countdown; "Are you being pressured? Report" link | Peer pressure and scams in 8–14 |
| Social | Quick-chat emotes and pings; works for under-13 players without chat | Many players can't chat after age checks |
| Leaderboards | In-world server board; menu default = friends | Comparison stress |
| Daily rewards | 7-day calendar that never resets progress to day 1; missed days can be caught up | Forgiving streaks for minors |
| Sessions | "Your pets are napping" soft stop after 45 minutes with a summary of the day | Natural stopping point |
| Failure | No loss of pets in any mode | Loss aversion is stronger for children |

Measure: D7 retention, report rates on trades, refund/complaint rates, and parent reviews mentioning money.

## Worked example 2: a reading app for ages 5–7 (iOS/Android)

**Audience:** pre-readers and early readers; parents pay.

1. **Two modes:** child mode (full-screen, no text menus) and parent mode behind the parental gate.
2. **Every instruction is spoken;** a speaker button repeats it. Text appears with word-by-word highlighting.
3. **Targets ≥ 96 dp;** only taps; no drag in the first week.
4. **Rewards:** a sticker after each story, a sticker book (collection). No points for every tap (overjustification).
5. **Session:** each story is 3–5 minutes; after 3 stories the app shows a "Great reading! Time for a break?" screen with a parent-settable limit.
6. **No ads, no external links** in child mode; subscription is sold only in parent mode with a plain-language explanation of renewal (US auto-renewal laws, UK DMCC subscription rules, EU consumer rules — see the tracker).
7. **Data:** no analytics SDKs with advertising identifiers; first-party, aggregated event counts only; COPPA verifiable parental consent before any personal data; UK/EU high-privacy defaults.
8. **Parent dashboard:** weekly summary of stories read, words practised, time spent; no push notifications to the child's device.

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Writing tutorial text for a game aimed at 7-year-olds | They can't read it fast enough | Show with animation, voice, arrows |
| Adult-sized touch targets in a preschool app | Misses and frustration | ≥ 2 cm targets, single taps |
| Daily streak with "Don't lose your streak!" push to kids | Guilt and compulsion; against minors' guidance | Forgiving weekly goals, no push |
| Paid random eggs in a kids' Roblox game | Restricted by Roblox and some countries; harmful | Paid specific items; free randomness in play |
| Asking for date of birth and trusting it | Kids lie; also collects data | Use platform age signals; child defaults if unknown |
| Public global ranks in an education app | Comparison stress | Self-progress, class goals |
| "Limited time! 2 hours left!" offers | Time pressure exploits weaker impulse control | Remove timers for minors |
| Making chat required for a co-op puzzle | Many players can't chat | Pings, emotes, shared markers |

## FAQ

**Can I just ask for the user's age?** You can, but self-declaration is weak and collects data. Prefer platform signals (Roblox PolicyService, app-store age ranges where available) and use child defaults when unknown.

**Is any streak okay for children?** Gentle, forgiving ones without loss framing and without push notifications. See [[Habit and Streak Design]].

**Are leaderboards bad for kids?** Not always — kids enjoy them in games. Default to friends/server scope, avoid rank-only rewards, and avoid public exact ranks in non-game apps.

**What about teens and monetisation?** Clear prices, no timers or scarcity tricks, no paid randomness by default, purchase history visible. The EU DSA guidelines and UK codes treat engagement and monetisation features for minors as risks to mitigate.

**Do I need COPPA compliance for a Roblox game?** Roblox is the platform operator and handles account data, but your own off-platform services (Discord, websites, mailing lists) that collect children's data are your responsibility. See [[Monetisation Policy, Safety and Age Rules]] and the tracker.

**How long should sessions be for kids?** Design natural stopping points every 5–15 minutes for under-9s and every 20–45 minutes for older children, and let parents set limits.

**Are "learning" rewards like points harmful?** Rewarding every action can reduce interest in activities children already enjoy. Reward progress and completion, and let mastery be its own reward.

## Pitfalls

- **Designing for the parent only:** the child will abandon a dull app. Test with children (with parental consent and a parent present).
- **Designing for the child only:** parents uninstall apps that feel manipulative and leave 1-star reviews.
- **Assuming "13+" means adult:** most rules and much of the psychology treat 13–17 as minors.
- **Copying adult free-to-play patterns** (timers, energy, bundles with fake "value" tags) into children's products.
- **Testing only with older siblings or adults:** a 5-year-old's motor skills and reading are very different.
- **Collecting analytics with third-party SDKs** that use ad identifiers in apps for children; Apple and Google restrict this.

## Unverified / changes fast

- Age-band defaults (target sizes, quiet hours, words per label) are design starting values from children's-design practice (gk), not legal requirements.
- Roblox age groups and chat age-check rollout confirmed from Roblox newsroom coverage (2025-11, 2026-01); exact chat rules by region may vary — check Roblox docs.
- `PolicyService` field names should be checked against the current Roblox API reference.
- Apple Kids Category and Google Families policy details are from general knowledge; check current store policies.
- Research citations (APA 2004 task force, Steinberg, Sherman 2016, Lepper 1973) are from knowledge.
- Legal summary is compressed; the law tracker holds current dates and status.

## Real-world references

- [[Platform Policies and Guidelines Directory]] — Apple, Google, Roblox, Discord, ICO, Ofcom links.
- [[Reading List - Books for App and Game Developers]] — design books with child-user chapters.
- [[Architecture Case Studies - Games and Roblox]] — how Roblox games structure safety features.
- ICO Age Appropriate Design Code: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/

## Sources

- https://about.roblox.com/newsroom/2026/01/roblox-age-checks-required-to-chat and https://about.roblox.com/newsroom/2025/11/roblox-requires-age-checks-limits-minor-and-adult-chat — age groups, chat limits, under-9 defaults (checked 2026-12-01 via search results).
- https://devforum.roblox.com/t/age-check-requirement-to-chat-now-live-globally/4226101 — global rollout (checked 2026-12-01 via search results).
- American Psychological Association, *Report of the APA Task Force on Advertising and Children* (2004) — persuasive intent understanding (from knowledge).
- Steinberg, L. dual-systems model; Gardner, M. and Steinberg, L. (2005) peer influence on risk taking — from knowledge.
- Sherman, L. E. et al. "The power of the like in adolescence", *Psychological Science* (2016) — from knowledge.
- Lepper, M., Greene, D. and Nisbett, R. (1973) overjustification — from knowledge.
- Piaget, J.; Erikson, E. — developmental stages (from knowledge).
- ICO Age Appropriate Design Code (15 standards) — from knowledge; link above.

## Related

- [[Dark Patterns and the Law - Regulation Tracker]] · [[Dark Patterns and Ethical Monetization]] · [[Monetisation Policy, Safety and Age Rules]]
- [[Roblox Audience and Virality]] · [[Habit and Streak Design]] · [[Community and Moderation Psychology]] · [[Accessibility as Motivation and Retention]]
- [[Difficulty, Flow and Frustration Design]] · [[Competition, Leaderboards and Social Comparison]] · [[Churn, Lapsed Users and Win-back Psychology]]
- [[Onboarding Patterns That Work]] · [[Mobile Accessibility and Localisation for Expo and Flutter]]
- [[Player & User Psychology MOC]]
