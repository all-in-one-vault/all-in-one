---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, marketing, thumbnails, icons, game-page, discovery]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Everything for a Roblox game page as of 2026-11: icon and thumbnail sizes and formats, what makes players click and stay, Roblox's built-in thumbnail personalisation (its A/B-style test), video thumbnail rules, titles and descriptions that work with semantic search, localised icons, and using AI art within Roblox's rules."
use-when: ["making or redesigning a Roblox game icon or thumbnails", "testing which thumbnail gets more plays", "writing a Roblox game title and description", "a game's play-through rate is low or impressions dropped after an art change", "using AI image tools for Roblox promo art"]
stack: [roblox, luau]
level: beginner
---

# Thumbnails, Icons and the Game Page

> [!summary] TL;DR
> - **Icon**: square, at least **512 × 512**; Roblox shows it as small as **~150 × 150**, so one big subject with strong contrast. One icon per language (locale) is possible.
> - **Thumbnails**: **16:9**, ideally **1920 × 1080**, under **3 MB**; up to **10** images or videos per game. A **custom** thumbnail is required to get Home recommendations.
> - **Testing**: activate **2–5 thumbnails** and Roblox's **thumbnail personalisation** shows each player the one most likely to work for them (a multi-armed bandit, not a classic A/B test). Roblox reported an average **+8.5%** qualified play-through rate in testing. There is no official icon test (as of 2026-11-28).
> - What converts: **the core verb visible** (stealing, growing, surviving), avatars in action, a clear focal point, honest gameplay. Misleading art raises bounce, which hurts ranking more than a low click rate.
> - Title = the fantasy + verb ("Grow a Garden"). Description = two lines of what you do, then updates and codes. AI art is usable if it's accurate and passes moderation — but keep it honest and on-style.

## Use this note when
- You're about to publish or relaunch a game page.
- Play-through rate (impressions → plays) is low, or bounce is high after a new thumbnail.
- You want to run a thumbnail test.
- Read instead: [[Discovery and the Algorithm]] for how ranking works and the launch plan; [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]] for off-platform promotion and ad creatives; [[Localisation of Roblox Games]] for translating the game itself.

## The specs (checked 2026-11-28)

| Asset | Spec | Notes |
|---|---|---|
| Icon | Square, at least 512 × 512 px | Shown down to ~150 × 150; must pass moderation; one per locale |
| Image thumbnail | 16:9, ideally 1920 × 1080; .jpg, .gif, .png, .tga, .bmp; under 3 MB | Stretched to 16:9 if you upload another ratio — always export 16:9 |
| Video thumbnail | Free, quota of **3 uploads per month**; rejected uploads count | Not shown on Xbox, PlayStation or VR headsets |
| Auto-generated thumbnail | From Studio's camera at the last publish | Not enough for Home recommendations — upload custom art |
| Max per game | Up to **10** images or videos | Personalisation uses 2–5 active ones |
| Ads Manager creatives | Up to 10 thumbnails per campaign, 16:9 | Separate from the game page set |
| Game pass / product icons | Up to 512 × 512; .jpg, .png, .bmp | Seen in shop prompts and the store tab |

**Safe area**: player-count and other overlays can cover the **bottom** of a thumbnail. Keep essential elements and text out of the bottom band.

## What makes a thumbnail convert

Conversion on Roblox has two steps: **impression → click/play** (play-through) and **play → stay** (bounce, session length). A thumbnail that wins clicks but disappoints loses on the second, more important step ([[Discovery and the Algorithm]]).

### The rules that keep coming up
1. **Show the verb.** A player stealing, a plant growing huge, a team at a campfire at night, a ragdoll flying. If someone can't say what you *do* from the image, redo it.
2. **One focal point.** One character or object at large scale, background simplified or blurred.
3. **Avatars in action.** Roblox players look for other players having fun. Use expressive poses (posed avatars rendered in Studio or Blender).
4. **High contrast and saturated colour**, but not the same colours as the genre leader. Distinct beats loud.
5. **Readable at phone size.** Check at about 480 px wide (a phone Home tile) and the icon at 150 px.
6. **Little or no text.** If any, 1–3 words, huge, top or middle (not bottom). Text over gameplay is allowed on images; on video thumbnails text should be sparse and only describe gameplay.
7. **Honest.** Show things that are actually in the game at the quality players will see.
8. **Rarity and stakes.** A glowing rare item, a big number, a giant boss — the moment people would clip.

