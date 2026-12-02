---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [ui-reference, mobile-app]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "17 Dribbble mobile app concepts (onboarding, dashboards, paywalls, settings, profiles), each with a written spec: layout, hex palette, type, components and SwiftUI/Compose/MAUI/CSS rebuild hints."
use-when: ["designing a mobile onboarding flow or first-run checklist", "building a subscription paywall with plan cards and a free trial", "laying out a mobile home dashboard with a hero number", "building a grouped settings or appearance screen", "designing a user or player profile with stats", "picking a palette and card style for a phone app"]
level: intermediate
---

# Mobile App UI References

Concept shots from Dribbble, grouped by screen type. These are designer concepts, not shipped apps. For real shipped screens, cross-check on Mobbin, Refero or ScreensDesign (see [[UI Inspiration Galleries]]). Part of [[UI References MOC]].

> [!summary] TL;DR
> - One hero element per screen: a big balance, a score ring, a headline or a price. Everything else is smaller and grouped into rounded cards (16–24px radius).
> - Paywalls share one skeleton: social-proof badge, 3–4 benefit rows, 2–3 radio plan cards (selected = coloured border + tint), one full-width pill CTA, then "Cancel anytime", Terms, Privacy, Restore.
> - Onboarding is either a checklist widget on the real home screen (barber) or a 3-step carousel with a bottom sheet card and one pill CTA (fitness, banking).
> - Settings and profiles both start with avatar + name, then a coloured "Premium" banner card, then grouped list rows with icon, label and chevron.
> - Dark screens use `#111111`–`#1C1C1E` backgrounds with `#2A2A2E` cards and one bright accent (blue, yellow, lime or lavender); light screens use `#F2F2F7`-style grey with white cards.
> - Rebuild with native list/section components (SwiftUI `List` + `Section`, Compose `LazyColumn`, MAUI `CollectionView`) rather than drawing every row by hand.

> [!note] How to read these
> The notes under each image say what to study, based on the shot's stated purpose. Open the source to see the full set of frames. Each image has a collapsed **Spec** callout an AI can rebuild from; colours marked "est." were judged by eye, the rest come from measured palettes.

## Use this note when
- You are designing a phone app screen (onboarding, home, paywall, settings, profile) and want a concrete, rebuildable starting point.
- You need a palette, radius and spacing system that already looks finished.
- You are building a game's out-of-match screens (player profile, premium pass, settings) and want app-quality structure.

Read instead: [[Mobile Game UI References]] for in-game HUDs and shops, [[Web and SaaS UI References]] for desktop/web dashboards, [[Desktop and Tray App UI References]] for Windows tools, [[Mobile Layout and Navigation]] for tab bars and gestures, [[Dark Patterns and Ethical Monetization]] before shipping any paywall.

## Onboarding

