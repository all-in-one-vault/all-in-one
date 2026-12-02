---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, process, branding, naming]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "How a solo dev names an app, tool or game and sets up minimum brand basics: name types, a scoring sheet, trademark checks (UK IPO, USPTO, EUIPO), store/domain/handle checks, rules for using platform names like Windows, Discord or Roblox, a one-liner and tagline formula, icon and colour basics, and a small press kit."
use-when: ["choosing a name for a new app, tool, website or game", "checking whether a name is already taken or trademarked", "using a platform or brand name in a product name", "writing the one-liner, tagline and store description", "preparing an icon, colours and a press kit"]
level: beginner
---

# Naming Your App and Brand Basics

> [!summary] TL;DR
> - Good names are **short, easy to say and spell, distinctive, and searchable**. Suggestive or invented names are easier to protect than plain descriptive ones ("Receipt Scanner App").
> - Before committing, check **trademarks** (UK IPO, USPTO, EUIPO/TMview) in software classes **9** (downloadable software) and **42** (SaaS), then **stores, domains, social handles and package names**.
> - **Don't put someone else's brand at the start of your name** ("Discord Mod Pro", "Roblox Tools"). Use descriptive phrases like "for Windows" only in the subtitle, and follow each brand's guidelines.
> - Brand basics for v1: a **one-liner**, a **tagline**, an **icon that reads at 16 px**, 1–2 colours, and a 1-page **press kit**.
> - Not legal advice. If a close match exists in software, talk to a trademark attorney before spending on branding.

## Use this note when
- An idea has survived validation and needs a name before the store page or landing page.
- You've found a name and want to check it's free.
- You're writing the first store listing or README.

Read something else if: store listing optimisation → [[App Store Optimisation]]; marketing and launch → [[Marketing a PC Utility]], [[Launch Plan Template]]; company and legal setup → [[Legal and Ops for Indie Software]]; icon and visual design → [[Visual Design Fundamentals]], [[Icon Libraries]], [[Colour & Palette Tools]].

## 1. Name types

| Type | Example shape | Pros | Cons |
|---|---|---|---|
| **Descriptive** | "Screenshot Annotator" | Instantly clear, some search benefit | Hard to trademark, forgettable, many lookalikes |
| **Suggestive** | "StreakKeeper", "Framely" | Hints at the benefit, protectable | Needs a subtitle |
| **Compound / blend** | "InkShot", "DeckForge" | Memorable, domain often free | Can sound generic |
| **Invented** | Made-up word | Most distinctive, easiest to protect | Says nothing; costs more marketing |
| **Metaphor** | An animal, object or place | Personality, good icons | Often taken; check carefully |
| **Founder / studio** | "<Studio> Capture" | Builds a studio brand across apps | Weak for a single product |

For a solo utility, **suggestive or compound + a clear subtitle** is usually the sweet spot: "InkShot — screenshot and annotate for Windows".

## 2. Naming process (one evening)

1. **Write the promise** from the spec ([[One-Page Spec Template]]): "Grabs and marks up a screenshot in two keystrokes."
2. **List 30–50 words** around the benefit, the object, the feeling and the audience's slang (snap, grab, ink, mark, pin, frame, quick, share…).
3. **Combine and shorten** into 20+ candidates. Mix types.
4. **Cut** anything over 3 syllables, hard to spell after hearing it once, or that's a common word in your niche.
5. **Quick checks** (section 3) on the top 8. Expect most to fail.
6. **Say it out loud** to 3 people in your audience; ask them to spell it back.
7. **Score** the survivors (section 4) and pick. Sleep on it once.

## 3. Availability checks

### Trademarks (do these first)

| Register | Covers | Where |
|---|---|---|
| **UK IPO** | United Kingdom | Search trade marks on gov.uk |
| **USPTO** | United States | Trademark Search on uspto.gov |
| **EUIPO / TMview** | EU and many national offices | tmdn.org TMview |
| **WIPO Global Brand Database** | International (Madrid) filings | branddb.wipo.int |

