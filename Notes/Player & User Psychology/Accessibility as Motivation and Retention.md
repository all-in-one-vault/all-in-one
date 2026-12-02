---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [psychology, accessibility, retention, games, desktop, roblox]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "Why accessibility settings widen and keep audiences: the competence and autonomy psychology behind them, the curb-cut effect, real usage data (Ubisoft subtitles 95% left on, The Last of Us Part II's top-10 settings, Forza's Blind Driving Assists), the Game Accessibility Guidelines and Xbox Accessibility Guidelines, which settings players use most, and how to apply it in a desktop utility, web app and Roblox game."
use-when: ["deciding which accessibility settings to ship first", "arguing that accessibility is worth the time on a small project", "designing a settings or first-run screen with accessibility presets", "making a Roblox game playable on phones, with colour blindness or without sound", "making a tray utility usable by keyboard, screen reader or high-contrast users"]
stack: [games, roblox, luau, wpf, winui, web]
level: intermediate
---

# Accessibility as Motivation and Retention

> [!summary] TL;DR
> - Accessibility is a **retention feature**: a player who cannot read the text, hear the cue or press the combo does not churn slowly, they quit in the first session. Settings restore **competence** and give **autonomy**, the two needs Self-Determination Theory ties to lasting motivation.
> - Most people who use accessibility settings are not disabled. **Ubisoft: about 95% of Assassin's Creed Odyssey players left subtitles on** when they were on by default; in Origins, off by default, about 60% turned them on. **The Last of Us Part II: 7 of the 10 most-used accessibility options were subtitle-related.**
> - Ship first: **subtitles on by default (with size and background), full control remapping, hold-vs-toggle, camera sensitivity and shake/motion-blur off, text size, colour-blind-safe signals (never colour alone), difficulty or assist options, presets at first launch.**
> - Use the **Game Accessibility Guidelines** (basic / intermediate / advanced) and the **Xbox Accessibility Guidelines** (23 guidelines, XAG 101–123, v3.2) as checklists; WCAG 2.2 AA for web and desktop UI.
> - Microsoft estimates **400–450 million players with disabilities** worldwide. Add temporary and situational limits (broken wrist, noisy bus, phone in one hand) and the audience is everyone some of the time.

## Use this note when

- You are prioritising settings for a game or app and need the "why" and the "what first".
- You need evidence that accessibility pays back on a small project.
- **Read instead:** the full how-to checklists → [[Accessibility Checklist]], [[Web Accessibility WCAG 2.2 AA]], [[Accessibility for Desktop Apps]], [[Accessibility Testing for Windows Apps]]; security-app specifics → [[Accessibility and UX of Security Apps]]; readable game input and HUDs → [[Game Input and Readability]]; settings menu layout → [[Save Systems and Settings Menus]].

## The psychology: why accessibility keeps people

### Self-Determination Theory

[[Player Motivation Models]] covers SDT (Deci and Ryan): lasting motivation comes from **competence**, **autonomy** and **relatedness**.

- **Competence**: you cannot feel skilled at something you cannot perceive or operate. A missed audio cue, unreadable text or impossible input timing reads to the player as "I'm bad at this", which is the fastest route to quitting.
- **Autonomy**: settings let people play their way. Celeste's Assist Mode (game speed, invincibility, infinite dash) is framed as the player's choice, with a note that the intended experience is hard but that every player is welcome. It removed the shame from adjusting.
- **Relatedness**: accessible games let people play **with** friends and family who have different abilities. Co-op and social games lose whole friend groups when one member cannot play.

### Fogg's B = MAP

Behaviour happens when **motivation**, **ability** and a **prompt** meet ([[Behavioural Science Cheat Sheet for Product Design]]). Accessibility raises **ability**: it makes the behaviour easier, so it happens at a lower motivation level. On day 1, when motivation is still fragile, that is what decides whether a session continues.

### The curb-cut effect

Named by Angela Glover Blackwell (Stanford Social Innovation Review, 2017): kerb ramps built for wheelchair users help parents with buggies, travellers with suitcases and cyclists. In software:

- Subtitles help people in noisy rooms, people with sleeping children, non-native speakers and anyone who missed a line.
- Remapping helps left-handed players, people with RSI and people with unusual keyboards.
- Reduced motion helps people with vestibular disorders and people who just get headaches.
- Large text helps everyone on a TV across the room or a small phone.

### The persona spectrum

Microsoft's Inclusive Design toolkit frames limits as **permanent, temporary or situational**: one arm (permanent), an arm injury (temporary), a new parent holding a baby (situational). Designing for the permanent case solves the other two.

### Trust and reputation

Accessibility is visible care. Players and parents notice, reviewers mention it, and sites like Can I Play That? review games specifically for it. A settings screen that respects people earns goodwill that shows up in reviews ([[App User Preferences and Reviews]]).

## Evidence and real examples

### Ubisoft subtitle telemetry

Ubisoft's accessibility team shared subtitle data in 2018–2019 (Ubisoft news posts and talks by David Tisserand, summarised in press):

| Game | Default | Result |
|---|---|---|
| Assassin's Creed Origins (2017) | Off | ~60% of players turned subtitles on (Ubisoft cited ~70% on PC) |
| Assassin's Creed Odyssey (2018) | On | ~95% left them on |
| Far Cry New Dawn (2019) | On | ~97% left them on (secondary summary) |
| The Division 2 (2019) | Off | ~50% had them on; ~75% turned them on at least once (secondary summary) |

**Lesson:** subtitles are a mainstream feature. Defaults decide behaviour (see the default effect in [[Behavioural Science Cheat Sheet for Product Design]]): on by default is the right call.

### The Last of Us Part II (Naughty Dog, 2020)

- **60+ accessibility settings**, with presets for vision, hearing and motor needs offered at first launch.
- Features include high-contrast display mode, text-to-speech for menus and on-screen text, audio cues for traversal and combat, navigation assistance that points the camera toward the objective, enhanced listen mode, skip-puzzle options and fine-grained difficulty sliders.
- Sony reported that **7 of the 10 most-used accessibility options were subtitle-related**.
- Lesson: presets lower the effort of finding settings; most usage still concentrates on a few mainstream options.

### Forza Motorsport (Turn 10, 2023): Blind Driving Assists

- Built over about two years with blind accessibility consultant Brandon Cole and other blind and low-vision players.
- Audio cues describe the car's position on track, upcoming corner type and braking points; screen narration has adjustable volume, pitch, speed and verbosity.
- Designed as **a set of individual assists, not one mode**, so players pick as few or as many as they want. Press coverage showed a blind player winning a race with it.
- Lesson: modular assists respect autonomy and help sighted players learning tracks too.

### Others worth knowing

- **God of War Ragnarök** (2022): 60+ options; widely cited alongside TLOU2 (from knowledge).
- **Xbox Adaptive Controller** (2018) and **PlayStation Access controller** (2023): hardware that only works if games support **full remapping**.
- **Accessible Games Initiative** (launched March 2025 by the ESA with major publishers): standard store tags such as "Clear Text", "Large and Clear Subtitles", "Playable Without Button Holds", "Save Anytime". Ubisoft published tags across its games in October 2026. Tags let players filter by need, so having the feature now affects discovery too.

## The guidelines

### Game Accessibility Guidelines (gameaccessibilityguidelines.com)

Written by studios, specialists and academics since 2012. Grouped into **basic** (cheap, high impact), **intermediate** and **advanced**, and by **motor, cognitive, vision, hearing, speech** and **general**. Start with every basic item.

### Xbox Accessibility Guidelines (XAGs)

**23 guidelines, numbered 101 to 123, version 3.2 (published 2023-06-08)**. They cover, among others: text display (101), contrast (102), additional channels for visual and audio cues (103), subtitles and captions (104), audio accessibility (105), screen narration (106), input (107), user interface navigation (112), difficulty options (114), photosensitivity (118), communication experiences (120), accessible customer support (122). Each one has a goal, scoping questions and examples. Useful even if you never ship on Xbox.

### WCAG 2.2 AA