*(Screenshot `mobile-app-ui-references-01-onboarding-widget-for-barber-mobile-app.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/42699353/file/original-5d5ee2b8f9c48fbcd78588064ceb2c37.png -->
Source: [Onboarding widget for barber mobile app](https://dribbble.com/shots/25834929-Onboarding-widget-for-barber-mobile-app)
- Onboarding shown as a small widget instead of full-screen slides. Study how much value it shows before asking for sign-up.

> [!example]- Spec: SQUIRE barber onboarding widget
> **What:** iOS business app (barber shop owner, "SQUIRE"), single home screen, portrait, angled device mock-up.
> **Layout:** Black home. Top-left large 2-line name "Jay Majors" with chevron (account switcher); square avatar top-right (~64pt, 16pt radius). Small caps label "ONBOARDING", then a blue checklist card ~90% width, ~50% height, under it a "PERFORMANCE" section.
> **Palette:** `#131313` bg, `#0083FF` checklist card, `#1C3650` card shade (est.), `#111111` CTA button, `#FFFFFF` titles, `#000000` text on blue, `#E7E7E7` page backdrop (mock-up only).
> **Type:** SF Pro / Inter. Name 34pt bold, card title 20pt semibold, step labels 16pt; done steps are struck through in 60% black.
> **Components:** Card 28pt radius. Progress bar 4pt, black fill on 20% black track. Step rows: 24pt circle check icon + label; current step gets bold title, 2-line helper text and a full-width black pill button "Create appointment" (52pt tall, 16pt radius). Later steps (Import data, Add bank account) shown in muted blue.
> **Why it works:** The checklist lives on the real home screen, so the user sees the product while setting up. Crossed-out done steps plus a progress bar give quick wins; only the next step has a button.
> **Rebuild:** SwiftUI: `VStack` in `RoundedRectangle(cornerRadius: 28).fill(Color(hex: 0x0083FF))`, `ProgressView(value:)`, `strikethrough()` on done labels. Compose: `Card(shape = RoundedCornerShape(28.dp))` + `LinearProgressIndicator`. Tailwind: `rounded-[28px] bg-[#0083FF] p-5`, done step `line-through opacity-60`.

*(Screenshot `mobile-app-ui-references-02-wanderwise-full-onboarding-flow.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/44315531/file/12056ac8b0076d1bfbe5dc4e886dd64c.png -->
Source: [WanderWise - Full Onboarding Flow](https://dribbble.com/shots/26343181-WanderWise-Full-Onboarding-Flow)
- A whole flow on one board. Useful for checking that progress dots, CTA placement and tone stay the same across steps.

> [!example]- Spec: WanderWise onboarding flow
> **What:** Travel-planner iOS app, multi-screen flow board (7 frames): splash, sign-in, name, location, paywall, notifications, community commitment.
> **Layout:** White screens. Each question step: back arrow + thin progress bar (purple fill, ~40% of top width) + language pill top-right; 24pt bold question, 14pt grey helper, one input, full-width Continue pill at the bottom. Sign-in: three outlined social buttons (Facebook, Google, Apple) stacked, "Continue with email" text link in orange, legal text at the bottom.
> **Palette:** `#FFFFFF` screens, `#F4F2F1` board bg, `#D1CDCD` borders/keyboard, `#FF7A2F` brand orange and paywall CTA (est.), `#5B4BC4` progress and selected plan border (est.), `#16A34A` "1 Week Free Trial" chip (est.), `#111111` text.
> **Type:** Inter / SF Pro. Questions 24pt bold, helper 14pt `#6B7280`, input placeholder 32pt light grey.
> **Components:** Pill buttons 48pt tall, full radius. Disabled Continue = light grey fill. Paywall plan cards: 12pt radius, selected = 2pt purple border + radio; green trial chip; "then $14,99 per month. Cancel anytime." under each. Country list rows with flag circle and radio.
> **Why it works:** Every step has the same skeleton (progress, question, one input, one button), so users never re-learn the screen. Paywall states the post-trial price on every plan.
> **Rebuild:** SwiftUI: `NavigationStack` with a shared `OnboardingStep` view (title, subtitle, content, button), `ProgressView` in the toolbar. Compose: `Scaffold` + `HorizontalPager(userScrollEnabled = false)`. MAUI: `Shell` routes with a shared `ContentView` template.

*(Screenshot `mobile-app-ui-references-03-fun-banking-onboarding.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/46105376/file/f6db7c9e3b268ece187833ea1a3bccfe.png -->
Source: [Fun Banking Onboarding mobile app](https://dribbble.com/shots/26897882-Fun-Banking-Onboarding-mobile-app)
- A playful look in a serious category. Shows that bright colour and illustration can lower anxiety in finance sign-up.

> [!example]- Spec: Glide fun banking onboarding
> **What:** Budgeting/banking app "Glide", 3 onboarding slides with a summer theme, portrait.
> **Layout:** Logo centred at top (~15% down). Huge all-caps headline fills the top 40%, short 3-line body, flat cartoon illustration fills the bottom 45% and bleeds off the edges. White full-width button pinned at the bottom ("Next", last slide "Create an account").
> **Palette:** `#2A265E` slide 1 bg (navy), `#FDD8B8` headline peach, `#F7B3A8` slide 2 bg (est.), `#E8542F` slide 2 headline (est.), `#4CC3EE` slide 3 sky (est.), `#FFE600` slide 3 headline (est.), `#81D3D0` accents, `#FFFFFF` buttons.
> **Type:** Condensed heavy display (Bebas Neue / Anton style), 48–64pt, all caps, tight leading 0.9. Body 14pt regular.
> **Components:** Each slide has its own bg + headline colour pair. Button: white, 12pt radius, 2pt dark outline with a 4pt dark offset shadow (neo-brutalist). Illustrations: thick black outlines, flat fills, sunglasses/phone props.
> **Why it works:** Money copy is light ("Suns out funds up!"), bold colour per slide shows progress without dots, and the last slide changes the button text to the real action.
> **Rebuild:** CSS: `.btn{background:#fff;border:2px solid #111;border-radius:12px;box-shadow:0 4px 0 #111}`, headline `font-family:'Anton';text-transform:uppercase;line-height:.9`. SwiftUI: `TabView(.page)` with per-page background colour; Compose: `HorizontalPager` with animated `backgroundColor`.

*(Screenshot `mobile-app-ui-references-04-ai-fitness-and-nutrition-onboarding.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/45059383/file/418fcb71e935fe863ce99bd371cb2dcc.png -->
Source: [Onboarding Screens – AI Fitness & Nutrition App](https://dribbble.com/shots/26572995-Onboarding-Screens-AI-Fitness-Nutrition-App)
- A quiz-style onboarding that collects goals to personalise the app. It is the standard pattern for fitness and habit apps before the paywall. (The shot itself shows the 3 intro slides that come before the quiz; the quiz steps are not in this image.)

> [!example]- Spec: AI fitness and nutrition intro slides
> **What:** AI meal-tracking and fitness app, 3 intro carousel slides, portrait.
> **Layout:** Full-bleed photo top ~65%. Pill page indicator top-left (active = green capsule 20pt wide, inactive = 6pt white dots), "Skip" pill top-right. Bottom white sheet ~35% with 24pt top radius: 2-line centred title, 2-line grey body, full-width green pill CTA. Floating frosted circles (~44pt) with emoji icons over the photo. Slide 2 shows an AI food-scan frame over an apple.
> **Palette:** `#16C22B` CTA and active dot (est.), `#FFFFFF` sheet, `#E1EDEF` / `#D3EAEC` mint backdrop, `#38261D` photo darks, `#111111` titles, `#6B7280` body (est.).
> **Type:** Rounded geometric sans (Outfit / Lexend), title 22pt semibold, body 14pt, CTA 16pt medium with a sparkle icon.
> **Components:** CTA 52pt tall, full radius. Frosted icon bubbles: white 60% + blur. Scan frame: 2pt white rounded rect with corner marks.
> **Why it works:** Real people and real food sell the result; one green button and a Skip pill keep it fast. The sparkle icon signals "AI" without extra copy.
> **Rebuild:** SwiftUI: `ZStack { Image().resizable().scaledToFill(); VStack{Spacer(); card} }`, `.background(.ultraThinMaterial)` for bubbles. Compose: `Box` + `Surface(shape = RoundedCornerShape(topStart=24.dp, topEnd=24.dp))`. Tailwind: `rounded-t-3xl bg-white p-6`, CTA `rounded-full bg-[#16C22B] h-13`.

## Home / dashboard

*(Screenshot `mobile-app-ui-references-05-cashpilot-banking-mobile-dashboard.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/44287088/file/6a8d0d30b296ddf2bfc7270fa6d6b2de.png -->
Source: [CashPilot – Banking Mobile Dashboard Design](https://dribbble.com/shots/26333538-CashPilot-Banking-Mobile-Dashboard-Design)
- A finance home with one big balance at the top and quick actions below. This clear order (number first, actions second) also suits game currency screens.

> [!example]- Spec: CashPilot banking dashboard
> **What:** Banking app with AI savings advice, home + spending breakdown + lock-screen live activity, dark theme, portrait.
> **Layout:** Bank picker (logo + name + chevron) top-left, filter icon button top-right. Balance as hero (~44pt serif). Area chart ~30% height with a tooltip pill on the selected point; range tabs 1D/1W/1M/YTD/MAX under it (selected = outlined pill). Below: pale-green "Risk to savings" collapsible card with white inner cards. Second screen: segmented control (Categories/Tags/List), transaction rows, floating tab bar with a centre lavender action button.
> **Palette:** `#111111` bg, `#130A0C` deep shade, `#D1D7CC` page backdrop, `#BBC9B0` sage card (est. `#C9E4B4` on device), `#B8A8F0` lavender accent (est.), `#E5484D` badge red (est.), `#FFFFFF` text, green-to-red gradient bars for risk.
> **Type:** Balance in a high-contrast serif (Instrument Serif / Gambetta style); UI in Inter 14–16pt; amounts right-aligned with smaller cents.
> **Components:** Cards 20pt radius. Risk meter = ~40 thin vertical bars coloured green to orange, unfilled bars grey. Badges: red pill "64%". Tab bar: dark capsule, 5 icons, active = 48pt lavender circle.
> **Why it works:** Serif hero number feels premium; one sage card is the only colour block, so the AI warning stands out. Small cents keep big numbers readable.
> **Rebuild:** SwiftUI Charts `AreaMark` with `.interpolationMethod(.linear)` and gradient fill; `DisclosureGroup` for the risk card. Compose: Vico chart + `AnimatedVisibility`. CSS: bars as `display:flex;gap:2px` of 3px-wide divs with `hsl()` steps.

*(Screenshot `mobile-app-ui-references-06-medical-app-ui-zest.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/43004250/file/original-b39c57db4cf70b707b4bcce790f23489.png -->
Source: [Medical Mobile App UI UX Design – Zest](https://dribbble.com/shots/25927158-Medical-Mobile-App-UI-UX-Design-Zest)
- A health dashboard built from cards. Study card spacing and how status colours are kept for meaning.

> [!example]- Spec: Zest supplement and exercise widgets
> **What:** Health tracker, "Supplement widget" and "Exercise widget" detail screens, dark theme, portrait.
> **Layout:** Nav bar: back arrow, centred title, calendar icon. Score ring icon (~56pt, purple for supplements, red-pink for exercise) centred, then 24pt bold "Supplement score", "1/6 tablet taken". Yellow banner card "Set notification" with a bell button. Section label with sun icon "Morning", then item cards (pill icon, name, dose, features, divider, "To take: at 9:00am", check circle). Sticky yellow "New supplement +" pill near the bottom.
> **Palette:** `#2E3033` bg, `#3B3B3C` / `#444445` cards, `#F5C518` yellow banner and CTA (est.), `#9B7CF0` supplement ring (est.), `#F0506E` overdue time and exercise ring (est.), `#FFFFFF` text, `#9A9A9F` secondary.
> **Type:** Red Hat Display / Manrope style, title 24pt bold, card names 16pt semibold, details 12pt grey.
> **Components:** Cards 20pt radius, 16pt padding, 12pt gap. Check circles 22pt: filled white with dark tick when done, outline when not. Overdue time turns red with a red clock icon.
> **Why it works:** Colour is kept for meaning only: yellow = action, red = overdue, ring colour = category. Grey cards stay calm so the two signals pop.
> **Rebuild:** SwiftUI: `List` with `.listStyle(.plain)` + custom row, `Gauge(.accessoryCircular)` for the ring. Compose: `LazyColumn` with `stickyHeader` for "Morning". MAUI: `CollectionView` with `IsGrouped="True"`.

*(Screenshot `mobile-app-ui-references-07-merci-buku-mobile-dashboard.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/48528552/file/ecd5b442dd3d5d3b3512fb515a831869.jpg -->
Source: [Mobile App Dashboard | Merci - Buku](https://dribbble.com/shots/27598435-Mobile-App-Dashboard-Merci-Buku)
- A home screen that does not use dark finance styling. Good contrast to the banking examples. (Correction after viewing: it is a light "Payment Analytics" tips dashboard, and it shows empty states next to filled ones.)

> [!example]- Spec: Merci tips payment analytics
> **What:** Tips/payment analytics app for service staff ("Merci"), 4 screens: filled summary, empty chart, empty summary, filled chart. Light theme on a dark presentation bg.
> **Layout:** Header: avatar left, "Hi, Jane!" centred, bell right. Segmented pills Today/Week/Month/YTD (selected = blue gradient pill). Hero: blue gradient summary card (~25% height) with "$15,360.34", "+4.57%" chip and 3 sub-stats, OR a line chart card with a tooltip. "Tip Details" header + "See All" link, then rows (date, guest/room, 5 stars, "$50.00" in blue). "Ratings / Feedbacks" row at the bottom.
> **Palette:** `#FFFFFF` screen, `#F7F8FC` row bg, `#2F6BFF` primary blue (est.), `#9FBEE3` gradient light end, `#1B191C` text, `#F5B400` stars (est.), `#08080A` presentation bg.
> **Type:** Poppins / SF Pro; hero amount 28pt bold white, section titles 16pt semibold, row meta 11pt grey.
> **Components:** Summary card 16pt radius, gradient top-left light blue to bottom-right deep blue. Rows 12pt radius on `#F7F8FC`. Empty state: centred "Empty List" + grey helper text "Sorry, No Tips found".
> **Why it works:** Same frame for empty and filled states, so the layout never jumps. The time filter sits above the hero, so it clearly controls the number.
> **Rebuild:** Tailwind: `bg-gradient-to-br from-[#9FBEE3] to-[#2F6BFF] rounded-2xl p-4 text-white`; segmented `rounded-full px-3 py-1`. SwiftUI: `Picker(.segmented)` restyled, `ContentUnavailableView` for empty. Compose: `SegmentedButton` row.

## Paywalls

*(Screenshot `mobile-app-ui-references-08-ai-music-paywall-strum.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/48565855/file/4dec05a632cf64ad721b48ba19ed0fa5.png -->
Source: [AI Music Paywall Screen Design - Strum](https://dribbble.com/shots/27608638-AI-Music-Paywall-Screen-Design-Strum)
- A paywall for a creative app. Check how plan cards set "best value" apart with colour and a badge, not only with size.

> [!example]- Spec: Strum AI Music PRO paywall
> **What:** AI music generator, paywall in 3 states (yearly selected, weekly selected, weekly + trial on). Dark theme, portrait.
> **Layout:** Close X top-left, Help top-right over a dimmed collage of app screens (top 25%). Gold laurel badge "50M+ Music & Lyrics Generated", title "Strum AI Music PRO" 2 lines centred, 4 benefit rows with icons. Two plan cards stacked; the best-value one has a lime header strip "Preferred by 86% of users". "Enable Free Trial" toggle row. "Cancel Anytime" (+ "No Payment Required" when trial on). White full-width pill CTA; text changes to "Start My 7-Day Free Trial".
> **Palette:** `#060605` bg, `#1A1911` card, `#285233` selected card tint, `#7AD07D` / `#A3F05A` lime border and strip (est.), `#30BE5E` toggle on, `#F2B33D` gold badge (est.), `#FFFFFF` CTA and title.
> **Type:** Wide geometric display (Clash Display / Unbounded style) 28pt bold for title; Inter 14pt for benefits; prices 12pt grey under plan name.
> **Components:** Plan card 16pt radius, selected = 1.5pt lime border + green-tinted fill + filled radio. "Save %90" mint chip. Coins shown right-aligned per plan. CTA 52pt white pill, black text.
> **Why it works:** Best value is marked three ways (header strip, border colour, save chip), and the CTA copy and reassurance lines update with the trial toggle so the user knows exactly what happens.
> **Rebuild:** SwiftUI: plan as `Button` with `.overlay(RoundedRectangle(16).stroke(selected ? lime : .clear, 1.5))`; StoreKit 2 `SubscriptionStoreView` for the purchase logic. Compose: `Card(border = BorderStroke(...))` + `Switch`. CSS: `.plan[aria-checked=true]{border:1.5px solid #A3F05A;background:#285233}`.

*(Screenshot `mobile-app-ui-references-09-resume-builder-paywall-with-free-trial.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/49577389/file/114de4232d1b389ae007751766ed5262.png -->
Source: [Resume Builder Paywall · Free Trial & Subscription UI](https://dribbble.com/shots/27877607-Resume-Builder-Paywall-Free-Trial-Subscription-UI)
- A trial-led paywall. The trial terms and the cancel reassurance are the main focus, which is the honest pattern to copy.

> [!example]- Spec: Resume Builder paywall and trial timeline
> **What:** Resume builder app, 2 screens: plan picker and "3-Day Free Trial" timeline. Blue sky theme, portrait.
> **Layout:** Screen 1: hero image of a resume being stamped "APPROVED" (top 40%), 5 stars + laurels "No. 1 Resume Builder / 99% Interview Invite Rate", page dots, "Get Full Access", 2 plan cards (Weekly $6.99 with green "TRY IT" ribbon; Annually $39.99 with struck $79.99 and "$0.77 per week"), "No Commitment. Cancel Anytime", white Continue pill, footer links. Screen 2: confetti, serif headline, vertical 3-step timeline (Today / Day 2 / Day 3), shield "No Payment Now, Secured with App Store", price line, Continue.
> **Palette:** `#587AAB` deep blue, `#99BCE7` mid blue, `#E8EFFE` light blue / page bg, `#FFFFFF` cards and CTA, `#22C55E` TRY IT and check (est.), `#F5C518` stars (est.), `#0F172A` CTA text.
> **Type:** Headline in a soft serif (Merriweather / Recoleta style) 28pt white; body SF Pro 14pt white 85%.
> **Components:** Plan cards: frosted white 25% fill, 16pt radius, selected = brighter fill + check circle. Timeline: 3 white circle nodes (flag, clock, star) joined by a 4pt white line. CTA 56pt white pill with chevron.
> **Why it works:** The timeline answers "when will I be charged?" before the user asks, and "Day 2: we'll remind you" removes the fear of forgetting. Per-week price makes annual look cheaper without hiding the real total.
> **Rebuild:** SwiftUI: timeline as `VStack` of `HStack{ Circle().overlay(Image); VStack(text) }` with a `Rectangle().frame(width:4)` behind. Compose: `Canvas` line + `Row`s. Tailwind: `bg-white/25 backdrop-blur rounded-2xl`, timeline `border-l-4 border-white`.

*(Screenshot `mobile-app-ui-references-10-applayoutsui-paywall.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/15421331/file/original-52f6051a60100de6bf4b86158eafb9a0.jpg -->
Source: [AppLayoutsUI - Paywall](https://dribbble.com/shots/24461143-AppLayoutsUI-Paywall)
- A paywall from a layout kit. Useful as a plain starting structure: benefits list, plan picker and one primary CTA.

> [!example]- Spec: AppLayouts Pro native paywall (iOS + macOS)
> **What:** SwiftUI template kit paywall, same view on iPhone and as a macOS sheet. Light, Apple-native style.
> **Layout:** Nav row: "Restore" left, "Done" right (system blue). Large title "AppLayouts Pro" (34pt bold). 3 feature cards (app-icon-style gradient square 44pt + bold title + 3-line grey body). Section header "Pick a Plan that Suits You", plan rows (Monthly $2.99, Yearly $9.99) with check circles. Footer: auto-renew legal text, full-width "Start My Free Trial" button.
> **Palette:** `#F2F2F7` grouped bg (est.), `#FFFFFF` cards, `#3B5BDB` to `#4F46E5` CTA gradient (est.), `#007AFF` nav links, `#F97316` / `#22C55E` / `#3B82F6` icon tiles (est.), `#110E23` presentation bg.
> **Type:** SF Pro: large title 34pt bold, card titles 17pt semibold, body 15pt `#6B6B70`.
> **Components:** Cards 16pt radius, 12pt gap, no shadow. Plan rows: selected = filled blue check circle, unselected = outline circle. CTA 50pt tall, 12pt radius. Legal text 12pt grey right above the CTA.
> **Why it works:** Looks like part of iOS, so it feels trustworthy; Restore is visible (required by App Review) and the renewal terms sit next to the button.
> **Rebuild:** SwiftUI: `ScrollView{ VStack(spacing:12){ FeatureRow... } }` + `.safeAreaInset(edge:.bottom){ CTA }`; or `SubscriptionStoreView` with `.subscriptionStoreControlStyle(.picker)`. MAUI: `ScrollView` + `Grid` with the CTA in a bottom row.

*(Screenshot `mobile-app-ui-references-11-paywalls-design-for-mobile-app.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/15141922/file/original-7a3eacd59e90f76fcec9656efcc9831f.png -->
Source: [Paywalls Design for Mobile App](https://dribbble.com/shots/24366360-Paywalls-Design-for-Mobile-App)
- Several paywall versions side by side. Good for A/B ideas such as monthly vs yearly first, or feature list vs social proof.

> [!example]- Spec: Video captions PRO paywall variants
> **What:** Video caption/clip app, 3 paywall variants: 3D character + discount, countdown discount, plan list + trial toggle. Dark navy theme.
> **Layout:** All: X top-left, Restore top-right, "PRO" logo mark centred. V1: 3D character art top half, "40% OFF" 40pt + orange "Limited Time Offer", grey timer "57:20", price box with struck price. V2: "40% OFF", flip-clock countdown (hours/min/sec tiles), price box. V3: headline "Get more views with Pro features", 3 plan rows, "Free 3-day trial enabled" toggle. Blue pill "Get started ->" + Terms/Privacy on each.
> **Palette:** `#050E18` bg, `#112A46` top glow, `#191D23` cards/tiles, `#2F7BFF` CTA blue (est.), `#F5B000` orange-gold offer text and selected border (est.), `#4D688C` muted text, `#FFFFFF` headlines.
> **Type:** Poppins: discount 40pt bold, headline 24pt semibold, price 22pt bold, struck old price 14pt gold.
> **Components:** Price box 16pt radius with 1pt gold border. Countdown tiles 32x44pt, 6pt radius, dark grey. Plan rows 12pt radius, selected = gold border + gold radio. CTA 48pt, 10pt radius.
> **Why it works:** Lets you test urgency (timer), price anchoring (struck price) and plan choice separately. Warning: a fake resetting timer is a dark pattern; only use a real deadline.
> **Rebuild:** SwiftUI: `Text(timerInterval:)` or `TimelineView(.periodic)` for the countdown; Compose: `LaunchedEffect` ticker. CSS: `.old{text-decoration:line-through;color:#F5B000}`. See [[Dark Patterns and Ethical Monetization]].

## Settings

*(Screenshot `mobile-app-ui-references-12-mobile-app-settings.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/48753064/file/4ceb84f9640c3f0922c5004df3fdca3d.png -->
Source: [Mobile app settings](https://dribbble.com/shots/27658538-Mobile-app-settings)
- Grouped list settings. Study section headers, toggle alignment and where the destructive actions sit. (The shot shows the top-level account menu: header, search and 5 navigation rows; toggles and destructive actions are not visible.)

> [!example]- Spec: Wealth app account/settings sheet
> **What:** Premium wealth/investing app, home + account sheet, near-black minimal theme, portrait.
> **Layout:** Home: coin logo top-left, person icon top-right, small balance pill "$ 259,123.05", big greeting "Hey Nat, you're on track..." (grey first line, white rest) mid-screen, stacked news card near the bottom, floating tab capsule (Home + 2 icons) and a white round "+" button. Settings sheet: X top-right, gold coin avatar (~72pt), name + "Member since 2025", search field, then 5 full-width rows (Personal, Bank accounts, Documents, Security, Preferences) with line icon left and arrow right, hairline dividers.
> **Palette:** `#3A3837` page bg (presentation), `#211F1D` screen bg, `#13110F` sheet bg, `#2A2826` search field (est.), `#B8925A` gold accent (est.), `#F5F5F4` text, `#8A8580` secondary.
> **Type:** Neue Montreal / Inter, greeting 22pt regular, rows 14pt regular, meta 12pt grey. No bold anywhere except the name.
> **Components:** Rows 56pt tall, edge-to-edge with 1px `#2E2C2A` dividers (est.). Search 44pt, 8pt radius. Tab capsule 44pt, full radius, active segment lighter.
> **Why it works:** Quiet, almost no colour, so the gold coin and white "+" are the only focal points. Search on the settings sheet scales when there are many options.
> **Rebuild:** SwiftUI: `.sheet` + `List` with `.listStyle(.plain)` and `.searchable`. Compose: `ModalBottomSheet` + `LazyColumn` with `HorizontalDivider`. MAUI: `CollectionView` + `SearchBar`, row `Grid ColumnDefinitions="32,*,24"`.

*(Screenshot `mobile-app-ui-references-13-settings-page-fitness-app.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/46262587/file/c24421b554afeec0823b029469da5289.png -->
Source: [Settings Page | Fitness Mobile App](https://dribbble.com/shots/26946164-Settings-Page-Fitness-Mobile-App)
- Settings mixed with account and subscription status. This is a common real-world blend.

> [!example]- Spec: FitPulse settings page
> **What:** Fitness app ("FitPulse"), settings screen with profile header and premium status. Light theme, portrait, 3D mock-up scene.
> **Layout:** Nav: circular back button left, "Settings" centred, circular edit button right (40pt white circles). Avatar ~80pt centred, name 18pt bold, email 13pt grey. Purple gradient "Premium Account / Enjoy your premium features" banner card (full width, ~64pt). Section label "Account Settings" then a white group (Account, FitPulse Devices, Equipment); "Settings" label then group (Help & Support, Logout).
> **Palette:** `#E1E6E4` screen bg, `#FFFFFF` groups and nav buttons, `#7C3AED` to `#A78BFA` premium gradient (est.), `#111827` text, `#6B7280` secondary (est.), `#73CF86` scene green (mock-up only).
> **Type:** Rounded sans, italic-leaning (est. Outfit Italic / custom), titles 16pt semibold, rows 14pt.
> **Components:** Groups 20pt radius, rows 44pt with small line icon + label + chevron, no dividers. Premium card 16pt radius with a crown icon in a translucent circle.
> **Why it works:** Subscription state is visible at the top of settings, so users never hunt for it; account and app settings are split into two short groups.
> **Rebuild:** SwiftUI: `Form { Section("Account Settings") {...} }` with `.scrollContentBackground(.hidden)` and a custom bg. Compose: `Column` of `Card`s with `ListItem`. Tailwind: `rounded-[20px] bg-white divide-y-0`, premium `bg-gradient-to-r from-violet-600 to-violet-400`.

*(Screenshot `mobile-app-ui-references-14-subscription-settings-and-appearance.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/46347937/file/8929a58c8e7c629f50f236aecfcb0c7f.png -->
Source: [Social Media Analytics App: Subscription, Settings & Appearance](https://dribbble.com/shots/26972324-Social-Media-Analytics-App-Subscription-Settings-Appearance)
- Includes an appearance (theme) screen. Handy for light and dark mode toggles.

> [!example]- Spec: Social analytics subscription, settings and appearance
> **What:** Social media analytics app, 3 screens: subscription tiers, settings list, appearance. Light theme with a peach top gradient.
> **Layout:** All: top ~15% peach-to-white gradient, back arrow, title 20pt + grey subtitle. Subscription: segmented tiers (Basic/Plus/Premium/Ultra), plan card with price "$20 /month" and a tilted orange card graphic, 3 feature rows (orange round icon + title + body), orange gradient CTA "Start subscriptions". Settings: profile row with "Edit profile >" pill, groups "General" and "Other" with icon-in-grey-circle rows. Appearance: Light/Dark preview tiles (selected = orange check), row of 8 accent swatches, "Custom `#7D52F4`" hex field.
> **Palette:** `#FFFFFF` bg, `#F6EDE9` / `#FFE3D3` peach header (est.), `#F97316` orange primary (est.), `#DFE1E5` borders/backdrop, `#F3F4F6` tile and icon circles (est.), `#111827` text.
> **Type:** Inter: titles 20pt semibold, row labels 15pt, helper 12pt grey.
> **Components:** Segmented control 10pt radius on grey. Theme tiles ~45% width, 8pt radius, mini skeleton UI inside. Swatches 28pt circles, selected = 2pt ring with gap. CTA 48pt, 12pt radius, vertical orange gradient.
> **Why it works:** Appearance previews show the result instead of naming it, and the custom hex field serves power users without cluttering the swatch row.
> **Rebuild:** SwiftUI: `.preferredColorScheme()` bound to a setting; swatches with `ColorPicker` for custom. Compose: `AppCompatDelegate.setDefaultNightMode` / `isSystemInDarkTheme` override + `LazyRow` swatches. MAUI: `Application.Current.UserAppTheme = AppTheme.Dark`. CSS: `:root[data-theme=dark]` + `--accent` variable.

## Profile

*(Screenshot `mobile-app-ui-references-15-event-hub-profile.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/48543990/file/d537aba4fa84c6a7a35bf38add46f5d1.jpg -->
Source: [Mobile App Profile Design | Event Hub](https://dribbble.com/shots/27602784-Mobile-App-Profile-Design-Event-Hub)
- The profile acts as a social card: avatar, stats row, then content tabs. The same pattern works for a game player profile.

> [!example]- Spec: Event Hub profile components
> **What:** Event app profile, one phone screen + exploded component cards (tabs, follow card, about, stats, interests, review). Light theme on a lavender bubble backdrop.
> **Layout:** Back + "Profile" title; avatar 80pt centred; name 18pt bold; stats row "350 Following | 346 Followers" with a vertical divider; outlined "Edit Profile" button; "About Me" text with "Read More" link; "Interest" chips with a "CHANGE" pill. Tabs ABOUT / EVENT / REVIEWS (active = blue text + underline). Other-user view: filled "Follow" button + outlined "Messages" button.
> **Palette:** `#FFFFFF` cards, `#9BA6E8` / `#BCC9F0` lavender backdrop, `#5B6CF0` primary (est.), `#E4E6F3` chip-bg and dividers, chips: `#5B6CF0` / `#EF4444` / `#F97316` / `#8B5CF6` / `#22C55E` / `#22D3EE` (est.), `#120D26` text (est.).
> **Type:** Airbnb Cereal / DM Sans style, name 18pt bold, stats 16pt bold + 12pt grey label, body 14pt `#3C3E56`.
> **Components:** Cards 20pt radius. Buttons 48pt, 12pt radius; outline 1.5pt primary. Interest chips full radius, white text, 28pt tall. Review card: avatar, name, date, 4 stars, quote text, frosted white bg.
> **Why it works:** Identity, social proof (counts) and one action sit above the fold; interests as coloured chips make the profile scannable.
> **Rebuild:** SwiftUI: chips in a `Layout`-based flow layout; tabs with `Picker(.segmented)` or custom underline. Compose: `FlowRow` + `TabRow`. Roblox player profile: `UIListLayout` (Horizontal, Wraps) for chips, `UICorner` 1,0 for pills.

*(Screenshot `mobile-app-ui-references-16-user-profiles.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/42635689/file/original-d38c9be29c302fec3fda340ba69cbf2e.png -->
Source: [User Profiles](https://dribbble.com/shots/25813423-User-Profiles)
- Several profile layouts to compare header styles. (The thumbnail shows one dark header crop; the other layouts are in the full shot.)

> [!example]- Spec: Vivid dark profile header
> **What:** Profile screen header for an app with a "Vivid Prime" membership, dark theme, portrait (top half visible).
> **Layout:** Circular back button left, "Profile" centred, circular "..." button right (44pt, `#1E1E1E`). Avatar ~110pt centred with a split progress ring (yellow arc + white arc + lavender arc, ~6pt). Name 22pt bold, "@handle" 14pt grey. Full-width lavender promo card "Explore Vivid Prime / And get bonuses" with a white circle star icon left and an outlined arrow button right. Then a grouped list starting with "Personal Information".
> **Palette:** `#0F0F0E` bg, `#1E1E1E` buttons/rows (est.), `#9497D6` lavender promo (est.), `#F5E663` / `#FAEF7B` yellow ring, `#FFFFFF` text, `#8A8A8A` handle, `#E4E4E4` presentation bg.
> **Type:** Manrope / Inter, name 22pt bold, title 18pt medium, promo 16pt bold + 13pt.
> **Components:** Promo card 24pt radius, ~80pt tall. Row cards 16pt radius inside a slightly lighter group. Arrow buttons 32pt outlined circles with a 45-degree arrow.
> **Why it works:** The ring around the avatar can show level or profile completion (game-friendly), and the upsell sits under identity without blocking it.
> **Rebuild:** SwiftUI: `Circle().trim(from:to:).stroke(lineWidth:6)` per arc. Compose: `Canvas { drawArc(...) }`. Roblox: avatar `ImageLabel` + `UIStroke` or a radial progress made of two half-frames with `UIGradient` transparency.

*(Screenshot `mobile-app-ui-references-17-travelmate-profile-page.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/49298930/file/0f8bcab5467a6679b218b78269c2fe31.jpg -->
Source: [Profile Page Travel Mobile App - TravelMate](https://dribbble.com/shots/27804436-Profile-Page-Travel-Mobile-App-TravelMate)
- A profile built around achievements and history. It maps well to "badges and stats" screens in games.

> [!example]- Spec: TravelMate profile and stats
> **What:** Travel memories app, profile screen + 2 detail components (search prompt card, "My routes" stats card). Light, playful pastel theme.
> **Layout:** Header: search and bell (with red dot) circles; lime profile card with avatar overlapping the top edge, "Rating: 4.6" pill left, "Edit profile" black pill right, name + handle. Blue "This month" card with 3 stat tiles (21 Routes made, 21 Memories, 12.3 Miles). Pink "Claimed" card with a row of 6 photo thumbnails. "Memory" section with a large photo card + overlay text and place chip. Tab bar Home/Routes/Feed/Profile.
> **Palette:** `#D1F079` lime, `#BFE0FA` sky blue cards (est.), `#F3B4E8` pink cards (est.), `#A9A5D6` periwinkle gradient start, `#FFFDF8` cream, `#46443C` dark text, `#111111` black pills.
> **Type:** Outfit / Urbanist, stat numbers 28pt semibold in dark blue, labels 11pt, section titles 16pt semibold.
> **Components:** Cards 20pt radius, each section a different pastel; arrow-circle buttons (24pt black) on section headers. Stat tiles 12pt radius, white 50% fill. "My routes": blue-to-pink gradient card, 4 category counters each with a coloured progress bar.
> **Why it works:** Each stat group has its own colour, so the page reads like a badge wall; big numbers reward the user for using the app.
> **Rebuild:** Tailwind: `grid grid-cols-3 gap-2` tiles `bg-white/50 rounded-xl`, gradient `bg-gradient-to-r from-[#A9A5D6] to-[#F3B4E8]`. SwiftUI: `Grid` + `LinearGradient`. Roblox: `UIGridLayout` (3 columns), `UICorner` 0.15, `UIGradient` for the routes card.

## More to browse (links only)
- [Dribbble: mobile-app-onboarding](https://dribbble.com/search/mobile-app-onboarding) · [paywall](https://dribbble.com/search/mobile-app-paywall) · [dashboard](https://dribbble.com/search/mobile-app-dashboard) · [settings](https://dribbble.com/search/mobile-app-settings) · [profile](https://dribbble.com/search/mobile-app-profile)
- [Toki – English Learning iOS App (Behance)](https://www.behance.net/gallery/98982255/Toki-English-Learning-iOS-App): a playful, game-like learning app case study.

## Patterns across these references

| Pattern | Seen in | When to use |
|---|---|---|
| Hero number or score at the top, details in cards below | CashPilot, Merci, Zest, TravelMate | Any home or stats screen, including game currency and player stats |
| Radio plan cards, best value marked by colour + badge + strip | Strum, WanderWise, Resume Builder, Video PRO | Any subscription or premium pass picker |
| Trial timeline or "Cancel anytime / No payment now" next to the CTA | Resume Builder, Strum, AppLayouts | Every free-trial paywall (honest and converts) |
| CTA text changes with the selected option ("Start My 7-Day Free Trial") | Strum, Glide | When one button covers several outcomes |
| Same step skeleton (progress, question, one input, one button) | WanderWise, AI Fitness | Multi-step onboarding and quizzes |
| Setup checklist on the real home screen with progress bar and struck-through done steps | SQUIRE barber | B2B or tool apps that need setup before value |
| Avatar + name + premium banner + grouped rows | FitPulse, Vivid, social analytics, wealth app | Settings and account screens |
| Live preview tiles for theme choice plus accent swatches | Social analytics appearance | Any light/dark or theme setting |
| Pastel colour per section, big stat tiles | TravelMate, Event Hub chips | Achievement, badges and "your year" screens |
| Colour reserved for meaning (yellow action, red overdue) on neutral cards | Zest, CashPilot | Health, finance, task trackers, game status |

## Worked example
**Rebuild one reference: the Strum PRO paywall (image 08), combined with the Resume Builder trial timeline (image 09), as a mobile-first "Go Pro" page for an example habit-tracker app**, built in Tailwind. Chosen because the paywall skeleton (proof badge, benefits, radio plan cards, one CTA, honest terms) is the most reused screen in this note, and many apps sell subscriptions from a web page that most visitors open on a phone.

**Layout grid (390px phone first, centred 440px card on desktop):**
- Page: `min-h-screen` dark background, content column `max-w-[440px] mx-auto px-4 pt-6 pb-36` (bottom padding leaves room for the sticky CTA).
- Top row 44px: close/back link left, "Restore purchase" link right.
- Proof badge (laurel style, 1 line) → title 28px 2 lines → 4 benefit rows (24px icon + 15px text, 12px gap).
- Plan radio group: 2 cards, 16px radius, 12px gap. Yearly card has a 28px header strip "Best value · most people pick this" plus a "Save 40%" chip; selected card = 1.5px accent border + tinted fill + filled radio.
- Trial timeline: 3 nodes (Today / Day 5 reminder / Day 7 billed) on a 4px vertical line.
- Sticky bottom bar: full-width pill CTA 52px whose text follows the selected plan, then one line "Cancel anytime · Billed $24.99/year after the trial", then Terms · Privacy links.

**Tokens (an example galaxy/neon brand):**

| Token | Value | Use |
|---|---|---|
| bg | `#07080F` | Page |
| card | `#12141F` | Plan cards |
| card-selected | `#0E2A33` | Selected plan tint |
| stroke | `#262A3A` | Unselected border |
| accent | `#00E5FF` | Selected border, radio, timeline |
| accent-2 | `#B26BFF` | Badge and title gradient end |
| good | `#7CFFB2` | "Save 40%" chip text |
| text | `#EEF0FF` | Main text |
| muted | `#9097C0` | Helper text, terms |
| cta | `#FFFFFF` | CTA fill, with `#07080F` text |

**Components:** proof badge, gradient title, benefit list, radio plan cards (`<fieldset>` + real radio inputs for keyboard and screen readers), trial timeline, sticky CTA bar, legal links. Prices in the visitor's local currency (USD shown here; EUR, GBP and others from your store or payment provider) with the billed total always next to the CTA.

Not run — check before use.
```html
<!-- Tailwind v3/v4 utility classes; colours as arbitrary values so no config is needed -->
<main class="min-h-screen bg-[#07080F] text-[#EEF0FF] font-sans">
  <div class="mx-auto max-w-[440px] px-4 pt-6 pb-36">
    <nav class="flex h-11 items-center justify-between text-sm text-[#9097C0]">
      <a href="/" aria-label="Close">✕</a>
      <a href="/restore" class="underline-offset-4 hover:underline">Restore purchase</a>
    </nav>

    <p class="mt-4 text-center text-xs font-semibold uppercase tracking-widest text-[#B26BFF]">
      Trusted by 12,000 people building habits
    </p>
    <h1 class="mt-2 text-center text-[28px] font-bold leading-tight
               bg-gradient-to-r from-[#00E5FF] to-[#B26BFF] bg-clip-text text-transparent">
      Habits Pro<br>for every device
    </h1>

    <ul class="mt-6 space-y-3 text-[15px]">
      <li class="flex gap-3"><span class="text-[#00E5FF]">●</span>Unlimited habits and reminders</li>
      <li class="flex gap-3"><span class="text-[#00E5FF]">●</span>Sync across phone, tablet and web</li>
      <li class="flex gap-3"><span class="text-[#00E5FF]">●</span>Full streak history and stats</li>
      <li class="flex gap-3"><span class="text-[#00E5FF]">●</span>Export your data any time</li>
    </ul>

    <fieldset class="mt-8 space-y-3">
      <legend class="sr-only">Choose a plan</legend>

      <label class="block cursor-pointer overflow-hidden rounded-2xl border-[1.5px] border-[#262A3A] bg-[#12141F]
                    has-[:checked]:border-[#00E5FF] has-[:checked]:bg-[#0E2A33]">
        <div class="h-7 bg-[#00E5FF] px-4 text-xs font-semibold leading-7 text-[#07080F]">
          Best value · most people pick this
        </div>
        <div class="flex items-center gap-3 p-4">
          <input type="radio" name="plan" value="yearly" checked class="h-5 w-5 accent-[#00E5FF]">
          <div class="flex-1">
            <p class="font-semibold">Yearly</p>
            <p class="text-sm text-[#9097C0]">$24.99 per year ($2.08 a month)</p>
          </div>
          <span class="rounded-full bg-[#7CFFB2]/15 px-2 py-1 text-xs font-semibold text-[#7CFFB2]">Save 40%</span>
        </div>
      </label>

      <label class="flex cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] border-[#262A3A] bg-[#12141F] p-4
                    has-[:checked]:border-[#00E5FF] has-[:checked]:bg-[#0E2A33]">
        <input type="radio" name="plan" value="monthly" class="h-5 w-5 accent-[#00E5FF]">
        <div class="flex-1">
          <p class="font-semibold">Monthly</p>
          <p class="text-sm text-[#9097C0]">$3.49 per month</p>
        </div>
      </label>
    </fieldset>

    <ol class="mt-8 space-y-5 border-l-4 border-[#00E5FF]/40 pl-5 text-sm">
      <li><p class="font-semibold">Today</p><p class="text-[#9097C0]">Full Pro access, no charge.</p></li>
      <li><p class="font-semibold">Day 5</p><p class="text-[#9097C0]">We email you a reminder.</p></li>
      <li><p class="font-semibold">Day 7</p><p class="text-[#9097C0]">Your plan starts unless you cancel.</p></li>
    </ol>
  </div>

  <div class="fixed inset-x-0 bottom-0 border-t border-[#262A3A] bg-[#07080F]/95 backdrop-blur">
    <div class="mx-auto max-w-[440px] px-4 py-4">
      <button id="cta" class="h-[52px] w-full rounded-full bg-white font-semibold text-[#07080F]
                              focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00E5FF]">
        Start 7-day free trial
      </button>
      <p id="terms" class="mt-2 text-center text-xs text-[#9097C0]">
        Cancel anytime · Billed $24.99/year after the trial
      </p>
      <p class="mt-1 text-center text-xs text-[#9097C0]">
        <a href="/terms" class="underline">Terms</a> · <a href="/privacy" class="underline">Privacy</a>
      </p>
    </div>
  </div>
</main>
<script>
  // Keep the CTA and billing line in sync with the selected plan.
  const copy = {
    yearly:  'Cancel anytime · Billed $24.99/year after the trial',
    monthly: 'Cancel anytime · Billed $3.49/month after the trial',
  };
  document.querySelectorAll('input[name=plan]').forEach(r =>
    r.addEventListener('change', () => { document.getElementById('terms').textContent = copy[r.value]; }));
</script>
```

**Adapting it:** prices and the user count above are placeholders; use real numbers only. `has-[:checked]` needs Tailwind 3.4+ (or v4). For an in-app paywall on Windows, keep the same order (benefits, plan radios, honest billing line, one CTA) inside a `ContentDialog`. Pricing-page structure is blueprint 5 in [[Screen Blueprints - Common App and Web Screens]].

## Pitfalls
- **Fake urgency:** a countdown that resets every visit (Video PRO variant) breaks trust and may break store rules. Use real deadlines or none. See [[Dark Patterns and Ethical Monetization]].
- **Hiding the real price:** showing only "$0.77 per week" without the yearly total. Always show the billed amount and the renewal period next to the CTA.
- **No Restore button:** iOS App Review expects a restore purchases option on paywalls. Put it in the top bar (AppLayouts, Video PRO).
- **Low contrast on colour cards:** black text on `#0083FF` or white on lavender `#9497D6` can fall below 4.5:1. Check with [[Accessibility Checklist]] and adjust shade.
- **Mock-up colours copied as app colours:** backdrops like `#E7E7E7`, `#73CF86` or `#08080A` belong to the presentation, not the app. Take colours from inside the screen.
- **Hard-coded px from Dribbble:** shots are drawn at 375–393pt widths. Use pt/dp and dynamic type, not fixed pixels.
- **Every row a custom card:** rebuilding lists by hand loses swipe actions, accessibility and performance. Start with `List`/`LazyColumn`/`CollectionView` and style them.
- **Empty states forgotten:** design the empty version of each list (Merci shows how) before shipping.

## FAQ
**Are these real apps?**
No, they are Dribbble concepts. Use them for structure and polish, then check real shipped versions on Mobbin, Refero or ScreensDesign ([[UI Inspiration Galleries]]) before matching behaviour.

**What must every paywall show?**
The billed amount and period next to the CTA, what happens after the trial, "Cancel anytime" (only if true), Restore, Terms and Privacy. Mark best value with colour plus a badge, not size alone.

**Carousel onboarding or checklist onboarding?**
A short carousel (3 slides max, Skip visible) for consumer apps that need a promise; a checklist on the real home screen (SQUIRE) for tools that need setup before they are useful, like a habit tracker or a profile app.

**How do I turn these into a Windows or web screen?**
Keep the hierarchy (hero number, grouped cards, one CTA) and swap the shell: phone tab bar becomes a left `NavigationView` on Windows or a top nav on web; phone sheets become dialogs or side panels.

**Which reference fits a Roblox player profile?**
Vivid's avatar with a progress ring (level) plus Event Hub's stats row and TravelMate's colour-per-section stat tiles. Rebuild with `UIListLayout`, `UIGridLayout` and `UICorner` as in each spec.

**What corner radius and spacing should a phone app use?**
Cards 16–24pt, buttons 12pt or full pill, 16pt screen padding and 12pt gaps, as most shots here do. Tap targets at least 44pt (Apple) / 48dp (Material).

**How do I keep colour cards readable?**
Check text contrast is at least 4.5:1 (body) on every coloured card, e.g. black on `#0083FF` or white on `#9497D6` often fail. Darken the card or switch the text colour.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — blueprints 2 (onboarding), 3 (sign in and passkeys), 5 (pricing page), 7 (account and billing) and 8 (dashboard overview).
- [[UI Component Behaviour Specs - Inputs and Selection]] — radio group (plan cards), switch (trial toggle), text field and search field.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — drawer/sheet, tabs, carousel and empty-state rules.
- [[Mobile Layout and Navigation]] — tab bars, sheets, safe areas and gestures.
- [[Forms and Validation UX]] — onboarding quiz inputs and sign-up forms.
- Apple Human Interface Guidelines: https://developer.apple.com/design/human-interface-guidelines/ (checked 2026-11-28).
- Material Design 3: https://m3.material.io/ (checked 2026-11-28).
- WCAG 2.2 target size minimum: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html (checked 2026-11-28).

## Sources
- https://dribbble.com/search/mobile-app-onboarding (checked 2026-11)
- https://dribbble.com/search/mobile-app-dashboard (checked 2026-11)
- https://dribbble.com/search/mobile-app-paywall (checked 2026-11)
- https://dribbble.com/search/mobile-app-settings (checked 2026-11)
- https://dribbble.com/search/mobile-app-profile (checked 2026-11)
- Individual shot pages linked under each image (specs written from downscaled copies on 2026-11-27; colours marked "est." are judged by eye)

## Related
- [[UI References MOC]] · [[UI Inspiration Galleries]] · [[Web and SaaS UI References]] · [[Mobile Game UI References]] · [[Desktop and Tray App UI References]]
- [[Mobile Layout and Navigation]] · [[Platform Design Languages]] · [[Design Systems and Tokens]] · [[Visual Design Fundamentals]]
- [[UI Patterns That Keep Users]] · [[Dark Patterns and Ethical Monetization]] · [[Motion and Micro-interactions]]
- [[Colour & Palette Tools]] · [[Fonts & Typography]] · [[Accessibility Checklist]] · [[UI Review Checklist]]
- [[Media Player and Streaming App UI References]] — music, video and podcast players