Search the exact name, **sound-alikes and spelling variants**, in classes **9** (downloadable software, games) and **42** (software as a service, hosted tools). Class 41 can matter for online games and entertainment. A conflict is about **likelihood of confusion** — a similar name for similar goods — not just exact matches.

**Costs if you file (checked 2026-11; file first where most of your buyers are):**
- **UK IPO**: from **2026-04-01** an online application is **£205** for one class plus **£60** per additional class (so £265 for classes 9 + 42).
- **USPTO**: **$350 base application fee per class** since the January 2025 fee change, plus $200 per class if you use free-form text instead of the ID Manual, and $100 per class if required information is missing (USPTO 2025 fee summary, checked 2026-12-01). Pick descriptions from the ID Manual to avoid surcharges.
- **EUIPO** (EU trade mark): long-standing online fee of **€850** for one class, **€50** for the second and **€150** each from the third (**unverified** for 2026 — confirm on euipo.europa.eu).
- The USPTO doesn't search for you; private firms do, for a fee.

You don't have to register to use a name, but registering protects you, and the search protects you from building on a name someone else owns.

### Everywhere else

```markdown
## Name check — <candidate> — <date>
- [ ] UK IPO, USPTO, TMview: classes 9 / 42 (and 41 for games) — exact + variants
- [ ] Microsoft Store, Steam, itch.io, Google Play, App Store search
- [ ] Roblox experience search (for games)
- [ ] Web search: "<name> app", "<name> software", "<name> game"
- [ ] Domain: .com / .app / .io / .gg (games) — and a short alternative ("get<name>.com")
- [ ] Handles: X/Bluesky, YouTube, TikTok, Discord vanity, Reddit
- [ ] GitHub org, NuGet / npm package name (if relevant)
- [ ] Meaning in other languages / slang (search "<name> meaning")
- [ ] Not offensive or embarrassing when abbreviated
Result: clear / risky / taken
```

A free domain doesn't mean the name is free to use; trademarks come first.

## 4. Scoring sheet

| Criterion | Weight | Candidate A | Candidate B | Candidate C |
|---|---|---|---|---|
| Easy to say and spell (heard once) | 3 | | | |
| Distinctive in the niche | 3 | | | |
| Trademark clear (9/42) | 3 (must pass) | | | |
| Hints at the benefit | 2 | | | |
| Domain / handle available | 2 | | | |
| Works as an icon / logo | 1 | | | |
| Short (≤ 2 syllables ideal) | 1 | | | |

Score 1–5, multiply by weight, add up. Any candidate that fails the trademark check is out regardless of score.

## 5. Using other companies' brands

