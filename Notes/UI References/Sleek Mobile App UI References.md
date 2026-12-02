---
created: 2026-11-30
updated: 2026-11-30
tags: [ui-reference, mobile-app, ios, android, liquid-glass, material-3]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "57 reference images of sleek, shipped mobile apps (Flighty, Opal, Oura, Copilot, Revolut, Airbnb, Linear, Craft, Duolingo and more) plus official iOS 26 Liquid Glass and Material 3 Expressive images, each with a written spec (layout, hex palette, type, components, SwiftUI/Compose/CSS rebuild hints)."
use-when: ["designing a premium-looking phone app home, chart or detail screen", "building iOS widgets, notifications or a Liquid Glass style toolbar", "adopting Material 3 Expressive shapes, sizes and motion on Android", "picking a dark or light palette that already looks finished", "making a health, finance, planner or social app look high-end"]
stack: [swiftui, jetpack-compose, widgetkit, css, tailwind]
level: intermediate
verified: 2026-11-30
---

# Sleek Mobile App UI References

Real, shipped apps that are widely praised for their design (many are Apple Design Award winners or finalists, per their App Store listings), plus Apple's and Google's own images for the two current platform styles: **iOS 26 Liquid Glass** and **Material 3 Expressive**. This note adds to [[Mobile App UI References]] (which holds Dribbble concepts: onboarding flows, paywalls, settings) and does not repeat those screens. Part of [[UI References MOC]].

Most images are App Store marketing screenshots: real app screens placed in a device frame with a caption on top. Study the screen inside the frame; the caption shows how the team describes the screen's job. Every image has a collapsed **Spec** callout so an AI that cannot see images can rebuild the look. Colours marked "(est.)" were judged by eye from the screenshot.

> [!summary] TL;DR
> - **One hero per screen.** The best apps show one big thing: a number (Opal "1h 23m", RISE "6.3 hrs", Oura "88"), a chart (Robinhood) or a photo (Revolut pocket, Apple Invites). Everything else is 13–15pt and grey.
> - **Colour = meaning, not decoration.** WHOOP orange vs green for quality, Balatro-style blue/red pairs, Daylio mood colours, Strava orange only for "selected" and "your route". Pick one accent; give every other colour a job.
> - **Dark premium = `#000`–`#1C1C1E` base, `#1C1C1E`–`#2C2C2E` cards, white numbers, one neon or pastel accent** (Robinhood lime, Linear indigo, Opal iridescent). **Light premium = `#F2F2F7`/warm off-white base, white cards, soft 2–8% shadows** (Things, Airbnb, Copilot).
> - **Floating, rounded navigation is the 2025–2026 default:** capsule tab bars separated from a round action button (Oura, Gentler Streak, Linear), glass controls over content (Apple Invites, Craft). iOS 26 makes this the system look; Material 3 Expressive pushes bigger primary actions and shape contrast.
> - **Charts are stripped down:** no grid, axis labels only at the ends, a shaded "normal" band (Bevel, Gentler Streak), labels on the line instead of legends (Tide Guide), legends that double as bar charts (Oura).
> - **Personality lives in one layer:** a mascot (Finch, Gentler Streak), 3D props (Not Boring Weather, Opal, Airbnb icons), serif headlines (Oura, Retro, Craft) or copy voice (CARROT). The data UI under it stays plain.

## Use this note when
- You want a phone app to look "premium" rather than "template", and need concrete layouts, hex values and native rebuild hints.
- You are building widgets, Live Activity–style notifications, health or finance charts, a planner timeline or a photo-first social screen.
- You are adopting iOS 26 Liquid Glass or Material 3 Expressive and want to see the official examples.
- Read instead: [[Mobile App UI References]] for paywalls, onboarding carousels and settings concepts; [[Sleek Game and Roblox UI References]] for games; [[Discord Bot Dashboard and Website UI References]] for bot dashboards; [[Platform Design Languages]] and [[Dark Mode, Glass and Neon Styles Done Right]] for the rules behind the looks; [[Mobile Layout and Navigation]] for tab bars and gestures; [[Data Visualisation and Chart Design]] for chart theory.

## Onboarding and first impressions

First frames set the tone. All three lead with one personal benefit or one object, not a feature list. Concept paywalls and onboarding carousels are in [[Mobile App UI References]].