For menus, websites and desktop UI: contrast 4.5:1 for body text, target size (2.5.8, minimum 24×24 CSS px), focus visible, no keyboard traps, timing adjustable (2.2.1). See [[Web Accessibility WCAG 2.2 AA]].

## Settings players use most

No single public dataset ranks all settings. Combining Ubisoft's and Naughty Dog's statements, platform guidance and community surveys (ranking below partly from knowledge, **unverified** as an order):

| Rank (approx.) | Setting | Why it matters | Default |
|---|---|---|---|
| 1 | **Subtitles and captions** (size, background, speaker names, sound captions) | Hearing, noise, language, attention | On |
| 2 | **Control remapping** (every action, every device) | Motor, handedness, adaptive controllers | Full remap available |
| 3 | **Camera and sensitivity** (invert, speed, acceleration off) | Motor, comfort | Sensible middle |
| 4 | **Difficulty and assists** (separate sliders for combat, puzzles, timing) | Competence, time-poor players | Normal, with easy change mid-game |
| 5 | **Motion comfort** (camera shake, motion blur, head bob, FOV) | Vestibular issues, headaches | Shake reduced, blur off or low |
| 6 | **Text and UI size** | Vision, TV distance, small phones | Readable at 1080p from a sofa |
| 7 | **Hold vs toggle** for sprint, aim, crouch; no rapid tapping | Motor fatigue, RSI | Offer both |
| 8 | **Colour-blind support** (not just filters: shapes, icons, labels) | ~1 in 12 men and 1 in 200 women have colour vision deficiency | Signals never rely on colour alone |
| 9 | **Audio mix** (separate volume for music, voice, effects; mono) | Hearing in one ear, cue clarity | Separate sliders |
| 10 | **Screen narration / text-to-speech** | Blind and low-vision, reading difficulty | Off, offered in first-run |

Colour-blind filters are used by fewer people than subtitles, but for the people who need them they decide whether the game is playable at all. Shapes plus colour fix it for everyone without a setting.

## How to apply it

### Desktop utility (focus timer, screenshot tool, 2FA app)

- **Keyboard first**: every action reachable without a mouse; global hotkeys remappable; no hotkey that clashes with common games (check [[Tray Startup Single Instance and Hotkeys]]).
- **Screen readers**: name every control (`AutomationProperties.Name` in WPF/WinUI), announce state changes (session started, capture saved) with a live region or `UIA` notification event.
- **Respect Windows settings**: high-contrast/contrast themes (`SystemParameters.HighContrast` in WPF), text scaling, "Animation effects" off (`UISettings.AnimationsEnabled`). Do not override them with a fixed dark skin.
- **Irony check for colour-heavy tools** (colour pickers, annotation tools, display utilities): your users care about colour, so do not use colour alone to show "active preset" or "recording on". Add an icon and a text label.
- **Security tools (2FA app, password manager)**: auto-lock and clipboard-clear timers must be adjustable (WCAG 2.2.1); an app that locks every minute blocks people who type slowly. Large readable code or password display in a monospace font with optional spaced grouping ("123 456"), and character-type colouring only **in addition to** shape.
- **First run**: one screen with "Larger text", "Reduce motion" and "Keyboard tips" toggles. See [[First-Time User Experience]].

### Web app

- Follow [[Web Accessibility WCAG 2.2 AA]]. Respect `prefers-reduced-motion`, `prefers-contrast` and user font size (use `rem`).
- Captions on every video, including marketing and onboarding clips.
- Session timeouts with a warning and "extend" button.

### Roblox game

- **Phones are most of the audience**: buttons at least 44×44 px equivalent, inside the safe area, reachable with thumbs; avoid rapid-tap mechanics or offer an auto-click setting.
- **Colour-blind-safe rarity**: pair colours with icons, borders, labels or patterns. Common rarity palettes (grey, green, blue, purple, gold) collapse for some colour vision types; test with a simulator ([[Colour & Palette Tools]]).
- **Read the player's settings**: `GuiService.ReducedMotionEnabled` and `GuiService.PreferredTransparency` reflect the Roblox app's settings; `GuiService.PreferredTextSize` exists for text scaling (exact availability **unverified**). Use them to cut tweens, screen shake and see-through panels.
- **Sound is often off** on phones and at school: every audio cue needs a visual (damage direction indicator, boss wind-up glow).
- **Text**: avoid tiny `TextScaled` labels; set `UITextSizeConstraint` minimums; keep reading short (many players are young or reading a second language, see [[Localisation and Cultural Differences in Motivation]]).
- **Settings menu**: camera shake, music volume, SFX volume, graphics quality, hold-to-sprint, text size. Save them in the player profile ([[DataStores, Session Locking and ProfileStore]]).