Utilities, bots and plugins often need to mention Windows, NVIDIA, AMD, Steam, Discord, Obsidian or Roblox. General rules (check each brand's own trademark guidelines):

| Do | Don't |
|---|---|
| "ModMate — a moderation bot **for** Discord servers" | "Discord ModBot Official" |
| "<Name> — a plugin **for** Obsidian" | "ObsidianSync Pro" |
| "Made for Roblox" style wording where the platform's guidelines allow it | Roblox logo in your icon, or "Roblox" as the first word of a game name |
| Plain-text mentions in descriptions | Their logo, colours or fonts as your brand |
| A disclaimer: "Not affiliated with or endorsed by <brand>." | Implying official status |

Platforms (stores, Roblox, plugin directories) can reject or remove listings that misuse names. For Roblox naming and content rules see [[Monetisation Policy, Safety and Age Rules]].

## 6. Words that do the selling

**One-liner formula:** `<Name> helps <who> <do what> without <pain>.`
> InkShot helps you grab, mark up and share a screenshot without opening an image editor.

**Tagline (3–6 words):** benefit, not feature. "Capture it. Mark it. Done." / "Your streak, every day."

**Subtitle / store short description:** name + what + platform. "Screenshot and annotate for Windows."

**Boilerplate (for press and the About page):**

```text
<Name> is a <type of app> for <audience> that <main benefit>. Built by
<your name/studio>, a solo developer in <country>. Available on <stores>
since <date>. <website>
```

**Voice:** pick three words (e.g. "friendly, precise, no hype") and write the store page, errors and release notes in that voice (see [[Laws of UX]] and [[UI Design MOC]] for UI writing principles).

## 7. Visual basics for v1

| Asset | Minimum | Notes |
|---|---|---|
| **App icon** | Simple shape that reads at 16×16 and 256×256 | One idea, no text, high contrast; test on light and dark taskbars |
| **Colours** | 1 primary + 1 accent + neutrals | Write them as codes (e.g. `#58CC02`) in a brand note; check contrast ([[Accessibility Checklist]]) |
| **Wordmark** | The name in one good font | Use a font whose licence allows logo use ([[Fonts & Typography]]) |
| **Screenshots** | 3–5 showing the core job | First screenshot = the promise |
| **Hero GIF** | 5–10 s of the aha moment | Reused on README, store, socials |

Windows icon sizes and packaging: [[Packaging and Installers]], [[Modern Windows Look and Fluent Design]]. Store asset sizes: [[App Dev Tools & Store Assets]].

## 8. Press kit (one page)

```markdown
# <Name> press kit
- One-liner:
- Description (100 words):
- Key features (5 bullets):
- Price and platforms:
- Release date:
- Screenshots and GIF (zip link):
- Logo and icon (PNG + SVG, light/dark):
- About the developer (boilerplate):
- Contact:
```

Host it at `<site>/press` and link it in the footer. Journalists and YouTubers grab assets at 23:00 the night before a video; make the zip one click.

## 9. Naming Roblox games

Roblox names work differently from app names: discovery is algorithmic and players search by genre words.

| Element | Practice | Example shape |
|---|---|---|
| **Core name** | Genre word + hook, 2–4 words, easy to type on a phone | "Merge Mine Tycoon", "Steal a <Thing>" |
| **Update tags** | Many top games prefix the title with update markers like `[UPDATE]`, `[EVENT]` or an emoji | `[🎃 EVENT] <Name>` — check current Roblox rules on title formatting before copying |
| **Thumbnail + icon** | Matter more than the name for click-through | Bright, one focal character, readable on a phone |
| **Description** | First 2 lines carry the hook; link groups and socials as Roblox allows | — |
| **Trademark** | Brand names of other games, films or companies in your title invite takedowns | Don't use "Pokémon", "Minecraft", etc. |

Genre words ("Simulator", "Tycoon", "Obby", "Tower Defense") help players understand instantly, but also mean thousands of lookalikes — your hook word has to carry the distinction. See [[Discovery and the Algorithm]] and [[Trending Genres and Top Games 2025-2026]]. Title formatting rules and keyword-stuffing enforcement change; **unverified** for late 2026 — read the current Roblox community standards and experience guidelines.

## 10. Studio, trading and company names (UK, US, EU)

Every country has its own business-name rules; these are the common shapes. Check your own registry before committing.

| Region | Trading under a name (no company) | Company name | Notes |
|---|---|---|---|
| **UK** | Sole trader can use any name that isn't a protected word, misleading, or copying someone's brand ("passing off"); own name must appear on invoices | Unique on the Companies House register, ends in "Ltd"/"Limited", sensitive words need permission | Companies House name availability search |
| **US** | A "DBA" / assumed-name filing with the state or county is usually required to trade under a name other than your own | LLC or corporation name must be unique in the state of formation | Rules differ by state (**unverified** per state) |
| **EU** | Varies by country; many require registration of a trade name with the national business register | Unique in the national commercial register (e.g. Germany's Handelsregister) | Check the country's register |
| **Any region — studio brand across apps** | A trademark on the studio name protects the umbrella; products can be filed later | — | One studio + product names scales better than renaming per app |

Registering a company name does **not** give you trademark rights, and a trademark doesn't reserve the company name — check both. See [[Legal and Ops for Indie Software]] (and [[UK Tax and Business Basics for Selling Software]] for UK specifics).

## 11. If you must rename after launch

```markdown
## Rename — <old> → <new> — <date>
- [ ] New name passed the full name check (section 3)
- [ ] Domain: old domain redirects (301) to new for at least 2 years
- [ ] Store listings renamed (keep the same listing to keep reviews)
- [ ] App: new name in title bar, tray tooltip, installer, uninstall entry, AppUserModelID kept the same
- [ ] Settings/data folder: keep reading the old path; migrate on first run
- [ ] Code signing: certificate subject is your name/company, so no change needed
- [ ] Socials: rename handles; post "We're now <new>" pinned for a month
- [ ] Docs, press kit, screenshots, GIFs updated
- [ ] Announcement written: why, what changes for users (nothing), date
```

Changing the data folder or app identity breaks upgrades and auto-start entries — keep internal identifiers stable and change only the display name.

## 12. Naming rules by product type

| Product | Name constraints and conventions | Check |
|---|---|---|
| Discord bot | Short, typeable as a mention; the app name and bot username are separate fields; avoid "Discord" in the name (brand rules) | Directory search for the name; Discord branding guidelines ([[Discord Bot Teardowns - What the Top Bots Do Right]]) |
| Browser extension | Store name field has a length cap (Chrome's manifest `name` is limited to 75 characters, `short_name` ~12 is shown where space is tight — **unverified** here); no other brands first | Web Store search; brand guidelines of any site you integrate with |
| CLI | Short, lowercase, not an existing command on common OSes, easy to type | `which <name>` / `Get-Command <name>` on each OS; package-registry availability |
| npm / PyPI / crates package | Lowercase; must be free in the registry; avoid names one typo away from a popular package (looks like typo-squatting) | Registry lookup ([[Dependency and Supply-Chain Hygiene]]) |
| Mobile app | Store title has a short character limit; subtitle carries keywords ([[App Store Optimisation]]) | Store search in each target country |
| Roblox game | Title + icon + thumbnail work together; titles often carry update tags; avoid other games' names | Search results on phone-sized screens ([[Thumbnails, Icons and the Game Page]]) |
| Indie game | Unique enough to find on Steam and search engines; check the name isn't a common word | Steam search, search engine results page 1 |

## 13. Checking registry and handle availability (script)

**Not run — check before use.** Queries public registries; a 404 usually means the name is free (but a free registry name is not a trademark clearance). Uses only the Node.js 18+ built-in `fetch`.

```javascript
// namecheck.mjs — usage: node namecheck.mjs myname
const name = process.argv[2];
if (!name || !/^[a-z0-9][a-z0-9-]{1,50}$/.test(name)) {
  console.error("usage: node namecheck.mjs <lowercase-name>");
  process.exit(2);
}
const checks = [
  ["npm", `https://registry.npmjs.org/${name}`],
  ["PyPI", `https://pypi.org/pypi/${name}/json`],
  ["crates.io", `https://crates.io/api/v1/crates/${name}`],
  ["GitHub user/org", `https://api.github.com/users/${name}`],
];
for (const [label, url] of checks) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": "namecheck-script" } });
    const status = res.status === 404 ? "free" : res.ok ? "TAKEN" : `unknown (${res.status})`;
    console.log(`${label.padEnd(16)} ${status}`);
  } catch (err) {
    console.log(`${label.padEnd(16)} error: ${err.message}`);
  }
}
console.log("Also check: trademarks (UK IPO, USPTO, EUIPO), stores, domains, social handles.");
```

Domains: check with your registrar; don't rely on DNS lookups, which miss registered-but-unused domains.

## 14. Brainstorming names with an AI assistant

Good for volume and variety; bad at knowing what's taken.

```text
Product: <one-liner>. Audience: <who>. Tone: <playful / pro / calm>.
Generate 40 names: 10 invented, 10 compound, 10 metaphor, 10 descriptive-with-twist.
Rules: 2 syllables preferred, max 10 letters, easy to spell after hearing once,
no existing brand names or platform names (Discord, Roblox, Windows, Chrome…),
no words that are negative in Spanish, French, German or Portuguese (flag doubts).
Then shortlist 8 with one line each on why. Do NOT claim any name is available.
```

Then run your shortlist through the check sheet (section 3) yourself.

## 15. What great looks like (a name ready to use)

- [ ] Passes the radio test (heard once, typed correctly).
- [ ] No identical or confusingly similar mark in classes 9/42 (or the relevant game/entertainment classes) in the markets you sell to.
- [ ] Store, domain (or a sensible variant), main social handle and package name secured.
- [ ] Icon readable at 16 px and distinct from competitors' icons side by side.
- [ ] One-liner and tagline written; press kit page live.
- [ ] Platform brand rules followed (no platform name first, correct "for <platform>" wording).

## 16. Common AI mistakes with naming

| Mistake | Fix |
|---|---|
| Suggests names that are existing products | Always run your own search; "do not claim availability" |
| Uses platform names as the first word ("Discord Helper Pro") | Platform names only as "for <platform>" in subtitles, per brand rules |
| Picks names that are hard to spell from speech | Radio test with 3 people |
| Ignores meanings in other languages | Check target-market languages with native speakers ([[Localisation Planning as a Roadmap Item]]) |
| Generates a logo with text that's illegible small | Test icons at 16, 32 and 48 px ([[Icon Systems - Building a Custom Icon Set]]) |

## Decision guide

| Situation | Do |
|---|---|
| Exact trademark match in class 9/42 | Drop the name |
| Similar name, different industry | Usually lower risk — note it; get advice if unsure |
| Similar name in software | Drop it or get a trademark attorney's view |
| .com taken, everything else clear | Use a prefix domain (get-, use-, try-) or .app |
| Name great but hard to spell | Drop it — word of mouth needs spelling |
| Planning several apps | Consider a studio name + product names |
| Roblox game | Genre word + hook; spend effort on icon and thumbnail |
| Forced to rename after launch | Follow the rename checklist; keep internal IDs |

## Worked example

**Product:** a hypothetical Windows screenshot-and-annotate tray tool (working title "SnapNote") before its public 1.0. Promise: "Grab, mark up and share a screenshot in two keystrokes." Audience: support staff, developers and anyone who writes bug reports.

**Word list (excerpt):** snap, grab, shot, ink, mark, pin, frame, crop, arrow, note, quick, glance, lens, clip, share, point.

**Candidates after cutting (8):** InkShot, Grabbit, SnagShot, Framely, PinShot, MarkSnap, QuickInk, SnapNote.

**Quick checks (2026-11-28, illustrative — redo before filing):**

| Candidate | Trademark (9/42) | Stores / web | Domain | Result |
|---|---|---|---|---|
| Framely | Several existing marks and apps | Many apps | Taken | Risky |
| Grabbit | Existing apps with this name | Taken in stores | Taken | Taken |
| SnagShot | No exact hit seen; close to TechSmith's "Snagit" for the same goods | Clear | .app free | Risky (Snagit) |
| InkShot | No exact hit seen | Clear | .app free, .com parked | Clear |
| QuickInk | No exact hit; "Ink" used widely for pen apps | Clear | Free | Risky (crowded) |
| SnapNote | Descriptive; weak to protect | One old forum tool | .com free | Clear but weak |

**Scoring the survivors (1–5 × weight):**

| Criterion | Weight | InkShot | SnapNote |
|---|---|---|---|
| Easy to say and spell | 3 | 4 → 12 | 5 → 15 |
| Distinctive in the niche | 3 | 4 → 12 | 2 → 6 |
| Trademark clear | 3 (must pass) | 4 → 12 | 3 → 9 |
| Hints at the benefit | 2 | 3 → 6 | 5 → 10 |
| Domain / handle | 2 | 3 → 6 | 4 → 8 |
| Works as an icon | 1 | 5 → 5 | 3 → 3 |
| Short | 1 | 5 → 5 | 3 → 3 |
| **Total** | | **58** | **54** |

**Decision:** InkShot as the brand, with the subtitle doing the explaining. The existing SnapNote beta users see "SnapNote is now InkShot" in the 1.0 release notes (rename checklist above; data folder path kept).

**Words:**
- One-liner: "InkShot helps you grab, mark up and share a screenshot without opening an image editor."
- Tagline: "Capture it. Mark it. Done."
- Store subtitle: "Screenshot and annotate for Windows — share to Slack, Discord or Teams."
- Disclaimer in the footer and store page: "Not affiliated with or endorsed by Microsoft, Slack or Discord."

**Visual basics:** icon = a rounded frame corner with a single pen stroke across it, no text, tested at 16 px on light and dark taskbars. Brand note: primary `#7C3AED`, accent `#22D3EE`, neutrals `#0F172A` / `#F8FAFC`; contrast of white text on primary checked at above 4.5:1.