*(Screenshot `sleek-mobile-app-ui-references-01-flighty-app-store-hero-dark-topographic-map-and-pl.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/97/ed/78/97ed7848-d554-c5fb-67c0-9fe7a73e6aba/Title_6.png/600x1300bb.jpg -->

> [!example]- Spec: Flighty — store hero / first impression
> **What:** First App Store frame of Flighty (flight tracker, Apple Design Award winner 2023). Works as a model for a splash or welcome screen.
> **Layout:** Headline block top-left at ~10% from the top (two lines white, one line accent). A 3D plane floats in the middle third over a contour-line terrain. Award badges stacked bottom-left with 44px icons and two-line labels.
> **Palette:** `#1C1C1E` charcoal base, `#2A2340` violet terrain lines (est.), `#9D8CFF` lavender accent line "Fly smarter." (est.), `#FFFFFF` headline, `#8E8E93` secondary labels.
> **Type:** SF Pro Display Semibold ~40pt headline, tight leading; accent line same size in lavender; badge labels 17pt semibold + 13pt regular in grey.
> **Components:** Glowing flight path arc (thin violet stroke with a soft outer glow), laurel-bracket award labels.
> **Why it works:** One object, one promise, one accent colour. The dark contour map hints at "aviation instrument" without any clutter.
> **Rebuild:** SwiftUI `ZStack { TopoMapImage().opacity(0.6); PlaneModel() }` with `.background(Color(hex:"#1C1C1E"))`; headline `Text("Fly smarter.").foregroundStyle(.purple.opacity(0.8))`. Path glow = `Path` stroked twice (2pt solid + 8pt at 30% opacity, `.blur(radius:6)`).

Source: [App Store: Flighty – Live Flight Tracker](https://apps.apple.com/us/app/flighty-live-flight-tracker/id1358823008)

*(Screenshot `sleek-mobile-app-ui-references-02-opal-onboarding-frosted-3d-phone-with-screen-time-.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/43/21/1b/43211b86-52de-e655-a535-faa7c1aa26ab/Artboard_1.jpg/600x1300bb.jpg -->

> [!example]- Spec: Opal — "Get back 1h23m every day" value screen
> **What:** Opal (screen-time blocker, Apple Design Award 2025 Social Impact) store frame; the same look is used in its onboarding.
> **Layout:** Big two-line headline centred at the top (~14% of height). Below, a dark 3D phone in a light, misty glass scene; on its screen a thick circular gauge with "1h 23m LESS THAN USUAL" in the centre and a two-row comparison (Usually / This week) under it. Ratings line at the bottom.
> **Palette:** `#E9EEF3` misty pale-blue background (est.), `#0E1116` phone screen, `#9CC9F5` → `#FFFFFF` gauge gradient (est.), `#7FB6FF` "This week" accent, `#111111` headline.
> **Type:** SF Pro Display Bold 40pt headline with the number in heavier weight; gauge number 44pt semibold; tiny 10pt tracked caps label under it.
> **Components:** Ring gauge with tick marks around the outside (like a watch bezel), two-column stat row with the improved figure in accent blue.
> **Why it works:** Leads with the personal benefit (time saved) as a number. Frosted 3D props make a utility look premium.
> **Rebuild:** Gauge in SwiftUI: `Circle().trim(from:0,to:0.72).stroke(AngularGradient(colors:[.blue.opacity(0.4),.white],center:.center),style:StrokeStyle(lineWidth:14,lineCap:.round)).rotationEffect(.degrees(-90))`; ticks with `ForEach(0..<60)` rotated `Capsule()`s.

Source: [App Store: Opal: Screen Time Control](https://apps.apple.com/us/app/opal-screen-time-control/id1497465230)

*(Screenshot `sleek-mobile-app-ui-references-03-capwords-sticker-style-word-card.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/35/a0/e8/35a0e80b-9763-2249-0f5c-2efed753b036/04_-_Real_Life_Real_Talk.png/600x1300bb.jpg -->

> [!example]- Spec: CapWords — sticker vocabulary chat
> **What:** CapWords (language learning from photos; Apple Design Award 2025 winner per its store page) conversation screen: a cut-out photo sticker of an ice cream labelled "Helado", a sentence with the word highlighted, and a blob mascot.
> **Layout:** Progress label "light up words 0/15" at the top with a row of greyed sticker silhouettes. Centre: die-cut sticker image with a bold label. Below, a 4-line sentence with the target word underlined and bold. Bottom: animated pink mascot.
> **Palette:** `#D9938E` dusty pink frame (est.), `#FFFFFF` → `#FBE3EA` page gradient, `#111111` text, `#E94C89` mascot pink (est.), confetti dots in purple/pink.
> **Type:** Rounded bold sans (Nunito / SF Rounded) 22pt sentence; sticker labels 26pt black with a white outline.
> **Components:** Die-cut photo stickers (white outline + drop shadow), collectible silhouettes, mascot.
> **Why it works:** Your own photos become collectible stickers: learning feels like scrapbooking.
> **Rebuild:** iOS 17+ `VNGenerateForegroundInstanceMaskRequest` to cut subjects; sticker outline via `.shadow(color:.white,radius:0)` stacked 4x or a dilated mask; label `Text().font(.system(.title,design:.rounded).weight(.black))`.

Source: [App Store: CapWords: AI Language Tutor](https://apps.apple.com/us/app/capwords-ai-language-tutor/id6738896465)

## Home screens

Each home answers "what matters right now?" with one hero and a short list.

*(Screenshot `sleek-mobile-app-ui-references-04-opal-home-glowing-gem-on-rock-with-score-row.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/4a/7c/f5/4a7cf520-2128-ce8b-5708-df417426c29a/Artboard_3.jpg/600x1300bb.jpg -->

> [!example]- Spec: Opal — home screen with "gem" hero
> **What:** Opal's main screen: a glowing opal gem on a rock (your focus "pet"), score, screen time and "culprit" apps, then app-block rules.
> **Layout:** Hero art ~40% of the screen, edge to edge, fading into the dark UI. Three-column stat row (SCORE 94 with up arrow, SCREEN TIME 2h 56m, CULPRITS with tiny app icons). Below, a dark rounded card "My Apps >" with "2 active rules" and three square lock buttons tinted per rule.
> **Palette:** `#0B0D10` base, `#1A1D22` card, `#7FE3D6` / `#C59BFF` iridescent gem highlights (est.), `#F5A623` gem counter, `#FFFFFF` numbers, `#8E8E93` caps labels.
> **Type:** SF Pro; stat values 24pt semibold; labels 10pt uppercase tracked; app name "Opal" in a light custom wordmark.
> **Components:** Stat triplet, rule tiles (52pt rounded squares with lock glyph + soft coloured glow), avatar top-right.
> **Why it works:** A collectible object makes a restriction app feel rewarding. Dark UI keeps attention on the glowing hero.
> **Rebuild:** Unity/Godot or SwiftUI: hero as a looping video/RealityKit model with a `LinearGradient(.clear → base)` mask on the bottom 30%. Stat row `HStack(spacing:0){ ForEach(stats){ VStack{caption; value}.frame(maxWidth:.infinity) } }`.

Source: [App Store: Opal: Screen Time Control](https://apps.apple.com/us/app/opal-screen-time-control/id1497465230)

*(Screenshot `sleek-mobile-app-ui-references-05-gentler-streak-home-with-mascot-and-fitness-chart.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/1d/d4/ec/1dd4ec3b-9a4f-ab48-5eb1-a4bcb971e980/product_page_alt_1_iphone_1@3x.png/600x1300bb.jpg -->

> [!example]- Spec: Gentler Streak — daily summary home
> **What:** Gentler Streak (fitness tracker, Apple Design Award and App of the Year winner) "Today" screen held in a hand, with its orange mascot "Yorhart" jumping out of the phone.
> **Layout:** Greeting line + "30 days" range pill, bold summary title "Great Effort Today", 3-line supportive explanation, then a green band chart (activity path inside a "gentle" zone), a suggestion chip row, a "My Day" header and a floating rounded tab bar (Today, Health, Workouts, Insights).
> **Palette:** `#FFFFFF` page, `#FF4F1F` brand orange (est.), `#2DBE60` activity-zone green (est.), `#111111` text, `#F2F2F7` chips.
> **Type:** Rounded heavy display (SF Pro Rounded Heavy / Nunito Black) 40pt in marketing; in-app title 20pt bold; body 14pt.
> **Components:** Zone band chart (filled corridor with a dotted actual-line), dotted-border "Rest" chip, capsule tab bar with an orange selected pill.
> **Why it works:** Copy is kind, not judgemental, and the chart shows a safe range instead of a target to beat. Mascot gives warmth.
> **Rebuild:** Swift Charts: `AreaMark(x:,yStart:low,yEnd:high).foregroundStyle(.green.opacity(0.35))` + `LineMark` dotted `.lineStyle(StrokeStyle(lineWidth:2,dash:[2,3]))`. Tab bar: `HStack` in `Capsule().fill(.ultraThinMaterial)` with `.padding(.horizontal,24)`.

Source: [App Store: Gentler Streak Workout Tracker](https://apps.apple.com/us/app/gentler-streak-workout-tracker/id1576857102)

*(Screenshot `sleek-mobile-app-ui-references-06-airbnb-home-with-search-pill-and-category-chips.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/20/d9/59/20d9594f-12c8-ef46-c10a-94d3b9155d39/0_APP_IPHONE_67_0.jpg/600x1300bb.jpg -->

> [!example]- Spec: Airbnb — home (2025 redesign)
> **What:** Airbnb home after the 2025 "Homes, Experiences, Services" redesign.
> **Layout:** Floating search pill ("Start your search") under the status bar. Horizontal chip row with 3D icons (All, Homes, Experiences, Services). An upcoming-trip card with a 3D calendar icon ("STARTS IN 7 DAYS"). Then rails: "Recently viewed" (square photo cards with heart), "Popular experiences in Los Angeles" (tall cards with a "Popular" badge).
> **Palette:** `#FFFFFF` cards, `#F7F5F2` warm off-white canvas (est.), `#FF385C` Rausch red (heart/brand, est.), `#222222` text, `#6A6A6A` meta.
> **Type:** Airbnb Cereal; section titles 18pt semibold; card titles 13pt semibold; meta 12pt.
> **Components:** 3D skeuomorphic icons (house, balloon, bell), selected chip with grey fill + 1pt border, rails with arrow buttons, heart toggle on images.
> **Why it works:** Tactile 3D icons bring warmth back after years of flat UI; rails keep the home scannable. Trip card puts the most likely next action first.
> **Rebuild:** Jetpack Compose `LazyRow` of `FilterChip`s with `leadingIcon = { Image(painterResource(R.drawable.house3d)) }`; cards `Card(shape = RoundedCornerShape(16.dp))`; images `aspectRatio(1f)`.

Source: [App Store: Airbnb](https://apps.apple.com/us/app/airbnb/id401626263)

*(Screenshot `sleek-mobile-app-ui-references-07-oura-home-with-readiness-score-over-mountain-photo.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/59/7c/4e/597c4ea9-c4d6-9cf3-6296-4dcd4358eb55/02_-_AS_-_EN_-__1284x2778_-_Home_view_-_Morning.jpg/600x1300bb.jpg -->

> [!example]- Spec: Oura — Today / readiness home (2024+ redesign)
> **What:** Oura ring app home: score row, a photographic hero with a semicircle gauge, and a coaching line.
> **Layout:** Header (menu, ŌURA wordmark, share, settings). Row of four small scores with tiny icons (Readiness 88, Sleep 84, Activity 91, Cycle day 6), scrolls sideways. Hero: snowy mountain photo with a thin white semicircle gauge and a small crown marker; centred `88` and "READINESS". Serif headline "Go get 'em!", 3 lines of advice, "Learn more" glass pill. A "Sleep" card peeks at the bottom; floating 3-item tab bar + round "+" button.
> **Palette:** `#2E5878` → `#0E1C2A` blue-teal photo gradient (est.), `#FFFFFF` text and gauge, `rgba(255,255,255,.15)` glass pills, `#1A1F26` cards.
> **Type:** Serif display (Oura uses a custom serif, Akkurat-like sans for UI); score 40pt light; headline 28pt serif; body 14pt.
> **Components:** Thin semicircle gauge with end labels 0/100, glass pill button, floating tab bar separate from the "+" action.
> **Why it works:** A calm photo instead of a chart makes a health score feel human. Serif headline adds editorial warmth.
> **Rebuild:** Gauge: `Circle().trim(from:0.5,to:0.5+0.5*score/100).stroke(.white,lineWidth:3).rotationEffect(.degrees(0))` over a dim track; tab bar `HStack` in `Capsule().fill(.ultraThinMaterial)` + separate `Circle()` button (the iOS 26 tab bar + accessory pattern).

Source: [App Store: Oura](https://apps.apple.com/us/app/oura/id1043837948)

*(Screenshot `sleek-mobile-app-ui-references-08-ladder-workout-home-with-hero-photo-and-week-strea.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/fb/46/94/fb469484-2ff4-cce9-1e27-bf74b3764f46/e58b0935-33a1-4524-bb8f-8f89dbb8cda4_3rd__1242_x_2208_pixels.png/392x696bb.png -->

> [!example]- Spec: LADDER — strength team home
> **What:** LADDER (strength training) home: greeting, weekly check-ins, today's workout card with a full-bleed photo.
> **Layout:** Avatar with level ring + "Good Morning, Lauren / You're crushing it this week!". Week row of 7 circles (lime filled with check for done days, outlined for today). Team label "LIMITLESS" + "Change Teams" link. Large workout card: photo of the coach, heavy condensed title "PEACH PALACE 🔥", meta line, heart/share/more icons. 5-tab bar.
> **Palette:** `#000000` base, `#E5FF00` volt yellow (est.), `#FFFFFF` titles, `#8E8E93` meta.
> **Type:** Heavy extended sans (Druk Wide / Monument Extended) for marketing and workout titles; SF Pro 15pt body.
> **Components:** Streak dots, coach photo card with gradient, team switcher link.
> **Why it works:** Gym-poster energy: black, volt and huge type. The week row rewards consistency at a glance.
> **Rebuild:** Godot `HBoxContainer` of 7 `TextureRect` circles; SwiftUI `Circle().fill(done ? Color(hex:"#E5FF00") : .clear).overlay(Circle().stroke(Color(hex:"#E5FF00"),lineWidth:1.5))`.

Source: [App Store: LADDER Strength Training Plans](https://apps.apple.com/us/app/ladder-strength-training-plans/id1502936453)

*(Screenshot `sleek-mobile-app-ui-references-09-structured-day-planner-timeline-with-coloured-pill.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/1d/40/3c/1d403cef-1189-f41c-0bf7-215d0e06a730/6.9__baseline_2.jpg/600x1300bb.jpg -->

> [!example]- Spec: Structured — vertical day timeline
> **What:** Main "Timeline" view of Structured (day planner).
> **Layout:** Week strip at top (date number per day plus tiny multicoloured dots per task under each date, today = filled coral circle). Row of 3 "all-day" chips (round icons with labels). Then the timeline: each task is a tall rounded capsule icon on a vertical line at the left, time range + duration in grey, title in 18pt semibold, a hollow completion circle at the right in the task's colour. Floating coral "+" button bottom-right over a tab bar (Timeline, AI, Settings).
> **Palette:** `#FBE3E3` soft pink page (est.), `#FF6F61` coral accent / today / FAB, `#5B8DB8` steel blue, `#6CC070` green, `#C45A7A` raspberry (task colours, est.), `#1C1C1E` text, `#8E8E93` time text.
> **Type:** SF Pro Rounded-feel; header "13. May 2026" 28pt bold with year in coral; task titles 17pt semibold; meta 13pt.
> **Components:** Capsule task icons (40x56pt, SF Symbol inside), connecting vertical line that changes colour between tasks, empty ring checkboxes, FAB 56pt.
> **Why it works:** Time is the layout: the height of each capsule shows duration, so the day reads at a glance. Colour per task, not per category.
> **Rebuild:** SwiftUI `HStack { Capsule().fill(task.color).frame(width:40,height:max(56,duration*1.2)); VStack(alignment:.leading){Text(range).font(.footnote).foregroundStyle(.secondary); Text(title).font(.headline)}; Spacer(); Circle().stroke(task.color,lineWidth:2).frame(width:24) }`.

Source: [App Store: Structured: Daily Planner Todo](https://apps.apple.com/us/app/structured-daily-planner-todo/id1499198946)

*(Screenshot `sleek-mobile-app-ui-references-10-things-3-today-list-with-calendar-events-block.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/2e/6d/72/2e6d725b-c69b-23bf-a1d4-56ff00a0983c/iPhone_14_Pro_Max_-_2.png/600x1300bb.jpg -->

> [!example]- Spec: Things 3 — Today list
> **What:** Things 3 "Today" screen: calendar events merged with to-dos.
> **Layout:** Large title with a yellow star icon. A light grey rounded block lists the day's calendar events (time in blue, title in black). Below, plain to-do rows: square checkbox, title, grey project name under it, optional red "today" flag. A "This Evening" sub-header with a blue moon icon splits the day. Blue round "+" FAB bottom-right.
> **Palette:** `#FFFFFF` page, `#F2F2F7` events block, `#2F7CF6` time / FAB / moon (est.), `#F5C400` star, `#E5484D` "today" flag, `#1C1C1E` text, `#8E8E93` meta.
> **Type:** SF Pro; title 28pt bold; rows 17pt regular; meta 13pt regular grey.
> **Components:** 18pt rounded-square checkboxes with 1.5pt grey border, inline note/checklist glyphs, section header with icon.
> **Why it works:** Almost no chrome: whitespace and one blue accent do all the work. Events and tasks share one list so nothing is hidden behind tabs.
> **Rebuild:** SwiftUI `List` with `.listStyle(.plain)`; events block `RoundedRectangle(cornerRadius:12).fill(Color(.systemGray6))`; checkbox `RoundedRectangle(cornerRadius:4).stroke(.gray.opacity(0.5),lineWidth:1.5).frame(width:18,height:18)`.

Source: [App Store: Things 3](https://apps.apple.com/us/app/things-3/id904237743)

*(Screenshot `sleek-mobile-app-ui-references-11-tiimo-visual-planner-on-lavender.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/40/ce/dc/40cedc1c-bb09-4693-9bf5-c5a280804582/iPhone_1290_U00d72796_03.png/600x1300bb.jpg -->

> [!example]- Spec: Tiimo — visual day planner (App of the Year 2025 per its listing)
> **What:** Tiimo (neurodivergent-friendly planner) day view grouped by time of day.
> **Layout:** Header with weather and more. "Tuesday" + "JANUARY 2026" right, week strip with today boxed. Collapsible groups: ANYTIME (1), MORNING (2), DAY (2), EVENING (1). Each task is a white row card with an emoji/icon circle, title, time range "8.00 → 8.30", hollow circle to complete; one row lifted (dragging) with a stronger shadow. Bottom bar with 4 icons and a round mascot button.
> **Palette:** `#C9B8F5` lavender store bg (est.), `#F7F7F9` page, `#FFFFFF` rows, `#1C1C1E` text, pastel icon circles.
> **Type:** Serif display for marketing (Recoleta-like); in-app SF Pro 15pt semibold titles; caps 10pt group labels.
> **Components:** Time-of-day sections, arrow time ranges, drag lift state, icon circles.
> **Why it works:** Grouping by part of day instead of exact hours reduces pressure; everything is large and tappable.
> **Rebuild:** SwiftUI `DisclosureGroup` per section; drag with `.draggable`/`.dropDestination`; lifted row `.scaleEffect(1.03).shadow(radius:12,y:6)`.

Source: [App Store: Tiimo: To-Do List Planner](https://apps.apple.com/us/app/tiimo-to-do-list-planner/id1480220328)

*(Screenshot `sleek-mobile-app-ui-references-12-fantastical-dark-calendar-with-week-strip-and-even.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/05/07/51/05075153-cf1e-ce88-5c94-db1ebe69a9b5/Screen_1.png/600x1300bb.jpg -->

> [!example]- Spec: Fantastical — DayTicker + event list
> **What:** Fantastical (calendar, Apple Design Award winner) iPhone layout: a light week header over a dark event list.
> **Layout:** Light top: big month title (year in red), a horizontal "DayTicker" of days with coloured dot bars showing busy times. Dark list below: date header row with weather (74°/60°), event chips (tan "Book delivery" all-day chip), timed events with a coloured dot, time range and title, a blue "Join" button for video calls; next day header repeats.
> **Palette:** `#FFFFFF` ticker, `#1C1C1E` list, `#E53935` year / accent (est.), `#B58A6A` tan all-day chip (est.), `#0A84FF` Join button, `#BF5AF2` and `#30B0C7` calendar dots (est.).
> **Type:** SF Pro; month 28pt bold; times 12pt grey; titles 15pt.
> **Components:** Day ticker with mini time bars, inline weather, Join pill, rounded all-day chips.
> **Why it works:** Shows density (ticker) and detail (list) at once; the light/dark split separates navigation from content.
> **Rebuild:** `ScrollView(.horizontal){ LazyHStack { ForEach(days) { DayCell($0) } } }.scrollTargetBehavior(.paging)`; list rows with `Circle().fill(cal.color).frame(width:8)`.

Source: [App Store: Fantastical Calendar](https://apps.apple.com/us/app/fantastical-calendar/id718043190)

*(Screenshot `sleek-mobile-app-ui-references-13-linear-mobile-inbox-dark-with-swipe-action.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/7f/ee/d8/7feed884-5d24-9a29-4850-a1301f0f761a/inbox.png/600x1300bb.jpg -->

> [!example]- Spec: Linear Mobile — Inbox with swipe action
> **What:** Linear's mobile inbox (notifications for issues), one row mid-swipe showing an "Unread" action.
> **Layout:** Large title "Inbox" with compose and more buttons. Segmented pills (Priority 1 / Other). Rows: 32pt avatar or agent icon, bold title with blue unread dot, grey 2-line summary, relative time right. Floating bottom bar with 5 icon buttons in a rounded capsule.
> **Palette:** `#0F0F11` base, `#1B1B1F` floating bar, `#6E79D6` swipe action / unread dot (est.), `#EDEDEF` titles, `#8A8F98` summary.
> **Type:** Inter; title 22pt semibold; row title 15pt medium; summary 13pt.
> **Components:** Swipe-to-mark-unread with a rounded indigo action tile, tiny status badge on avatars, floating icon tab bar.
> **Why it works:** Dark, dense but quiet. Swipe actions keep triage fast. Floating bar feels like a desktop command bar on a phone.
> **Rebuild:** SwiftUI `.swipeActions(edge:.leading){ Button("Unread"){...}.tint(Color(hex:"#6E79D6")) }`; floating bar `HStack{...}.padding(10).background(.ultraThinMaterial, in: Capsule())` with `.safeAreaInset(edge:.bottom)`.

Source: [App Store: Linear Mobile](https://apps.apple.com/us/app/linear-mobile/id1645587184)

## Charts, scores and progress

Data screens that stay calm: no grid lines, labels at the ends, one colour per metric.

*(Screenshot `sleek-mobile-app-ui-references-14-not-boring-weather-3d-precip-island-with-chart.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/6b/ab/1e/6bab1e8e-2705-4718-5ff9-2e9b0e579589/81964e46-2d92-4644-96ce-d3a864bb5d58_weather-iphoneB-2.png/600x1300bb.jpg -->

> [!example]- Spec: (Not Boring) Weather — detailed precipitation view
> **What:** Detail view of (Not Boring) Weather (Apple Design Award winner): a 3D "island" sculpture with falling rain blocks above a data panel.
> **Layout:** 3D scene fills the top 55%: chrome word "Precip" floating, blue voxel rain falling onto a cut-out island with a water layer. Bottom 40%: a black pill table (RATE 0.09 IN), then label/value rows (CHANCE 78%, TYPE RAIN), a time axis with a selected black pill "3A", a cyan area chart, and a scrubber slider with a DAY/WEEK toggle.
> **Palette:** `#D9D9D9` → `#F2F2F2` grey gradient backdrop (est.), `#1EA7FF` rain cyan, `#111111` table pill and text, `#FFFFFF` toggle knob.
> **Type:** Monospace (SF Mono / similar) 12–13pt uppercase for all data labels; display text is a 3D chrome render.
> **Components:** Inline black value pill, dotted scrubber with round knob, segmented DAY/WEEK switch, area chart with no grid lines.
> **Why it works:** Data is presented like a lab instrument (mono caps, tight rows), while the 3D art gives emotion. Each screen has one hero metric.
> **Rebuild:** Swift Charts `AreaMark` with `.foregroundStyle(.cyan.gradient)` and `.chartYAxis(.hidden)`; mono labels `.font(.system(.caption,design:.monospaced)).textCase(.uppercase)`; 3D via RealityKit or a pre-rendered loop video.

Source: [App Store: (Not Boring) Weather](https://apps.apple.com/us/app/not-boring-weather/id1531063436)

*(Screenshot `sleek-mobile-app-ui-references-15-copilot-money-cash-flow-bar-chart.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/35/5c/c5/355cc531-327e-1377-eca2-0ddace2a923c/App_store_04.jpg/600x1300bb.jpg -->

> [!example]- Spec: Copilot Money — cash flow chart
> **What:** "Cash flow" tab: net income card with a monthly bar chart and a spend card with stacked bars.
> **Layout:** Blue header with the app name centred and a segmented tab (Cash flow / Accounts / Investments). White cards overlap the header. Net income: date range, big value `$15,598.32`, green "↗ 128%" chip, comparison line, then 12 green bars with one red negative bar below a zero line. Spend card repeats with multi-colour stacked bars.
> **Palette:** `#2F7BF5` header blue (est.), `#FFFFFF` cards, `#22C55E` positive bars, `#EF4444` negative bar, stacked colours `#F59E0B` `#8B5CF6` `#EC4899` `#14B8A6` (est.).
> **Type:** SF Pro Rounded numerals; value 24pt semibold; labels 11pt grey.
> **Components:** Delta chip (rounded 6pt, tinted background), zero-line bar chart, axis labels only at the ends ("Jan 2025", "Dec 2025").
> **Why it works:** One metric per card, comparison stated in words, and minimal axes. The coloured header + overlapping card is a classic finance look.
> **Rebuild:** Swift Charts `BarMark(x:.value("Month",m),y:.value("Net",v)).foregroundStyle(v<0 ? .red : .green).cornerRadius(3)`; `.chartXAxis { AxisMarks(values:[first,last]) }`.

Source: [App Store: Copilot: Track & Budget Money](https://apps.apple.com/us/app/copilot-track-budget-money/id1447330651)

*(Screenshot `sleek-mobile-app-ui-references-16-robinhood-investing-line-chart-on-black.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/4e/36/99/4e369927-ba09-8dda-8ba8-1aea6573fc9b/ios-1242x2208__U002846_U0029.jpg/392x696bb.jpg -->

> [!example]- Spec: Robinhood — portfolio chart
> **What:** Robinhood's dark portfolio view: one neon line chart.
> **Layout:** Label "Investing" and value `$52,901.39` top-left. Line chart fills the middle with a dotted baseline (previous close). Range selector row underneath (1D 1W 1M 3M YTD 1Y ALL) with the active range as a filled neon pill.
> **Palette:** `#000000` background, `#CCFF00` neon lime line and active pill (est.), `#FFFFFF` value, `#8E8E93` range labels.
> **Type:** Capsule Sans / Martina-style grotesk; value 28pt; range labels 13pt medium.
> **Components:** Line chart with no axes or grid, dotted reference line, range pills.
> **Why it works:** Zero chart junk; colour itself says up (lime) or down (red/orange). Scrubbing the line updates the header value.
> **Rebuild:** Swift Charts `LineMark(...).interpolationMethod(.linear).foregroundStyle(Color(hex:"#CCFF00"))`, `RuleMark(y:.value("Prev",prev)).lineStyle(.init(dash:[2,4]))`, `.chartXAxis(.hidden).chartYAxis(.hidden)`; `.chartOverlay` with a `DragGesture` to scrub.

Source: [App Store: Robinhood: Trading & Investing](https://apps.apple.com/us/app/robinhood-trading-investing/id938003185)

*(Screenshot `sleek-mobile-app-ui-references-17-rise-sleep-debt-circular-chart.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/d2/f2/d3/d2f2d366-e031-0f54-7ae9-308f94d76f49/6c0d466d-dd53-4e7e-a3e7-fe3bdb1f5f29_5.5_SS2.png/392x696bb.png -->

> [!example]- Spec: RISE — sleep debt hero
> **What:** RISE (sleep tracker) "My sleep" screen with a large circular sleep-debt number.
> **Layout:** Title "My sleep / October 12–26" top-left, profile icon right. A big arc graph (energy curve) on the left half with a black circle overlapping it holding "6.3 hrs Sleep debt". Below, two dark cards (1.2 hrs debt since yesterday / Energy potential 77%), then a "LAST NIGHT" row (7h 50m total sleep time, times right).
> **Palette:** `#3A1D8F` → `#7B3FE4` violet gradient page (est.), `#0E0E12` cards, `#F57C3A` orange arc (est.), `#FFFFFF` numbers, `#22C55E` small debt icon.
> **Type:** SF Pro; hero number 56pt light; labels 14pt.
> **Components:** Gradient arc, overlapping hero circle, info cards with chevrons.
> **Why it works:** One headline number with a plain label ("Sleep debt") tells you what to do; the arc adds a time-of-day feel.
> **Rebuild:** Compose: `Canvas { drawArc(brush = Brush.sweepGradient(...), startAngle = 200f, sweepAngle = 140f, useCenter = false, style = Stroke(24.dp.toPx(), cap = StrokeCap.Round)) }` plus a `Box(Modifier.clip(CircleShape).background(Color.Black))`.

Source: [App Store: RISE: Sleep Tracker](https://apps.apple.com/us/app/rise-sleep-tracker/id1453884781)

*(Screenshot `sleek-mobile-app-ui-references-18-oura-sleep-stages-hypnogram.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/4d/22/bb/4d22bbf2-a058-f8da-99b5-d757479ca2d6/05_-_AS_-_EN_-__1284x2778_-_Sleep_details.jpg/600x1300bb.jpg -->

> [!example]- Spec: Oura — sleep detail with hypnogram
> **What:** Sleep detail: day selector, session tabs, "TIME ASLEEP 7h 16m", a hypnogram, movement ticks and a stage legend with bars.
> **Layout:** Glass back/share buttons, centred title, date pill. Horizontal session tabs (10:30 PM–6:46 AM · Sleep score 84, nap sessions). Dark card: big duration, blue stepped hypnogram (Awake/REM/Light/Deep rows) with start/end time pills, "MOVEMENT" strip of thin ticks, then 4 legend rows each with a coloured bar whose length is the share.
> **Palette:** `#0F1418` base, `#1A2026` card, `#FFFFFF` awake, `#8FD3FF` REM, `#4AA3DF` light, `#1F6FB2` deep (est.), `#8E8E93` labels.
> **Type:** Sans 13pt labels, 30pt duration, 10pt tracked caps for section labels.
> **Components:** Stepped chart, time pills on axis ends, proportional legend bars (bar length = %).
> **Why it works:** The legend doubles as a bar chart, so no second chart is needed. One hue family (blues) for one data type.
> **Rebuild:** Swift Charts `RectangleMark(xStart:,xEnd:,y:.value("Stage",stage))` per segment; legend bars `Capsule().fill(color).frame(width: maxW * pct)`.

Source: [App Store: Oura](https://apps.apple.com/us/app/oura/id1043837948)

*(Screenshot `sleek-mobile-app-ui-references-19-whoop-sleep-performance-ring-and-metrics.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/3d/7a/9d/3d7a9da7-ad15-9e68-4322-1eabf9a8225f/iOS-6.9-1320x2868-Vertical-Frame_02-SLEEP.png/600x1300bb.jpg -->

> [!example]- Spec: WHOOP — sleep performance ring
> **What:** WHOOP's sleep screen: one big percentage ring, then metric rows with mini bars.
> **Layout:** Back + "TODAY" + info icon. Ring ~60% width with "WHOOP" label, `75%`, "SLEEP PERFORMANCE". Rows: icon, caps label, short coloured segment bar, value (HOURS VS. NEEDED 74%, SLEEP CONSISTENCY 45%, SLEEP EFFICIENCY 98%, HIGH SLEEP STRESS 0%). Legend (Poor / Sufficient / Optimal). Outlined explanation card with a "DIVE INTO MY SLEEP →" link.
> **Palette:** `#1B2630` → `#0D1318` slate gradient (est.), `#7BA7C7` sleep blue ring (est.), `#F5A524` sufficient, `#16EC74` optimal (est.), `#FFFFFF` numbers.
> **Type:** Proxima Nova-style sans; ring value 56pt bold; labels 10pt uppercase tracked; body 12pt.
> **Components:** Three-state segment bars, outlined insight card with link-style CTA.
> **Why it works:** Colour carries the rating (orange vs green) so you can scan without reading numbers. Each pillar (Sleep, Recovery, Strain) has its own colour.
> **Rebuild:** Unity UGUI: `Image` type Filled, Fill Method Radial 360, Fill Origin Top for the ring; rows as `HorizontalLayoutGroup`. SwiftUI: `Gauge(value:0.75){}.gaugeStyle(.accessoryCircularCapacity)` scaled up, or a custom `Circle().trim`.

Source: [App Store: WHOOP](https://apps.apple.com/us/app/whoop/id933944389)

*(Screenshot `sleek-mobile-app-ui-references-20-tide-guide-charts-for-tide-temperature-and-wind.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/37/ef/4c/37ef4ce0-6386-5a9c-46b4-b929011439e1/App_Store_-_6.7_-_2.png/600x1300bb.jpg -->

> [!example]- Spec: Tide Guide — stacked chart cards
> **What:** Tide Guide (Apple Design Award winner) charts tab: tide curve, air temperature and wind cards.
> **Layout:** Location selector pill at top, range chips (24H, 2D, 3D active, 5D, 10D). Three cards: "RISING TIDE 3.8'" with a white wave line and time labels at peaks/troughs; "AIR TEMP 74°" amber area chart with weather icons on the axis; "WIND SPEED 10 MPH" teal bar chart with direction arrows. Floating tab bar (Today, Charts, Tables, Solunar).
> **Palette:** `#1E5A8C` ocean blue base (est.), `#24496E` cards, `#FFFFFF` tide line, `#F5B83D` temperature, `#5ED3D1` wind (est.), `#9FB7CC` labels.
> **Type:** SF Pro Rounded; values 26pt semibold; labels 10pt caps.
> **Components:** Glassy cards with 20pt radius, range chips, annotated peaks.
> **Why it works:** Same card shape for each metric; the chart colour identifies the metric. Labels sit on the curve, so no legend is needed.
> **Rebuild:** Swift Charts `LineMark(...).interpolationMethod(.catmullRom)` + `PointMark` annotations at extremes `.annotation(position:.top){ Text(time).font(.caption2) }`.

Source: [App Store: Tide Guide: Charts & Tables](https://apps.apple.com/us/app/tide-guide-charts-tables/id1406371071)

*(Screenshot `sleek-mobile-app-ui-references-21-bevel-strain-score-chart-with-normal-range-band.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/12/77/d0/1277d010-97b1-1828-dd11-73a9f6c5ed09/5.png/600x1300bb.jpg -->

> [!example]- Spec: Bevel — strain score chart with normal band
> **What:** Bevel (health coach) "Strain Score" detail: a value, a normal-range note, segmented metric tabs and a line chart with a shaded normal band.
> **Layout:** Close button + title. `65%` + date left, "Normal range 34–67%" right in green. Segmented chips (Strain score, Exercise Duration, Daytime HR). Orange line chart with dots, a dashed average line labelled "Avg. 66%" in an orange tag, a peach band for the normal range. Below: metric cards (Daytime HR 71 bpm with green "Normal range" and a sparkline).
> **Palette:** `#FFF6EE` warm white (est.), `#FF7A1A` strain orange, `#FCD9C2` normal band (est.), `#22C55E` normal text, `#111111` value.
> **Type:** SF Pro; value 28pt semibold; chips 12pt; card values 22pt.
> **Components:** Band + line + average tag chart, black selected chip, sparkline cards with arrow.
> **Why it works:** The band tells you if today is normal before you read a number. Orange = effort is used consistently.
> **Rebuild:** Swift Charts `RectangleMark(yStart:.value("lo",34),yEnd:.value("hi",67)).foregroundStyle(.orange.opacity(0.15))` + `LineMark` + `RuleMark(y:avg).annotation{ Text("Avg. 66%").padding(4).background(.orange,in:.capsule) }`.

Source: [App Store: Bevel: AI Health Coach](https://apps.apple.com/us/app/bevel-ai-health-coach/id6456176249)

*(Screenshot `sleek-mobile-app-ui-references-22-cash-app-savings-goal-ring.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/7d/1c/6d/7d1c6da3-3c93-62ca-4a1c-844fc28bd659/US_Teen_APY_iPhone6.5__black__3.25_U0025.png/600x1300bb.jpg -->

> [!example]- Spec: Cash App — savings goal ring
> **What:** Savings screen: green progress ring around the balance with a 3D car icon (goal), two action buttons, list rows.
> **Layout:** White rounded card on black. Title "Savings" centred; ring ~75% of card width; inside it a small 3D illustration, balance `$400.00`, "Savings balance", divider space, `$100.00 to goal`. Two black pills side by side (Transfer in / Transfer out). Rows with circle icons: "Set a goal", "Save automatically".
> **Palette:** `#000000` page, `#FFFFFF` card, `#00D632` ring progress, `#E5E5E5` ring track, `#111111` text, `#8A8A8A` captions.
> **Type:** Cash Sans; balance 34pt bold; captions 13pt.
> **Components:** Thick ring (12pt) with rounded cap, 3D goal sticker, pill buttons 44pt high.
> **Why it works:** Progress is visual and the remaining amount is in words. Black-and-green is instantly recognisable.
> **Rebuild:** SwiftUI `Circle().trim(from:0,to:progress).stroke(Color.green,style:.init(lineWidth:12,lineCap:.round)).rotationEffect(.degrees(-90))` over `Circle().stroke(Color(.systemGray5),lineWidth:12)`.

Source: [App Store: Cash App](https://apps.apple.com/us/app/cash-app/id711923939)

## Cards, lists and detail screens

Feeds, grids and detail pages where the content (photos, posters, recipes, entries) carries the colour.

*(Screenshot `sleek-mobile-app-ui-references-23-copilot-money-insight-cards-list.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/ed/c1/fc/edc1fc26-1055-2958-ad1d-23a1bace744b/App_store_02.jpg/600x1300bb.jpg -->

> [!example]- Spec: Copilot Money — AI "Money Insights" feed
> **What:** A list of insight cards written by Copilot's money assistant.
> **Layout:** A pinned assistant card at the top (blue paper-plane label "Money Assistant" + 2-line summary). Below, a vertical stack of white cards: 36pt rounded-square emoji icon on a pastel tile left, title 16pt semibold, 3–4 lines of grey explanation.
> **Palette:** `#EAF3FB` pale sky background gradient (est.), `#FFFFFF` cards, `#3D7BF7` assistant label (est.), `#1C2B3A` titles, `#6B7785` body.
> **Type:** SF Pro; card titles 16pt semibold; body 15pt regular with generous 1.35 line height.
> **Components:** Insight card (16pt radius, very soft shadow `0 2 8 rgba(0,0,0,.04)`), pastel icon tiles (peach, mint, sand, sky).
> **Why it works:** Turns raw transactions into plain-English findings, each one card. Pastel tiles colour-code topics without loud colour.
> **Rebuild:** Tailwind (web version): `bg-gradient-to-b from-sky-50 to-white`, cards `rounded-2xl bg-white p-4 shadow-sm flex gap-3`, icon `size-9 rounded-xl bg-orange-50 grid place-items-center`.

Source: [App Store: Copilot: Track & Budget Money](https://apps.apple.com/us/app/copilot-track-budget-money/id1447330651)

*(Screenshot `sleek-mobile-app-ui-references-24-revolut-savings-account-with-photo-background.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/ce/25/30/ce253053-1b5f-26e4-6cdc-32fcaa0e9303/Screen_2_1206x2622.jpg/600x1300bb.jpg -->

> [!example]- Spec: Revolut — savings "pocket" account screen
> **What:** A savings sub-account ("House deposit") with a full-bleed photo background.
> **Layout:** Top half: user-chosen photo (interior) with dark gradient; label "House deposit", balance `£5,120` in large white type, a translucent "Accounts" pill. Row of 4 circular glass action buttons (Add money, Move, Info, More). Then a dark rounded card listing interest and transfers with a "See all" link, then two small stat cards (Saved this month / Earned this month).
> **Palette:** `#000000` base, `#1C1C1E` cards (est.), `rgba(255,255,255,.18)` glass buttons, `#7B61FF` purple percent icon (est.), `#FFFFFF` text, `#A1A1AA` secondary.
> **Type:** Aeonik-style grotesk (Revolut uses a custom geometric sans); balance 40pt semibold; rows 15pt.
> **Components:** Glass circle buttons 48pt with labels under, transaction rows with overlapping flag/icon avatars, mini stat cards 50/50.
> **Why it works:** Personal photo makes a savings goal emotional; glass buttons keep the photo visible. Dark cards keep money data legible.
> **Rebuild:** SwiftUI `Image(photo).resizable().scaledToFill().overlay(LinearGradient(colors:[.clear,.black],startPoint:.center,endPoint:.bottom))`; buttons `Circle().fill(.ultraThinMaterial).frame(width:48,height:48)`.

Source: [App Store: Revolut: send, spend, and save](https://apps.apple.com/us/app/revolut-send-spend-and-save/id932493382)

*(Screenshot `sleek-mobile-app-ui-references-25-airbnb-trip-itinerary-bottom-sheet-over-map.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/72/02/1a/72021a22-4040-2be1-0c82-92d8a7508277/2_APP_IPHONE_67_2.jpg/600x1300bb.jpg -->

> [!example]- Spec: Airbnb — trip itinerary sheet over a map
> **What:** Trip view: a map with pins, and a pulled-up sheet listing the stay and day-by-day bookings.
> **Layout:** Map fills the top 45% with a "Search the map" pill and round pins (food, home, activity). Sheet with grabber: back button + city title "Paris", a stay card (photo left, "Your stay" + host + dates), host avatars + "Get directions" grey pill. Then a day timeline: weekday + date in a column, booking cards to the right.
> **Palette:** `#FFFFFF` sheet, `#F0F0F0` buttons, `#E8F0E8` muted map (est.), `#FF385C` pin accents, `#222222` text.
> **Type:** Cereal; title 26pt semibold; card titles 17pt; meta 14pt grey.
> **Components:** Bottom sheet with 3 detents, timeline gutter with day labels, overflow "…" menu per card.
> **Why it works:** Map gives place, sheet gives time: both visible at once. Each booking is one card with one action.
> **Rebuild:** SwiftUI `.sheet(isPresented:){ Itinerary() }.presentationDetents([.fraction(0.25),.medium,.large])` over `Map { Annotation(...) }`; Android `BottomSheetScaffold`.

Source: [App Store: Airbnb](https://apps.apple.com/us/app/airbnb/id401626263)

*(Screenshot `sleek-mobile-app-ui-references-26-crouton-recipe-steps-with-inline-timer.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/56/c0/83/56c0834b-ef4b-c872-0f54-dc4b4adbbcc3/ce8e3d9b-8588-4064-a914-074e6ef825b0_2._Timers.png/392x696bb.png -->

> [!example]- Spec: Crouton — recipe steps with tap-to-start timers
> **What:** Crouton (recipe manager, Apple Design Award winner) cooking steps; times in the text are tappable timers.
> **Layout:** Nav bar (back "Meal Plan", title, share/more). Numbered step cards; ingredient words highlighted in blue, durations in orange. A floating timer card ("Step 5 · Butter Chicken · 09:55" with an orange ring) sits over the list.
> **Palette:** `#F2F2F7` grouped background, `#FFFFFF` cards, `#007AFF` ingredient links, `#FF9500` time links and timer, `#1C1C1E` text.
> **Type:** SF Pro 15pt body; timer numerals 28pt semibold monospaced digits.
> **Components:** Numbered blue circle badges, inline "Start Timer" chips, floating timer card with progress ring.
> **Why it works:** Colour marks what you can tap (ingredients, times), so the text itself is the interface. Big timer readable from across the kitchen.
> **Rebuild:** SwiftUI `Text(AttributedString)` with `.link` attributes coloured per type; timer `Text(timerInterval: start...end, countsDown:true).monospacedDigit()`; enable `UIApplication.shared.isIdleTimerDisabled = true` while cooking.

Source: [App Store: Crouton: Recipe Manager](https://apps.apple.com/us/app/crouton-recipe-manager/id1461650987)

*(Screenshot `sleek-mobile-app-ui-references-27-craft-doc-page-with-checklist-and-cards.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/8b/b6/1a/8bb61a9e-b562-8f5a-2776-4d5838a04fd3/iPhone_01__U00b7_Docs_so_good_you_U2019ll_want_to_write_in_them.jpg/600x1300bb.jpg -->

> [!example]- Spec: Craft — document with checklist and sub-page cards
> **What:** A Craft (docs/notes, Apple Design Award winner) page: cover image, title, intro, checklist block, sub-page cards.
> **Layout:** Round glass back button and share/more buttons float over a full-width cover photo inside a card. Title "Big Sur Road Trip" 22pt with a small badge, centred italic subtitle, a pale-yellow checklist block (first item checked and struck through), then a 2-up grid of image cards with titles over the image ("Day 1: Redwoods").
> **Palette:** `#F6F1E4` warm paper background (est.), `#FFFFFF` page card, `#F5EFC9` yellow block (est.), `#7A9A3A` checked box green (est.), `#2B2B2B` text.
> **Type:** Serif display for marketing (Recoleta-like); in-app SF Pro 22pt title, italic 14pt subtitle, 15pt checklist.
> **Components:** Liquid-glass style circular nav buttons, block-based content (each block is a rounded rectangle), image sub-page cards with white titles on photos.
> **Why it works:** Docs look like designed pages, not text files. Blocks of colour separate types of content without lines.
> **Rebuild:** Each block = `RoundedRectangle(cornerRadius:12).fill(blockColor)`; sub-page cards `LazyVGrid(columns:[.init(),.init()])` with `Image().overlay(alignment:.topLeading){ Text(title).font(.headline).foregroundStyle(.white).padding(10) }`.

Source: [App Store: Craft: Notes, Docs & Tasks](https://apps.apple.com/us/app/craft-notes-docs-tasks/id1487937127)

*(Screenshot `sleek-mobile-app-ui-references-28-day-one-journal-media-grid-with-date-overlays.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/2f/c9/a2/2fc9a286-c7be-36d6-cf5a-ce85b8d5057c/iphone-6.9-03.png/600x1300bb.jpg -->

> [!example]- Spec: Day One — journal media grid
> **What:** Day One (journal) "Media" view of a journal: photo grid with big date numbers.
> **Layout:** Coloured journal header (lavender) with back, search, more and avatar. View tabs (List, Calendar, Media, Map) with a dot under the active one; filter chips (All, Photo, Video, Audio, PDF). Two-column square photo grid; each tile shows a large white day number + month/year bottom-left. Purple "+" FAB bottom-right.
> **Palette:** `#C9A6F2` lavender journal colour (est.), `#FFFFFF` sheet, `#F0F0F3` chip track, `#9B51E0` FAB (est.), `#FFFFFF` date overlays with dark shadow.
> **Type:** SF Pro; day number 30pt bold; month label 10pt.
> **Components:** Text tabs with dot indicator, segmented chip filter, date-stamped photo tiles.
> **Why it works:** Each journal has its own colour, so you always know where you are. Dates on photos turn a gallery into a timeline.
> **Rebuild:** `LazyVGrid(columns:[GridItem(.flexible(),spacing:2),GridItem(.flexible())],spacing:2)` with `.aspectRatio(1,contentMode:.fill)`; overlay text `.shadow(radius:4)`.

Source: [App Store: Day One: Daily Journal & Diary](https://apps.apple.com/us/app/day-one-daily-journal-diary/id1044867788)

*(Screenshot `sleek-mobile-app-ui-references-29-sofa-watchlist-with-poster-grid-on-dark.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/72/0a/11/720a11a9-cbaf-8ab8-21c7-0942fb47f144/Sofa_App_Store_Screenshot_2.png/600x1300bb.jpg -->

> [!example]- Spec: Sofa — "Currently Watching" poster list
> **What:** Sofa (downtime organiser, Apple Design Award finalist) list view of TV shows.
> **Layout:** Dark rounded sheet; header with back chevron, list title + parent list, "+" and "…" circular buttons. Two-column grid of tall poster cards (2:3) with progress icon bottom-left, title and type under each. Bottom: a floating mini-player and a 5-tab bar (Lists, Enjoying, Player, Planner, Logbook).
> **Palette:** `#1E1E20` sheet, `#2C2C2E` circular buttons, `#FFFFFF` titles, `#8E8E93` meta, poster art supplies the colour.
> **Type:** SF Pro; titles 13pt semibold; meta 11pt.
> **Components:** Poster cards 12pt radius, circular progress badge, glass mini player bar.
> **Why it works:** Lets the artwork be the colour; chrome is neutral grey so any poster looks good.
> **Rebuild:** Compose `LazyVerticalGrid(GridCells.Fixed(2))` with `AsyncImage(modifier = Modifier.aspectRatio(2f/3f).clip(RoundedCornerShape(12.dp)))`.

Source: [App Store: Sofa: Downtime Organizer](https://apps.apple.com/us/app/sofa-downtime-organizer/id1276554886)

*(Screenshot `sleek-mobile-app-ui-references-30-partiful-event-page-with-loud-graphic-and-going-bu.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/f7/af/2b/f7af2b2f-5e23-90b4-12d8-5ac328b47979/1.png/392x696bb.png -->

> [!example]- Spec: Partiful — event invite page
> **What:** A Partiful (party invites) event page: a loud themed poster, date, host, and a glossy "Going" RSVP button.
> **Layout:** App logo top-left, event title centred ("lexi's 26th"), a square poster image (~80% width), date and time block, "Hosted by" row with avatar. A big round iridescent "Going 👍" button overlaps the bottom-right of the card.
> **Palette:** `#1B0B3B` → `#6A1FD0` purple-to-violet neon background (est.), `#FFFFFF` card, `#FF3DA5` / `#3DD6FF` iridescent button (est.), `#111111` text.
> **Type:** Bold rounded sans 24pt title; body 15pt.
> **Components:** Themed animated backgrounds per event, glossy circular RSVP button with a 3D emoji.
> **Why it works:** Each event looks like its own poster; the RSVP button is fun to press, which drives replies.
> **Rebuild:** RSVP button: `Circle().fill(AngularGradient(colors:[.pink,.cyan,.purple,.pink],center:.center)).overlay(Circle().fill(.white.opacity(0.25)).blur(radius:8).offset(x:-8,y:-8))` plus `.sensoryFeedback(.success, trigger: going)`.

Source: [App Store: Partiful: Party Invite Maker](https://apps.apple.com/us/app/partiful-party-invite-maker/id1662982304)

*(Screenshot `sleek-mobile-app-ui-references-31-strava-record-screen-with-map-and-sport-picker.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/dc/b6/b9/dcb6b9a3-940e-157b-84be-d9a7f77a3368/01ASO-5.5-Track_Workouts-en-US.jpg/392x696bb.jpg -->

> [!example]- Spec: Strava — record / choose a sport
> **What:** Strava's pre-record screen: route map on top, sport picker sheet below.
> **Layout:** Header (Hide · Run · settings gear). Dark map with an orange route. Sheet: "Choose a Sport", "Your Top Sports" row of 5 round icons (Run selected with orange fill), then "Foot Sports" list rows with a checkmark on the selected one.
> **Palette:** `#121212` sheet, `#FC4C02` Strava orange, `#2A2A2A` icon circles, `#FFFFFF` text, `#2B3A2E` dark map land (est.).
> **Type:** Boathouse / Maison-style grotesk; section titles 15pt bold; labels 11pt.
> **Components:** Round sport chips (48pt) with labels, list rows with right check, orange device frame used in marketing.
> **Why it works:** One-tap choice of the usual sport, full list underneath; orange only marks the selection and the route.
> **Rebuild:** Godot/Unity-style list or SwiftUI `ScrollView(.horizontal){ HStack(spacing:16){ ForEach(top){ SportChip($0, selected: $0 == sport) } } }`; chip = `Circle().fill(selected ? Color(hex:"#FC4C02") : Color(white:0.16))`.

Source: [App Store: Strava: Run, Bike, Walk](https://apps.apple.com/us/app/strava-run-bike-walk/id426826309)

*(Screenshot `sleek-mobile-app-ui-references-32-speakeasy-events-discovery-with-posters-on-black.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/74/0e/73/740e7370-481f-66d4-7766-4f53cf543ca0/App_Store_Img_33.jpg/600x1300bb.jpg -->

> [!example]- Spec: Speakeasy — event discovery feed
> **What:** Speakeasy (live events) discover page: greeting, city filter, 2-column poster grid with "PREMIUM" ribbons.
> **Layout:** Icons top (profile left, calendar + map right). "Hey there! / Your experiences in All Cities ✓". Masonry-ish 2-column grid of portrait posters; small caps venue line, event title, date. Some posters have a vertical "PREMIUM" side label. 4-tab bar (Discover, Premium, Bookings, Search).
> **Palette:** `#000000` base, `#FFFFFF` titles, `#8E8E93` meta, `#B58B4C` gold premium tag (est.).
> **Type:** Grotesk 18pt greeting with the city in grey; titles 14pt; meta 11pt caps.
> **Components:** Poster tiles, vertical ribbon labels, inline city switcher.
> **Why it works:** Black UI lets each event's own poster set the mood, like a gig flyer wall.
> **Rebuild:** Compose `LazyVerticalStaggeredGrid(StaggeredGridCells.Fixed(2))`; ribbon `Text(..., modifier = Modifier.rotate(-90f))` pinned to the poster edge.

Source: [App Store: Speakeasy: Events & IRL](https://apps.apple.com/us/app/speakeasy-events-irl/id1642351956)

*(Screenshot `sleek-mobile-app-ui-references-33-daylio-mood-journal-entries.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/47/1b/9f/471b9fe2-0943-3450-dd2c-2a565c4b1d7c/en_ios_65_4.jpg/600x1300bb.jpg -->

> [!example]- Spec: Daylio — mood entries timeline
> **What:** Daylio (micro-diary) entries: each day a card with a coloured mood face, mood word, time, activity icons and an optional note and photos.
> **Layout:** Month header with arrows and search. Cards: 40pt mood face (green good, teal rad, blue meh, red awful), mood word coloured to match, activity chips "• good sleep • reading", note text, photos in a 3-up row. A vertical connector links entries on the same day. Tab bar with a big centre "+".
> **Palette:** `#30C26A` app green, `#FFFFFF` cards, mood colours `#7CC242` `#3DBB9C` `#3D86C6` `#E2504C` (est.), `#F1F6EE` "yesterday" header.
> **Type:** SF Pro; mood word 20pt bold coloured; meta 13pt.
> **Components:** Mood face icons, inline activity chips with icons, centre "+" tab button.
> **Why it works:** Logging is 2 taps (mood + activities), and colour per mood turns the list into a chart over time.
> **Rebuild:** Godot `VBoxContainer` cards with `StyleBoxFlat` radius 12; mood colour map as a `Dictionary`; activity chips via `HFlowContainer`.

Source: [App Store: Daylio Journal - Mood Tracker](https://apps.apple.com/us/app/daylio-journal-mood-tracker/id1194023242)

*(Screenshot `sleek-mobile-app-ui-references-34-duolingo-select-the-correct-image-exercise.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/cb/ee/31/cbee31c9-a814-b59b-db16-3136ce60d20d/V2_iOS6.5_02.jpg/600x1300bb.jpg -->

> [!example]- Spec: Duolingo — "select the correct image" exercise
> **What:** Duolingo lesson: progress bar, prompt with audio button, 2x2 picture choices, selected card highlighted.
> **Layout:** Close X, thick green progress bar, energy counter (pink bolt "25") top. Prompt "Select the correct image", blue speaker button + word. 2x2 cards: illustration + label; selected card gets a blue fill and border. Bottom: big "CHECK" button (shown here as a feature caption).
> **Palette:** `#58CC02` progress green, `#1CB0F6` selected blue, `#DDF4FF` selected fill, `#E5E5E5` card border, `#FF4B4B` / `#CE82FF` accents, `#4B4B4B` text.
> **Type:** DIN Next Rounded (Duolingo's "Feather Bold" for headings); prompt 22pt bold; labels 17pt.
> **Components:** 3D "chunky" cards: 2pt border + 4pt bottom border in a darker shade, pressed state removes the bottom border.
> **Why it works:** Big tap targets, a single clear task, and tactile chunky buttons make each tap satisfying.
> **Rebuild:** CSS: `border:2px solid #E5E5E5;border-bottom-width:4px;border-radius:16px;` and `.selected{background:#DDF4FF;border-color:#84D8FF}`; `:active{border-bottom-width:2px;transform:translateY(2px)}`. Same trick in Roblox: a darker `Frame` 4px under the button, offset on press.

Source: [App Store: Duolingo: Learn Languages](https://apps.apple.com/us/app/duolingo-learn-languages/id570060128)

*(Screenshot `sleek-mobile-app-ui-references-35-retro-profile-with-weekly-photo-rows.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/5b/29/4f/5b294f96-00f8-4d68-e86c-77d6e9f0c316/2-Journals_iOS_EN.png/600x1300bb.jpg -->

> [!example]- Spec: Retro — private profile with weekly photo rows
> **What:** Retro (weekly photo sharing) profile: username in serif, stats, two outline buttons, then each week as a row of day-labelled photos.
> **Layout:** White card on a dark photo background. Serif username 24pt + avatar right. Three icon rows (Weeks Posted, Homebase, Last photo). Two outline pill buttons (Recaps, Share Profile) + gear circle. Week headers ("Week 27 Jul 3 – 9" + "…") and 4-up square photos with day labels (Mon, Tue, Wed, Thu) and a "+" tile for today.
> **Palette:** `#FFFFFF` card, `#111111` text and outlines, `#24302E` dark backdrop (est.).
> **Type:** Serif display (Canela / GT Super style) for the name and marketing; SF Pro 12–13pt UI.
> **Components:** Outline pills, day-labelled photo tiles, add tile with "+".
> **Why it works:** Black-and-white UI so friends' photos are the only colour; weekly rows make posting feel like a ritual, not a feed.
> **Rebuild:** Compose `LazyRow` per week with `Box(Modifier.size(84.dp).clip(RoundedCornerShape(6.dp)))` + `Text("Mon", Modifier.align(Alignment.BottomStart))`; buttons `OutlinedButton(shape = CircleShape)`.

Source: [App Store: Retro — Photos with Friends](https://apps.apple.com/us/app/retro-photos-with-friends/id6443709020)

*(Screenshot `sleek-mobile-app-ui-references-36-finch-goal-buddies-checklist-with-pet-birds.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/e8/ca/ee/e8caee25-4118-702c-c751-02a9ce6b8c66/iPhone_social_large_02.jpg/600x1300bb.jpg -->

> [!example]- Spec: Finch — Goal Buddies checklist
> **What:** Finch (self-care pet) shared goals: two pet birds in a forest scene, then a goal list with two check columns (you and your friend).
> **Layout:** Illustrated scene in a rounded card top half. "Goal Buddies" title with two avatars. Rows: emoji icon, goal name, two big circle checks (purple for you, blue for friend).
> **Palette:** `#A8DBFF` sky page (est.), `#7EC850` grass (est.), `#7C4DFF` purple check, `#2EA8FF` blue check, `#3FBF6B` both-done green, `#FFFFFF` list card.
> **Type:** Rounded heavy (Nunito ExtraBold-like) 22pt headings; rows 16pt bold.
> **Components:** Double-column check circles (32pt), drag handles on rows.
> **Why it works:** Social accountability is shown as two checkmarks side by side. Cute art lowers pressure.
> **Rebuild:** Roblox/Unity-friendly too: each row a `UIListLayout` item with two `ImageButton` circles; tween fill colour + scale 1.15 → 1 on tap.

Source: [App Store: Finch: Self-Care Pet](https://apps.apple.com/us/app/finch-self-care-pet/id1528595748)

*(Screenshot `sleek-mobile-app-ui-references-37-stoic-dark-tile-menu-with-3d-icons.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/17/ff/1c/17ff1c5e-6ab6-5d8d-1c08-2ccb24207282/3-iphone-small-en.jpg/392x696bb.jpg -->

> [!example]- Spec: stoic. — dark tile menu
> **What:** stoic. (journal and mental health) "sleep better." hub: a 2x2 grid of dark tiles with glossy black-and-white icons.
> **Layout:** Lowercase title "sleep better." 30pt bold, 2-line grey subtitle. 2x2 tiles (Evening AI Reflection, Sleep Lessons, Meditations, CBT-I Journal), each a near-black rounded square with a large white-on-black 3D icon in a circle and a 2-line label.
> **Palette:** `#000000` page, `#1C1C1E` tiles, `#FFFFFF` icons and labels, `#A1A1A6` subtitle.
> **Type:** SF Pro Rounded / Inter; title lowercase bold; tile labels 15pt medium centred.
> **Components:** Square tiles 24pt radius, monochrome 3D icons (planet, moon, balloon, magnifier).
> **Why it works:** Strict monochrome reads as calm and serious; the icons provide all the visual interest.
> **Rebuild:** `LazyVGrid(columns:[.init(spacing:12),.init()],spacing:12)` of `RoundedRectangle(cornerRadius:24).fill(Color(white:0.11)).aspectRatio(1,contentMode:.fit)`.

Source: [App Store: stoic. journal & mental health](https://apps.apple.com/us/app/stoic-journal-mental-health/id1312926037)

*(Screenshot `sleek-mobile-app-ui-references-38-cash-app-send-money-keypad-on-green.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/60/51/dc/6051dc59-6268-aa3e-b207-e449e4ac8171/US_P2P_iPhone6.5__03.png/600x1300bb.jpg -->

> [!example]- Spec: Cash App — amount keypad
> **What:** Cash App's signature "enter an amount" screen.
> **Layout:** Entire screen is brand green. Amount `$20` huge and centred in the top third. 3x4 number pad in the middle. Two half-width darker-green pills (Pool / Request), then one full-width black "Pay" pill. Three-icon tab bar at the bottom (bank, $, clock).
> **Palette:** `#00D632` Cash green, `#00B82A` darker pill fill (est.), `#000000` primary button and digits, `#E8E6E1` warm grey store backdrop.
> **Type:** Cash Sans (custom grotesk); amount ~96pt bold; keypad 24pt medium.
> **Components:** Borderless keypad keys (no boxes), stacked secondary/primary buttons, minimal 3-tab bar.
> **Why it works:** The whole app is the colour of money; the amount is the only thing that matters, so it is the biggest thing. No card chrome at all.
> **Rebuild:** Compose: `Column(Modifier.fillMaxSize().background(Color(0xFF00D632)))`; keypad `LazyVerticalGrid(GridCells.Fixed(3))` of `TextButton`s; amount `Text(fontSize = 96.sp, fontWeight = FontWeight.Bold)` with `AnimatedContent` on each digit.

Source: [App Store: Cash App](https://apps.apple.com/us/app/cash-app/id711923939)

## Settings and controls

Settings that explain themselves: helper text, status words and settings placed where they are used.

*(Screenshot `sleek-mobile-app-ui-references-39-revolut-security-settings-list-on-dark.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/ab/aa/1e/abaa1ed9-827a-c56f-0b01-b23e457971b6/Screen_3_1206x2622.jpg/600x1300bb.jpg -->

> [!example]- Spec: Revolut — Security settings hub
> **What:** Security settings: three quick actions then grouped settings rows.
> **Layout:** Hero band with a dotted wave texture, shield title "Security" centred, three round quick-action buttons (Report fraud, Lost card, Lost device). Then grouped dark cards: "Wealth Protection — Active · With selfie-check" alone; group of 4 rows (Card security, Card connections, Payments, Payees); group with Sign-in & Passcode, Devices.
> **Palette:** `#000000` base, `#1C1C1E` grouped cards, `#2C2C2E` button circles, `#30D158` "Active" text, `#FFFFFF` row titles, `#8E8E93` chevrons.
> **Type:** Grotesk 15–16pt rows; title 24pt bold.
> **Components:** Inset grouped list with 16pt radius, leading line icons (20pt), chevrons, status subtitle in green.
> **Why it works:** Emergency actions are first and one tap away; everything else is calm grouped rows. Status text ("Active") gives reassurance without opening the row.
> **Rebuild:** SwiftUI `List { Section { ... } }.listStyle(.insetGrouped).scrollContentBackground(.hidden).background(.black)`; subtitle `Text("Active").foregroundStyle(.green) + Text(" · With selfie-check").foregroundStyle(.secondary)`.

Source: [App Store: Revolut: send, spend, and save](https://apps.apple.com/us/app/revolut-send-spend-and-save/id932493382)

*(Screenshot `sleek-mobile-app-ui-references-40-pocket-casts-playback-effects-settings-sheet.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/ea/11/bd/ea11bdfc-cf53-51b4-1107-7c2df6d4d1b6/5.png/600x1300bb.jpg -->

> [!example]- Spec: Pocket Casts — playback effects (settings in a sheet)
> **What:** Pocket Casts' Now Playing → Playback Effects sheet: scope switch, speed stepper, toggles with explainer text.
> **Layout:** Top tabs (Now Playing / Details / Bookmarks) over large episode artwork. A dark sheet slides up: caps title "PLAYBACK EFFECTS", segmented control (All podcasts / This podcast, the active one white). Rows: Speed with "−" `1,8x` "+" stepper; Trim Silence toggle + grey "saved 0 days, 0 hours, 18 minutes" note; Volume Boost toggle + "Voices sound louder".
> **Palette:** `#121A26` navy sheet (est.), `#FFFFFF` active segment and values, `#3A4556` toggle track off (est.), `#8B96A8` notes.
> **Type:** SF Pro; rows 16pt; notes 12pt grey; caps title 11pt tracked.
> **Components:** Segmented scope switch, circular stepper buttons with a value box, iOS toggles, inline helper text.
> **Why it works:** Settings live where you need them (on the player), and the scope switch answers "for this show only?" up front. Helper text shows the benefit in your own numbers.
> **Rebuild:** SwiftUI `.sheet { Form { Picker("",selection:$scope){...}.pickerStyle(.segmented); Stepper(value:$speed,in:0.5...3,step:0.1){...}; Toggle("Trim Silence",isOn:$trim) } .presentationDetents([.medium]) }`.

Source: [App Store: Pocket Casts: Podcast Player](https://apps.apple.com/us/app/pocket-casts-podcast-player/id414834813)

*(Screenshot `sleek-mobile-app-ui-references-41-arc-search-block-ads-toggles-card.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/80/50/b8/8050b8bc-e9cf-0018-8c35-aba31187f6df/794947f2-8d21-4f03-9d6d-67a5cd9e4c23_iphone_5.5_-_05.jpg/392x696bb.jpg -->

> [!example]- Spec: Arc Search — privacy toggles card
> **What:** Arc Search (mobile browser) store frame: a floating card with three toggles (Block Ads, Block Cookie Banners, Block Trackers) over a web page.
> **Layout:** Browser page behind (newspaper). A white card overlaps the page with a large soft shadow; each row: 28pt colourful rounded icon, label, green toggle.
> **Palette:** `#FFFDF2` → `#EAF3FF` pastel page gradient (est.), `#FFFFFF` card, `#34C759` toggles, `#3047D8` headline blue (est.), icon tiles red/orange/yellow.
> **Type:** SF Pro 17pt rows; headline 22pt semibold in blue.
> **Components:** Settings card with coloured icon tiles (like iOS Settings), heavy diffused shadow `0 20 60 rgba(0,0,0,.15)`.
> **Why it works:** Turns settings into the feature pitch: three plain promises with switches already on.
> **Rebuild:** Tailwind: `rounded-2xl bg-white shadow-[0_20px_60px_rgba(0,0,0,.15)] divide-y`, row `flex items-center gap-3 px-4 py-3`, icon `size-7 rounded-lg bg-red-500`.

Source: [App Store: Arc Search — Find it, Faster](https://apps.apple.com/us/app/arc-search-find-it-faster/id6472513080)

*(Screenshot `sleek-mobile-app-ui-references-42-suncast-golden-hour-times-list.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/1c/7d/1a/1c7d1af4-5c02-c618-9881-386c13b3d3b0/iphone_times_en.jpg/600x1300bb.jpg -->

> [!example]- Spec: SunCast — golden hour times list
> **What:** SunCast (sun tracker for photographers) "Times" tab: day length, solar noon, nadir, then a highlighted Golden Hours group.
> **Layout:** Location header (Apple Park). Grouped rows: icon, label, time right. The Golden Hours group is lifted out as a white card with shadow (Morning Start 7:20, Morning End 7:59, Evening Start 16:40, Evening End 17:19). Bottom: "Dawn 6:52" with a gradient day slider (blue → orange → blue) and a date + time pill pair; 5-tab bar (Map, Live View, Times, Weather, Settings).
> **Palette:** `#F2F2F7` page, `#FFFFFF` cards, `#F5A623` sun glyphs and selected tab, `#2F6FE4` → `#F7A541` slider gradient (est.), `#111111` times.
> **Type:** SF Pro 15pt rows, times monospaced digits.
> **Components:** Lifted group card, gradient time scrubber, sun-position icons per row.
> **Why it works:** Plain table for facts, but the one group users came for is visually raised.
> **Rebuild:** SwiftUI grouped `List`; raised group as a separate `VStack` card with `.shadow(color:.black.opacity(0.12),radius:20,y:8)`; slider `Slider` with a custom track `LinearGradient`.

Source: [App Store: Sun Tracker & Seeker: SunCast](https://apps.apple.com/us/app/sun-tracker-seeker-suncast/id6757196901)

## Widgets and notifications

Home-screen widgets and alerts: one giant value per widget, brand voice kept.

*(Screenshot `sleek-mobile-app-ui-references-43-not-boring-weather-home-screen-widgets-grid.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/30/46/a5/3046a5c8-044e-22ce-4950-0686367d52b7/b3638168-cb21-475b-b123-4162c0e4ebbf_weather-iphoneB-3.png/600x1300bb.jpg -->

> [!example]- Spec: (Not Boring) Weather — widget set
> **What:** A sheet of small and medium iOS widgets.
> **Layout:** 2-column grid of small square widgets (city + temp top-left, big symbol), and medium widgets (huge condensed temp numerals "65" left, "LIGHT RAIN" stacked, 3D cloud icon right, temperature range bar along the bottom).
> **Palette:** `#1C1C1E` page, `#2C2C2E` dark widget, `#FFFFFF` light widget, `#FF1A1A` red "sun" disc, `#35A7FF` range highlight, `#8E8E93` mono labels.
> **Type:** Ultra-condensed display numerals (Druk Condensed / Bebas-style) 64–80pt for temperatures; mono 10pt uppercase captions.
> **Components:** Range bar with a highlighted current-range segment and round end markers, moon-phase disc, "AQI GOOD" stacked condensed word.
> **Why it works:** Each widget has one giant number readable from across a room. Mixed light/dark widgets give the grid rhythm.
> **Rebuild:** WidgetKit `systemSmall`/`systemMedium` with `.containerBackground(Color(white:0.17),for:.widget)`; numerals `Font.custom("BebasNeue",size:80)`; range bar = `Capsule()` with an overlaid `Capsule().fill(.blue)` offset by `GeometryReader`.

Source: [App Store: (Not Boring) Weather](https://apps.apple.com/us/app/not-boring-weather/id1531063436)

*(Screenshot `sleek-mobile-app-ui-references-44-carrot-weather-widgets-on-home-screen.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/bb/88/ec/bb88ec58-dad7-6ef3-d6d2-f3e0d9ff55ac/8baae691-6c1b-425f-86f9-2a3617b3fcea_phone-chonk-widget.png/392x696bb.png -->

> [!example]- Spec: CARROT Weather — widget stack
> **What:** CARROT Weather's widget showcase: small current-temp widget with a joke line, small hourly widget, large map widget, medium 5-day list.
> **Layout:** Phone mock centred on a bright blue field; widgets fill the home screen in a 2x2 + full-width + full-width pattern.
> **Palette:** `#0A84FF` → `#0060DF` blue gradient field (est.), `#1A3BA8` deep navy widget (est.), `#FFFFFF` text, `#FFD60A` sun icon, `#30D158` radar green.
> **Type:** SF Pro Rounded; temp 34pt semibold; day list 15pt; percentages in light blue.
> **Components:** Personality copy in the widget ("I brought out the sun so I can blind you with it."), radar map with a location dot and timestamp chip, 5-row forecast with precipitation % column.
> **Why it works:** Brand voice lives even in the widget; consistent navy cards make several widgets read as one set.
> **Rebuild:** `.containerBackground(LinearGradient(colors:[Color(hex:"#2B5CE6"),Color(hex:"#1A3BA8")],startPoint:.top,endPoint:.bottom),for:.widget)`; map via `MKMapSnapshotter` in the timeline provider.

Source: [App Store: CARROT Weather: Alerts & Radar](https://apps.apple.com/us/app/carrot-weather-alerts-radar/id961390574)

*(Screenshot `sleek-mobile-app-ui-references-45-carrot-weather-critical-and-time-sensitive-notific.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/d0/80/85/d08085b3-3452-cdb1-3573-730b70f14a34/d7345edb-d5f1-463c-b739-8c12c0474b53_phone-chonk-notifications.png/392x696bb.png -->

> [!example]- Spec: CARROT Weather — notification styles
> **What:** Three stacked lock-screen notifications (Critical, Time Sensitive x2) plus a red explainer card.
> **Layout:** Standard iOS notification banners (white, 20pt radius) with app icon left, a small caps interruption-level label above the title, a timestamp right. A red full-width callout below explains Critical Alerts.
> **Palette:** `#FFFFFF` banners, `#FF3B30` "CRITICAL" label and callout, `#8E8E93` "TIME SENSITIVE" label, `#1C1C1E` body text, `#0A84FF` page.
> **Type:** SF Pro 15pt semibold title, 15pt regular body, 11pt caps label.
> **Components:** Interruption-level labels, red warning triangle glyph.
> **Why it works:** Shows exactly how an alert will look and why it is allowed to break through, which earns the notification permission.
> **Rebuild:** `UNMutableNotificationContent().interruptionLevel = .timeSensitive` (or `.critical`, which needs an Apple entitlement); keep title under ~30 chars and body under ~110.

Source: [App Store: CARROT Weather: Alerts & Radar](https://apps.apple.com/us/app/carrot-weather-alerts-radar/id961390574)

*(Screenshot `sleek-mobile-app-ui-references-46-amie-calendar-widgets-collage.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/19/25/e9/1925e955-1662-d9ae-cbff-52df6cc94c9a/3707c674-1151-4913-9207-e6c60a235c77_Frame_2085652882.jpg/392x696bb.jpg -->

> [!example]- Spec: Amie — widget collage (birthday, today, to-do widgets)
> **What:** Amie (calendar + to-dos) widgets tilted in a collage: friends' birthdays, next meeting countdown, today list, blue to-do widget.
> **Layout:** Overlapping widget cards rotated ±8°; each has a coloured day label ("MON 13" in red), short event bars with a colour stripe, avatars with emoji badges.
> **Palette:** `#FFFFFF` widgets, `#1EA0F5` blue to-do widget (est.), `#E5484D` day label, `#A35CF2` purple squiggle, `#8BCB5A` green event, `#F3F3F5` page.
> **Type:** SF Pro Rounded; titles 15pt semibold; times 13pt grey.
> **Components:** Event chips with left colour stripe, avatar + birthday emoji, dashed "Enjoy your tomorrow!" empty state.
> **Why it works:** Playful tilts and doodles make a productivity tool feel friendly; the dashed empty state is a nice touch.
> **Rebuild:** WidgetKit `systemSmall` with `ForEach(events.prefix(3))` rows `HStack{ RoundedRectangle(cornerRadius:2).fill(color).frame(width:3); Text(title) }`; empty state `RoundedRectangle(cornerRadius:12).stroke(style:StrokeStyle(lineWidth:1,dash:[4]))`.

Source: [App Store: Amie - Todos, calendar](https://apps.apple.com/us/app/amie-todos-calendar/id1548277133)

## iOS 26 Liquid Glass

Apple Invites (an Apple app) shows Liquid Glass inside a real app; the two Apple Newsroom images show the system look and the icon tool.

*(Screenshot `sleek-mobile-app-ui-references-47-apple-invites-event-with-photo-background-and-rsvp.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/b3/a7/f5/b3a7f530-87d9-02cb-c987-83fb3661a8bf/Event_View.png/600x1300bb.jpg -->

> [!example]- Spec: Apple Invites — event page with RSVP (Liquid Glass era)
> **What:** Apple Invites event: full-bleed photo, title, date and place, three-way RSVP control, host note card, guest count.
> **Layout:** Glass circular close button top-left, glass capsule with calendar + more top-right. Photo fills the top 55% and fades into a colour sampled from it. Title "Sophie's 25th" 34pt, date and place under it. A glass segmented RSVP (Going ✓ selected with a cream fill / Not Going / Maybe). Translucent card: host avatars, "Hosted by…", 4-line note. Next card: "12 Going · 3 Maybe · 4 Not Going" with an avatar cluster.
> **Palette:** Photo-derived: `#B3563C` terracotta wash (est.), `rgba(255,255,255,.18)` glass, `#F5EBD7` selected segment (est.), `#2FA84F` check, `#FFFFFF` text.
> **Type:** SF Pro Rounded-ish display 34pt bold title; 17pt body.
> **Components:** Glass buttons, 3-state RSVP segment with icons, avatar bubbles of different sizes.
> **Why it works:** The page colour comes from the photo, so every invite feels custom. Glass controls float over content without boxing it in.
> **Rebuild:** iOS 26 SwiftUI: `.glassEffect(.regular, in: .capsule)` on the toolbar group and RSVP control; earlier iOS: `.background(.ultraThinMaterial, in: Capsule())`. Colour wash: average colour of the image (`CIAreaAverage`) as a `LinearGradient` under the photo.

Source: [App Store: Apple Invites](https://apps.apple.com/us/app/apple-invites/id6472498645)

*(Screenshot `sleek-mobile-app-ui-references-48-apple-liquid-glass-across-iphone-ipad-mac-watch-an.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://www.apple.com/newsroom/images/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/article/Apple-WWDC25-Liquid-Glass-hero-250609_big.jpg.large.jpg -->

> [!example]- Spec: Apple — Liquid Glass family shot (WWDC25)
> **What:** Apple Newsroom hero for the June 2025 redesign: TV, MacBook, iPad, iPhone and Watch all showing the Liquid Glass UI.
> **Layout:** Devices overlap left to right, largest at the back. Each shows a colourful wallpaper with translucent glass panels (Control Centre tiles, Dock, widgets) floating over it.
> **Palette:** Content-driven. Glass picks up the wallpaper: `#3B82F6`-ish blues and `#F472B6` pinks show through; light edges `rgba(255,255,255,.6)` and soft inner shadows.
> **Type:** SF Pro with heavier weights on Lock Screen clock (the clock now resizes around the photo subject).
> **Components:** Glass Dock, glass widgets, glass tab bars and toolbars, rounder concentric corners matching device corners.
> **Why it works:** One material across all devices; controls sit on a separate floating layer above content, so content can run edge to edge.
> **Rebuild:** SwiftUI (iOS 26 SDK): `.glassEffect()` / `.glassEffect(.regular.tint(.blue).interactive(), in: .capsule)`, group nearby glass with `GlassEffectContainer(spacing:)`; buttons `.buttonStyle(.glass)` and `.buttonStyle(.glassProminent)`. Web approximation: `backdrop-filter: blur(20px) saturate(180%); background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.35); box-shadow: inset 0 1px 0 rgba(255,255,255,.5)`.

Source: [Apple Newsroom: new software design (Liquid Glass)](https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/)

*(Screenshot `sleek-mobile-app-ui-references-49-icon-composer-app-building-a-liquid-glass-icon.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://www.apple.com/newsroom/images/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/article/Apple-WWDC25-Liquid-Glass-Icon-Composer-250609_big.jpg.large.jpg -->

> [!example]- Spec: Apple — Icon Composer (layered glass app icons)
> **What:** Apple's Icon Composer tool editing the Podcasts icon as stacked glass layers.
> **Layout:** Mac window: left sidebar of groups and layers, centre canvas with the large icon over a blue wave wallpaper, right inspector with toggles (Specular, Blur, Translucency, Dark, Shadow) and sliders.
> **Palette:** `#4F7BFF` → `#7C4DFF` icon gradient (est.), `rgba(255,255,255,.7)` inspector glass, `#0A84FF` toggles.
> **Type:** SF Pro 11–13pt inspector labels.
> **Components:** Layer list, per-layer glass properties, light/dark/tinted preview modes.
> **Why it works:** Icons become 2–4 flat layers and the system adds glass, highlights and tint modes, so one source file covers light, dark, tinted and clear looks.
> **Rebuild:** Design icon art as separate flat layers (background, mid, foreground symbol) with transparent PNG/SVG exports; import into Icon Composer and save the `.icon` file into the Xcode project. Keep the foreground symbol simple and high contrast.

Source: [Apple Newsroom: new software design (Liquid Glass)](https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/)

## Material 3 Expressive

Google's own images. The two before/after pairs (email, music) are the clearest guide to what "expressive" means in practice.

*(Screenshot `sleek-mobile-app-ui-references-50-material-3-expressive-collage-of-android-screens.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://storage.googleapis.com/gweb-uniblog-publish-prod/images/TAS_Material_3_Expressive_Blog_Header_1.width-1300.png -->

> [!example]- Spec: Google — Material 3 Expressive collage (May 2025 launch)
> **What:** Google's launch header: a grid of Android phone and watch screens in the M3 Expressive style.
> **Layout:** Staggered 6-column collage of phone screens on a lilac backdrop: Messages with a "NICE" sticker word, a stopwatch with huge stacked digits and a pink "Pause" pill, clock alarms in tall rounded tiles, a photo-heavy lock screen, a music player.
> **Palette:** `#C8A8F0` lilac backdrop (est.), `#6750A4` M3 primary purple, `#FFB4AB` / `#F28B82` salmon containers, `#1D1B20` dark surfaces, `#E8DEF8` secondary containers.
> **Type:** Google Sans Flex (variable width/weight); huge display numerals for clocks (~96sp), "rounded" weight axis.
> **Components:** Shape-morphing buttons, split/connected button groups, wavy progress indicators, very large corner radii (28–48dp), floating toolbars.
> **Why it works:** Size, shape and colour show what matters most on each screen (the Pause button is the biggest thing on the timer).
> **Rebuild:** Compose Material 3 (1.4+ / expressive APIs, some still `@ExperimentalMaterial3ExpressiveApi`): `MaterialExpressiveTheme`, `ButtonGroup`, `FloatingToolbar`, `LoadingIndicator`, `MaterialShapes.Cookie9Sided.toShape()`. Check current API status before use.

Source: [Google Keyword: Material 3 Expressive launch](https://blog.google/products/android/material-3-expressive-android-wearos-launch/)

*(Screenshot `sleek-mobile-app-ui-references-51-m3-expressive-event-app-with-bold-type-and-purple.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://storage.googleapis.com/gd-prod/images/9eb4679b-45ac-4202-9749-deae98c5b904.8494d1c6917c203f.webp -->

> [!example]- Spec: Google Design — expressive event app concept
> **What:** From Google Design's research article on expressive design: an "Events" screen with a giant condensed name "ELENA", a duotone photo and a data grid.
> **Layout:** Top bar (back, "Events", location chip "Milan", avatar). Day chips in a row (THURS, FRI, SAT, SUN) styled as white pills. Huge black condensed title. Purple duotone portrait. Two-column mono data (Where / Registration, When / Hosted By).
> **Palette:** `#C58AF9` lavender surface (est.), `#111111` display text, `#FFFFFF` chips, duotone photo in purple/black.
> **Type:** Extra-condensed black display (~64sp), monospace 12sp for data labels.
> **Components:** Pill chips, duotone image, label/value grid, neighbouring cards show a tool palette (Marker, Pen, Eraser, Highlighter pills) and a split "Comment" button.
> **Why it works:** Editorial type contrast (huge display + tiny mono) gives personality while staying in the M3 system.
> **Rebuild:** Compose `Text(style = TextStyle(fontFamily = condensed, fontWeight = FontWeight.Black, fontSize = 64.sp, letterSpacing = (-1).sp))`; duotone via `ColorFilter.colorMatrix` or a pre-processed image.

Source: [Google Design: Expressive Material Design research](https://design.google/library/expressive-material-design-google-research)

*(Screenshot `sleek-mobile-app-ui-references-52-non-expressive-email-compose-screen.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://storage.googleapis.com/gd-prod/images/14f564f3-4c8f-4fc1-a111-0e78ee2a6b1a.8494d1c6917c203f.webp -->

> [!example]- Spec: Google Design — "Non-expressive" email compose (the before)
> **What:** The control version used in Google's research: a standard email reply screen.
> **Layout:** Small icons top-right (attach, send, more), From/To/Subject rows, quoted thread, keyboard. The send action is a small icon in the top bar.
> **Palette:** `#FFFFFF` surface, `#1A73E8` send icon, `#5F6368` labels.
> **Type:** Roboto / Google Sans 14sp.
> **Components:** Standard text fields, tiny icon buttons.
> **Why it works (or not):** Everything has the same weight, so the main action (Send) is hard to find. Compare with the next image.
> **Rebuild:** Use as the "don't" example in a design review.

Source: [Google Design: Expressive Material Design research](https://design.google/library/expressive-material-design-google-research)

*(Screenshot `sleek-mobile-app-ui-references-53-m3-expressive-email-compose-with-big-send-button.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://storage.googleapis.com/gd-prod/images/d651bb02-a503-448d-b70e-968ecfaa266c.8494d1c6917c203f.webp -->

> [!example]- Spec: Google Design — M3 Expressive email compose (the after, "4x faster")
> **What:** The expressive version: photo attachment preview, message, a row of attach tools and a large round pink Send button right above the keyboard; a starburst sticker claims "4x faster!" (Google's study result for finding the key action).
> **Layout:** Photo card at top with rounded 24dp corners, message body card, tool row (5 small icons) + 56dp circular send FAB aligned right, keyboard tinted pink.
> **Palette:** `#C58AF9` backdrop, `#FCE4EC` pink surface tint (est.), `#F28B82` send button (est.), `#1D1B20` text.
> **Type:** Google Sans Flex 14sp body.
> **Components:** Large primary action next to the thumb, tinted keyboard, cookie/starburst shape.
> **Why it works:** The main action is big, coloured and in the thumb zone; secondary tools are small and grouped.
> **Rebuild:** Compose `LargeFloatingActionButton(shape = CircleShape, containerColor = MaterialTheme.colorScheme.tertiaryContainer)` placed in `Modifier.imePadding()` row above the keyboard.

Source: [Google Design: Expressive Material Design research](https://design.google/library/expressive-material-design-google-research)

*(Screenshot `sleek-mobile-app-ui-references-54-non-expressive-music-app-your-mix.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://storage.googleapis.com/gd-prod/images/c957f494-8bb2-43a8-af40-5022f375aa34.8494d1c6917c203f.webp -->

> [!example]- Spec: Google Design — "Your Mix" music screen, non-expressive
> **What:** Dark music app home (before): small title, small play button, a row of square album tiles, a track list, a standard navigation bar.
> **Layout:** Title 22sp left + small round play icon right, 3 square tiles, 4 track rows (thumb, title, artist, duration), 3-item bottom nav with a pill indicator.
> **Palette:** `#121212` surface, `#A8C7FA` play icon (est.), `#E3E3E3` text.
> **Type:** 14–22sp sans.
> **Components:** Standard nav bar, list rows.
> **Why it works (or not):** Correct but flat: nothing tells you what to tap first.
> **Rebuild:** Use as the baseline to compare against the expressive version below.

Source: [Google Design: Expressive Material Design research](https://design.google/library/expressive-material-design-google-research)

*(Screenshot `sleek-mobile-app-ui-references-55-m3-expressive-music-app-with-huge-title-and-play-b.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://storage.googleapis.com/gd-prod/images/58422bad-683e-45e2-b533-a1d489d20d7b.8494d1c6917c203f.webp -->

> [!example]- Spec: Google Design — "Your Mix" music screen, M3 Expressive
> **What:** Same content redesigned: huge "Your Mix" headline, a big circular play button, album art cropped into a large pill/stadium shape with smaller circles around it.
> **Layout:** Headline 2 lines ~56sp extra-bold at top-left, 80dp play button right of it, artwork shapes fill the middle, nav bar unchanged.
> **Palette:** `#121212` surface, `#A8C7FA` light-blue play button, `#FFFFFF` headline, artwork colours.
> **Type:** Google Sans Flex extra-bold wide.
> **Components:** Shape-masked imagery (`MaterialShapes` pill, circle), oversized primary button.
> **Why it works:** Hierarchy through size and shape: title, play and art are obvious; it feels like a poster.
> **Rebuild:** Compose `Image(modifier = Modifier.clip(MaterialShapes.Pill.toShape()))` (expressive shapes API) or `RoundedCornerShape(percent = 50)`; play button `FilledIconButton(modifier = Modifier.size(80.dp))`.

Source: [Google Design: Expressive Material Design research](https://design.google/library/expressive-material-design-google-research)

*(Screenshot `sleek-mobile-app-ui-references-56-m3-expressive-component-sampler-toolbar-and-wavy-p.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://storage.googleapis.com/gd-prod/images/9e27e37b-4868-4bf7-84f6-314ee1325a61.8494d1c6917c203f.webp -->

> [!example]- Spec: Google Design — expressive components sampler
> **What:** A tile board of M3 Expressive pieces: a floating toolbar (check, heart, doc, calendar + pink edit FAB), three progress bars (one wavy), a scalloped "cookie" shape, a square "+" FAB.
> **Layout:** Lilac rounded tiles on a pale grid.
> **Palette:** `#E8DEF8` tiles, `#FFFFFF` toolbar, `#F8BBD9` pink FAB (est.), `#4F378B` cookie shape, `#7E5AA8` progress.
> **Type:** n/a.
> **Components:** `HorizontalFloatingToolbar` with a separate FAB, `LinearWavyProgressIndicator`, `MaterialShapes.Cookie9Sided`, small square FAB.
> **Why it works:** Shows the expressive toolkit: wavy progress for "alive" states, playful shapes for emphasis, toolbar + FAB split.
> **Rebuild:** Compose (expressive APIs, check status): `LinearWavyProgressIndicator(progress = { p })`, `HorizontalFloatingToolbar(expanded = true, floatingActionButton = { FloatingToolbarDefaults.VibrantFloatingActionButton(...) }) { IconButton(...) }`.

Source: [Google Design: Expressive Material Design research](https://design.google/library/expressive-material-design-google-research)

*(Screenshot `sleek-mobile-app-ui-references-57-wear-os-material-3-expressive-screens-collection.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgEiKjUOvVipBfVLc63BnN0aStSHhxxn_M48DVcCrjPyRIuDU-pE-8Ko1AHSB3Bd7bDMwtYUCIG7nMTEFyXNQHMYRY6IitGCJCR1_s3OohnIRZ0E0_h527kK0XQE7X_N6HC1ykFuHcCPulUsoy73fF_4RQ6w_FMt4Afz96vcO93fsAWjbJ3-OcxbG-z91Y/s16000/material-3-expressive-design-library-wear-os-spotlight.png -->

> [!example]- Spec: Android Developers — Wear OS M3 Expressive screens
> **What:** A strip of round Wear OS screens in the new style: edge-hugging buttons, a year picker, health tiles, media controls, confirm/cancel shapes.
> **Layout:** Round 1:1 screens, content follows the circle; primary buttons hug the bottom edge (flat top, round bottom).
> **Palette:** `#000000` backgrounds, `#A8C7FA` / `#D3E3FD` blue containers, `#F2B8B5` red, `#C4EED0` green (est.).
> **Type:** Google Sans Flex, large numerals (e.g. heart rate 75).
> **Components:** `EdgeButton`, `TransformingLazyColumn` (items scale and morph as they scroll), wavy circular progress, shape-differentiated confirm/cancel.
> **Why it works:** Uses the round screen instead of fighting it; actions sit where the thumb lands.
> **Rebuild:** Compose for Wear OS Material 3: `EdgeButton(onClick = {}) { Text("Done") }` inside `ScreenScaffold(edgeButton = ...)`, list `TransformingLazyColumn`.

Source: [Android Developers Blog: Material 3 Expressive for Wear OS](https://android-developers.googleblog.com/2025/08/introducing-material-3-expressive-for-wear-os.html)


## Patterns across these references

| Pattern | Seen in | How to apply |
|---|---|---|
| One hero metric, huge and light-weight | Opal, RISE, Oura, WHOOP, Robinhood, Cash App | 40–96pt number, light or semibold weight, a 10–13pt caps label under it, nothing else at that size |
| Ring or arc gauge for "progress to a target" | Opal, WHOOP, Cash App savings, RISE, Oura | 10–14pt stroke, round caps, track at 10–15% opacity, start at 12 o'clock |
| Shaded "normal range" band behind a line | Bevel, Gentler Streak | Band = 15–35% tint of the line colour; status word ("Normal range") in green next to the value |
| Floating capsule tab bar + separate round action | Oura, Gentler Streak, Linear, Structured (FAB) | 56–64pt high capsule, 16–24pt from the bottom edge, material blur, action button outside the capsule |
| Grouped inset lists for settings | Revolut security, Pocket Casts, SunCast | 16pt radius groups, 20pt icons, helper text under the row title, status in colour (green "Active") |
| Content-coloured surfaces | Apple Invites, Revolut pockets, Day One journals | Sample the photo or let the user pick a colour; tint background or header with it |
| Photo/poster grids with neutral chrome | Sofa, Speakeasy, Retro, Day One | Black or white chrome, 2-up or 3-up grid, 6–12pt radius, metadata under the image in 11–13pt |
| Mascot or 3D object as emotional anchor | Finch, Gentler Streak, Opal gem, Not Boring Weather, Airbnb icons | Keep it in one region of the screen; never inside data rows |
| Serif display + sans UI | Oura, Retro, Craft, Tiimo, Partiful marketing | Serif only for 1 headline per screen; all controls in the system sans |
| Monospace caps for data labels | Not Boring Weather, WHOOP, Marathon-style HUDs | 10–12pt uppercase mono with +0.5–1pt tracking for labels; values in a proportional font |

### Typical tokens pulled from these apps

| Token | Light (Things / Airbnb / Copilot style) | Dark (Linear / Robinhood / Oura style) |
|---|---|---|
| Background | `#F2F2F7` or warm `#F7F5F2` | `#000000`–`#0F0F11` |
| Card | `#FFFFFF`, radius 16–20pt, shadow `0 2 8 rgba(0,0,0,.04)` | `#1C1C1E`–`#1B1B1F`, radius 16–20pt, no shadow, optional 1px `#FFFFFF14` border |
| Primary text | `#1C1C1E` | `#EDEDEF` |
| Secondary text | `#8E8E93` | `#8A8F98` |
| Accent (pick one) | `#2F7CF6` blue, `#FF385C` red, `#00D632` green | `#CCFF00` lime, `#6E79D6` indigo, `#7FB6FF` ice blue |
| Positive / negative | `#22C55E` / `#EF4444` | `#30D158` / `#FF453A` |
| Spacing scale | 4, 8, 12, 16, 20, 24, 32 | same |

## iOS 26 Liquid Glass and Material 3 Expressive: what changes in practice

| Topic | iOS 26 Liquid Glass | Material 3 Expressive |
|---|---|---|
| Core idea | A translucent "glass" layer for controls that floats above content and picks up its colour (Apple Newsroom, 2025-06-09) | Use size, shape, colour and motion to make the main action obvious; research-backed claim that key actions are found faster (Google Design) |
| Navigation | Tab bars float, shrink when scrolling down and expand when scrolling back (Apple Newsroom) | Flexible navigation bar, floating toolbars, larger FABs, button groups |
| Shapes | Rounder, concentric corners that match the device corners | 35-shape library (cookie, pill, clover…) and shape morphing on press |
| Type | SF Pro, bolder Lock Screen clock that adapts to the photo | Google Sans Flex (variable), larger display sizes |
| APIs | SwiftUI `glassEffect(_:in:)`, `GlassEffectContainer`, `.buttonStyle(.glass)` (check `.glassProminent` in current docs) | Compose Material 3 1.4+ with `@ExperimentalMaterial3ExpressiveApi` pieces: `MaterialExpressiveTheme`, `ButtonGroup`, `HorizontalFloatingToolbar`, `LinearWavyProgressIndicator`, `MaterialShapes` |
| Watch | watchOS 26 uses the same glass language | Wear OS 6: `EdgeButton`, `TransformingLazyColumn` |
| Risk | Legibility over busy photos; test with Reduce Transparency and Increase Contrast on | Over-decorating; keep expressive shapes for 1–2 elements per screen |

## Worked example: a "sleep score" home screen in the style of Oura, WHOOP and Opal

Goal: an example sleep-tracker home with one hero score, a band chart, a grouped list and a floating tab bar, adapted (not copied) from the references above. Tokens: background `#0E1116`, card `#1A1D22`, text `#FFFFFF` / `#8E8E93`, accent `#7FB6FF`, good `#30D158`, warning `#F5A524`.

**Layout grid (iPhone, 393pt wide):** 20pt side margins; hero block 280pt high; cards full width with 12pt gaps; floating tab bar 64pt high, 20pt from the bottom safe area, separate 56pt round "+" on the right.

**SwiftUI (iOS 17+, glass modifier only on iOS 26). Not run — check before use.**

```swift
import SwiftUI
import Charts

struct NightPoint: Identifiable { let id = UUID(); let hour: Double; let hr: Double }

struct SleepHomeView: View {
    let score = 84
    let points: [NightPoint] = (0..<16).map { NightPoint(hour: Double($0) * 0.5, hr: 52 + Double.random(in: -4...6)) }

    var body: some View {
        ZStack(alignment: .bottom) {
            Color(hex: 0x0E1116).ignoresSafeArea()
            ScrollView {
                VStack(spacing: 12) {
                    hero
                    bandChart
                    detailList
                }
                .padding(.horizontal, 20)
                .padding(.bottom, 120)
            }
            floatingTabBar
        }
        .preferredColorScheme(.dark)
    }

    private var hero: some View {
        VStack(spacing: 6) {
            ZStack {
                Circle().stroke(.white.opacity(0.1), lineWidth: 12)
                Circle()
                    .trim(from: 0, to: CGFloat(score) / 100)
                    .stroke(AngularGradient(colors: [Color(hex: 0x7FB6FF).opacity(0.4), .white], center: .center),
                            style: StrokeStyle(lineWidth: 12, lineCap: .round))
                    .rotationEffect(.degrees(-90))
                VStack(spacing: 2) {
                    Text("\(score)").font(.system(size: 56, weight: .light)).monospacedDigit()
                    Text("SLEEP SCORE").font(.caption2.weight(.semibold)).tracking(1.2).foregroundStyle(.secondary)
                }
            }
            .frame(width: 200, height: 200)
            Text("Rested. A good day for a hard workout.")
                .font(.system(.title3, design: .serif))
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 24)
    }

    private var bandChart: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("Resting heart rate").font(.subheadline.weight(.semibold))
                Spacer()
                Text("Normal range").font(.caption).foregroundStyle(Color(hex: 0x30D158))
            }
            Chart {
                RectangleMark(xStart: .value("Start", 0), xEnd: .value("End", 7.5),
                              yStart: .value("Low", 48), yEnd: .value("High", 58))
                    .foregroundStyle(Color(hex: 0x7FB6FF).opacity(0.15))
                ForEach(points) { p in
                    LineMark(x: .value("Hour", p.hour), y: .value("BPM", p.hr))
                        .interpolationMethod(.catmullRom)
                        .foregroundStyle(Color(hex: 0x7FB6FF))
                }
            }
            .chartYAxis(.hidden)
            .chartXAxis { AxisMarks(values: [0, 7.5]) }
            .frame(height: 120)
        }
        .padding(16)
        .background(Color(hex: 0x1A1D22), in: RoundedRectangle(cornerRadius: 20))
    }

    private var detailList: some View {
        VStack(spacing: 0) {
            row(icon: "bed.double.fill", title: "Time asleep", value: "7h 16m")
            Divider().overlay(.white.opacity(0.06))
            row(icon: "waveform.path.ecg", title: "HRV", value: "64 ms")
            Divider().overlay(.white.opacity(0.06))
            row(icon: "thermometer.medium", title: "Temperature", value: "+0.1°")
        }
        .background(Color(hex: 0x1A1D22), in: RoundedRectangle(cornerRadius: 20))
    }

    private func row(icon: String, title: String, value: String) -> some View {
        HStack {
            Image(systemName: icon).frame(width: 24).foregroundStyle(Color(hex: 0x7FB6FF))
            Text(title)
            Spacer()
            Text(value).monospacedDigit().foregroundStyle(.secondary)
            Image(systemName: "chevron.right").font(.caption).foregroundStyle(.tertiary)
        }
        .padding(16)
    }

    @ViewBuilder private var floatingTabBar: some View {
        HStack(spacing: 12) {
            HStack(spacing: 28) {
                ForEach(["sun.max.fill", "moon.fill", "heart.fill"], id: \.self) { name in
                    Image(systemName: name).font(.title3)
                }
            }
            .padding(.horizontal, 28).frame(height: 64)
            .modifier(GlassOrMaterial(shape: Capsule()))
            Image(systemName: "plus").font(.title2.weight(.semibold))
                .frame(width: 56, height: 56)
                .modifier(GlassOrMaterial(shape: Circle()))
        }
        .padding(.bottom, 20)
    }
}

/// Uses Liquid Glass on iOS 26+, falls back to a blur material on older systems.
struct GlassOrMaterial<S: Shape>: ViewModifier {
    let shape: S
    func body(content: Content) -> some View {
        if #available(iOS 26.0, *) {
            content.glassEffect(.regular.interactive(), in: shape)
        } else {
            content.background(.ultraThinMaterial, in: shape)
        }
    }
}

extension Color {
    init(hex: UInt32) {
        self.init(red: Double((hex >> 16) & 0xFF) / 255,
                  green: Double((hex >> 8) & 0xFF) / 255,
                  blue: Double(hex & 0xFF) / 255)
    }
}
```

**Jetpack Compose equivalent of the hero ring (Compose Material 3). Not run — check before use.**

```kotlin
@Composable
fun ScoreRing(score: Int, modifier: Modifier = Modifier) {
    val accent = Color(0xFF7FB6FF)
    Box(modifier.size(200.dp), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val stroke = Stroke(width = 12.dp.toPx(), cap = StrokeCap.Round)
            drawArc(Color.White.copy(alpha = 0.1f), 0f, 360f, false, style = stroke)
            drawArc(
                brush = Brush.sweepGradient(listOf(accent.copy(alpha = 0.4f), Color.White)),
                startAngle = -90f, sweepAngle = 360f * score / 100f, useCenter = false, style = stroke
            )
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("$score", fontSize = 56.sp, fontWeight = FontWeight.Light)
            Text("SLEEP SCORE", fontSize = 11.sp, letterSpacing = 1.2.sp, color = Color(0xFF8E8E93))
        }
    }
}
```

**Web/Tailwind version of the floating tab bar (for a PWA). Not run — check before use.**

```html
<nav class="fixed inset-x-0 bottom-5 flex justify-center gap-3">
  <div class="flex h-16 items-center gap-7 rounded-full border border-white/20 bg-white/10 px-7
              shadow-[inset_0_1px_0_rgba(255,255,255,.4)] backdrop-blur-xl backdrop-saturate-150">
    <button aria-label="Today">☀</button><button aria-label="Sleep">☾</button><button aria-label="Health">♥</button>
  </div>
  <button aria-label="Add" class="grid size-14 place-items-center rounded-full border border-white/20 bg-white/10 backdrop-blur-xl">+</button>
</nav>
```

**Definition of done:** hero readable at arm's length; contrast ≥ 4.5:1 for all body text on cards (check `#8E8E93` on `#1A1D22`; if it fails, lighten to `#A1A1A6`); Dynamic Type up to XXL does not clip the hero; tab bar not covering the last list row (bottom padding ≥ tab bar height + 20pt); glass replaced by solid material when Reduce Transparency is on.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Copying App Store screenshots as if they were the real UI (captions, device frames, 3D mascots popping out) | Rebuild only the screen inside the frame; check the live app or Mobbin for the true layout |
| Three accent colours on one screen | One accent for action/selection; other colours only for data meaning (good/bad, categories) |
| Grey secondary text on dark cards failing contrast | `#8E8E93` on `#1C1C1E` is borderline for small text; use `#A1A1A6` or larger size |
| Glass over busy photos making text unreadable | Add a dimming gradient behind glass text; respect Reduce Transparency; keep text on solid areas |
| Charts with full axes and grids "to be safe" | Axis labels at the ends, no grid, annotate the one point that matters |
| Floating tab bar covering content | Add bottom content inset = bar height + margin; shrink the bar on scroll (iOS 26 does this for system tab bars) |
| Serif headlines everywhere | One serif headline per screen; controls stay in the system font |
| Mascots inside dense data screens | Keep characters to headers, empty states and celebrations |
| Copying brand assets (Airbnb's 3D icons, Cash App green, Revolut cards) | Use the structure; make your own icons, palette and wordmark |
| Liquid Glass/M3 Expressive APIs used without availability checks | `if #available(iOS 26, *)`; for Compose, check which APIs still need `@OptIn(ExperimentalMaterial3ExpressiveApi::class)` |

## FAQ

**Are these screenshots the real app UI?** They are the developers' own App Store marketing images, which show real screens inside device frames with captions. Small details may differ from the live app.

**Which reference should I start with for a finance app?** Copilot (insights + chart cards), Revolut (dark grouped settings, photo pockets), Robinhood (single chart), Cash App (keypad). Then read [[In-app Purchases and Subscriptions]] if it sells a plan.

**Which for health/fitness?** Oura (photo hero + serif), WHOOP (rings + colour-coded rows), Bevel (normal band chart), Gentler Streak (kind copy + zone chart), LADDER (gym poster style).

**Which for productivity?** Things (quiet list), Structured (timeline), Fantastical (day ticker), Linear (dark inbox + floating bar), Craft (block documents), Tiimo (time-of-day groups).

**How do I get the Liquid Glass look on Android or the web?** Blur + saturation behind a 10–20% white fill, a 1px light border and a top inner highlight (see the Tailwind snippet). It will not refract like Apple's, and that is fine; keep text contrast first.

**Should a cross-platform app use Liquid Glass on Android?** No. Follow each platform: Liquid Glass-style materials on iOS, Material 3 (Expressive where it helps) on Android. Share tokens (spacing, brand colour), not chrome. See [[Platform Design Languages]].

**What size should the hero number be?** 40–56pt for a score in a ring, up to ~96pt when it is the only thing on screen (Cash App keypad). Use light or regular weight at large sizes; heavy weights look cheap when huge.

**How many images can I reuse?** None directly: they are copyrighted marketing assets. Use the written specs and build your own.

## Unverified / changes fast
- Award labels (Apple Design Award winner/finalist, App of the Year) are as shown on each app's App Store screenshots, checked 2026-11-30; not cross-checked against Apple's award pages.
- App names, screenshots and layouts change with every app update; the image URLs are App Store CDN links that can be replaced when a developer uploads new screenshots.
- `.buttonStyle(.glassProminent)`: third-party references and an Apple Developer Forums thread mention it, but Apple's own page for it was not confirmed (2026-11-30). `glassEffect(_:in:)` and `GlassEffectContainer` are on Apple's docs.
- Compose Material 3: the release page showed 1.4.0 stable and a 1.5.0 alpha line when checked (2026-11-30); which expressive APIs are still experimental changes between releases. **Check before use.**
- "4x faster" on the Google Design compose example is Google's own study claim shown in the image; not independently verified.
- Hex values marked "(est.)" are eyeballed from compressed screenshots.

## Real-world references
- Apple Human Interface Guidelines and the Liquid Glass overview in Apple's developer documentation (materials, tab bars, toolbars).
- Material Design 3 site (m3.material.io): Expressive components, shape library, motion.
- [[Platform Design Languages]] and [[UI Trends 2025-2026]] in this vault for the rules behind both styles.
- [[UI Inspiration Galleries]] for Mobbin, Refero, ScreensDesign and Screenlane, where full shipped flows of many of these apps are catalogued.

## Sources
- App Store listings via the iTunes Search API (screenshots and listing URLs for every app above), checked 2026-11-30.
- [Apple Newsroom: Apple introduces a delightful and elegant new software design](https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/) — Liquid Glass description, tab bars that shrink on scroll, Icon Composer; images. Checked 2026-11-30.
- [Apple Developer Documentation: glassEffect(_:in:)](https://developer.apple.com/documentation/swiftui/view/glasseffect(_:in:)) — modifier and default capsule shape. Checked 2026-11-30.
- [The Keyword (Google): Material 3 Expressive launch](https://blog.google/products/android/material-3-expressive-android-wearos-launch/) — header collage. Checked 2026-11-30.
- [Google Design: Expressive Material Design research](https://design.google/library/expressive-material-design-google-research) — before/after examples and research claims. Checked 2026-11-30.
- [Android Developers Blog: Introducing Material 3 Expressive for Wear OS](https://android-developers.googleblog.com/2025/08/introducing-material-3-expressive-for-wear-os.html) — Wear OS screens, EdgeButton, TransformingLazyColumn. Checked 2026-11-30.
- [Android Developers: Compose Material 3 releases](https://developer.android.com/jetpack/androidx/releases/compose-material3) — version channels. Checked 2026-11-30.

## Related
- [[UI References MOC]]
- [[Mobile App UI References]] — concept paywalls, onboarding, settings, profiles
- [[Sleek Game and Roblox UI References]]
- [[Discord Bot Dashboard and Website UI References]]
- [[Platform Design Languages]] · [[Dark Mode, Glass and Neon Styles Done Right]] · [[UI Trends 2025-2026]]
- [[Mobile Layout and Navigation]] · [[Data Visualisation and Chart Design]] · [[Motion and Micro-interactions]]
- [[Accessibility Checklist]] · [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]
- [[Mobile App Build Walkthrough with Expo]] · [[Mobile App Build Walkthrough with Flutter]]