Luau sketch (not run in Studio; check property names in the current API reference):

```lua
local GuiService = game:GetService("GuiService")

local function shouldReduceMotion(): boolean
	local ok, value = pcall(function()
		return GuiService.ReducedMotionEnabled
	end)
	return ok and value == true
end

local function shakeCamera(intensity: number)
	if shouldReduceMotion() or playerSettings.CameraShake == false then
		return -- skip, or replace with a brief screen-edge flash
	end
	-- normal shake code here
end
```

`playerSettings` is your own saved settings table.

### Mobile app or game (iOS and Android)

- **Dynamic text:** support iOS Dynamic Type and Android font scale up to at least 200%; layouts reflow rather than truncate.
- **Screen readers:** VoiceOver and TalkBack labels on every control; custom game UI exposes accessible names for menus at minimum.
- **Reduce motion:** read the OS setting and cut parallax, screen shake and auto-playing celebrations.
- **Touch targets:** at least 44×44 pt (Apple HIG) / 48×48 dp (Material); no rapid-tap or long-press-only mechanics without an alternative.
- **Haptics as a cue channel**, never the only one; make them switchable.

```swift
// SwiftUI: respect Reduce Motion and Dynamic Type. Not run — check before use.
struct RewardBurst: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @ScaledMetric(relativeTo: .title) private var iconSize: CGFloat = 48
    var body: some View {
        Image(systemName: "star.fill")
            .font(.system(size: iconSize))
            .scaleEffect(reduceMotion ? 1.0 : 1.3)
            .animation(reduceMotion ? nil : .spring(duration: 0.4), value: reduceMotion)
            .accessibilityLabel("Reward earned")
    }
}
```

```kotlin
// Jetpack Compose: read the system animator scale (0 = animations off). Not run — check before use.
@Composable
fun rememberReduceMotion(): Boolean {
    val context = LocalContext.current
    return remember {
        android.provider.Settings.Global.getFloat(
            context.contentResolver, android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f
        ) == 0f
    }
}
```

### Discord bot

Discord's client handles screen-reader support for messages, but bot output decides whether it is understandable.

- **Embeds:** put the key information in text fields, not only in images; screen readers read embed text but not text drawn inside images. Add alt text (`description` on attachments) for images the bot posts.
- **Buttons:** every button has a text label; emoji-only buttons ("✅" "❌") are read as emoji names. Use "Confirm" and "Cancel" with an emoji if you want.
- **Colour:** embed side colours are decorative; never encode state (pass/fail, rarity) by colour alone.
- **Time:** use Discord timestamps (`<t:UNIX:R>` and `<t:UNIX:F>`) so times render in each user's locale and time zone.
- **Timeouts:** component interactions that expire in 60 seconds disadvantage slow readers and switch users; allow several minutes for non-urgent choices and offer a slash-command alternative.
- **Plain language:** short sentences, no walls of ASCII tables (screen readers read every character).

### Cognitive accessibility (often missed)

- **Time pressure is a barrier.** Adjustable or removable timers for puzzles, quizzes and trades (WCAG 2.2.1 for UI; Game Accessibility Guidelines for gameplay). Applies to ADHD, dyslexia, anxiety and second-language players.
- **One thing at a time.** Progressive disclosure and a visible "what to do next" help everyone and especially players with attention or memory difficulties.
- **Consistent layouts and icons**; no surprise modal popups.
- **Save anytime and a recap** ("Previously…") help people who play in short or interrupted sessions.
- **Predictable notifications.** Surprise noises and vibrations are a barrier for some autistic users; make them switchable and consistent.