**Filing:** one office first, in the region where most early buyers are; the others once sales there justify it. Classes 9 + 42 cost roughly: UK IPO online £205 + £60 = **£265** (from 2026-04-01); USPTO about **$700** (2 × $350 base, using ID Manual descriptions); EUIPO **€900** (€850 + €50, **unverified** for 2026).

### Worked example 2 — naming a Discord bot

**Product:** the event-reminder bot validated in [[Validating App Ideas]] (worked example 2). Shortlist from an AI brainstorm plus own ideas: "Rallypoint", "TimeTogether", "Eventide", "Pingo", "Muster".

| Check | Rallypoint | Muster | Pingo |
|---|---|---|---|
| Radio test (3 people) | 3/3 | 2/3 ("Mustard?") | 3/3 |
| Bot directories | 2 existing bots with similar names | 1 inactive bot | Several "Pingo" bots |
| Trademark search (UK/US/EU, class 9/42) | Existing software marks found — risky | No close software marks found (illustrative) | Toy brand in other classes |
| Handle and domain | Taken | `getmuster` variant free | Taken |
| Says what it does | Somewhat | Yes (gathering people) | No |

**Decision:** "Muster — event reminders that show everyone the right time." Typed as `/muster create` in slash commands, which reads naturally. Results above are illustrative, not a real clearance search; a real launch would repeat each check.

