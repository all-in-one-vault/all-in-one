---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, licences, assets]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "One-page answer to 'can I ship this icon, font, sound, model, image or AI output in an app or game I sell?', licence by licence, with the attribution and redistribution rules."
use-when: ["checking if an asset can go in a paid app or game", "writing a CREDITS file or About screen", "deciding between two assets with different licences", "using AI-generated art in something you sell", "auditing a project before launch"]
stack: [wpf, winui, electron, web, roblox, godot, unity]
level: beginner
verified: 2026-11-28
---

# Asset Licences Cheat Sheet — What You Can Ship in a Paid App

> [!summary] TL;DR
> - **Green (ship freely):** CC0, public domain, MIT, ISC, Apache 2.0, SIL OFL (fonts), Unlicense. Keep the licence text file if you redistribute source or font files; no on-screen credit is needed (except where noted).
> - **Yellow (ship with credit):** CC BY 3.0/4.0 (credit author, title, licence, link), Font Awesome Free icons (CC BY 4.0, credit is in the files), Mixamo/Fab/Unity Asset Store/Envato (royalty-free but **no redistribution of raw files**).
> - **Red (don't ship in a paid product):** anything **NC** (non-commercial), "free for personal use" fonts, free-tier AI output where the tool keeps ownership or forbids commercial use (Recraft Free, Suno Free, Midjourney trial), assets ripped from other games, Roblox Toolbox models you didn't check.
> - **Careful:** CC BY-SA (share-alike on the modified asset), GPL art (unclear for closed games), "royalty-free" music that still triggers YouTube Content ID, subscription libraries that stop covering new uses when you cancel.
> - **Always** keep a `CREDITS.md`: Asset | Author | Source URL | Licence | Date | Where used. It is your proof if a claim ever arrives.

## Use this note when
- You are about to drop an icon set, font, sound, 3D model, texture, photo or AI image into something people pay for (desktop utility, browser extension, Roblox game with game passes, Steam game, mobile app).
- You need to know whether a credit line is required and where to put it.
- Wrong note? For where to *find* assets see [[Free Game Assets & Licences]], [[Icon Libraries]], [[Fonts & Typography]], [[Sound Effects and Music Sources and Licences]], [[AI Tools for Devs & Artists]]. For licensing *your own* code see [[Open Source, Closed Source and Licences]].

## The three questions to ask of every asset

1. **Can I use it commercially?** (Is there an NC clause, a "personal use only" line, or a revenue cap?)
2. **Do I have to credit anyone, and how?** (In the app, in the store listing, in a licence file?)
3. **Can the raw file be extracted from my product, and is that allowed?** Fonts, sounds and textures inside an app or game can usually be pulled out by users. Most licences allow this as long as you are shipping them *embedded in a product*, not *selling or offering them as files on their own*.

If you can't answer all three from the asset's own page, don't ship it.

## Licence-by-licence table

| Licence | Paid app / game? | Credit needed? | Redistribute raw files? | Typical sources | Notes |
|---|---|---|---|---|---|
| **CC0 1.0 / public domain** | Yes | No | Yes | Kenney, Quaternius, Poly Haven, ambientCG, KayKit, some freesound/OpenGameArt | No warranty. A CC0 tag from an unknown uploader is only as good as the uploader's honesty. Prefer trusted sources |
| **MIT / ISC / BSD** | Yes | Keep copyright + licence text with the source/package | Yes, with the notice | Lucide (ISC), Phosphor, Heroicons, Tabler, Fluent System Icons, Bootstrap Icons, Radix Colors, many npm/NuGet packages | No on-screen credit needed. Put the notices in a `THIRD-PARTY-NOTICES.txt` shipped with the installer |
| **Apache 2.0** | Yes | Keep licence + any NOTICE file | Yes, with notices | Material Symbols, some Google fonts and libraries | Includes a patent grant. If a `NOTICE` file exists, ship it |
| **SIL Open Font License 1.1 (OFL)** | Yes, embedded in software | No (licence file travels with font files) | Yes inside your product; **never sell the font on its own** | Most Google Fonts, Inter, Geist, JetBrains Mono, Cascadia Code, Fira Code, IBM Plex | Modified fonts must not use a Reserved Font Name. Using the font does not change your app's licence |
| **Ubuntu Font Licence** | Yes | No | Yes | Ubuntu family | Similar to OFL |
| **CC BY 3.0 / 4.0** | Yes | **Yes**: author, title, licence name, link (TASL) | Yes, with credit | game-icons.net, many Sketchfab models, freesound sounds, Kevin MacLeod music, Font Awesome Free icons | Put credits in About/credits screen *and* the store description where practical |
| **CC BY-SA** | Yes | Yes | Modified versions of the asset must be CC BY-SA too | Some OpenGameArt, Wikimedia | Your game code stays yours; only the adapted asset is share-alike |
| **CC BY-NC / BY-NC-SA / BY-NC-ND** | **No** | — | — | Some Sketchfab, freesound, Midjourney trial output | "Commercial" includes ads, game passes, dev products, paid downloads, donations-for-perks. Treat any income as commercial |
| **CC BY-ND** | Only unmodified | Yes | Unmodified only | Rare for assets | You can't recolour or crop. Usually not worth it |
| **GPL / LGPL (for art)** | Unclear for closed source | Yes | Must offer source of the work | Some OpenGameArt | OpenGameArt itself advises avoiding GPL art unless you would open-source the project |
| **"Free for personal use"** | **No** | — | — | dafont, many font sites, random sprite sites | Buy a commercial/app licence or pick an OFL alternative |
| **Royalty-free marketplace licence** (Fab Standard, Unity Asset Store EULA, Envato, itch.io custom, CraftPix, GameDev Market) | Yes | Usually no | **No** — only as part of your product | Fab, Unity Asset Store, Envato, itch.io | Per-seat or per-project rules. Never ship a paid asset in a public Git repo or as a mod kit |
| **Mixamo (Adobe)** | Yes | No | No raw characters/animations as asset files | mixamo.com | Bake into your game; don't publish an "animation pack" |
| **Platform-locked** (Roblox licensed music, Roblox Creator Store, UEFN content, Unity Companion Licence) | Only on that platform/engine | Varies | No | Roblox APM/partner music, Unity-published packages | Roblox's licensed music can't be reused in a Steam game or a trailer outside Roblox (**unverified** detail: check each track's terms) |
| **AI output — paid tier** | Usually yes | Usually no | Yes (you own it, where law allows) | Midjourney paid, OpenAI, Firefly, Meshy Pro, Suno Pro | Pure AI output may not be copyrightable (US), so others may be able to copy it. You are still liable for infringement |
| **AI output — free tier** | Often **no** or with credit | Sometimes (Meshy Free = CC BY 4.0) | Varies | Recraft Free (Recraft owns, no commercial), Suno Free (non-commercial; no downloads since the 2025-11 Warner deal), Udio (downloads disabled since the 2025-10 UMG deal), Midjourney trial (CC BY-NC), Leonardo Free (commercial allowed, but public and Leonardo owns) | See [[AI Tools for Devs & Artists]]. Rights are fixed by the plan you were on *on the day you generated it* |

## Per asset type: the quick answers

### Icons
- Lucide, Phosphor, Heroicons, Tabler, Fluent System Icons, Material Symbols, Bootstrap Icons: **ship freely**, keep the licence text in your notices file.
- **game-icons.net (CC BY 3.0): credit required.** Example line: "Icons by Lorc, Delapouite and contributors — game-icons.net — CC BY 3.0".
- **Font Awesome Free:** icons CC BY 4.0, font files OFL, code MIT. Font Awesome says the attribution comment already in the SVG/JS files satisfies the credit, so don't strip it (**unverified** for 2026 wording).
- **Flaticon / Icons8 / Noun Project free tiers:** require a visible credit/link; paid plans remove it. Usually easier to use an MIT set.
- **Segoe Fluent Icons / Segoe MDL2 Assets:** fine to *use* in a Windows app (they ship with Windows), but **don't bundle the font file** in a cross-platform app. Use Fluent System Icons (MIT) for Electron/web/macOS.
- Brand logos (Simple Icons is CC0 for the SVG drawings) are still **trademarks**: OK to show "Sign in with X" or "Works with Discord" under each brand's guidelines, not as your app icon.
- Detail: [[Icon Libraries]].

### Fonts
- OFL/Apache/UFL fonts: embed in WPF/WinUI/Electron/Godot/Unity builds and websites. Ship `OFL.txt` alongside.
- **Adobe Fonts (Creative Cloud):** licensed for design and web use via Adobe's service; **embedding the font files in an app you distribute is not covered** (**unverified** exact 2026 wording — check Adobe Fonts licensing page).
- Commercial foundry fonts: check for an **app/embedding licence** separate from the desktop and web licences.
- System fonts (Segoe UI Variable, San Francisco): use them by name, never copy the files into your package.
- Roblox: you can't upload font files at all; pick from built-in faces. Detail: [[Fonts & Typography]].

### Sound and music
- CC0 (Kenney audio, some freesound) and CC BY (freesound, Kevin MacLeod) are fine with the right credit.
- **Sonniss GDC bundles:** royalty-free, commercial use, no attribution per third-party summaries (**unverified**; read the licence PDF inside the download).
- **Pixabay music:** licence allows commercial use, but some tracks **still trigger YouTube Content ID** on your trailer. Keep the licence certificate to dispute claims.
- **Epidemic Sound / Artlist / Envato:** subscription libraries. Check that **apps & games** are included in your tier (Epidemic only lists it on higher tiers) and what happens after you cancel.
- Detail: [[Sound Effects and Music Sources and Licences]].

### 3D models, textures, HDRIs
- CC0: Poly Haven, ambientCG, Kenney, Quaternius, KayKit. Ship freely.
- Sketchfab: per model (CC BY common; avoid NC; paid = Sketchfab Standard licence).
- Fab Standard Licence: usable in any engine (including Unity, Godot, Roblox) as part of a product, not as raw files. "Reference only" and older Unreal-only items are exceptions. **Megascans** are free again on Fab as of 2026-11-12 under this licence, and Quixel's updated terms allow AI training on them.
- Unity Asset Store EULA: usable in other engines per Unity support, **except** Unity-published Companion-licence packages. **No AI training** on Asset Store content without the provider's/Unity's consent (Unity support, searched 2026-12-01).
- Detail: [[Free Game Assets & Licences]], [[3D Modelling & Blender for Roblox]].

### Photos and illustrations
- Unsplash licence: free commercial use, no credit required, but you **can't compile photos into a competing stock service** and can't sell unaltered copies (**unverified** current wording — check unsplash.com/license).
- Pexels / Pixabay images: similar "free, no credit" licences with no-resale rules; people in photos may need model releases for endorsement-style use.
- Illustration packs: unDraw (free, own licence, no attribution — **unverified**), Open Peeps / Humaaans (CC0), Storyset (free with attribution, paid removes it).
- Never put a recognisable person from a stock photo on your box art or icon in a way that implies endorsement.
- Confirmed 2026-11-28 terms (unDraw bans AI training and packs; Storyset needs credit unless Flaticon Premium; Pexels/Pixabay ban trademark use): [[Photo and Illustration Libraries]].

### AI-generated assets
- Pay for the month you generate shipped assets. Record tool, plan, date and prompt.
- Avoid prompting for brands, characters, living artists' names or real people.
- Roblox: disclose generative AI use in the maturity questionnaire when players can prompt a model; you are responsible for anything the model outputs.

## Paid and subscription licences at a glance (2026-11)

Prices change often; these were re-checked against search results on 2026-11-28 and conflicting figures are flagged.

| Library | Price signal (USD) | What the paid licence adds | After you cancel |
|---|---|---|---|
| **Font Awesome Pro** | Pro Lite $60, Pro $120, Pro Max $600 a year (raised in 2025); Pro+ tiers $75/$150/$750 with FA7 (Wikipedia summary; official page not reached) | Pro icon styles, kits; no attribution | Font Awesome says a subscription gives a **perpetual** licence to the Pro versions you downloaded; you lose updates and kits |
| **Envato Elements** | Restructured 2026-02-24 into **Core, Plus, Ultimate** (monthly or annual). Core about $39/month or $198/year; Plus about $468/year (third-party, **unverified**) | Commercial use per **registered project** | Registered projects stay licensed; new projects need an active subscription |
| **Freepik** (rebranded Magnific in 2026 per one review — **unverified**) | Premium about $14.50/month annual (secondary source) | **No attribution** on Premium/Premium+/Pro | Downloading again as a free user puts the item back under the Free licence (attribution required) |
| **Epidemic Sound** | Entry plan about $9.99/month ($107.88/year); plan names changed in 2026 (Personal/Creator/Commercial — sources disagree) | Content ID safelisting for your channels; commercial use on business tiers | Content published while subscribed stays cleared (per Epidemic's FAQ, **unverified** for 2026 wording) |
| **ElevenLabs** | Starter about $6/month, Creator about $22/month | Commercial licence from Starter | Output made on a paid plan keeps its licence (**unverified**) |
| **Figma** (not an asset licence, but a cost) | Professional Full seat $16/month annual ($20 monthly), Dev $12, Collab $3 | — | Files stay yours |

## CREDITS.md template

```markdown
| Asset | Author | Source URL | Licence | Downloaded | Where used | Proof |
|---|---|---|---|---|---|---|
| icons/sword.svg | Lorc | https://game-icons.net/1x1/lorc/broadsword.html | CC BY 3.0 | 2026-11-28 | Shop UI, Credits screen | screenshot of page in /licence-proof |
| fonts/Inter.ttf | Rasmus Andersson | https://github.com/rsms/inter | SIL OFL 1.1 | 2026-11-28 | All UI | OFL.txt shipped |
| sfx/coin.ogg | Kenney | https://kenney.nl/assets/ui-audio | CC0 1.0 | 2026-11-28 | Purchase sound | licence.txt in pack |
```

Keep a `licence-proof/` folder with a dated screenshot or PDF of each licence page as it was when you downloaded. Licence pages change; your proof shouldn't.

## Decision guide

| Situation | Do this |
|---|---|
| Two equal assets, one CC0 and one CC BY | Take the CC0 one. Fewer obligations, fewer mistakes |
| Asset says "free" with no licence text | Don't use it, or email the author and keep the reply |
| Asset is NC but perfect | Ask the author for a commercial licence in writing, or skip it |
| Font you love is "personal use" | Buy the app licence, or find the OFL look-alike on Google Fonts |
| You need a sound for a trailer on YouTube | Use YouTube Audio Library, your own recording, or a subscription that safelists Content ID |
| You need music inside a Steam game | Own composition, a buyout licence that names games, or CC BY with in-game credits |
| You want a free model from the Roblox Toolbox | Strip or read every script first; check the creator is the original author |
| AI image for the store page | Paid tier, no brands/characters, keep prompt records |
| Shipping a security app (2FA authenticator, file encryptor) | Avoid anything with unclear provenance; your users judge trust by the polish *and* by licences being clean |

## Where credits go

| Product | Where to put credits |
|---|---|
| Windows desktop app (WPF/WinUI) | Settings → About → "Open-source licences" page reading a bundled `THIRD-PARTY-NOTICES.txt`; also install that file next to the exe |
| Electron app | Same, plus `electron-builder`/Forge can include `LICENSES.chromium.html` automatically; add your own notices file |
| Website / web app | `/credits` or `/licenses` page linked from the footer |
| Roblox game | In-game Credits button and the experience description ("Icons: game-icons.net (CC BY 3.0)") |
| Steam / itch game | Credits screen plus the store page "Additional credits" text |
| Mobile app | Settings → Acknowledgements (iOS convention), or an "Open-source licences" screen (Android `oss-licenses-plugin`) |

## Worked example — licence audit of a Roblox simulator before launch

The game sells game passes and developer products, so every asset is "commercial". The audit takes one evening.

1. **Export the asset list.** In Studio, run a command-bar script that lists every `ImageLabel.Image`, `ImageButton.Image`, `Sound.SoundId`, `MeshPart.MeshId`, `Decal.Texture` and `SurfaceAppearance` map, with its path. Paste into a spreadsheet.
2. **Tag each ID with its origin.** Uploaded by you or your group → check your local source file and `CREDITS.md`. Uploaded by someone else (Toolbox/Creator Store) → note the creator and asset page.
3. **UI icons (the shop, rebirth, codes, daily rewards).**
   - 42 icons from game-icons.net → **CC BY 3.0**. Credit needed. Add "Icons by Lorc, Delapouite and contributors — game-icons.net — CC BY 3.0" to the in-game Credits panel and the experience description.
   - 12 icons drawn in-house in Figma → own work.
   - 3 icons from a free Flaticon download → **red**: free tier needs a visible credit with a link, and Roblox descriptions can't carry clickable outside links. Replace with Lucide (ISC) or redraw. Don't keep them "just for now".
4. **Fonts.** Roblox only allows built-in fonts (`Enum.Font` / `Font.new` families), so no font licence work beyond using the provided faces.
5. **Sounds.** Roblox-licensed library sounds from the Creator Store audio tab → fine inside Roblox, **not** in the YouTube trailer. Kenney CC0 sounds → fine everywhere. One freesound clip turned out to be **CC BY-NC** → replaced.
6. **Meshes.** Pets built in Blockbench (own); a Toolbox "tree pack" from an unknown uploader → opened, found two hidden scripts (`require()` of an outside module ID) → deleted the pack, rebuilt trees from Kenney's Nature Kit (CC0).
7. **Trailer and thumbnails.** Music for the trailer: Epidemic Sound track on an active plan with the channel safelisted, or a Pixabay track with its certificate saved. Thumbnails use only in-game captures and the game's own logo.
8. **Write it down.** `CREDITS.md` updated, `licence-proof/` screenshots saved with today's date (2026-11-28), and a Credits button added to the settings menu.

Outcome: 3 icons, 1 sound and 1 model pack replaced; 1 attribution added. Nothing in the shipped game depends on an unclear licence.

## What great looks like (launch-ready licence state)

- [ ] **Inventory is complete:** every third-party file (art, audio, fonts, models, code packages) appears in `CREDITS.md` or an auto-generated dependency licence report.
- [ ] **Zero red items:** no NC, ND-modified, personal-use, unknown-licence, ripped or unchecked-Toolbox assets.
- [ ] **Credits visible where the licence expects them** (About/Credits screen, store or experience description) and the notices file ships with the build.
- [ ] **Proof archived:** dated licence page captures, receipts, contracts and AI provenance in `licence-proof/` (outside the public repo if it contains invoices).
- [ ] **Distribution checked:** no paid assets in public repos, mod kits, source maps or downloadable sample projects.
- [ ] **AI-related clauses respected:** no training on assets that forbid it; AI outputs on commercial tiers; platform disclosures done.
- [ ] **A re-audit trigger:** licence check is part of the release checklist, not a one-off ([[Release Readiness Checklist - Any App]]).

## Code dependencies: generate notices automatically

Assets aren't the only third-party content; package licences belong in the same notices file.

| Stack | Tool | Command (not run — check before use) |
|---|---|---|
| Node / Electron / web | `license-checker-rseidelsohn` or `@lavamoat/allow-scripts`-style audits; `generate-license-file` | `npx generate-license-file --input package.json --output THIRD-PARTY-NOTICES.txt` |
| .NET | `nuget-license` (dotnet tool) | `dotnet tool install --global nuget-license` then `nuget-license -i MyApp.sln -o Markdown > licenses.md` |
| Rust / Tauri | `cargo-about` | `cargo about generate about.hbs > THIRD-PARTY-NOTICES.html` |
| Python | `pip-licenses` | `pip-licenses --format=plain-vertical --with-license-file > THIRD-PARTY-NOTICES.txt` |
| Flutter | Built-in `LicenseRegistry` / `showLicensePage` | Shows all package licences in-app automatically |
| Android | Google `oss-licenses-plugin` | Generates an in-app licences activity |
| Roblox (Wally) | Manual: copy each package's `LICENSE` into its folder; list in Credits | — |

Fail CI on copyleft or unknown licences where they'd be a problem for a closed product (e.g. `npx license-checker-rseidelsohn --failOn "GPL;AGPL;UNKNOWN"` — flag syntax **unverified**). See [[Dependency and Supply-Chain Hygiene]] and [[Open Source, Closed Source and Licences]].

## Roblox: list every asset ID in a place (command bar, not run — check before use)

```lua
-- Prints a CSV of asset references for the licence audit. Run in Studio's command bar.
local props = {
	ImageLabel = { "Image" }, ImageButton = { "Image", "HoverImage", "PressedImage" },
	Decal = { "Texture" }, Texture = { "Texture" }, Sound = { "SoundId" },
	MeshPart = { "MeshID", "TextureID" }, SpecialMesh = { "MeshId", "TextureId" },
	SurfaceAppearance = { "ColorMap", "NormalMap", "MetalnessMap", "RoughnessMap" },
	ParticleEmitter = { "Texture" }, Beam = { "Texture" }, Trail = { "Texture" },
	Animation = { "AnimationId" }, Sky = { "SkyboxBk", "SkyboxDn", "SkyboxFt", "SkyboxLf", "SkyboxRt", "SkyboxUp" },
}
local seen, rows = {}, { "path,class,property,id" }
for _, inst in game:GetDescendants() do
	local list = props[inst.ClassName]
	if list then
		for _, p in list do
			local ok, v = pcall(function() return (inst :: any)[p] end)
			if ok and typeof(v) == "string" and v ~= "" then
				local id = string.match(v, "%d+") or v
				local key = id .. p
				if not seen[key] then
					seen[key] = true
					table.insert(rows, `{inst:GetFullName()},{inst.ClassName},{p},{id}`)
				end
			end
		end
	end
end
print(table.concat(rows, "\n"))
```

Some properties (e.g. `SurfaceAppearance` maps) may not be readable from the command bar in every Studio version (**unverified**); the `pcall` skips them. Paste the output into a sheet and tag each ID: own upload, group upload, Creator Store (whose?), Roblox-licensed audio.

## When a copyright claim or takedown arrives

1. **Don't panic or argue publicly.** Read exactly which asset and which right is claimed.
2. **Check your records:** `CREDITS.md`, licence-proof capture, receipt, contract, AI provenance.
3. **If you're covered:** reply with the evidence (licence URL, capture, date, order number). For YouTube Content ID, dispute with the licence certificate.
4. **If you're not covered or unsure:** remove or replace the asset quickly, then reply. Speed limits damages and platform strikes.
5. **Platform processes differ:** US — DMCA notice and counter-notice (17 U.S.C. §512); EU — notice-and-action under the Digital Services Act for hosting platforms; UK — notice-and-takedown under the e-commerce rules and platform policies. Roblox, Steam, Apple and Google run their own IP complaint forms.
6. **Get legal advice** for demands for money, repeated claims, or anything involving a named brand or artist ([[Legal and Ops for Indie Software]]).
7. **Fix the process** so it can't recur (add the missing check to the release checklist).

## Second worked example — licence audit of an Electron desktop app before a paid launch

1. **Code dependencies:** `npx generate-license-file` produces `THIRD-PARTY-NOTICES.txt` (~400 packages); a CI job fails on `AGPL`/`UNKNOWN`. One transitive package with no licence field → checked its repo (MIT) and added an override note.
2. **Electron/Chromium notices:** electron-builder ships `LICENSE.electron.txt` and `LICENSES.chromium.html` — kept, linked from the About dialog.
3. **Icons:** Lucide (ISC) — notice included; one Flaticon icon found in an onboarding illustration → replaced with a Humaaans figure (CC0) ([[Photo and Illustration Libraries]]).
4. **Fonts:** Inter and JetBrains Mono (OFL) — `OFL.txt` files shipped in `resources/fonts/`; Segoe UI referenced by name only.
5. **Sounds:** Kenney Interface Sounds (CC0) for notifications.
6. **AI art:** website hero made with a paid image tool; provenance line recorded; no AI in the app icon.
7. **Paid kit:** shadcnblocks blocks in the marketing site repo (private) — not in the open-source plugin SDK repo ([[Paid Icon and UI Kits]]).
8. **Source maps:** production build ships without source maps that would expose a paid kit's source.
9. **About screen:** "Open-source licences" opens the notices file; credits page on the website mirrors it.

## Common AI mistakes with licences

| Mistake | Fix |
|---|---|
| "CC BY means free, no conditions" | Credit (TASL) is a condition |
| "No licence listed = public domain" | No licence = all rights reserved |
| Treating "royalty-free" as "copyright-free" | Royalty-free is a licence with rules |
| Assuming Unity/Fab assets can go in a public sample repo | Raw-file redistribution is banned |
| Calling OFL fonts "public domain" | OFL has conditions (no standalone sale, RFN rules, licence text travels) |
| Forgetting code dependency licences | Generate notices automatically |
| Saying AI output is "owned" on every plan | Ownership and commercial rights depend on plan and date |
| Assuming platform-locked assets (Roblox music) work in trailers | Platform-only |

## Pitfalls
- **Trusting the site's licence badge instead of the asset's.** OpenGameArt, itch.io, Sketchfab, freesound, Iconify and Fab all host mixed licences. Read each item.
- **"Royalty-free" ≠ "free" ≠ "copyright-free".** Royalty-free means you pay once (or nothing) and don't owe per-sale royalties; the creator still owns the copyright and sets rules.
- **Missing the NC clause on one sound** in a pack of 200. Filter by licence before downloading, and log each one.
- **Assuming a subscription download is yours forever.** Envato's help pages disagree on what survives cancellation; Elements registers each use per project. Register the project before shipping.
- **Shipping paid assets in a public GitHub repo** (Unity Asset Store, Fab, Envato). That is redistribution. Keep them in a private repo or Git LFS with access control.
- **Bundling Windows system fonts** in an Electron or cross-platform app. Use OFL fonts instead.
- **Re-uploading CC0 assets to the Roblox Creator Store as "yours".** Roblox requires uploaders to be the original creator; CC0 lets you use the asset, not claim authorship (Poly Haven forbids claiming authorship explicitly).
- **AI free tier first, upgrade later.** Upgrading doesn't retro-license earlier free generations on Suno or Recraft.

## Checklist
- [ ] Every third-party file is in `CREDITS.md` with licence and URL.
- [ ] No NC, personal-use or unclear items remain.
- [ ] `THIRD-PARTY-NOTICES.txt` (MIT/ISC/Apache/OFL texts) ships in the installer or package.
- [ ] CC BY credits appear in the About/credits screen and, for games, the store/experience description.
- [ ] Paid marketplace assets are not in any public repo or downloadable mod kit.
- [ ] AI assets were made on a paid tier; prompts and dates are recorded.
- [ ] Trailer music is cleared for YouTube Content ID (or you have the certificate ready).
- [ ] Brand logos follow each brand's usage guidelines.

## FAQ

**Does "free for commercial use" mean I don't need to credit anyone?** No. Those are separate questions. CC BY is free for commercial use and still requires credit; read for both "commercial" and "attribution" on the asset's own page.

**Is a Roblox game with game passes "commercial"?** Yes. Any income — passes, developer products, Premium Payouts, ads, paid access — makes it commercial, so NC assets are out.

**Can I put CC BY credits only in a text file nobody sees?** CC BY says credit must be "reasonable to the medium". For an app, an About or Credits screen is the safe reading; a hidden file alone is weak. Games: in-game credits plus the store/experience description.

**Can I use Google Fonts in my paid Windows app?** Yes. Most are SIL OFL 1.1 or Apache 2.0, which allow embedding in software you sell; ship the licence text and don't sell the font files on their own. See [[Fonts & Typography]].

**I cancelled Envato Elements — is my shipped app still OK?** Items you registered to a project while subscribed stay licensed for that project. New projects or new uses need a new registration on an active subscription.

**Can I resell a CC0 asset on the Roblox Creator Store?** You may use it, but Roblox requires the uploader to be the original creator and some CC0 hosts (Poly Haven) forbid claiming authorship. Sell your own modified work, not the raw CC0 file.

**What about a "free" asset with no licence at all?** No licence means all rights reserved. Don't ship it unless the author grants permission in writing, and keep that email.

**Do I need a lawyer for this?** Not for normal CC0/MIT/OFL/CC BY use. Get advice if a claim arrives, if a licence has custom terms, or for a deal with a named artist or musician. See [[Legal and Ops for Indie Software]].

**Do code libraries need credits too?** Yes — MIT/BSD/Apache packages require their notices to travel with distributed copies. Generate a notices file automatically per stack and link it from About.

**Can I train an AI model on assets I licensed?** Only where the licence allows it: CC0 yes; Megascans yes (2026-11 terms); Unity Asset Store no without consent; unDraw no. See [[AI Tools for Devs & Artists]].

**What if a licence changes after I downloaded?** Most licences apply as granted on the day you obtained the asset (CC licences are irrevocable); keep the dated capture. Subscription licences are the exception — read their post-cancellation terms.

## Unverified / changes fast
- Licence-tool command flags (`generate-license-file`, `nuget-license`, `license-checker-rseidelsohn --failOn`) — check each tool's README.
- Roblox command-bar readability of some asset properties.
- Font Awesome Free attribution wording, Adobe Fonts app-embedding rule, Unsplash/Pexels licence wording, unDraw and Storyset terms: checked from memory, **unverified** for 2026-11.
- Sonniss GDC 2026 licence: third-party summaries only.
- Envato Elements post-cancellation rights: official help pages contradict each other.
- AI plan terms (Midjourney ToS effective 2026-05-27, OpenAI Terms effective 2026-01-01, Recraft, Leonardo, Suno) change several times a year.
- Roblox licensed-music reuse outside Roblox: **unverified**.

## Real-world references
- [[Open Source, Closed Source and Licences]] — the code-licence side of the same question.
- [[Platform Policies and Guidelines Directory]] — Roblox, Steam and store content and IP policies.
- [[Standards, RFCs and Specs Every App Developer Meets]] — includes SPDX licence identifiers useful in notices files.
- Creative Commons licence list and deeds: https://creativecommons.org/licenses/
- SIL Open Font License site and FAQ: https://openfontlicense.org/
- Font Awesome licence page: https://fontawesome.com/license
- Freepik licence and attribution docs: https://fr.freepik.com/ai/docs/licenses-attribution (localised copy seen in search 2026-11-28; the English page is at the same path on freepik.com — **unverified**)
- Envato Elements licence terms: https://help.elements.envato.com/hc/en-us/articles/360000628966-License-Terms

## Sources
- Re-checked 2026-11-28 via search: Font Awesome Pro tier prices (Wikipedia summary, official page not reached), Envato Elements 2026-02-24 plan change (Core/Plus/Ultimate), Freepik attribution rules by plan, Epidemic Sound entry price, ElevenLabs Starter/Creator.
- Creative Commons licence chooser and deeds: https://creativecommons.org/licenses/ (licence meanings; checked 2026-11)
- OFL FAQ (bundling fonts in games/apps): https://tug.ctan.org/fonts/gentium/OFL-FAQ.txt (2026-11)
- Poly Haven licence (CC0, no claiming authorship): https://polyhaven.com/license (2026-11)
- OpenGameArt FAQ (GPL art advice, per-asset licences): https://opengameart.org/content/faq (2026-11)
- Fab licences and pricing (CC BY free and Standard licence types): https://dev.epicgames.com/documentation/fab/licenses-and-pricing-in-fab (2026-11)
- Unity support — Asset Store assets in other engines: https://support.unity.com/hc/en-us/articles/34387186019988-Can-I-use-assets-from-the-Asset-Store-with-other-engines (2026-11)
- Envato Elements licence terms: https://help.elements.envato.com/hc/en-us/articles/360000628966-License-Terms (2026-11, contradictory on cancellation)
- Pixabay IP guidance (Content ID warning): https://pixabay.com/service/faq/ (2026-11)
- Recraft ownership: https://www.recraft.ai/docs/plans-and-billing/commercial-rights-and-ownership (2026-11)
- Leonardo commercial use: https://www.leonardo.ai/news/can-you-use-ai-generated-images-commercially (2026-11)
- Midjourney plans (>$1M revenue rule, Stealth on Pro/Mega): https://docs.midjourney.com/hc/en-us/articles/27870484040333-Comparing-Midjourney-Plans (2026-11)
- OpenAI Terms of Use (you own output): https://openai.com/policies/terms-of-use/ (2026-11)
- Roblox Creator Store rules: https://create.roblox.com/docs/production/creator-store (2026-11)
- Megascans free again on Fab, AI training permitted (fetched 2026-12-01): https://digitalproduction.com/2026/11/13/quixel-megascans-free-again
- Unity Asset Store AI-training restriction (searched 2026-12-01): https://support.unity.com/hc/en-us/articles/16455448218516-Can-I-use-assets-to-train-AI-models , https://unity.com/legal/as-terms
- Suno/Udio settlements and terms changes (searched 2026-12-01): see sources in [[Sound Effects and Music Sources and Licences]]
- Font Awesome 7 free licence split (searched 2026-12-01): https://github.com/FortAwesome/Font-Awesome/blob/7.x/README.md
- US DMCA §512: https://www.copyright.gov/512/ ; EU Digital Services Act: https://digital-strategy.ec.europa.eu/en/policies/digital-services-act-package (from knowledge, 2026-12)

## Related
- [[Free Game Assets & Licences]] · [[Icon Libraries]] · [[Fonts & Typography]] · [[Sound Effects and Music Sources and Licences]]
- [[AI Tools for Devs & Artists]] · [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] · [[Photo and Illustration Libraries]] · [[Paid Icon and UI Kits]] · [[Voice-Over and TTS Licensing]]
- [[Open Source, Closed Source and Licences]] · [[Legal and Ops for Indie Software]] · [[Monetisation Policy, Safety and Age Rules]]
- [[Dependency and Supply-Chain Hygiene]] · [[Release Readiness Checklist - Any App]] · [[Free Models, Plugins and Backdoors - Staying Safe]]
- [[Tools & Assets MOC]]