## What great looks like (accessibility acceptance checklist with targets)

| # | Check | Pass condition |
|---|---|---|
| 1 | First-run choices | Text size, reduce motion and subtitles (games) offered on the first screen, or OS settings detected and applied |
| 2 | Text | Body text contrast ≥ 4.5:1; readable at 200% text scale without clipping; minimum on-screen size ~24 px at 1080p for games viewed from a sofa |
| 3 | Input | Every action remappable (games) or keyboard-reachable (apps); no input that requires rapid tapping or holding without an alternative |
| 4 | Signals | Every colour-coded signal also has a shape, icon or label; every important sound has a visual cue |
| 5 | Motion | Shake, blur and flashing reducible; no more than 3 flashes per second |
| 6 | Time | Any timer that isn't essential to the challenge can be extended or turned off |
| 7 | Screen readers | Desktop/mobile: every control named; bot output readable as plain text |
| 8 | Testing | One full session each: keyboard-only, screen reader, 200% text, sound off, colour-blindness simulator |
| 9 | Measurement | First-session setting changes logged (opt-in); activation compared by settings group |

## Second worked example: accessibility pass on a Roblox obby

**Goal:** make an obby playable for phone players, colour-blind players and players without sound, without changing its difficulty identity.

| Area | Change | Why |
|---|---|---|
| Hazard colours | Kill bricks red **and** striped with a skull decal; safe pads green **and** a checkmark | ~1 in 12 men have colour vision deficiency |
| Moving-platform timing | Optional "Assist" toggle slows moving hazards by 25%; no badge removed for using it; leaderboard shows a small assist icon instead | Competence without shame (Celeste framing) |
| Checkpoints | Every 30–60 s of play; "skip stage" after 10 failures, earnable rather than sold | Prevents rage-quit; avoids paid skips for kids |
| Mobile controls | Jump button 1.3× default size, moved inside the safe area; optional auto-jump on stage-edge (off by default) | Thumbs and small screens |
| Audio cues | Countdown beeps paired with an on-screen 3-2-1 | Many phone players play muted |
| Motion | `GuiService.ReducedMotionEnabled` respected: no camera shake on death, a fade instead | Vestibular comfort |
| Text | Stage names in 2–3 words with icons; minimum text size via `UITextSizeConstraint` | Young readers, second-language players |

**Measures:** stage-5 reach rate (activation) for mobile vs PC players (target: gap under 5 points), assist-toggle usage (if above ~30%, the default difficulty is too high), deaths per stage on the hardest stage before and after checkpoints, and D1 by device.

## Common AI mistakes with accessibility

- **Adding a colour-blind filter and calling it done.** Redundant shapes and labels fix more for more people.
- **Hard-coding colours and font sizes** that override OS high contrast and text scaling.
- **Emoji-only buttons in Discord bots** and images with text but no alt text.
- **Short component timeouts** that expire before slow readers finish.
- **Gating achievements or rewards behind "no assists".** It punishes the players accessibility is for.
- **Treating accessibility as a final polish task.** Retrofitting remapping and scalable UI is far costlier than building them in.

## Law and platform rules that touch accessibility (2026-11)

| Rule | Scope | What it means for a small developer |
|---|---|---|
| **European Accessibility Act** (Directive (EU) 2019/882) | Applies from **2025-06-28** to listed products and services, including e-commerce services, consumer computers and operating systems, e-books and some communication services. Games aren't a listed category as such, but in-game or web **shops selling to EU consumers** can fall under e-commerce (from knowledge; check scope with the national guidance) | A web store for a small desktop app should meet WCAG 2.1/2.2 AA-level expectations (EN 301 549) |
| **US CVAA** (21st Century Communications and Video Accessibility Act) | Advanced communications services in games (text/voice chat) must be accessible, enforced by the FCC since 2019 for games (from knowledge) | Matters only if you build your own chat; on Roblox the platform handles chat |
| **UK Equality Act 2010** | Duty not to discriminate in providing services, including reasonable adjustments | Low direct risk for a small app, but accessible design is the safe default |
| **Xbox / Microsoft Store** | Accessibility feature tags on store listings; XAGs as guidance | Tag features honestly on a Store listing ([[Store Listing and Screenshots for a Gaming Utility]]) |
| **Accessible Games Initiative tags** (launched 2025 by a group of publishers and platforms, from knowledge) | Shared tag names for accessibility features across stores | Use the same names in your changelog and store page |