## Pitfalls
- **Falling in love before checking.** Check first, then get attached.
- **Generic descriptive names** that can't be found in search or protected.
- **Brand names of platforms in your name.** Rejections and takedowns.
- **Renaming after launch.** Costs reviews, links and SEO; check properly before v1.
- **An icon with text** that's unreadable at small sizes.
- **Domain bought, trademark ignored.**

- **Trusting AI availability claims.** Models don't know current registries or trademarks.
- **Typo-squat lookalikes.** A package name one letter from a popular one looks malicious and may be removed.

## Checklist
- [ ] 20+ candidates generated
- [ ] Top picks trademark-checked (UK IPO, USPTO, TMview) in 9/42
- [ ] Store, domain, handle and package checks done
- [ ] Said aloud and spelled back by 3 people
- [ ] One-liner, tagline, subtitle, boilerplate written
- [ ] Icon tested at 16 px on light and dark
- [ ] Brand colours written as codes in a brand note
- [ ] Press kit page ready before launch
- [ ] "Not affiliated with" disclaimer wherever platform brands are mentioned
- [ ] Company/trading name checked separately from the trademark

## FAQ

**Do I need to register a trademark before launch?**
No — you can use an unregistered name. Do the search before launch so you don't build on someone else's mark; register once the product earns money or you're about to spend on branding. Example costs: UK IPO £205 for one class plus £60 per extra class (from 2026-04-01); USPTO $350 per class base fee (2025 fee schedule); EUIPO €850 for one class (**unverified**).

