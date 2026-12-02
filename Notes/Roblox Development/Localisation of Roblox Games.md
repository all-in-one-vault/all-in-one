---
created: 2026-11-28
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, localisation, translation, i18n, ui]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "How to ship a Roblox game in many languages: the cloud localisation table, automatic text capture and automatic translation, adding translators, LocalizationService/Translator with keys and parameters in strict Luau, what text cannot be captured or translated, translating the game page, layout that survives long languages, and how to test locales in Studio."
use-when: ["making a Roblox game playable in other languages", "fixing UI text that stays in English for foreign players", "writing scripts that build text dynamically (rewards, timers, quest text)", "adding human translators to fix automatic translations", "translating the game name, description and thumbnails"]
stack: [roblox, luau]
level: intermediate
---

# Localisation of Roblox Games

> [!summary] TL;DR
> - Most Roblox players don't play in English. Turn on **automatic translation** and **automatic text capture** in Creator Hub → your experience → Localization, and set your **source language** (only one is supported).
> - Static UI text is captured and translated automatically if `AutoLocalize = true`. **Text built in scripts by concatenation is not translatable** — use **keys + parameters**: `translator:FormatByKey("Reward", { amount = 50 })`.
> - Get a translator with `LocalizationService:GetTranslatorForPlayerAsync(player)` (yields; wrap in `pcall`; fall back to source text).
> - **Server sends keys and arguments, the client translates.** Never send finished English sentences from the server.
> - Turn `AutoLocalize` **off** for names, codes, player text and anything that must not change. Leave room in layouts: German and Portuguese run ~30% longer; use `TextScaled` limits or `UITextSizeConstraint` with automatic sizing.

## Use this note when
- You're about to launch, or analytics show many non-English players bouncing early.
- Shop, quest or reward text stays in English for foreign players.
- You're adding human translators or translating the store page.
- Read instead: [[Localisation for Desktop Apps]] for desktop apps; [[UI Development]] for layout rules; [[Discovery and the Algorithm]] for why the game page matters.

## How Roblox localisation works