## Worked example

**Accessibility pass for an example focus-timer tray app, built in WPF or WinUI 3.**

A focus timer leans on a visual countdown ring and on colour for "focus" versus "break", so it's easy to forget it needs to work for people with low vision, colour vision differences, motor limits or screen readers. Focus and time-management tools are often chosen by people who already rely on assistive settings (**plausible, not measured**), so these users may be a real part of the audience.

| Area | Change | Standard |
|---|---|---|
| Duration slider | Arrow keys move 1 minute, PageUp/PageDown 5 minutes, Home/End to min/max; value read out ("Focus length, 25 minutes") | WCAG 2.1.1 keyboard, 4.1.2 name/role/value; UI Automation `RangeValuePattern` |
| Preset list | Full keyboard navigation and visible focus ring; `AutomationProperties.Name` on every button | WCAG 2.4.7 focus visible |
| Colours | Session state shown with icon + text ("Focus", "Break"), not only red/green rings | WCAG 1.4.1 use of colour |
| High contrast | Respect Windows contrast themes; no hard-coded colours that vanish | Windows contrast themes |
| Text | Respect Windows text scaling; layout tested at 150% and 200% | WCAG 1.4.4 resize text |
| Animations | Respect "Animation effects" off in Windows settings; the countdown ring steps instead of sweeping; no flashing at session end | WCAG 2.3.1, 2.3.3 |
| Hotkeys | User-chosen hotkeys; avoid chords that need two hands; a tray-menu alternative for every hotkey | XAG-style remapping |
| Toasts | Toast text also in the tray tooltip for screen-reader users; toasts don't steal focus; session end has a sound **and** a visual cue | WCAG 1.1.1-style alternatives |
| First run | Asks "Bigger text?" and "Reduce motion?" only if Windows settings aren't already set | Presets at first launch |

**Events to track (opt-in, aggregated):**

| Event | Property | Question |
|---|---|---|
| `a11y_os_high_contrast` | on/off at launch | How many users run contrast themes? |
| `a11y_text_scale` | bucket (100/125/150/200%+) | Does the layout need to handle 200%? |
| `a11y_keyboard_only_session` | true if no mouse input | Are keyboard users finishing setup? |
| `preset_created` | input method | Do keyboard users create presets at the same rate? |
| `support_tag` | "can't read", "can't find", "screen reader" | Hidden churn reasons |

**Test plan:** one session with Narrator on and the mouse unplugged; one at 200% text scale; one in a Windows contrast theme; Accessibility Insights for Windows automated checks ([[Accessibility Testing for Windows Apps]]).

**Target:** keyboard-only and screen-reader users reach the first auto-apply at the same rate as mouse users. If they don't, the gap is a retention bug.

## Measuring the effect

- Log (opt-in or aggregate) which settings are changed in the first session, and the share of players with each setting on. A setting changed by 30%+ of players is a sign the default is wrong.
- Compare day-1 completion of the first objective with and without key settings on.
- Track review and support mentions of "can't read", "too small", "motion sick", "can't hear". They are churn reasons in disguise.
- See [[Measuring Retention for Desktop Utilities]] for private counting and [[Engagement Metrics and Benchmarks]] for definitions.

## Pitfalls

- **Hiding accessibility in a sub-menu nobody finds.** Fix: offer presets or the top three toggles at first launch, like TLOU2.
- **Subtitles that exist but are unreadable** (small, no background, no speaker name). Fix: XAG 104 sizes and a background box option.
- **Colour-blind filter instead of design.** Filters change the whole screen and help few types. Fix: redundant shapes, icons and labels.
- **"Easy mode" framed as shameful** (mocking text, lost achievements). Fix: neutral wording; Celeste's framing.
- **Remapping only some actions** or not menus. Fix: remap everything, including UI navigation.
- **Overriding OS settings** (forced fixed font size, ignoring high contrast). Fix: read and respect them.
- **Flashing effects** in Roblox VFX and trailers. Fix: follow XAG 118 and avoid more than three flashes per second.
- **Assuming accessibility is only for disabled users**, so it gets cut. Fix: the Ubisoft numbers show mainstream use.