**Which trademark classes cover my app?**
Class 9 for downloadable software and games, class 42 for SaaS and hosted software. Add class 41 for online games and entertainment services. A Roblox game sits awkwardly — it's usually class 41/9 territory; ask an attorney if it matters.

**Can I use "Discord" or "Roblox" in my app's name?**
Not as the leading part of the name. Use it descriptively in the subtitle or description ("for Discord servers") with a "not affiliated" disclaimer, and follow each company's own trademark guidelines.

**Is a .com domain essential?**
No. A prefix domain (get-, try-) or .app works fine for a utility; consistency between domain, handle and name matters more than the extension.

**Should I use a studio name or put each app under my own name?**
If you plan several products, a studio name builds trust across them and looks less like a hobby. Products keep their own names; the studio appears as the publisher.

**Can an AI generate names for me?**
Yes, it's good at the 30–50 word list and combinations. It can't check trademarks reliably — run every candidate through the registers yourself.

**What if someone sends me a cease-and-desist about my name?**
Don't ignore it, don't panic-reply. Check whether their mark covers similar goods in your classes, and get a trademark attorney's view before responding. Many conflicts end in a rename with a transition period.

## Unverified / changes fast
- USPTO fees: $350 base per class confirmed against the USPTO 2025 fee summary on 2026-12-01; surcharges apply for free-form descriptions; fees can change.
- UK IPO fees from 2026-04-01 (£205 + £60 per extra class) are from gov.uk; fees can change again.
- Brand guidelines for Discord, Microsoft, NVIDIA, Roblox and others change; read the current ones.
- EUIPO fees (€850 / €50 / €150) — confirm on euipo.europa.eu.
- Roblox title-formatting conventions (update tags, emoji) and enforcement against keyword stuffing — **unverified** for late 2026.
- The worked example's trademark results are illustrative, not a real clearance search.