| Part | What it does |
|---|---|
| **Source language** | The language you write in. One per experience |
| **Supported languages** | Languages you enable in Localization settings |
| **Cloud localisation table** | Per-experience table in Creator Hub: entries of `Key`, `Context`, `Source`, `Example`, and one column per language |
| **Automatic text capture (ATC)** | While real players play, Roblox records UI strings they see and adds them to the cloud table |
| **Automatic translation** | Roblox machine-translates missing entries. Players with the account setting "Automatic Translations" see translations even if you didn't enable it (docs checked 2026-11-28) |
| **Translators** | Roblox users you add to review and edit translations; you can download monthly coverage/contribution analytics |
| **`LocalizationTable` instances** | Local tables inside the place (in `LocalizationService` or set as a GUI's `RootLocalizationTable`) |
| **`AutoLocalize`** | On `GuiBase2d` objects (ScreenGui, TextLabel, etc.): replace text automatically using the tables |
| **Experience details** | Name, description, and per-language thumbnails/icons are translated or set in Creator Hub |
| **Image translation** | Limited subset of languages (French, German, Indonesian, Italian, Korean, Portuguese, Spanish per the docs) |

The flow for most games:
1. Build UI with readable English, `AutoLocalize` on.
2. Enable ATC + automatic translation; play in a live server so strings get captured.
3. Replace every script-built string with a **keyed entry** you add to the cloud table (or upload a CSV).
4. Have a translator (or a fluent friend) check the top languages by player count.
5. Translate the game name, description and thumbnail text.

## LocalizationService and Translator

| API | Side | Notes |
|---|---|---|
| `LocalizationService:GetTranslatorForPlayerAsync(player)` | Client or server | Yields; includes the cloud table; use for that player's locale |
| `LocalizationService:GetTranslatorForLocaleAsync(localeId)` | Both | Specific locale (testing, server-side text for a known locale) |
| `LocalizationService.RobloxLocaleId` | Client | The player's Roblox language setting, e.g. `"pt-br"` |
| `LocalizationService.SystemLocaleId` | Client | Device language |
| `Player.LocaleId` | Both | The player's locale (replicated) |
| `LocalizationService:GetCountryRegionForPlayerAsync(player)` | Both | Country code; **don't** use for language — use locale |
| `translator:FormatByKey(key, args)` | Both | Look up an entry by `Key`; fill `{name}` or `{1}` placeholders. Errors if the key is missing |
| `translator:Translate(context, sourceText)` | Both | Translate by source text and context instance (how `AutoLocalize` works) |
| `translator.LocaleId` | Both | Locale this translator uses |

Parameters: entries can use named (`{amount}`) or numbered (`{1}`) placeholders. Format specifiers such as `{amount:int}` or `{when:shortdatetime}` exist for numbers and dates — exact list **unverified**; check the "Localizing with scripting" page.

## What can't be captured or translated (and fixes)

| Text | Problem | Fix |
|---|---|---|
| `"You got " .. n .. " coins"` | Every value creates a new string; translators can't do word order | Key `Reward.Coins` = `You got {amount} coins`; `FormatByKey` |
| Text in images (buttons, logos) | Not captured; image translation only for some languages | Use real `TextLabel`s over plain images; separate thumbnails per language |
| Text on meshes/decals/textures | Not translatable | Use `SurfaceGui` text instead |
| Player names, chat, `TextBox` input | Must not be translated (and chat has its own system) | `AutoLocalize = false` |
| Codes, item IDs, server IDs | Breaks if translated | `AutoLocalize = false` |
| Text only seen in rare paths | ATC captures only what players see | Add keys manually or capture via Studio tools |
| Strings built on the server | Server doesn't know each client's language well and wastes bandwidth | Send key + args; client formats |
| Numbers like `1,234.5` | Separators differ (`1.234,5`) | Use format specifiers or a locale-aware formatter; keep short suffixes (`1.2K`) simple |
| Rich text tags in captured strings | Translators may break tags | Keep tags around parameters, not split words; review entries |

Note: chat messages use Roblox's own automatic chat translation in `TextChatService` (not your table); it is separate from game text — details **unverified** for 2026.

## Layout for other languages

- Expect **+30–40% length** (German, Portuguese, Russian) and taller glyphs (Thai, Vietnamese diacritics). CJK is shorter but needs larger sizes to stay readable.
- Avoid `TextScaled` on everything; it shrinks long translations into unreadable text. Prefer `AutomaticSize` on the label's container with a `UITextSizeConstraint` (`MinTextSize` ~14 on phones).
- Don't put text in fixed-width pill buttons; allow growth or icons.
- Arabic is right-to-left; Roblox's support for RTL layout is limited (**unverified**), so test if you enable it.
- Fonts: built-in fonts fall back for missing glyphs, but some stylised fonts lack accents. Test every enabled language.

## Code

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/Loc.luau
-- Client-side translation helper: cached translator, keyed strings with fallback.
local LocalizationService = game:GetService("LocalizationService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

export type Args = { [string]: string | number }

-- Source-language fallback so a missing key never shows an error to players.
local FALLBACK: { [string]: string } = {
	["Reward.Coins"] = "You got {amount} coins!",
	["Shop.Buy"] = "Buy",
	["Quest.Progress"] = "{done}/{total} completed",
	["Event.EndsIn"] = "Ends in {minutes} min",
}

local translator: Translator? = nil
local Loc = {}

local function load()
	if not RunService:IsClient() then return end
	for attempt = 1, 3 do
		local ok, result = pcall(function()
			return LocalizationService:GetTranslatorForPlayerAsync(Players.LocalPlayer)
		end)
		if ok then
			translator = result
			return
		end
		task.wait(attempt * 2)
	end
	warn("[Loc] translator unavailable, using source text")
end
task.spawn(load)

local function fill(template: string, args: Args?): string
	if not args then return template end
	return (template:gsub("{(%w+)}", function(name: string)
		local v = args[name]
		return if v ~= nil then tostring(v) else "{" .. name .. "}"
	end))
end

function Loc.text(key: string, args: Args?): string
	local t = translator
	if t then
		local ok, result = pcall(function()
			return t:FormatByKey(key, args or {})
		end)
		if ok then return result end
	end
	return fill(FALLBACK[key] or key, args)
end

function Loc.locale(): string
	return if translator then translator.LocaleId else "en-us"
end

return Loc
```

Server sends a key, the client shows it in the player's language:

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Notify.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local remote = Instance.new("RemoteEvent")
remote.Name = "Notify"
remote.Parent = ReplicatedStorage

local ALLOWED_KEYS: { [string]: true } = { ["Reward.Coins"] = true, ["Event.EndsIn"] = true }

local Notify = {}
function Notify.send(player: Player, key: string, args: { [string]: string | number })
	assert(ALLOWED_KEYS[key], "unknown notify key")
	remote:FireClient(player, key, args)
end
return Notify
```

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/NotifyClient.client.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Loc = require(ReplicatedStorage.Shared.Loc)
local remote = ReplicatedStorage:WaitForChild("Notify") :: RemoteEvent

remote.OnClientEvent:Connect(function(key: unknown, args: unknown)
	if typeof(key) ~= "string" or #key > 64 then return end
	local clean: Loc.Args = {}
	if typeof(args) == "table" then
		for k, v in args :: { [unknown]: unknown } do
			if typeof(k) == "string" and (typeof(v) == "string" or typeof(v) == "number") then
				clean[k] = v :: string | number
			end
		end
	end
	local message = Loc.text(key, clean)
	print(message) -- replace with your toast UI; set that TextLabel.AutoLocalize = false (already translated)
end)
```

Keep keys in a CSV in your repo and upload it to the cloud table (Creator Hub → Localization → Upload CSV) so translations live in version control. Columns: `Key, Context, Example, Source, es, pt, de, fr, …`.

## Testing

- Studio: **Test tab → Player emulator** (or Localization tools) lets you pick a locale and see translated text; check pseudo-long strings by temporarily adding a test language with doubled text (**unverified** whether Studio has a built-in pseudo-locale).
- Play a live server with your Roblox language set to each top language (Settings → Language).
- Check: no English leftovers in shop/quests/HUD, nothing clipped, numbers and dates formatted sensibly, no translated player names or codes.
- Use Creator Hub localisation analytics (coverage by language) and your own analytics split by locale ([[Analytics, Live Ops and Events]]).

## Decision guide

| If… | Then |
|---|---|
| Brand-new game, small team | Auto-translation + ATC on, keys for script text, translate the game page |
| A language is > 10% of players | Add a human translator for that language |
| Lots of puns or jokes in UI | Write a `Context` and `Example` for each entry so translators understand |
| Text is gameplay-critical (quest instructions) | Keys + human review |
| Text is a name, code or ID | `AutoLocalize = false` |

## Checklist
- [ ] Source language set; target languages enabled; ATC and automatic translation on.
- [ ] No string concatenation for player-facing text; all script text uses keys.
- [ ] Server sends keys + args; client translates.
- [ ] `AutoLocalize = false` on names, codes, player input and already-translated labels.
- [ ] Layouts tested with long languages and CJK; min text size readable on phones.
- [ ] Game name, description and thumbnails translated for top languages.
- [ ] Key CSV kept in source control.

## Supported languages (docs checked 2026-11-28)

The "Language codes" docs page lists **50 supported language/locale entries**. Use the locale ID (`pt-br`) in code and CSV columns; the short language code (`pt`) also works for the table columns.

| Group | Locale IDs |
|---|---|
| Biggest Roblox audiences (check your own analytics) | `es-es`, `es-mx`, `pt-br`, `pt-pt`, `fr-fr`, `fr-ca`, `de-de`, `ru-ru`, `id-id`, `ja-jp`, `ko-kr`, `zh-cn`, `zh-tw`, `tr-tr`, `th-th`, `vi-vn`, `pl-pl`, `it-it`, `ar-001` |
| Other European | `nl-nl`, `sv-se`, `da-dk`, `nb-no`, `fi-fi`, `cs-cz`, `sk-sk`, `hu-hu`, `ro-ro`, `bg-bg`, `hr-hr`, `sr-rs`, `bs-ba`, `sl-sl`, `sq-al`, `el-gr`, `et-ee`, `lv-lv`, `lt-lt`, `uk-ua`, `ka-ge` |
| Other Asian | `hi-in`, `bn-bd`, `ms-my`, `fil-ph`, `my-mm`, `km-kh`, `si-lk`, `kk-kz` |
| English | `en-us`, `en-gb` |

Which of these get **automatic translation** isn't stated on that page — check the automatic translation page or the Localization settings in Creator Hub for your experience (**unverified** list). The image translation subset (French, German, Indonesian, Italian, Korean, Portuguese, Spanish) is smaller still.

## LocalizationTable instances and Rojo

- A `LocalizationTable` instance holds entries in code-controlled form. Useful members: `SourceLocaleId`, `GetEntries()`, `SetEntries(entries)`, `SetEntryValue(key, source, context, localeId, text)`, `RemoveEntry(key, source, context)` and `GetTranslator(localeId)` (**verify** exact signatures in the API page).
- **Rojo turns a `.csv` file into a `LocalizationTable`** — put `src/shared/Localization/Shop.csv` in the tree and it syncs as a table under that folder. That gives you translations in Git, reviewed in pull requests, without uploading by hand.
- Entries in local `LocalizationTable`s under `LocalizationService` are merged with the cloud table by `GetTranslatorForPlayerAsync`; when both define the same key, test which wins in your setup (**unverified** precedence).
- For a `GuiObject` subtree, `RootLocalizationTable` points AutoLocalize at a specific table.
- Cloud table limits (entries, CSV size) exist but aren't on the pages checked — **unverified**.

## Locale-aware numbers, plurals and time

- `FormatByKey` fills placeholders but doesn't make "1 coin / 2 coins" right in every language. Use separate keys for the singular and plural (`Reward.Coin.One`, `Reward.Coin.Many`) and pick in code. Languages like Polish and Russian have more plural forms; for those, accept a neutral phrasing (`Coins: {amount}`) for short UI.
- Separators: `en-us` `1,234,567`; `de-de`, `id-id`, `pt-br`, `es-es`, `tr-tr`, `it-it` use `1.234.567`; `fr-fr` and `ru-ru` use a (narrow) space. Abbreviations (`1.2K`) read fine almost everywhere; translate the suffix letters only if your players ask.
- Times: prefer "5 min" style keys with a number parameter over spelled-out clock times. Use `DateTime` (`DateTime.now():FormatLocalTime("LT", localeId)`) for clock times — it takes a locale ID.
- Never translate on the server for many players at once: one translator per player locale is fine for rare server-made text (bans, mail), but UI text belongs on the client.

## Worked example

Localise the **egg shop** from [[UI Development]] (the simulator in [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]): static labels via `AutoLocalize`, script-built text via keys and `Translator:FormatByKey`, locale-aware coin numbers, and server results sent as reason codes the client maps to keys. Nothing about prices or odds is translated on, or trusted from, the client.

### Step 1 — Name the keys and write the CSV

Keys are `Area.Thing.Detail`, stable forever (renaming a key loses its translations). Put a `Context` and `Example` on anything ambiguous.

Not run — check before use.

```text
Key,Context,Example,Source,es,pt,de
Shop.Egg.Title,Egg shop window title,,Egg Shop,Tienda de huevos,Loja de ovos,Eier-Shop
Shop.Egg.Price,Price under an egg; amount is a formatted number,"{amount} = 1,500",{amount} Coins,{amount} monedas,{amount} moedas,{amount} Münzen
Shop.Egg.Hatch,Button that buys and opens one egg,,Hatch,Eclosionar,Chocar,Ausbrüten
Shop.Egg.Chance,Odds row; pet name and percentage,"{pet} = Dragon, {chance} = 1%",{pet}: {chance},{pet}: {chance},{pet}: {chance},{pet}: {chance}
Shop.Error.CannotAfford,Shown when the player has too few coins,,Not enough Coins,No tienes suficientes monedas,Moedas insuficientes,Nicht genug Münzen
Shop.Error.InventoryFull,Pet inventory is full (max 200),,Pet inventory full,Inventario lleno,Inventário cheio,Inventar voll
Shop.Error.Restricted,Paid random items not available for this account,,Eggs aren't available on your account. Earn pets from quests!,Los huevos no están disponibles en tu cuenta. ¡Gana mascotas con misiones!,Ovos não estão disponíveis na sua conta. Ganhe pets em missões!,Eier sind für dein Konto nicht verfügbar. Verdiene Haustiere durch Quests!
Pet.Cat,Pet name,,Cat,Gato,Gato,Katze
Pet.Dog,Pet name,,Dog,Perro,Cachorro,Hund
Pet.Dragon,Pet name,,Dragon,Dragón,Dragão,Drache
```

The example translations are starting points written for this note, not reviewed by native speakers — have each language checked. Save it as `src/shared/Localization/Shop.csv` (Rojo syncs it as a `LocalizationTable`) and also upload it to the cloud table so automatic translation fills the other enabled languages.

### Step 2 — Locale-aware number formatting

Not run — check before use.

```lua
--!strict
-- shared/NumberFormat.luau
local NumberFormat = {}

local DOT_GROUPS: { [string]: true } = {
	de = true, id = true, pt = true, es = true, tr = true, it = true, nl = true, da = true, vi = true,
}
local SPACE_GROUPS: { [string]: true } = {
	fr = true, ru = true, pl = true, cs = true, sk = true, uk = true, sv = true, nb = true, fi = true,
}

local function separator(localeId: string): string
	local lang = string.lower(string.split(localeId, "-")[1] or "en")
	if DOT_GROUPS[lang] then
		return "."
	elseif SPACE_GROUPS[lang] then
		return "\u{202F}" -- narrow no-break space
	end
	return ","
end

function NumberFormat.grouped(n: number, localeId: string): string
	local whole = tostring(math.floor(math.abs(n)))
	local sep = separator(localeId)
	local out = whole:reverse():gsub("(%d%d%d)", "%1" .. sep):reverse()
	if out:sub(1, #sep) == sep then
		out = out:sub(#sep + 1)
	end
	return (if n < 0 then "-" else "") .. out
end

-- Short form for HUDs; suffixes stay Latin letters in every locale.
function NumberFormat.short(n: number, localeId: string): string
	if n < 10_000 then
		return NumberFormat.grouped(n, localeId)
	end
	local suffixes = { "K", "M", "B", "T", "Qa" }
	local i = 0
	while n >= 1000 and i < #suffixes do
		n /= 1000
		i += 1
	end
	local decimal = if separator(localeId) == "," then "." else ","
	local text = string.format("%.1f", n):gsub("%.", decimal)
	return text .. suffixes[i]
end

return NumberFormat
```

### Step 3 — Use keys in the shop controller

Extend the `Loc` helper above (it already caches the translator with `pcall` and retries with `task.wait`) and call it from the shop. Labels set by script get `AutoLocalize = false` so the engine doesn't translate them twice.

Not run — check before use.

```lua
--!strict
-- client/Controllers/EggShopText.luau  (called by EggShopController)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage.Shared
local Loc = require(Shared.Loc)
local NumberFormat = require(Shared.NumberFormat)
local Config = require(Shared.Config)
local OddsDisplay = require(Shared.OddsDisplay)

local EggShopText = {}

-- reason codes the server may send; anything else is ignored
local REASON_KEYS: { [string]: string } = {
	CannotAfford = "Shop.Error.CannotAfford",
	InventoryFull = "Shop.Error.InventoryFull",
	Restricted = "Shop.Error.Restricted",
}

function EggShopText.price(eggId: string): string
	local egg = Config.Eggs[eggId]
	if not egg then
		return ""
	end
	return Loc.text("Shop.Egg.Price", { amount = NumberFormat.grouped(egg.price, Loc.locale()) })
end

function EggShopText.oddsRows(eggId: string): { string }
	local out: { string } = {}
	local egg = Config.Eggs[eggId]
	if not egg then
		return out
	end
	for _, row in OddsDisplay.rows(egg) do
		local petName = Loc.text("Pet." .. row.petId)
		table.insert(out, Loc.text("Shop.Egg.Chance", { pet = petName, chance = row.label }))
	end
	return out
end

function EggShopText.reason(code: unknown): string?
	if typeof(code) ~= "string" then
		return nil
	end
	local key = REASON_KEYS[code]
	return if key then Loc.text(key) else nil
end

function EggShopText.apply(label: TextLabel, text: string)
	label.AutoLocalize = false -- already translated
	label.Text = text
end

return EggShopText
```

Add the new keys to the `FALLBACK` table in `Loc.luau` too, so a missing cloud entry shows English rather than the raw key. The odds percentage (`row.label`) uses `.` as the decimal point; for strict locales, format it with `NumberFormat` as well.

### Step 4 — Server stays authoritative, sends codes not sentences

`EggService` already fires `HatchResult(false, "CannotAfford")`. Keep those **reason codes** short and fixed; the client maps them to keys (Step 3). For server-made messages with numbers, compute the numbers on the server and send key + args through a validated path:

Not run — check before use.

```lua
--!strict
-- server/Services/DailyRewardService.luau (excerpt)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage.Shared
local Remotes = require(Shared.Net.Remotes)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local DAY = 24 * 60 * 60
local REWARD = 250

local DailyRewardService = {}

function DailyRewardService:Start()
	local claim = Remotes.event("ClaimDaily")   -- client -> server: no arguments
	local notify = Remotes.event("Notify")      -- server -> client: key, args
	local limiter = RateLimit.new(1, 2)

	claim.OnServerEvent:Connect(function(player: Player, ...: unknown)
		if select("#", ...) > 0 or not limiter.allow(player) then
			return -- this remote takes no arguments
		end
		local data = PlayerData.get(player) :: any
		if not data then
			return
		end
		local now = os.time()
		local last = data.LastDaily or 0
		if now - last < DAY then
			local minutes = math.ceil((DAY - (now - last)) / 60)
			notify:FireClient(player, "Daily.Wait", { minutes = minutes })
			return
		end
		data.LastDaily = now
		PlayerData.addCoins(player, REWARD) -- amount decided here, never by the client
		notify:FireClient(player, "Reward.Coins", { amount = REWARD })
	end)
end

return DailyRewardService
```

`LastDaily` is a new field — add it to the `Types.Data` type and the ProfileStore template (with a default of `0`) so old profiles reconcile ([[DataStores, Session Locking and ProfileStore]]). The client's `NotifyClient` above already validates the key and args before formatting.

### Step 5 — Test the shop in three languages

1. Studio → Test → *Player emulator*: set locale to `de-de`, play, open the shop. Title, Hatch and error text must be German; the price reads `1.500 Münzen` for a 1,500-coin egg.
2. Repeat for `pt-br` and `ja-jp` (automatic translation only). Nothing clips; CJK text is still ≥ 14 px on a phone.
3. Delete the `Shop.Egg.Hatch` row from the local table and play again: the button must show the English fallback, not an error.
4. Check the cloud table after a live session: no new junk entries like `500 Coins`, `1500 Coins` (which would mean something still concatenates).

## Pitfalls
- **Concatenated strings** fill the table with thousands of junk entries and stay untranslated.
- **Calling `GetTranslatorForPlayerAsync` without `pcall`.** It can fail and break UI scripts.
- **Translating twice.** If you set text with `Loc.text` and `AutoLocalize` is on, the engine may try to translate it again.
- **Text in images.** Foreign players see English buttons forever.
- **Never checking automatic translations.** Machine translation can get game terms wrong ("Rebirth" as a religious term). Give `Context`.
- **Using country for language.** A player in the UK may play in Polish; use locale.
- **Two different "Notify" remotes.** The `Notify.luau` module above creates its own `RemoteEvent`; the worked example uses `Remotes.event("Notify")`. Use one of them, and add every new key (such as `Daily.Wait`) to the allow-list the client trusts.
- **Renaming keys.** Translations are stored against the key; a rename silently drops them back to automatic translation.
- **Translating numbers inside the source text.** `"1,500 Coins"` as a captured string is wrong in German and fills the table; keep numbers as parameters.
- **Hard-coding `,` as the thousands separator.** Use a locale-aware formatter.

## FAQ

**Q: How many languages does Roblox support?**
The "Language codes" docs page listed 50 language/locale entries on 2026-11-28 (for example `pt-br`, `es-mx`, `zh-cn`, `ar-001`). Which ones automatic translation covers is shown in Creator Hub's Localization settings — **unverified** here.

**Q: Do I have to do anything for automatic translation to work?**
Set the source language, enable automatic text capture and automatic translation in Creator Hub, and keep `AutoLocalize = true` on static UI. Script-built text needs keys or it won't be translated well.

**Q: Should the server or the client translate?**
The client. The server sends a fixed key and computed arguments (amounts, minutes); the client formats them with its own translator. The server stays the only source of the numbers.

**Q: Can players exploit localisation?**
Only if the client trusts what it receives or shows player text unfiltered. Allow-list keys, type-check args, filter any player-written text with `TextService:FilterStringAsync`, and never put prices or odds in translation strings the client could alter.

**Q: Does `GetTranslatorForPlayerAsync` ever fail?**
Yes, it yields and can error (network, table load). Wrap it in `pcall`, retry a couple of times with `task.wait`, and fall back to source text — the `Loc` helper above does this.

**Q: Can I keep translations in Git?**
Yes: keep a CSV per area in the repo; Rojo syncs `.csv` files as `LocalizationTable`s, and you can upload the same CSV to the cloud table ([[Studio Workflow, Tooling and Testing]]).

**Q: What about the game page — name, description, thumbnails?**
Translate them per language in Creator Hub; they drive click-through from Home and search in each country ([[Localising the Store Page and Pricing]], [[Discovery and the Algorithm]]).

**Q: How do I handle very long German text in a fixed button?**
Use `AutomaticSize` on the label or its container, a `UITextSizeConstraint` with a sensible minimum, and flex layouts that let buttons grow ([[Localisation Layout - RTL and Text Expansion]]).

## Unverified / changes fast
- Full list and count of supported languages for automatic translation in 2026 — check the language codes page.
- Format specifier list for `FormatByKey` — **unverified**.
- Chat auto-translation behaviour and controls — **unverified**.
- RTL (Arabic) layout support and Studio pseudo-localisation — **unverified**.
- Which of the 50 listed locales get automatic translation — **unverified** (not stated on the language codes page, 2026-11-28).
- Exact `LocalizationTable` method signatures, cloud-table size limits and local-vs-cloud precedence — **unverified**.
- `DateTime:FormatLocalTime` locale coverage for every listed locale — **unverified**.
- Example translations in the worked-example CSV are not native-speaker reviewed.

## Real-world references
- [[UI Development]] — the egg shop modal this note's example localises.
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — `EggService` reason codes and the shared `Config`.
- [[Localisation and Translation Tools]] and [[Localisation Layout - RTL and Text Expansion]] — general tools and layout rules.
- [[Cookbook - Luau and Roblox Recipes]] — number formatting and UI helpers.
- Roblox Creator Docs, Localization overview — https://create.roblox.com/docs/production/localization
- Roblox Creator Docs, Language codes — https://create.roblox.com/docs/production/localization/language-codes (50 entries, checked 2026-11-28)
- Roblox Creator Docs, LocalizationService reference — https://create.roblox.com/docs/reference/engine/classes/LocalizationService

## Sources
- https://create.roblox.com/docs/production/localization/language-codes — 50 language/locale entries and IDs (checked 2026-11-28)
- https://create.roblox.com/docs/production/localization — automatic translation on any game, player account setting, translators, one source language, image translation languages, AutoLocalize to exclude text (checked 2026-11-28)
- https://create.roblox.com/docs/reference/engine/classes/LocalizationService — translator APIs (from knowledge; not fetched)
- https://create.roblox.com/docs/production/localization/localizing-with-scripting — keys and parameters (from knowledge; not fetched)

## Related
- [[UI Development]]
- [[Localisation for Desktop Apps]]
- [[Analytics, Live Ops and Events]]
- [[Discovery and the Algorithm]]
- [[Audio and Sound Design on Roblox]]
- [[Roblox Development MOC]]