## Checklist

- [ ] Subtitles on by default, resizable, with background and speaker names
- [ ] Every control remappable, including menus; hold-vs-toggle for held actions
- [ ] No information conveyed by colour alone
- [ ] Text size setting or readable default; contrast 4.5:1 for body text
- [ ] Camera shake, motion blur and flashing reduced or switchable
- [ ] Separate audio sliders; visual cue for every important sound
- [ ] Difficulty or assist options without shame
- [ ] First-run screen offers the key toggles or presets
- [ ] Desktop: keyboard navigation, screen-reader names, OS contrast and animation settings respected
- [ ] Roblox: touch targets sized for phones, reduced-motion setting honoured, rarity colours paired with icons
- [ ] Checked against Game Accessibility Guidelines basic list and relevant XAGs
- [ ] Web store checked against WCAG 2.2 AA if selling to EU consumers (European Accessibility Act)

## FAQ

**Which three settings give the most for a small game?**
Subtitles on by default (with size and background), text size or a readable default, and reduce motion/shake. Then full remapping.

**Is accessibility worth it on a tiny Roblox game?**
Yes, because most settings are cheap and many players use them. Ubisoft's data shows mainstream use (about 95% kept subtitles on when on by default). Phone players benefit from larger targets and text too.

**Does Roblox give me player accessibility settings?**
`GuiService` exposes reduced motion and preferred transparency (check the current API). Honour them and add your own in-game toggles.

**Should "easy mode" cost achievements?**
No. Neutral assists keep players without shaming them. Celeste's Assist Mode is the reference.

**What about colour-blind filters?**
Use redundant icons, shapes and labels first. A filter helps some types but changes the whole screen.

**Does the European Accessibility Act apply to my desktop app?**
Probably not to the app itself unless it's in a listed category, but an EU-facing web shop can count as an e-commerce service. Check the scope and aim for WCAG 2.2 AA anyway.

**How do I test with no budget?**
Narrator or NVDA, keyboard only, Windows contrast themes, 200% text scale, Accessibility Insights. On Roblox, test on a small phone in sunlight with sound off.

**How do I prove accessibility helps retention?**
Compare first-objective completion or activation by settings group, and watch support tags like "can't read". Large gaps are retention bugs.

**How do I make a Discord bot accessible?**
Text labels on buttons, key information as text (not inside images), alt text on images, Discord timestamps for times, generous component timeouts and a slash-command alternative to every button flow.

**Should an obby or platformer have an assist mode?**
Yes, as a neutral toggle (slower hazards, more checkpoints) that doesn't remove progress or badges. Mark assisted runs on competitive leaderboards rather than banning them.

## Unverified / changes fast

- Swift (`@ScaledMetric`, `accessibilityReduceMotion`) and Compose (`ANIMATOR_DURATION_SCALE`) snippets follow APIs as known on 2026-12-01; not compiled.
- Obby example targets and the ~24 px text guideline for TV distance are rules of thumb.
- Far Cry New Dawn and The Division 2 subtitle figures come from a secondary summary of social posts, not a Ubisoft article.
- The ranking of "settings players use most" beyond subtitles is from general sources and knowledge, not one dataset.
- Microsoft's estimate varies between "over 400 million" and "450 million" gamers with disabilities; no primary study found behind it.
- `GuiService.PreferredTextSize` availability and behaviour on Roblox.
- XAG version (3.2) may be updated; check the version history page.
- Accessible Games Initiative tag list may grow.
- European Accessibility Act scope for software and games, CVAA enforcement details and the Accessible Games Initiative launch year are from knowledge; check official guidance.
- The share of focus-timer users who rely on assistive settings is not measured anywhere found.

## Real-world references