### Icon vs thumbnail jobs
| | Icon | Thumbnail |
|---|---|---|
| Seen | Everywhere (search, lists, continue playing) | Home, game page, sponsored |
| Job | Be recognisable and memorable | Show the fun and the fantasy |
| Content | Your mascot/item + simple background | A scene: action, players, stakes |
| Change often? | Rarely — players learn it | Yes, with updates and events |

### Title
- Says the fantasy + verb: "Grow a Garden", "Steal a Brainrot", "99 Nights in the Forest", "Dead Rails". Search is semantic, so descriptive words help ("Lava Tower Obby").
- Short (2–5 words). Readable on a phone list.
- Update/event tags like "[UPDATE]" or "[HALLOWEEN]" in the title are common practice; only use them when the update is real and remove them after.
- Don't stuff keywords or use another game's name.

### Description
- **First two lines** = what you do and why it's fun. Most players never expand the rest.
- Then: current update, how to play in 3 bullets, codes (if you use them), community link (Roblox community/group).
- No off-platform links in the description text; use the **Social Links** section, which only shows to age-checked 13+ users (see [[Building a Roblox Community - Groups, Discord and Update Cadence]]).
- Keep it accurate after each update — "Updated 2026-11-28: new winter seeds".

### The rest of the page
- **Genre** set accurately (sets expectations; doesn't rank you).
- **Maturity label** from the questionnaire ([[Monetisation Policy, Safety and Age Rules]]).
- **Devices** you've tested.
- **Server size** that suits the genre.
- **Badges**: a few early, easy badges show players there are goals.
- **Store tab**: passes with clear icons and names ("2× Coins", not "Pass 1").
- **Events & updates**: up to 10 ongoing or upcoming events show on the game page; players can opt in to a notification when an event starts.
- **Thumbnail alt text** can be set for accessibility.

## Testing thumbnails: personalisation

Roblox's built-in tool (live since late 2024, refined in 2025) works like this:
- Activate **2 or more** thumbnails (the setup suggests **2–5**). With one active thumbnail, everyone sees that one.
- Roblox shows each thumbnail to a random set of users, then gives more impressions to the best performer **for each group of users**, while still giving the others a little traffic. It's a multi-armed bandit, so there may be more than one "winner".
- Roblox reported an **average +8.5% qualified play-through rate** during testing, with some games seeing up to +50%.
- The **Thumbnail Performance** table shows impressions, qualified plays, average playtime and play-through rate per thumbnail.
- A 2025 update made personalisation **remember your existing winning thumbnails** when you add new ones.

### How to run a good test
1. Make **3–5 genuinely different concepts**, not five colour variants: e.g. (a) close-up of the rare item, (b) players mid-action, (c) the base/world from above, (d) a funny fail.
2. Activate them together after a major update.
3. Wait at least a week (more if you have few impressions). Look at play-through **and** average playtime — a thumbnail with high clicks but short playtime is overpromising.
4. Retire clear losers; keep 2–5 active rather than picking a single winner (Roblox recommends keeping multiple active).
5. Repeat with each big update and seasonal event.

### What you can't test (yet)
- **Icons**: no official A/B or personalisation tool for icons as of 2026-11-28; developers have requested one on the DevForum. Change icons rarely and compare week-over-week metrics instead (noisy).
- **Titles**: no built-in test. Change rarely.
- In-game changes (prices, onboarding, store visibility) can be tested with **Creator Hub Experiments** and configs — see [[Pricing Robux Products and DevEx Maths]].

## Video thumbnails: the rules

Allowed: varied camera angles, minor post-processing, curated highlight sequences, in-game UI text, overlaid logos/branding, music from Roblox's catalogue.

Not allowed:
- Gameplay, UI or interactions **not actually in the game**.
- Graphics enhanced beyond what players will see.
- Real-life footage or other external content.
- Voice-overs, narration, voice chat, or music with lyrics.
- Ads, promotions or subjective claims ("BEST GAME EVER").

Keep videos short, start with the most exciting moment, and remember console/VR players see the image thumbnails instead.

## Using AI art within Roblox's rules

What we know (as of 2026-11-28):
- Roblox's thumbnail and icon docs **don't ban AI-generated images**. Every image goes through moderation against the Community Standards and Terms of Use, and must be relevant and not misleading.
- Roblox itself offers **Gen AI Creatives** in Ads Manager (announced 24 Jul 2026): 100 prompts per day at no cost, up to three options per prompt, and you can upload your own game assets as visual references so the output matches your game.
- Roblox's updated Terms of Use (effective 30 Apr 2026) include AI disclosure requirements in some cases; a DevForum thread ties this to AI chat features in experiences. Whether this applies to thumbnails is **unverified**.
- Some players and developers dislike obvious AI art; a public petition asked Roblox to ban AI thumbnails (advocacy, not policy).

Practical rules:
1. **Start from your real game.** Pose avatars and props in Studio, render or screenshot them, then use AI tools for background, lighting, effects and cleanup. The result stays accurate.
2. **No elements that aren't in the game** (creatures, weapons, locations, art quality).
3. **No real brands, celebrities, copyrighted characters or other games' mascots**, even if the AI makes them easily.
4. **Fix the tells**: hands, extra fingers, garbled text, wrong Roblox avatar proportions.
5. **Consistency**: the icon, thumbnails and in-game UI should look like one game.
6. Keep the source files; you'll make event variants every few weeks.

## Localised icons and thumbnails
- You can set **one icon per locale** and localised thumbnails. If your game is big in a language (Portuguese, Spanish, Indonesian are common Roblox markets), a localised icon with translated text (if any) can help. See [[Localisation of Roblox Games]].
- Roblox ran an experiment in 2024 that auto-translated text in icons and thumbnails; developers reported low-quality results. Another reason to keep text minimal.

## Worked example

**Redesigning the page for a grow-a-style game, "Moon Orchard".** Before: an auto-generated thumbnail of an empty map, icon with the game title in small text, description starting with "Welcome to my game!!!". Play-through rate was low and Home impressions were nearly zero (no custom thumbnail).

1. **Find the clip moment.** Playtest notes show players shout when a **Moon Melon mutation** glows during the night event. That's the hero moment.
2. **Icon brief**: one giant glowing melon with a smiling face, purple night background (`#2B1B4D`) with a yellow-green glow (`#C6FF4A`), thick dark outline. No text. Checked at 150 × 150: still reads as "glowing fruit".
3. **Thumbnails (5 concepts, 1920 × 1080, under 3 MB)**:
   - A: Close-up of an avatar holding the glowing Moon Melon, shocked face.
   - B: Three friends' avatars in a garden at night, meteor shower overhead (the weekly event).
   - C: Top-down of a full orchard, numbers popping ("+2,500").
   - D: A neighbour sneaking into a garden at night (social tension) — only because the game has a light "visit and water" mechanic, not stealing.
   - E: Before/after split: tiny seed vs huge tree.
   All poses rendered in Studio, background lighting improved with an image tool, no elements that aren't in-game, nothing important in the bottom 15%.
4. **Title**: "Moon Orchard" → "Grow a Moon Orchard" (verb + fantasy; searchable).
5. **Description**: "Plant magic seeds that grow even while you're away. Catch the nightly Moon Shower for rare glowing mutations! / New: Winter Seeds (updated 2026-11-28) / Codes: see our community."
6. **Activate A–E** under thumbnail personalisation; video thumbnail of the mutation reveal with catalogue music (no lyrics, no voice).
7. **After 10 days**: A and B had the best play-through; C had high clicks but the shortest playtime (overpromised busy gardens a new player can't have). E was lowest. Kept A, B, D; replaced C and E with two new concepts for the next update.

Measure in Creator Hub: Thumbnail Performance table, plus the Home Recommendations acquisition dashboard ([[Discovery and the Algorithm]]).

## What great looks like

Score each asset before uploading. A page is ready when every row passes.

| Check | Pass |
|---|---|
| 1-second test | Someone who has never seen the game says the core verb ("you steal", "you grow", "you survive the night") after one second at phone size |
| Squint test | Blur the image (or view at 150 px): one subject still stands out from the background by both **value** (light vs dark) and **hue** |
| Honesty | Every object, effect and avatar style in the art exists in the game at that quality; a new player can reach the shown moment in the first 15 minutes, or the art shows a clearly "late game" goal |
| Distinct | Put it next to the top 3 games of the genre: it doesn't use the same dominant colour or the same layout |
| Safe area | Nothing important in the bottom ~15% or the top-right corner (badges and overlays vary by surface) |
| Set coverage | 3–5 active thumbnails covering different motivations: **reward** (rare item), **social** (friends together), **mastery** (big number/boss), **humour** (a fail) |
| Page copy | First 2 description lines explain the fun with the verb; update line dated; no off-platform links in the text |
| Technical | 1920 × 1080, sRGB, under 3 MB, PNG for flat art or high-quality JPG for renders; icon 512 × 512 or larger |

## Composition recipes

| Recipe | Layout | Works for |
|---|---|---|
| **Hero + reaction** | Big item or creature on one third, avatar with a shocked face on the other third | Collect/steal/grow games, rare drops |
| **Before/after split** | Diagonal split: weak start vs strong end, an arrow or number between | Tycoons, simulators, upgrade games |
| **Threat in the dark** | Bright campfire or flashlight in the lower middle, monster silhouette or eyes in the darkness behind | Horror, survival (99 Nights-style) |
| **Mid-action freeze** | Two avatars clashing, motion lines, impact VFX at the centre | Battlegrounds, PvP, combat |
| **Group shot** | 3–5 avatars in a lineup or around a table, one doing something silly | Party games, roleplay, social hangouts |
| **Map from above** | Isometric view of a busy base or obby course with a path drawn | Obby, tower defense, building games |

Rules of thumb: subject fills 40–60% of the frame height; the face (or the "eyes" of a creature) sits on an upper third line; rim light the subject so it separates from the background; push saturation in the subject, not the background.

## Code: a Studio photo booth for posed renders

Rendering real avatars from the game keeps the art honest. This **command-bar** script (Studio, edit mode) loads an avatar by UserId, poses it with an animation frame, sets dramatic lighting and points the camera. Then take the screenshot (or use a high-resolution capture tool) and finish in an image editor.

Not run — check before use. Uses `Animator:StepAnimations`, which is plugin/command-bar only.

```lua
--!strict
-- Paste into the Studio command bar in an empty "PhotoBooth" place.
local Players = game:GetService("Players")
local Lighting = game:GetService("Lighting")

local USER_ID = 1                      -- a test account or a teammate who agreed to be shown
local ANIMATION_ID = "rbxassetid://0"  -- a pose/emote animation your group owns
local POSE_TIME = 0.6                  -- seconds into the animation to freeze

local rig = Players:CreateHumanoidModelFromUserId(USER_ID)
rig.Name = "HeroAvatar"
rig:PivotTo(CFrame.new(0, 3, 0) * CFrame.Angles(0, math.rad(200), 0))
rig.Parent = workspace

local humanoid = rig:FindFirstChildOfClass("Humanoid") :: Humanoid
local animator = humanoid:FindFirstChildOfClass("Animator") or Instance.new("Animator", humanoid)
local anim = Instance.new("Animation")
anim.AnimationId = ANIMATION_ID
local track = (animator :: Animator):LoadAnimation(anim)
track:Play(0)
track:AdjustSpeed(0)
track.TimePosition = POSE_TIME
;(animator :: Animator):StepAnimations(0)  -- apply the frozen pose in edit mode

-- Dramatic, readable lighting
Lighting.ClockTime = 19.5
Lighting.Brightness = 3
Lighting.ExposureCompensation = 0.3
local cc = Lighting:FindFirstChildOfClass("ColorCorrectionEffect") or Instance.new("ColorCorrectionEffect", Lighting)
;(cc :: ColorCorrectionEffect).Saturation = 0.25
;(cc :: ColorCorrectionEffect).Contrast = 0.15

-- Rim light behind the subject so it separates from the background
local rimPart = Instance.new("Part")
rimPart.Anchored = true
rimPart.Transparency = 1
rimPart.CanCollide = false
rimPart.Position = Vector3.new(0, 6, 6)
rimPart.Parent = workspace
local rim = Instance.new("SpotLight")
rim.Face = Enum.NormalId.Front
rim.Brightness = 8
rim.Range = 20
rim.Angle = 60
rim.Color = Color3.fromRGB(198, 255, 74)
rim.Parent = rimPart
rimPart.CFrame = CFrame.lookAt(rimPart.Position, Vector3.new(0, 4, 0))

-- Camera: low angle, long-ish lens for a heroic look
local cam = workspace.CurrentCamera
cam.FieldOfView = 40
cam.CFrame = CFrame.lookAt(Vector3.new(4, 3.5, -9), Vector3.new(0, 4.2, 0))
print("Photo booth ready: resize the viewport to 16:9 and capture.")
```

Tips: set the Studio window to a 16:9 viewport (or a 1920 × 1080 window) before capturing; hide UI with the View tab toggles; use a plain sky or a big blurred backdrop part so the subject pops. Only show other people's avatars with their permission; a group test account is the simplest choice.

## Brief template for an artist or an AI image tool

```text
Game: <name> — <one-line fantasy + verb>
Asset: thumbnail 1920x1080 (16:9) | icon 512x512
Concept: <recipe from the table, e.g. Hero + reaction>
Subject: <exact in-game item/creature/avatar, attach 2-3 Studio renders>
Emotion: <shock | joy | fear | triumph>
Palette: subject <#hex>, background <#hex>, glow/accent <#hex>
Must include: Roblox avatar proportions as in the renders; the item exactly as in game
Must NOT include: text in the bottom 15%, other games' characters, real brands,
  creatures/weapons/locations not in the game, realistic humans
Deliver: layered source (PSD/KRA/XCF) + PNG export, sRGB
```

When using an AI tool, feed it the real Studio renders as references and only let it change background, lighting and effects. Check hands, faces, avatar joints and any text before upload.

## Genre cheat sheet

| Genre | Thumbnail that tends to work | Icon that tends to work |
|---|---|---|
| Steal/collect trend games | The rarest character with a shocked avatar; big rarity glow | The mascot character's face, huge, bright outline |
| Grow/farm | A giant or glowing crop next to a tiny avatar | One iconic crop or seed with a face |
| Horror/survival | Light vs darkness with a hidden threat; group of friends | The monster's eyes or a lantern |
| Battlegrounds | Two fighters mid-hit with impact VFX | One fighter's silhouette with a signature move |
| Obby | Avatar mid-jump over lava with the course behind | A bright stage platform or a cartoon "difficulty" face |
| Tycoon | Before/after base, huge money number | The main product/machine |
| Party/social | Group shot with one funny moment | A recognisable prop (microphone, couch, dice) |

See [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] and [[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]] for the gameplay side.

## Live-ops thumbnail calendar

| When | Action |
|---|---|
| Launch | 3–5 concepts active; icon final |
| Every major update (every 1–3 weeks for trend games) | Add 1–2 thumbnails showing the new thing; retire the worst performer; update the description's dated line |
| Seasonal event (Halloween, winter, summer, Lunar New Year) | Event-skinned versions of the best 2 thumbnails; optional event icon variant for the event weeks only, then switch back |
| Monthly | Read the Thumbnail Performance table: play-through **and** average playtime per thumbnail |
| After a big drop in Home impressions | Check moderation status of every image; check that a custom thumbnail is still active |

Roblox's RDC 2026 roadmap lists **Play on the Web** (late 2026): sharing the game's details-page URL lets people start the game in Chrome without installing (checked 2026-12-01). That makes the details page itself a landing page for links from TikTok and Discord, so the first two description lines and the first thumbnail matter even more.

## Second worked example: a battlegrounds game page

"Shard Clash" (2v2 battlegrounds) had good retention but a low play-through rate. Its thumbnail was a wide arena shot with tiny fighters.

1. **Hero moment** from playtests: the ultimate move that freezes the opponent in crystal.
2. **Thumbnails**: A — two fighters mid-hit, crystal burst in the centre (Mid-action freeze). B — four friends' avatars posing with their move-set colours (Group shot). C — a fighter with a giant combo counter "x42" (mastery). D — an opponent frozen in crystal, cartoon shocked face (humour).
3. **Icon**: one fighter's silhouette in a crystal-blue rim light against dark red; no text.
4. **Description**: "Pick a crystal fighter and chain combos to freeze your rivals. 2v2 ranked and casual every 3 minutes. / New 2026-12-01: Frost Monk fighter."
5. **Result to look for** after 10 days: A or D usually leads play-through; check C's playtime — "mastery" art can attract players who leave when they can't do 42 hits on day one.

The same principles (one subject, show the verb, honest screenshots) apply to app store listings: see [[App Store Optimisation]] and [[Store Listing and Screenshots for a Gaming Utility]].

## Common AI mistakes
- **Generating a thumbnail with realistic humans or non-Roblox characters.** Roblox thumbnails should show Roblox avatars as they look in the game.
- **Putting the game title in big text across the bottom** — overlays cover it and the title is already shown under the tile.
- **Writing descriptions that start with "Welcome to my game"** or list credits first. Lead with the verb.
- **Advising "A/B test with 50/50 traffic"** — Roblox's tool is a bandit; read results per thumbnail, keep several active.
- **Suggesting icon swaps every update** — the icon is the brand; change thumbnails instead.
- **Using copyrighted music in video thumbnails** — only Roblox catalogue audio without lyrics.

## Checklist
- [ ] Icon at least 512 × 512, one subject, readable at 150 × 150, distinct colours
- [ ] 3–5 custom 16:9 thumbnails, 1920 × 1080, under 3 MB, real gameplay
- [ ] Nothing important in the bottom band (overlays)
- [ ] Personalisation active (2+ thumbnails)
- [ ] Optional video thumbnail that follows the rules (no voice, no lyrics, no fake gameplay)
- [ ] Title has the verb/fantasy; no other game's name
- [ ] First two description lines explain the fun
- [ ] Description dated and updated with each update
- [ ] Maturity questionnaire, genre, devices, server size set
- [ ] Pass and product icons clear and named by benefit
- [ ] AI-assisted art checked for accuracy, brands, and tells

## Pitfalls

| Pitfall | Fix |
|---|---|
| Relying on the auto-generated thumbnail | Upload custom art — needed for Home impressions |
| Copying the genre leader's look | Distinct colours and composition; copycat art reduces discoverability |
| Clickbait (things not in the game) | Honest art; check playtime per thumbnail |
| Text at the bottom hidden by overlays | Keep text top/middle, or none |
| Icon detail that vanishes at small size | Test at 150 × 150; simplify |
| Five near-identical variants in a test | Test different concepts |
| Changing the icon every week | Players recognise icons; change rarely |
| Video with narration or a licensed song | Use catalogue music without lyrics; no voice |
| Uploading non-16:9 images | Export 16:9 to avoid stretching |
| AI art with fake features or brands | Start from real renders; check every element |

## FAQ

**What size should my Roblox icon be?**
At least 512 × 512 pixels, square. Preview it at about 150 × 150.

**What size are Roblox thumbnails?**
16:9, ideally 1920 × 1080, under 3 MB. Up to 10 per game.

**Does Roblox have thumbnail A/B testing?**
It has **thumbnail personalisation**: activate 2–5 thumbnails and Roblox shows each player the one that works best for players like them, with a performance table. It's bandit-style, not a classic 50/50 A/B test.

**Can I A/B test my icon?**
Not officially as of 2026-11-28.

**Can I use text on thumbnails?**
On images, yes, but keep it short and away from the bottom. On video thumbnails, text should be sparse and only describe gameplay.

**Can I use AI to make thumbnails?**
The docs don't forbid it; images must pass moderation and accurately show the game. Start from real in-game renders and don't add things the game doesn't have.

**How often should I change thumbnails?**
With every major update or event. Keep proven ones active alongside new ones.

**Why did my impressions drop after a new thumbnail?**
Possibly lower play-through, or the image failed moderation (check its status). Also check retention — ranking depends mostly on what players do after they click ([[Discovery and the Algorithm]]).

**Should I put "[UPDATE]" in my title?**
Only when there is a real update, and remove it after. Misleading tags raise bounce.

**Can I put real players' avatars in my thumbnail?**
Use your own, a group test account, or teammates who agreed. Don't feature random players or famous creators without permission.

**Which file format should I export?**
PNG for flat cartoon art, high-quality JPG for detailed renders, both sRGB at 1920 × 1080 and under 3 MB. Avoid GIF for stills.

**My game is for 16+ only right now — does the page still matter?**
Yes. Since 19 May 2026 new games are first shown to age-checked 16+ players and must pass an evaluation before reaching younger players ([[Your First Roblox Game in a Weekend]]); that early audience's play-through and playtime are what the evaluation sees.

## Unverified / changes fast
- Play on the Web (late 2026, Chrome, via the details-page URL) — announced at RDC 2026; rollout date and which games qualify are **unverified**.
- Genre cheat sheet and composition recipes are patterns from top-chart games, not Roblox guidance.
- Whether AI-disclosure terms (Terms of Use, 30 Apr 2026) cover thumbnails — **unverified**.
- Icon testing tool — not found; may launch later.
- Accepted icon file formats aren't listed on the icon page (game pass icons list .jpg/.png/.bmp).
- The +8.5% play-through lift is Roblox's average from its own testing; your result will differ.
- Title tag practices ("[UPDATE]") are community habits, not Roblox guidance.

## Real-world references
- [[Discovery and the Algorithm]] — ranking signals, page checklist, launch plan
- [[Localisation of Roblox Games]] — per-locale assets
- [[Roblox UI References]] — visual style references for UI and promo art
- [[3D Modelling & Blender for Roblox]] — rendering posed avatars for promo art
- Study the icons and thumbnails of the current top 20 on the Charts page at phone size: note subject size, colour, and how many show the core verb.

## Sources
- https://create.roblox.com/docs/production/publishing/thumbnails — specs, 10 max, video rules, personalisation, +8.5%, safe area (checked 2026-11)
- https://create.roblox.com/docs/production/publishing/experience-icons — 512 × 512, ~150 × 150 display, one per locale (checked 2026-11)
- https://devforum.roblox.com/t/live-now-personalize-your-thumbnails-to-attract-more-users/3257233 — personalisation launch (search result, 2026-11)
- https://devforum.roblox.com/t/thumbnail-personalization-now-remembers-your-existing-winning-thumbnails/3793665 — remembers winners (search result, 2026-11)
- https://devforum.roblox.com/t/icon-ab-testing/3274267 — icon testing request (search result, 2026-11)
- https://create.roblox.com/docs/production/monetization/game-passes — pass icon 512 × 512, formats (checked 2026-11)
- https://devforum.roblox.com/t/leveling-up-ads-manager-with-new-features/4755120 — Gen AI Creatives, 24 Jul 2026 (checked 2026-11)
- https://create.roblox.com/docs/production/promotion/ads-manager — 10 thumbnails per campaign (checked 2026-11)
- https://devforum.roblox.com/t/upcoming-icon-thumbnail-translation-experiment/3105942 — 2024 translation experiment (search result, 2026-11)
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — Play on the Web via details-page URL, late 2026 (checked 2026-12-01)
- https://create.roblox.com/docs/reference/engine/classes/Animator — `StepAnimations` for posing rigs outside play mode (plugin security; from general knowledge, re-check)

## Related
- [[Roblox Development MOC]]
- [[Discovery and the Algorithm]]
- [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]]
- [[Making a Roblox Trend Game Fast]]
- [[Your First Roblox Game in a Weekend]]
- [[Localisation of Roblox Games]]
- [[Sleek Game and Roblox UI References]]
- [[App Store Optimisation]]
- [[Animation and VFX in Roblox]]