- Chrome manifest name length limits and store-title limits per store are from general knowledge; check current docs.

## Real-world references
- [[Store Listing and Screenshots for a Gaming Utility]] — turning the name and one-liner into a store page.
- [[Indie Desktop App Case Studies]] — how small utilities named and positioned themselves.
- [[Platform Policies and Guidelines Directory]] — links to platform brand and store guidelines.
- [[Reading List - Books for App and Game Developers]] — positioning and marketing books.
- [[Template - Astro Marketing Site]] — Build Kit starter for the landing and press-kit page.
- UK IPO trade mark search — https://trademarks.ipo.gov.uk/ipo-tmtext
- EUIPO / TMview search — https://www.tmdn.org/tmview/
- WIPO Global Brand Database — https://branddb.wipo.int/
- Companies House company name availability — https://find-and-update.company-information.service.gov.uk/company-name-availability

## Sources
- https://www.gov.uk/government/publications/intellectual-property-office-new-fees-from-1-april-2026/new-fees-from-1-april-2026-for-designs-trade-marks-and-patents — UK IPO fees from 2026-04-01 (re-checked 2026-11-28: £205 online, £60 each extra class)
- https://www.gov.uk/guidance/how-to-classify-trade-marks — UK classification guidance
- https://www.uspto.gov/trademarks/search/federal-trademark-searching — USPTO search (checked 2026-11)
- https://www.uspto.gov/trademarks/basics/why-search-similar-trademarks — likelihood of confusion
- https://www.trademarkengine.com/blog/how-to-trademark-an-app-name/ — app classes 9/42, fee quote (vendor, 2026)
- https://nolo.com/legal-encyclopedia/how-do-trademark-search-29741.html — search process

- https://www.uspto.gov/trademarks/fees-payment-information/summary-2025-trademark-fee-changes — USPTO 2025 fee changes: $350 base application fee per class, $200 per class for free-form text, $100 per class insufficiency surcharge (checked via search 2026-12-01; effective January 2025 — sources differ on the exact day)

## Related
- [[Working with Collaborators and Freelancers]] — commissioning an icon or logo you own
- [[App Store Optimisation]]
- [[Marketing a PC Utility]]
- [[Legal and Ops for Indie Software]]
- [[Visual Design Fundamentals]]
- [[Finishing, Shipping and Killing Projects]] — name and icon are "last 20%" items
- [[Product & Process MOC]]

- [[Dependency and Supply-Chain Hygiene]] — package names and typo-squatting
- [[Thumbnails, Icons and the Game Page]] — Roblox title, icon and thumbnail together