- [[Accessibility Checklist]] and [[Accessibility Testing for Windows Apps]]: the how-to side.
- [[Reading List - Books for App and Game Developers]]: *The Design of Everyday Things* and UX books.
- [[Standards, RFCs and Specs Every App Developer Meets]]: WCAG and related standards.
- Game Accessibility Guidelines: https://gameaccessibilityguidelines.com/
- Xbox Accessibility Guidelines: https://learn.microsoft.com/en-us/gaming/accessibility/guidelines
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- European Accessibility Act, Directive (EU) 2019/882: https://eur-lex.europa.eu/eli/dir/2019/882/oj (URL from knowledge)
- Naughty Dog / Sony on The Last of Us Part II accessibility: https://sonyinteractive.com/en/news/blog/naughty-dog-blazes-the-trail-for-accessible-storytelling/

## Sources

- https://news.ubisoft.com/en-us/article/1etr8zW1Vo6XCeh0UM5KJO/how-ubisoft-is: Origins subtitle opt-in (~60%, ~70% PC) (seen 2026-11-28).
- https://news.ubisoft.com/en-us/article/349923/Accessibility-at-Ubisoft-Making-Games-For-Everyone: Ubisoft accessibility approach (seen 2026-11-28).
- https://www.newsledge.com/?p=10001751: Odyssey 95%, Far Cry New Dawn 97%, Division 2 figures (secondary; seen 2026-11-28).
- https://news.ubisoft.com/pl-pl/article/2yNenJ9AiK8BegTQyAMx91/every-ubisoft-game-with-accessible-games-initiative-tags: Accessible Games Initiative tags, 2026-10-13 (seen in search 2026-11-28).
- https://sonyinteractive.com/en/news/blog/naughty-dog-blazes-the-trail-for-accessible-storytelling/: TLOU2 60+ settings, 7 of top 10 subtitle-related (seen 2026-11-28).
- https://blog.playstation.com/2020/06/09/the-last-of-us-part-ii-accessibility-features-detailed: TLOU2 feature list and presets (seen in search 2026-11-28).
- https://news.xbox.com/en-us/2023/04/27/forza-motorsport-accessibility-features-blind-driving/: Forza Blind Driving Assists (seen 2026-11-28).
- https://learn.microsoft.com/en-us/gaming/accessibility/guidelines and https://learn.microsoft.com/ar-sa/xbox/accessibility/xag-version-history: XAG 101–123, 23 guidelines, v3.2 2023-06-08 (seen 2026-11-28).
- https://developer.microsoft.com/en-us/games/articles/2022/05/creating-for-everyone-how-to-make-more-accessible-games/: "over 400 million players with disabilities" (seen 2026-11-28).
- https://gameaccessibilityguidelines.com/: basic/intermediate/advanced structure (from knowledge and search summary).
- https://ssir.org/articles/entry/the_curb_cut_effect: Blackwell, The Curb-Cut Effect, 2017 (from knowledge).
- https://inclusive.microsoft.design/: persona spectrum (from knowledge).
- https://www.w3.org/TR/WCAG22/: WCAG 2.2 criteria (from knowledge).
- https://create.roblox.com/docs/reference/engine/classes/GuiService: ReducedMotionEnabled, PreferredTransparency (from knowledge, not re-checked).
- https://developer.apple.com/design/human-interface-guidelines/accessibility (44×44 pt targets; from knowledge) · https://m3.material.io/foundations/designing/structure (48 dp targets; from knowledge)
- https://discord.com/developers/docs/reference#message-formatting-timestamp-styles (Discord timestamp formatting; from knowledge)

## Related

- [[Accessibility Checklist]] · [[Accessibility for Desktop Apps]] · [[Web Accessibility WCAG 2.2 AA]] · [[Accessibility Testing for Windows Apps]]
- [[Player Motivation Models]] · [[First-Time User Experience]] · [[Retention Mechanics That Work]]
- [[Game Input and Readability]] · [[Save Systems and Settings Menus]] · [[Accessibility and UX of Security Apps]]
- [[Localisation and Cultural Differences in Motivation]] · [[Player & User Psychology MOC]]
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] · [[Sleek Mobile App UI References]]
