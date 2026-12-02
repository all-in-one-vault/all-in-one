---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [psychology, localisation, culture, pricing, roblox, international]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "How motivation, reward framing, colours, symbols and price psychology differ across cultures, and what that means for a Roblox game growing in India, Japan, Indonesia and Brazil or a desktop app sold worldwide: Hofstede and self-construal with their limits, Iyengar and Lepper on choice, individual vs group reward framing, a colour, number and gesture table, regional pricing (Roblox Managed Pricing, Steam, Microsoft Store), payment habits, and a culturalisation checklist with Luau code."
use-when: ["launching a Roblox game for players outside its first market", "deciding whether to frame rewards around the individual or the group", "picking colours, numbers, icons and gestures that read well worldwide", "setting regional prices for Robux items, Steam or a desktop app", "planning seasonal events for India, Japan, Indonesia or Brazil", "briefing translators beyond plain translation"]
stack: [roblox, luau, localisation, pricing, desktop, web]
level: intermediate
---

# Localisation and Cultural Differences in Motivation

> [!summary] TL;DR
> - Roblox's fastest growth is outside the West: **India (+37%) and Japan (+33%) DAU year on year in Q3 2026**; Indonesia and Brazil are long-standing large audiences. Localising is no longer optional for a Roblox game that wants to scale.
> - Motivation basics (competence, autonomy, relatedness) are universal; **how you frame rewards** isn't. Individualist audiences respond to personal bests and "you earned"; more collectivist audiences often respond more to **team goals, gifting, server-wide unlocks and avoiding public loss of face**. Offer both and let data decide.
> - Culture models (Hofstede, independent vs interdependent self) describe **country averages**, not players. Roblox youth culture is heavily globalised; treat models as hypotheses to test.
> - Check **colours, numbers and gestures**: red means "price up" in East Asian stock apps but "danger/loss" in the West; 4 sounds like "death" in Japanese, Chinese and Korean; the OK-hand gesture is rude in Brazil; a tick can mean "wrong" in Japan, where a circle means correct.
> - Price for purchasing power: **Roblox Managed Pricing** (regional pricing) is on by default for passes, developer products and avatar items; Roblox's own example: a 1,000 Robux item costs **700 Robux in Brazil and 500 in India**. Use Steam and Microsoft Store regional price tiers for apps; charm pricing (`.99`) is a Western habit, Japan expects tax-included round prices.
> - Roblox auto-translation covers Indonesian, Japanese, Portuguese and others but **not Hindi** (checked 2026-11-28). Keep UI text short, icon-led and English-friendly for India.

## Use this note when

- Your game or app has, or should have, players outside the country or language you built it for.
- You are planning events, rewards, prices or visuals for a specific region.
- **Read instead:** the technical how-to of translating a desktop app (resx, MRT Core, plurals, RTL, pseudo-loc) → [[Localisation for Desktop Apps]]; tax on international sales → [[VAT and Sales Tax for Software Sellers]]; loot-box and minors law by country → [[Dark Patterns and the Law - Regulation Tracker]]; Roblox audience numbers → [[Roblox Audience and Virality]]; pricing models → [[Pricing Models for Desktop Utilities]].

## Models of cultural difference (and their limits)

### Hofstede's dimensions

Geert Hofstede's model (IBM survey data from 1967–1973, extended later) scores countries on six dimensions:

| Dimension | High end means | Design relevance |
|---|---|---|
| **Individualism vs collectivism** | "I" identity vs "we" identity | Personal vs group rewards, solo vs team leaderboards |
| **Power distance** | Acceptance of hierarchy | Ranks, titles, VIP tiers, deference to authority in tutorials |
| **Uncertainty avoidance** | Discomfort with ambiguity | Clear rules, detailed info, odds disclosure, guarantees |
| **Masculinity vs femininity** (Hofstede's labels) | Competition and achievement vs cooperation and care | PvP ranking vs co-op and social play |
| **Long-term orientation** | Persistence, saving, future rewards | Long progression, investment, savings mechanics |
| **Indulgence vs restraint** | Free gratification vs controlled | Celebration intensity, spending comfort |

Approximate positions often quoted (from knowledge, **unverified** exact scores): the UK and US are highly individualist; India, Indonesia and Brazil are more collectivist; Japan is in the middle on individualism, very high on uncertainty avoidance and long-term orientation, and high on the competition dimension.

**Limits** (McSweeney 2002 and others): old data, one company's employees, nations treated as uniform, and the **ecological fallacy**: a country average says little about any one person. Urban young gamers in Jakarta or São Paulo share a lot with those in Manchester.

### Independent vs interdependent self (Markus and Kitayama, 1991)

- **Independent self** (common in Western Europe and North America): the self is defined by personal traits and achievements; motivation comes from standing out.
- **Interdependent self** (common in East and South Asia, and many Latin American contexts): the self is defined by relationships and roles; motivation comes from fitting in, contributing and meeting others' expectations.

### Choice and motivation (Iyengar and Lepper, 1999)

In "Rethinking the Value of Choice", Anglo-American children were most motivated on a task when **they chose it themselves**. Asian-American children were most motivated when the choice was made **by their mothers** (a trusted in-group member), and less when made by a stranger. Autonomy still mattered, but "autonomy" can include trusting your group's choice.

**Design implication:** a "recommended by your friends" or "your team picked this" option can motivate some players as much as a free choice.

### High- and low-context communication (Edward T. Hall, 1976)

- **Low-context** (Germany, US, UK, Scandinavia): meaning in the words. Prefers explicit instructions.
- **High-context** (Japan, India, Indonesia, Brazil, Arab countries): meaning in context, relationships, tone. Blunt error messages and commands can read as rude.

**Implication:** in Japanese text especially, polite phrasing and softer errors ("Sorry, this couldn't be saved" rather than "Error: save failed") are expected. Translators should adapt tone, not just words.

## Reward framing: individual vs group

Offer both kinds; weight by data per region.

| Individual framing | Group framing |
|---|---|
| "New personal best!" | "Your server unlocked the Golden Gate!" |
| Global leaderboard rank | Team, clan or server leaderboard |
| Unique cosmetic only you own | Matching squad cosmetics, friend sets |
| Solo daily quests | Shared quests where everyone's progress counts |
| Bragging badges | Gifting, "thank your teammate" |
| Loss shown publicly (rank drop) | Losses softened or private; team carries the loss |

- In more collectivist contexts, **public shame** (being last on a visible board, naming the player who failed the team) is a stronger churn cause. Show players their **band** ("Top 30%") and their **group contribution** rather than a bare last-place rank.
- **Gifting** works everywhere but is especially strong where reciprocity norms are strong (Japan's gift-giving culture, Indian festival gifting). Make gifting easy and visible to the recipient.
- **Group goals** feed relatedness ([[Player Motivation Models]]) and give Roblox virality hooks (bring friends to finish the server goal; see [[Roblox Audience and Virality]]).

## Colours, numbers, symbols and gestures

Meanings vary within countries and change over time. Use this as a red-flag list, not a rulebook (mix of sources and knowledge; items marked † are **unverified** or contested).

### Colours

| Colour | Common Western reading | Notable differences |
|---|---|---|
| **Red** | Danger, error, sale, loss in finance | China: luck, celebration, prosperity. **China, Japan, Korea, Taiwan stock apps: red = price up, green = price down.** India: weddings, auspicious |
| **Green** | Go, success, money | Sacred colour in Islam (Indonesia, Middle East). Finance in East Asia: green = down |
| **White** | Purity, clean, weddings | Traditional mourning in parts of East and South Asia (China, India, Japan) |
| **Black** | Elegance, mourning | Widely understood as mourning; also premium/luxury |
| **Yellow / gold** | Warning, value | China: imperial; India: saffron is sacred and auspicious; gold = rarity almost everywhere |
| **Purple** | Royalty, rarity (game "epic") | Mourning associations in parts of Brazil and Thailand† |

**Design rules:** keep **red for errors** and add an icon (it reads as error in most software regardless of culture), but don't use red/green alone for "up/down" in charts; add arrows. Rarity colours should come with labels ([[Accessibility as Motivation and Retention]]).

### Numbers

- **4**: sounds like "death" in Japanese (shi), Mandarin and Korean. Avoid "4 lives", item set of 4, level 4 boss as a lucky reward. Hotels skip floor 4.
- **9**: "ku" in Japanese can sound like "suffering"†.
- **8**: very lucky in Chinese cultures.
- **13**: unlucky in much of the West; **17** in Italy.
- **7**: lucky in the West and parts of Asia.

### Symbols and marks

- **Japan**: a circle (maru `○`) = correct/yes, a cross (batsu `×`) = wrong/no. A tick can read as "wrong" on some school papers†. On PlayStation in Japan, circle traditionally meant confirm.
- **Pig, alcohol, gambling imagery**: sensitive for many Muslim players (Indonesia is the largest Muslim-majority country). A pig pet is fine for most; don't make gambling or alcohol imagery central to reward screens there.
- **Religious symbols** (crosses, Om, crescents, Buddha images) used as decoration or loot can offend; avoid them as random drops or on items you can destroy.
- **Maps and borders**: disputed borders (India–Pakistan–China, for example) can get a game reported or banned. Avoid real-world political maps.
- **Swastika-like shapes**: sacred in Hindu, Buddhist and Jain traditions but a hate symbol in the West; avoid entirely in a global game.

### Gestures

- **OK hand** (thumb and finger circle): offensive in Brazil and parts of Europe and the Middle East.
- **Thumbs up**: positive in most places; rude in parts of West Africa and the Middle East†.
- **Beckoning finger**: rude in the Philippines and parts of Asia.
- Emotes in Roblox spread worldwide fast; test gesture emotes with players from target regions.

## Region notes for Roblox growth markets

All from general knowledge and Roblox docs; validate with your own analytics by country.

### India

- Fast growth (+37% DAU YoY, Q3 2026). **Mobile-first**, many mid- and low-end Android phones, data costs matter: keep place size and texture memory low ([[Performance, Streaming and Mobile]]).
- English is widely read by urban players, but **Hindi is not in Roblox auto-translation**; short English, icon-led UI and Hinglish-friendly tone work better than long text.
- **Price-sensitive**: Roblox Managed Pricing cuts item prices automatically (Roblox's example: 1,000 → 500 Robux). Keep it on.
- Events: Diwali (lights, sweets, gifting), Holi (colours), cricket seasons (IPL spring), Independence Day (15 August, avoid politics). Festival gifting maps well to gifting mechanics.
- Social play and family/friend groups matter; group goals and gifting suit it.

### Japan

- Fast growth (+33% DAU YoY, Q3 2026). Players expect **polish, bug-free UI and clear rules** (high uncertainty avoidance). Show exact odds, exact rewards and clear schedules.
- Strong **collection and cute (kawaii)** culture; gacha is familiar, but "kompu gacha" (complete-a-set gacha) has been banned since 2012. Keep random items within Roblox's paid-random-item and odds rules ([[Dark Patterns and Ethical Monetization]]).
- Japanese is in Roblox auto-translation, but **review key strings by a human**: machine translations often miss politeness level and game terms.
- Events: New Year (Shōgatsu, lucky bags "fukubukuro"), Golden Week (late April–early May), summer festivals, Halloween is popular; Christmas is a couples' holiday.
- Use circle/cross for yes/no; avoid 4 in reward counts.

### Indonesia

- Large, young, mobile-first audience; Indonesian is in auto-translation.
- **Ramadan** shifts play patterns: late-night and pre-dawn (sahur) sessions rise, daytime may fall. Ramadan and Eid al-Fitr (Lebaran) events with lanterns, family gatherings, gifting fit well; avoid food-and-drink-heavy events in daytime-themed content during the fast, and avoid alcohol and gambling imagery.
- Strong group and community play, local creators on TikTok and YouTube.
- Payment: e-wallets (GoPay, OVO, DANA) and gift cards; Roblox and app stores handle this, but desktop sellers need a payment provider that supports them ([[Payment Providers Compared - Fees Table]]).

### Brazil

- Long-standing big audience; **Brazilian Portuguese** (not European Portuguese) in all text; Portuguese is in auto-translation.
- Very social: humour, memes, voice of local YouTubers; strong Discord and TikTok communities.
- Price-sensitive (Roblox example: 1,000 → 700 Robux); **instalments** (parcelamento) and **Pix** instant payments are common for direct sales.
- **ECA Digital** (Law 15.211/2025, in force 2026-03-17) bans loot boxes in games aimed at or likely accessed by minors ([[Dark Patterns and the Law - Regulation Tracker]]). Use `PolicyService` and avoid paid random items for Brazilian players under 18.
  - *Update 2026-11-28:* law-firm summaries of the implementing decree (published 2026-03-18) say providers must **verify age or offer a version without loot boxes** to children and teens, tied to the age rating; sanctions reportedly start November 2026 and formal compliance checks January 2027.
- *Q3 2026 regional picture (secondary coverage of Roblox's results, checked 2026-11-28):* fastest DAU growth was India (+37%), Japan (+33%) and Saudi Arabia (+30%), while US and Canada DAU fell about 10% to about 24M. Saudi Arabia and the wider Gulf are worth a look for Arabic UI (right-to-left layout) and Ramadan-timed events, using the same rules as the Indonesia notes above.
- Events: Carnival (February/March), Festa Junina (June), football tournaments.
- OK-hand emote: avoid.

## Pricing psychology by region

### Purchasing power

The same price feels very different across regions. Two tools:
- **Purchasing power parity (PPP)** adjustments: Roblox, Steam and the app stores apply their own regional tiers.
- **Local price points**: round to what looks natural locally.

### Platform tools

| Platform | What it does | Notes |
|---|---|---|
| **Roblox Managed Pricing** (regional pricing) | Launched for passes April 2025, avatar items June 2025, developer products later in 2025. You set a global Robux price; Roblox adjusts per region using purchasing power, exchange rates and local spending | On by default; opting out makes items less competitive. Use `MarketplaceService` / `GetUsersPriceLevelsAsync` to stop gifting/trade arbitrage between price levels |
| **Steam** | Suggested regional prices per currency from a base USD price | Review the suggested table; some regions have very low tiers |
| **Microsoft Store** | Price tiers with per-market overrides | Store converts and includes local taxes |
| **Merchants of record** (Paddle, Lemon Squeezy, Polar) | Localised currency display; some support PPP-style discounts | You still decide the price levels ([[Where to Sell Desktop Software]]) |

### Price presentation norms

- **Charm pricing** (£4.99, $9.99) is strongest in the UK and US. **India** also commonly uses 9-endings (₹499, ₹999).
- **Japan**: total, tax-included price display has been mandatory since April 2021 (from knowledge); round numbers (¥500, ¥1,000, ¥3,000) feel normal.
- **UK and EU**: consumer prices must include VAT ([[VAT and Sales Tax for Software Sellers]]).
- **Brazil**: instalment options ("12x de R$9,90") reduce the felt price for larger purchases.
- **Anchoring and decoys** ([[Behavioural Science Cheat Sheet for Product Design]]) work broadly, but uncertainty-avoidant audiences (Japan, Germany) want clear comparison tables and no hidden conditions.
- **Gifting packs** sell well where gifting is a norm (Japan, India festival seasons).

### Ethics

Lower regional prices are fairer, not a trick. But don't use regional pricing to hide that a "sale" is permanent, and don't exploit lower-income regions with more aggressive random-item monetisation. Minors' rules differ by country: use `PolicyService` on Roblox.

## Culturalisation, not just translation

1. **Externalise every string**, including images with text. Use `LocalizationTable` on Roblox and resx/MRT on desktop ([[Localisation for Desktop Apps]]).
2. **Write for translation**: short sentences, no idioms ("hit it out of the park"), no puns in key UI, no string concatenation.
3. **Leave room**: German and Portuguese run ~30% longer; Japanese and Chinese need CJK fonts and line-breaking rules.
4. **Brief translators** with context: who speaks, screen, character limit, tone, what the item does.
5. **Review machine translation** for key flows (FTUE, shop, errors) with native speakers; your Discord community can help in exchange for credit ([[Community and Moderation Psychology]]).
6. **Culturalise content**: event themes, foods, gestures, numbers, colours.
7. **Test with locals**: a 15-minute play session with two players per target region catches most issues.
8. **Measure by locale**: D1, D7 and payer conversion per country and language ([[Engagement Metrics and Benchmarks]]).

## Code: Roblox localisation and policy checks (Luau)

Not run in Studio; check current API signatures before use.

```lua
--!strict
local LocalizationService = game:GetService("LocalizationService")
local PolicyService = game:GetService("PolicyService")
local Players = game:GetService("Players")

-- Client: translate a keyed string with arguments, falling back to English.
local function getText(key: string, args: { [string]: any }?): string
	local player = Players.LocalPlayer
	local ok, translator = pcall(function()
		return LocalizationService:GetTranslatorForPlayerAsync(player)
	end)
	if ok and translator then
		local ok2, text = pcall(function()
			return (translator :: Translator):FormatByKey(key, args)
		end)
		if ok2 then
			return text :: string
		end
	end
	return key -- fallback: show the key; better to ship an English source table
end

-- Server: decide whether paid random items may be shown to this player.
local function canShowPaidRandomItems(player: Player): boolean
	local ok, info = pcall(function()
		return PolicyService:GetPolicyInfoForPlayerAsync(player)
	end)
	if not ok then
		return false -- fail safe: hide paid randomness if the policy lookup fails
	end
	return (info :: any).ArePaidRandomItemsRestricted == false
end

-- Example: pick an event theme by locale (for content, not for prices).
local function eventThemeFor(player: Player): string
	local locale = player.LocaleId -- e.g. "pt-br", "ja-jp", "id-id"
	if locale:sub(1, 2) == "ja" then
		return "NewYearFukubukuro"
	elseif locale:sub(1, 2) == "pt" then
		return "Carnival"
	elseif locale:sub(1, 2) == "id" then
		return "Lebaran"
	end
	return "Default"
end
```

Notes:
- `LocaleId` reflects the player's language setting, not where they live. Don't use it for prices (Roblox Managed Pricing handles that) or legal decisions (use `PolicyService`).
- Keep themes optional cosmetic layers so a player with a "wrong" locale still has a good time.

## Apply it

### Roblox game

- Turn on auto-translation; human-review FTUE, shop and errors in Japanese, Portuguese and Indonesian; keep English short and icon-led for India.
- Keep Managed Pricing on; check `GetUsersPriceLevelsAsync` if you allow gifting or trading of priced items.
- Run one regional event per quarter in your top non-English region; measure D7 by country before and after.
- Offer both personal and server/team goals; show rank bands, not last-place shaming.
- Respect `PolicyService` for paid random items by region and age.

### Desktop utility

- Translate the installer, first-run screen and shop page first; the rest can follow ([[Localisation for Desktop Apps]]).
- Set regional prices in your store or MoR; Japanese buyers expect tax-included round prices; UK/EU prices VAT-inclusive; US prices before sales tax.
- Support docs and error messages in the top 2–3 languages from your download stats.
- For colour-heavy tools (annotation, wallpaper, display apps), colour language in the UI ("vivid", "warm") needs translator context; check that red/green status indicators also have icons.

### Web app

- Use `Intl.NumberFormat`, `Intl.DateTimeFormat` and ICU plurals; detect language from `Accept-Language` but let users choose.
- Show prices in local currency at checkout; avoid surprise currency conversion.
- Respect regional cookie and consent law ([[Web Analytics, Privacy and Cookie Consent]]).

### Discord bot

- **Localise commands themselves:** slash-command names and descriptions support per-locale translations (`setNameLocalizations` / `setDescriptionLocalizations` in discord.js), so a Brazilian member sees `/diario` with a Portuguese description.
- **Two locales per interaction:** `interaction.locale` (the member's client language) for ephemeral replies, `interaction.guildLocale` (the server's community language) for public messages. Don't reply publicly in one member's language in a mixed server.
- **Times:** use Discord timestamps (`<t:UNIX:F>`) so event times render in each member's time zone.
- **Server-level choice:** let owners set the bot's public language and event calendar region in `/setup`.

```ts
// discord.js v14. Not run — check before use.
import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags } from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("daily")
  .setNameLocalizations({ "pt-BR": "diario", "es-ES": "diario", ja: "デイリー", id: "harian" })
  .setDescription("Claim your daily reward")
  .setDescriptionLocalizations({
    "pt-BR": "Resgate sua recompensa diária",
    "es-ES": "Reclama tu recompensa diaria",
    ja: "デイリー報酬を受け取る",
    id: "Klaim hadiah harianmu",
  });

const STRINGS: Record<string, Record<string, string>> = {
  claimed: { "en-US": "You got {n} coins!", "pt-BR": "Você ganhou {n} moedas!", ja: "{n}コインを獲得しました！", id: "Kamu mendapat {n} koin!" },
};

function t(key: string, locale: string, vars: Record<string, string | number>): string {
  const table = STRINGS[key];
  const template = table[locale] ?? table[locale.split("-")[0]] ?? table["en-US"];
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

export async function execute(i: ChatInputCommandInteraction) {
  const coins = 100;
  await i.reply({ content: t("claimed", i.locale, { n: coins }), flags: MessageFlags.Ephemeral });
}
```

For real plurals and number formats use ICU MessageFormat (for example the `@formatjs/intl` package) instead of string replacement; the snippet keeps one form per language for brevity. Check machine-translated strings with native speakers in your support server.

## Age of digital consent and children's rules by region

Where children play, the age at which they can consent to data processing (and therefore which features need a parent) differs by country. From knowledge; verify before relying on it.

| Region | Data-consent age / rule | Practical effect |
|---|---|---|
| UK | 13 (UK GDPR Art. 8); ICO Children's Code applies to under-18s | High-privacy defaults for under-18s; parental consent for under-13s' data |
| EU | 13–16 by member state (e.g. Germany, Ireland, Netherlands 16; France 15; Italy, Spain 14; Belgium, Denmark, Sweden 13) | Pick the strictest relevant age or use the platform's age signals; DSA Art. 28 for platforms |
| US | 13 (COPPA); some states add teen protections up to 16–18 | Verifiable parental consent for under-13s' data |
| Brazil | Under-18 protections under ECA Digital (in force 2026-03-17) | Age verification or loot-box-free version for minors |
| Japan, India, Indonesia | National data laws with their own rules on minors (India's DPDP Act treats under-18s as children and requires verifiable parental consent, from knowledge) | Use platform age systems; minimise data |

On Roblox, `PolicyService` and Roblox's age systems handle most of this; for Discord bots, Discord's age groups; for your own app, the store age signals where available ([[Dark Patterns and the Law - Regulation Tracker]]).

## Event timing across time zones

A live event at one fixed time excludes whole regions. Two slots usually cover the main Roblox markets:

| Slot (UTC) | US (ET / PT) | Brazil (BRT) | UK / EU (GMT / CET) | India (IST) | Indonesia (WIB) | Japan (JST) |
|---|---|---|---|---|---|---|
| Sat 12:00 | 07:00 / 04:00 | 09:00 | 12:00 / 13:00 | 17:30 | 19:00 | 21:00 |
| Sat 22:00 | 17:00 / 14:00 | 19:00 | 22:00 / 23:00 | 03:30 (Sun) | 05:00 (Sun) | 07:00 (Sun) |

(Standard time shown; add one hour for daylight saving in the US and UK/EU where it applies.) Pattern: a 12:00 UTC slot serves Asia and Europe; a 22:00 UTC slot serves the Americas and Europe's late evening. Keep rewards earnable for 24–48 hours after each slot.

## What great looks like (localisation acceptance checklist)

| # | Check | Pass condition |
|---|---|---|
| 1 | Market choice | Top 3 non-English locales chosen from analytics, not assumptions |
| 2 | Strings | 100% externalised; no concatenation; plurals via ICU or platform tools |
| 3 | Key flows reviewed | FTUE, shop, errors and notifications reviewed by native speakers in each top locale |
| 4 | Layout | UI tested with +30% text length (German/Portuguese) and CJK fonts; RTL if Arabic is a target |
| 5 | Culture pass | Colours, numbers, symbols, gestures and events reviewed for each target region |
| 6 | Prices | Regional pricing on; local display norms (VAT-inclusive UK/EU, tax-included Japan) |
| 7 | Rules | Region and age rules come from `PolicyService` / platform age signals, never from locale |
| 8 | Measurement | D1, D7, funnel and payer rate by country before and after each change |

## Second worked example: a Discord community bot goes multilingual

**Situation:** a levelling and events bot is popular in English servers; analytics show 22% of servers have `guildLocale` pt-BR and 9% id.

1. **Commands:** localise names and descriptions for pt-BR and id; keep English fallback.
2. **Replies:** ephemeral replies follow `interaction.locale`; public announcements follow the server's chosen language from `/setup language`.
3. **Events:** owners pick an event calendar region; Brazilian servers get Festa Junina and Carnival templates, Indonesian servers get Ramadan evening events and Lebaran, with times shown via Discord timestamps.
4. **Framing:** add a server-wide goal ("Server XP goal 72% complete") next to personal levels; leaderboards show bands ("Top 10%") by default with an option for full ranks.
5. **Community translation:** a `/translate-suggest` command lets bilingual members propose fixes; credited in the changelog.
6. **Measures:** command usage per active server by locale, server D30 retention by locale (target: pt-BR and id within 5 points of English servers), and translation-fix suggestions per month.

## Common AI mistakes with localisation

- **Using locale or language to decide prices or legal rules.** Use platform pricing and policy APIs.
- **Concatenating strings** and hard-coding English plurals.
- **Machine-translating everything without review**, especially tone in Japanese and slang in Brazilian Portuguese.
- **Assuming Hindi auto-translation exists on Roblox.** Check the current language list.
- **One event time for a global audience.** Run two slots or extend the reward window.
- **Treating Hofstede scores as player personas.** They are country averages from old surveys.

## Worked example

**Taking an example Roblox simulator into Brazil and Japan in one quarter.**

**Starting data (from the Roblox analytics country breakdown):** Brazil is the second-largest country by DAU (14%) but D7 is 30% below the UK/US average; Japan is small (3%) but growing fast with the best Robux per DAU.

**1. Diagnose before translating.** Funnel by country shows Brazilian players drop at "first egg" more than others. Auto-translated egg UI reads "Chocar ovo" correctly, but the price shows 1,000 Robux with Managed Pricing off. Japanese players drop at the tutorial hint text, where the machine translation used an odd register.

**2. Changes:**

| Market | Change | Psychology / reason |
|---|---|---|
| Brazil | Managed Pricing on for passes and products | Price sensitivity; Roblox lowers prices by region |
| Brazil | Human-reviewed Brazilian Portuguese for FTUE, shop and errors | Trust; auto-translation misses game slang |
| Brazil | Paid eggs hidden behind `PolicyService` checks for restricted players; direct-buy pets offered | ECA Digital and Roblox policy |
| Brazil | Festa Junina event in June (bonfire zone, quadrilha dance emote, group goal for the server) | Group framing, local holiday, social play |
| Japan | Human review of all Japanese strings, polite but friendly register | High expectation of polish |
| Japan | Exact odds and exact event end times in JST shown in the event panel | High uncertainty avoidance |
| Japan | New Year "lucky bag" event with **fixed, shown contents** (not random) | Fukubukuro tradition without random paid items |
| Both | Rewards shown both as personal ("You got 3 eggs") and server ("Server goal 80% done") | Individual and group framing ([[Player Motivation Models]]) |

**3. Events to track (all with `country` from Roblox's own analytics, not self-reported):**

| Event | Question |
|---|---|
| `ftue_step` by country | Did the translation fix the drop? |
| `price_shown` / `purchase_completed` by country | Did Managed Pricing raise conversion more than it cut price? |
| `event_group_goal_contrib` | Do Brazilian players contribute to server goals more than solo goals? |
| `odds_viewed` by country | Do Japanese players read odds more (trust signal)? |
| `language_switched` | Are players overriding the auto language? |

**4. Success criteria after 8 weeks:** Brazil D7 gap halved (−30% → −15%), Japan FTUE completion within 5 points of the global average, Robux per DAU in Brazil steady or higher despite lower prices. If Brazil D7 doesn't move, the issue is performance on cheaper phones, not language; check frame rate by device ([[Performance, Streaming and Mobile]]).

## Pitfalls

- **Treating a country as one person.** Fix: use culture models as hypotheses; segment by real behaviour.
- **Machine translation shipped unchecked** in the FTUE and shop. Fix: human review for key flows.
- **String concatenation** ("You have " .. n .. " coins") that breaks word order and plurals. Fix: keyed strings with arguments.
- **Red/green as the only signal** in charts and status. Fix: arrows, icons, labels.
- **Accidental symbols**: 4-item reward sets in Japan, OK-hand emotes in Brazil, religious icons as loot. Fix: regional review pass.
- **Opting out of Managed Pricing** to "protect revenue". Fix: keep it on; price competitively.
- **Using locale for law or pricing.** Fix: `PolicyService` for rules; store/Roblox tools for prices.
- **Events that clash with religious practice** (food feasts during Ramadan daytime). Fix: theme around evening, family and lights.
- **Ignoring tone in high-context languages.** Fix: brief translators on politeness level.

## Checklist

- [ ] Top 3 non-English regions identified from analytics
- [ ] All strings externalised; FTUE, shop and errors human-reviewed in those languages
- [ ] No string concatenation; plurals handled
- [ ] Rewards offered in both personal and group framing; no public last-place shaming
- [ ] Colour, number, symbol and gesture review done for target regions
- [ ] Red/green signals paired with icons or arrows
- [ ] Regional pricing on (Roblox Managed Pricing, Steam/Store tiers, MoR); price display follows local norms
- [ ] `PolicyService` checks for paid random items; Brazil minors handled
- [ ] One regional event planned and measured by country
- [ ] Locale used only for content, never for pricing or legal decisions

## FAQ

**Is Hofstede still useful?**
As a rough starting hypothesis only. Country scores are averages from decades-old surveys and say little about a 12-year-old Roblox player. Test with your own funnel data by country.

**Should I translate everything at once?**
No. Start with the FTUE, shop and error messages in your top non-English markets, human-reviewed. Let auto-translation cover the rest.

**Individual or group rewards?**
Show both. Personal progress plus a server or team goal works across cultures and lets players lean into whichever motivates them.

**Should I lower prices for poorer regions myself?**
On Roblox, keep Managed Pricing on. For desktop apps, use your store's or merchant of record's regional pricing, with VAT-inclusive prices in the UK and EU and tax-included round prices in Japan ([[Localising the Store Page and Pricing]]).

**Which holidays should a small game support first?**
One per quarter in your top non-English region: Diwali for India, New Year for Japan, Ramadan and Eid for Indonesia and the Gulf, Festa Junina or Carnival for Brazil.

**Are lucky bags in Japan a loot box?**
If the contents are random and paid, yes, and Roblox's odds rules apply. Fixed, shown contents avoid the issue and still feel festive.

**What colour rules matter most?**
Never rely on colour alone, check red/green meanings (in East Asian stock markets red means up), and avoid white-as-mourning imagery in celebratory UI for East Asian audiences. See the colour table above.

**How do I know localisation worked?**
Compare D1, D7 and funnel steps by country before and after, with enough players per country to see a real change ([[Engagement Metrics and Benchmarks]]).

**How should a Discord bot choose which language to reply in?**
Ephemeral replies in the member's `interaction.locale`; public messages in the server's chosen language (default `guildLocale`). Localise command names and descriptions too.

**When should a global live event run?**
Use two slots (for example 12:00 and 22:00 UTC on Saturday) or keep the reward claimable for 24–48 hours after a single slot.

## Unverified / changes fast

- EU member-state digital consent ages and India's DPDP rules for children are from knowledge; several states have changed or proposed changes.
- Japanese, Portuguese and Indonesian strings in the Discord snippet are illustrative and should be checked by native speakers.
- Hofstede scores per country (approximate, from knowledge).
- Colour and symbol meanings marked †, and how strongly they apply to young gamers today.
- Roblox auto-translation language list and whether Hindi gets added; real-time chat translation language count.
- Roblox Managed Pricing coverage and the exact Robux price levels by country.
- Japan's tax-included display rule start date (believed 2021-04-01).
- Regional Roblox audience sizes for Indonesia and Brazil (no 2026 figures found).
- Q3 2026 regional growth figures (India, Japan, Saudi Arabia, US/Canada) are from secondary coverage; the shareholder letter wasn't read directly.
- Brazil decree details come from law-firm summaries.

## Real-world references

- [[Localisation of Roblox Games]] and [[Localisation Planning as a Roadmap Item]]: the build and planning side.
- [[Localising the Store Page and Pricing]]: store pages and prices for desktop apps.
- [[Platform Policies and Guidelines Directory]]: Roblox, Steam and Microsoft Store pricing and policy links.
- Hofstede, G., Hofstede, G.J. and Minkov, M. (2010), *Cultures and Organizations: Software of the Mind*, 3rd ed., McGraw-Hill.
- Markus, H. and Kitayama, S. (1991), "Culture and the Self", *Psychological Review* 98(2): https://doi.org/10.1037/0033-295X.98.2.224 (DOI from knowledge)
- Iyengar, S. and Lepper, M. (1999), "Rethinking the Value of Choice: A Cultural Perspective on Intrinsic Motivation", *Journal of Personality and Social Psychology* 76(3).
- Roblox Creator Hub, localisation: https://create.roblox.com/docs/production/localization (URL from knowledge)

## Sources

- https://about.roblox.com/newsroom/2025/04/roblox-launches-regional-pricing-for-in-experience-items: regional pricing launch, 1,000 → 700 (Brazil) / 500 (India) example (seen in search 2026-11-28).
- https://create.roblox.com/docs/production/monetization/regional-pricing: Managed Pricing, GetUsersPriceLevelsAsync (seen in search 2026-11-28).
- https://devforum.roblox.com/t/regional-pricing-for-avatar-items/3676358 and https://devforum.roblox.com/t/introducing-regional-pricing-for-developer-products/3971235 (seen in search 2026-11-28).
- https://create.roblox.com/docs/production/localization/automatic-translations: supported languages, quotas, locking (seen in search 2026-11-28).
- https://blog.roblox.com/?p=209561: real-time chat translation model (seen in search 2026-11-28).
- https://gamesbeat.com/roblox-grows-revenues-in-q3-by-16-but-stock-falls-in-after-hours-trading/: Q3 2026 India +37%, Japan +33% DAU growth (via [[Roblox Audience and Virality]]).
- Hofstede, G. (2001). Culture's Consequences; https://www.hofstede-insights.com/country-comparison-tool (from knowledge).
- McSweeney, B. (2002). Hofstede's model of national cultural differences: a triumph of faith, a failure of analysis. Human Relations (from knowledge).
- Markus, H. R. and Kitayama, S. (1991). Culture and the Self. Psychological Review (from knowledge).
- Iyengar, S. S. and Lepper, M. R. (1999). Rethinking the Value of Choice. JPSP 76(3) (from knowledge).
- Hall, E. T. (1976). Beyond Culture (from knowledge).
- Brazil ECA Digital and Japan kompu gacha: via [[Dark Patterns and the Law - Regulation Tracker]].
- https://create.roblox.com/docs/reference/engine/classes/LocalizationService and https://create.roblox.com/docs/reference/engine/classes/PolicyService (from knowledge, not re-checked).
- https://discord.com/developers/docs/interactions/application-commands#localization (command localisation; from knowledge)

## Related

- [[Localisation for Desktop Apps]] · [[VAT and Sales Tax for Software Sellers]] · [[Pricing Models for Desktop Utilities]] · [[Where to Sell Desktop Software]]
- [[Roblox Audience and Virality]] · [[Dark Patterns and the Law - Regulation Tracker]] · [[Dark Patterns and Ethical Monetization]]
- [[Player Motivation Models]] · [[Behavioural Science Cheat Sheet for Product Design]] · [[Accessibility as Motivation and Retention]]
- [[Community and Moderation Psychology]] · [[Player & User Psychology MOC]]
- [[Localisation of Roblox Games]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]
