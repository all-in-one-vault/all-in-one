---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, process, licensing]
source: claude-chat
cssclasses: [sec-product]
type: reference
summary: "Whether to open-source an app, tool or game, and which licence: a comparison of MIT, Apache-2.0, GPL-3.0, LGPL, AGPL-3.0, MPL-2.0, BSL 1.1, FSL / Fair Source and proprietary EULAs, what each lets others do, a decision flow, open-core models, dependency and AI-code checks, CLAs and a licence checklist."
use-when: ["deciding whether to publish an app's source code", "picking a licence for a library, plugin, tool or game", "checking if a dependency's licence allows selling your app", "protecting a hosted service from clones", "accepting outside contributions"]
level: intermediate
---

# Open Source, Closed Source and Licences

> [!summary] TL;DR
> - **Selling the app itself** (desktop, mobile, game) → usually **closed source** with a EULA. Open-source separate libraries or plugins under **MIT**.
> - **Permissive** (MIT, Apache-2.0): anyone can use, sell and close it; keep the notice. Apache adds an explicit **patent grant**.
> - **Copyleft**: **GPL-3.0** makes distributed derivatives GPL; **AGPL-3.0** also covers network use (closes the SaaS gap); **MPL-2.0** is **file-level** — changed MPL files stay open, your other files can be proprietary.
> - **Source-available**: **BSL 1.1** (converts to an open licence on a Change Date ≤ 4 years) and **FSL** (non-compete, converts to Apache-2.0 or MIT after 2 years) are **not open source** — say so accurately.
> - Choose before the first public commit; licence code and assets separately; check every dependency's licence and any AI-pasted code. Not legal advice.

## Use this note when
- You're about to make a repo public.
- You're choosing a licence for a plugin, library, mod or game.
- You want to sell an app and need to know which dependencies are safe.

Read something else if: you need terms, refunds and company setup → [[Legal and Ops for Indie Software]]; you need licence keys and anti-piracy → [[Licensing and Anti-Piracy]]; you need asset licences for art, music and fonts → [[Free Game Assets & Licences]] and [[Fonts & Typography]]. **Not legal advice** — for anything with real money at stake, read the licence text itself and consider a lawyer.

## First decision: what do you want the code to do for you?

| Goal | Leaning |
|---|---|
| Portfolio / CV, learning in public | Open source (permissive) |
| Free tool, want contributors and trust | Open source |
| Sell a desktop app or game | Closed source (or open core) |
| Sell a hosted service, fear clones | Copyleft (AGPL) or source-available |
| Want openness later, protection now | Delayed open source (BSL / FSL) |
| Security app, want trust | Open source or publicly auditable source, or an independent audit ([[Selling a Security App]]) |

Remember: **you own your code.** You can sell closed builds *and* open-source an old version, or dual-license, as long as you hold all the copyright (watch out once you accept outside contributions — see CLAs below).

## Licence comparison

| Licence | Type | Commercial use / sell it | Use in closed products | Must share changes? | Patent grant | OSI open source? |
|---|---|---|---|---|---|---|
| **MIT** | Permissive | Yes | Yes | No — keep copyright + licence notice | Not explicit | Yes |
| **Apache-2.0** | Permissive | Yes | Yes | No, but state significant changes; keep NOTICE file | **Yes, explicit** | Yes |
| **BSD-3-Clause** | Permissive | Yes | Yes | No; no endorsement using your name | Not explicit | Yes |
| **MPL-2.0** | Weak, **file-level** copyleft | Yes | Yes — your own files can stay closed | Yes, **for modified MPL files** when distributed | Yes | Yes |
| **LGPL-3.0** | Weak copyleft (library) | Yes | Yes, if users can relink/replace the library | Yes, for the library itself | Yes | Yes |
| **GPL-3.0** | Strong copyleft | Yes | Only if the whole distributed work is GPL | Yes, **when distributed** | Yes | Yes |
| **AGPL-3.0** | Network copyleft | Yes | Same as GPL | Yes, **also when users interact over a network** | Yes | Yes |
| **BSL 1.1** (Business Source License) | Source-available | Only within the licensor's "Additional Use Grant" | Per grant | — | — | **No** (until it converts) |
| **FSL-1.1** (Functional Source License) | Source-available / Fair Source | Yes, except **competing** use | Yes, except competing | — | — | **No** (until it converts after 2 years) |
| **Proprietary / EULA** | Closed | No | No | — | — | No |
| **Unlicense / 0BSD** | Public-domain-like | Yes | Yes | No | No | Yes |

Notes:
- **MIT** is the simplest and most popular; MIT code can be included in GPL projects.
- **Apache-2.0** is compatible with GPL-3.0 (but not GPL-2.0-only) — general knowledge, check the FSF list if it matters.
- **GPL**: running it as a hosted service without distributing isn't covered; that's what AGPL fixes. Choosealicense describes AGPL's condition as "network use is distribution".
- **MPL-2.0**: Mozilla's FAQ says MPL code can be combined, even statically linked, into a larger proprietary product; only the MPL-covered files (and changes to them) must stay open. A `MPL-2.0-no-copyleft-exception` SPDX variant exists that blocks GPL combination.
- **BSL 1.1**: converts to an open-source "Change License" on the Change Date, which must be **no more than 4 years** after release; each version can have its own date. Used historically by MariaDB and others.
- **FSL**: created by Sentry in 2023 as a simpler BSL alternative; non-compete; each release converts to **Apache-2.0 or MIT after 2 years** (SPDX ids `FSL-1.1-ALv2` and `FSL-1.1-MIT`).
- **Fair Source**: a label (fair.io) for licences that let anyone read, run and modify code with limits on competing use and eventual open-source conversion. Fair.io lists FSL (recommended), the **Fair Core License (FCL)** (FSL plus licence-key support, aimed at open core) and BUSL.

Key distinction: **open source** (OSI definition) allows anyone to use the code for any purpose, including commercially. BSL and FSL show you the code but restrict use, so they're **source-available**, not open source — say so accurately in your README.

## What others can do with your code — plain-English summary

| If you choose… | A stranger can… | A stranger can't… |
|---|---|---|
| MIT / BSD / Apache | Fork it, sell it, close it, put it in their paid app | Remove your copyright notice (or, for Apache, claim your patents against users) |
| MPL-2.0 | Use it in a closed app; sell it | Keep their changes to *your files* secret when they distribute |
| LGPL-3.0 | Link it from a closed app | Ship a modified library without its source, or block relinking |
| GPL-3.0 | Use, modify, sell copies | Distribute a closed derivative |
| AGPL-3.0 | Run it as a service | Run a modified version as a service without offering source to users |
| BSL 1.1 | Read, modify, use within the grant | Use outside the grant (often production/competing use) until the Change Date |
| FSL | Read, modify, use internally, non-competing commercial use | Offer a competing product with it for 2 years after each release |
| EULA | Use the binary per the EULA | Copy, redistribute, reverse engineer (per terms and local law) |

## Decision flow

```
Selling the app itself (desktop/mobile/game)?
 ├─ yes → Closed source (EULA). Optional: open-source a separate library/plugin (MIT).
 └─ no
     Is it a hosted service someone could clone and run?
      ├─ yes → Want "real" open source? → AGPL-3.0
      │        Want to block competitors for a while? → FSL (2 yrs) or BSL (≤4 yrs)
      └─ no (library, tool, CLI, mod)
           Want maximum adoption? → MIT (or Apache-2.0 for patent clarity)
           Want changes to your files kept open, but allow closed apps? → MPL-2.0
           Want improvements to stay open everywhere? → GPL-3.0
```

## Open core and other hybrids
- **Open core:** free open-source base + paid closed "Pro" features or builds ([[Free vs Pro Feature Splits]]).
- **Pay for binaries:** source is open (GPL/MIT), but the convenient signed installer, auto-updates or store version cost money. Works surprisingly often for utilities; some users will build it themselves, and that's fine.
- **Open-source old versions:** sell v2, release v1 under MIT.
- **Games:** code open, **art/music/story assets closed** (e.g. code under MIT, assets "all rights reserved"). Licence code and assets separately and say so.
- **Dual licensing:** GPL for everyone, a paid commercial licence for companies that don't want GPL obligations. Needs you to own all copyright (CLA).
- **Fair Core:** FCL for an open-core product with licence keys.

## Dependencies: what you can ship

| Dependency licence | In a closed, paid desktop app |
|---|---|
| MIT / BSD / Apache-2.0 / Zlib | Fine — include notices (an "Open-source licences" screen or file) |
| MPL-2.0 | Fine — publish source of any MPL files you modify |
| LGPL | Usually fine if dynamically linked and replaceable; read the terms |
| GPL / AGPL | Generally not without making your app GPL/AGPL — avoid or isolate |
| "Non-commercial" (CC BY-NC, some asset packs) | Not for a paid app |
| No licence at all | **All rights reserved** — you may not use it |

Tools: GitHub's dependency graph, `dotnet list package` + a licence report tool, `npx license-checker`, or REUSE/SPDX tooling (tool names from general knowledge; check before use).

**App stores:** GPL code in Apple's App Store has a history of conflict between the GPL's terms and store terms; check before shipping GPL code to mobile stores (**unverified** summary).

## AI-generated code
- Assistants can reproduce licensed snippets. Review large, polished blocks that look pasted, and ask the agent where they came from ([[Working with AI Coding Assistants]]).
- Keep a rule in `CLAUDE.md`: "Don't copy code from other projects; use dependencies with compatible licences and tell me."
- Copyright status of purely AI-generated code varies by country (**unverified**, changes fast).

**Where the law stood (general knowledge, check before relying on it):**

| Region | Position | Practical meaning |
|---|---|---|
| US | The Copyright Office's 2025 report on copyrightability says purely AI-generated material isn't protected; human creative contribution (selection, arrangement, modification) can be. Courts have upheld the human-authorship requirement (Thaler v. Perlmutter) | Your edits, structure and selection are what you can claim; keep the repo history that shows human work |
| UK | CDPA 1988 s9(3) gives "computer-generated works" to the person who made the arrangements, a rule under government review | Treat it as uncertain; don't rely on s9(3) for core IP |
| EU | Copyright needs the author's own intellectual creation; the AI Act adds transparency duties for some AI providers, not for most app makers using assistants | Human authorship rules apply; check the AI Act only if you provide AI systems |

**Practical rules for a product built with agents:**
- Review and edit agent output — it's both better code and clearer authorship.
- Run a licence check on dependencies in CI (below) and look for pasted blocks with licence headers or unusual comments.
- Don't paste other projects' code into prompts for the agent to "adapt" unless their licence allows it.
- If you sell the product, your EULA covers the whole work regardless; the authorship question matters mostly if someone copies you.

### Licence checks in CI

**Not run — check before use** (tool names and flags from general knowledge; confirm with each tool's `--help`).

```yaml
# .github/workflows/licences.yml — fail the build if a dependency uses a licence not on the allow-list
name: licences
on: [pull_request]
jobs:
  node:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 22 }
      - run: npm ci
      - run: npx --yes license-checker --production --summary --onlyAllow "MIT;Apache-2.0;BSD-2-Clause;BSD-3-Clause;ISC;0BSD"
  python:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with: { python-version: "3.13" }
      - run: pip install -r requirements.txt pip-licenses
      - run: pip-licenses --fail-on="GNU General Public License v3 (GPLv3);GNU Affero General Public License v3 (AGPLv3)"
```

Add an SPDX header to each source file you own so tools and people can read the licence at a glance: `// SPDX-License-Identifier: MIT` (or `LicenseRef-Proprietary` for closed code). GitHub's dependency review action can also block licences on pull requests ([[Dependency and Supply-Chain Hygiene]]).

## Contributions: CLA vs DCO

| | **CLA** (Contributor Licence Agreement) | **DCO** (Developer Certificate of Origin) |
|---|---|---|
| What | Contributor grants you rights (often to relicense) | Contributor certifies they have the right to submit (`Signed-off-by:` line) |
| Lets you dual-license / relicense | Usually yes | No |
| Friction | Higher | Low |
| Good for | Open core, dual licensing, BSL/FSL projects | Pure open source |

## EULA essentials for a paid desktop app

A EULA for a small utility can be short. Plain-English clauses most indie EULAs include (adapt with a template from a reputable source or a lawyer — **not legal advice**):

```text
<Product> End User Licence Agreement — version <n>, <date>
1. Licence. We grant you a personal, non-transferable licence to install and use
   <Product> on up to <3> computers you own or control.
2. Ownership. <Product> is licensed, not sold. We keep all rights not granted.
3. Restrictions. Don't resell, redistribute, rent or share licence keys, or remove
   notices. (Reverse engineering is limited only as far as the law allows.)
4. Open-source components. Third-party components are licensed under their own
   terms, listed in THIRD-PARTY-NOTICES.txt; nothing here limits those rights.
5. Updates. Updates may be provided under this licence.
6. Your data. See our privacy policy at <link>.
7. Warranty and liability. Your statutory consumer rights are not affected.
   <Consumer law (UK, EU and many other countries): digital content must be of
   satisfactory quality, fit for purpose and as described — don't try to exclude
   this for consumers. US: warranty disclaimers are allowed in many states, not all.>
8. Termination. The licence ends if you break these terms.
9. Law. Laws of <your jurisdiction, e.g. England and Wales / the State of X / Ireland>.
Contact: <email>
```

Regional points worth knowing (general knowledge, not legal advice):
- **UK:** consumers get statutory rights for digital content under the **Consumer Rights Act 2015** that a EULA cannot remove; the **Copyright, Designs and Patents Act 1988** (ss. 50B and 296A) makes contract terms void if they forbid decompiling for interoperability within the Act's limits.
- **EU:** the **Digital Content Directive (EU) 2019/770** gives consumers conformity rights for digital content; the **Software Directive 2009/24/EC** (arts. 6 and 8) allows decompiling for interoperability and voids contract terms that forbid it.
- **US:** no federal consumer-rights act for software like the UK's; warranty disclaimers are common and often enforceable, and courts have enforced contract bans on reverse engineering in some cases (**unverified** per state). The DMCA has a narrow interoperability exemption (§1201(f)).

Keep the EULA honest rather than maximal. See [[Legal and Ops for Indie Software]].

## Third-party notices file

Most permissive licences require you to keep the copyright notice and licence text. One file in the install folder plus a link from Help → About covers it.

```text
THIRD-PARTY-NOTICES.txt — <Product> <version>
This product includes the following open-source components:

CommunityToolkit.Mvvm 8.x — MIT License — Copyright (c) .NET Foundation and Contributors
<full MIT text>

Serilog 4.x — Apache License 2.0 — Copyright (c) Serilog Contributors
<full Apache-2.0 text, plus NOTICE file contents if the project has one>

<Font name> — SIL Open Font License 1.1 — Copyright (c) <author>
<full OFL text>
```

Generate it in CI from the package graph (for .NET, tools such as `nuget-license` or `dotnet-project-licenses`; for npm, `license-checker`) — names from general knowledge, **unverified** current status. Regenerate every release; a new transitive dependency can bring a new licence.

## Licence notes for common stacks

| Stack / component | Typical licence | What to check |
|---|---|---|
| .NET runtime, WPF, WinUI, CommunityToolkit | MIT | Keep notices; fine in paid apps |
| Vendor SDKs (GPU, OCR, payments, Steamworks) | Vendor SDK licences, not plain OSS | Redistribution terms for headers/DLLs, attribution, use of vendor names — **unverified** per SDK; read each licence |
| Godot engine | MIT | Keep Godot's licence notice (and its third-party notices) in your credits |
| discord.js, Node.js packages | Mostly MIT / Apache-2.0 | Run `license-checker`; Apache-2.0 needs the NOTICE text if present |
| Electron, Tauri, React | MIT (Tauri MIT/Apache-2.0) | Chromium/WebView2 notices for Electron apps |
| Luau, Rojo, Wally packages | Mostly MIT / MPL-2.0 | Check each package; MPL file-level rule applies to modified files |
| Roblox Creator Store assets | Roblox's own terms, not an OSS licence | Use inside Roblox only; can't re-sell outside the platform ([[Free Game Assets & Licences]]) |
| Fonts | Often SIL OFL 1.1 | Can embed and ship; can't sell the font alone |
| Crypto libraries for security apps | libsodium (ISC), BouncyCastle (MIT-like) | Fine in closed apps; keep notices ([[Crypto Libraries - Don't Roll Your Own]]) |

## Practical checklist
- [ ] Choose before the first public commit; changing later is harder once others contribute.
- [ ] Add `LICENSE` (full text) at the repo root; add the SPDX identifier (e.g. `MIT`, `AGPL-3.0-only`, `MPL-2.0`, `BUSL-1.1`, `FSL-1.1-MIT`) to package metadata.
- [ ] Optional: SPDX header in each source file: `// SPDX-License-Identifier: MIT`.
- [ ] List third-party dependencies and their licences; GPL/AGPL dependencies can affect what you ship.
- [ ] Ship an "Open-source licences" file or About screen with required notices.
- [ ] Check AI-generated or copied code for licence-bearing snippets.
- [ ] Make sure no secrets are in history before going public (rotate any that were).
- [ ] State clearly in the README what is open, what isn't, and what the licence allows.
- [ ] Separate licence for assets (art, audio, fonts) if code is open.
- [ ] Decide CLA or DCO before accepting the first PR.

## Licence choices by product type

| Product | Common choice | Why | Watch-outs |
|---|---|---|---|
| Paid desktop app | Closed source + EULA; MIT for side libraries | Protect the paid product; build goodwill with libraries | Third-party notices file; GPL dependencies ([[Licensing and Anti-Piracy]]) |
| Discord bot (hosted by you) | Closed, or AGPL-3.0 if open (so forks that host it must share changes) | The value is the hosted service | Self-hosted forks compete with your premium tier; AGPL deters most of that |
| Self-hostable web app / SaaS | AGPL-3.0, or open core, or FSL/BSL | Keeps competitors from closing your code in a service | BSL/FSL are not open source; say "source-available" |
| Browser extension | Closed or MIT; the shipped code is readable anyway | Minified JS can be inspected; licence sets the rules | Store policies on obfuscation; include notices for bundled libraries |
| CLI / developer tool | MIT or Apache-2.0 | Adoption and contributions | Apache-2.0 if patents matter |
| Library / SDK | MIT or Apache-2.0; MPL-2.0 for file-level copyleft | Maximises use | Pick before the first release; relicensing later needs every contributor's consent (unless you have a CLA) |
| Roblox game | Closed (game); MIT for shared Luau modules | Game code and assets are your product | Creator Store asset terms differ from open-source licences ([[Free Models, Plugins and Backdoors - Staying Safe]]) |
| Indie game | Closed code; assets under your own terms; maybe open-source tools/mod SDK | Encourages mods without giving away the game | Licence code and assets separately (CC licences suit assets, not code) |

## What great looks like (licensing)

- [ ] Licence chosen and `LICENSE` file committed before the first public commit.
- [ ] SPDX header in source files you own.
- [ ] Every dependency's licence known; allow-list enforced in CI.
- [ ] Third-party notices file shipped with the product (and shown in About).
- [ ] Assets (fonts, icons, sounds, models) tracked with their licences ([[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]).
- [ ] Contribution policy decided (CLA or DCO) before accepting outside PRs.
- [ ] Public wording accurate ("open source" only for OSI-approved licences).

## Common AI mistakes with licences

| Mistake | Fix |
|---|---|
| Calls BSL/FSL/"Commons Clause" code "open source" | "Use 'source-available' unless the licence is OSI-approved" |
| Adds a GPL/AGPL dependency to a closed product | Licence allow-list in CI; "ask before adding any dependency" |
| Pastes snippets from other repos into your code | CLAUDE.md rule: "Don't copy code from other projects" |
| Generates a LICENSE file with the wrong year/holder or a modified licence text | Use the exact text from the licence's official source; fill only the copyright line |
| Forgets assets and fonts | Asset licence log alongside the dependency check |
| Gives legal conclusions with confidence | "Not legal advice; flag anything needing a lawyer" |

## Decision guide

| Situation | Do |
|---|---|
| Paid Windows utility | Closed source + short EULA + THIRD-PARTY-NOTICES |
| Reusable library extracted from your app | MIT (or Apache-2.0) in a separate repo |
| Security app that must earn trust | Open source (GPL-3.0 or AGPL for a server), or source-available + independent audit |
| Hosted companion service | AGPL-3.0 or FSL if open; otherwise closed |
| Roblox game | Closed; open-source only standalone modules (MIT) |
| Found a GPL dependency in a closed app | Replace it, isolate it as a separate program, or open your app under GPL |
| Want contributors and the option to sell a commercial licence later | Copyleft + CLA from the first PR |

## Worked example

**Three example products, licences decided on 2026-11-28:**

| Product | Decision | Why |
|---|---|---|
| **ClipNest** (paid clipboard-history tray app) | Closed source, EULA (3 PCs), THIRD-PARTY-NOTICES | Revenue comes from the binary; little trust barrier |
| **`ClipFormats` parser library** extracted from it | MIT, public GitHub repo | Portfolio, goodwill, contributors add clipboard formats; no revenue lost because the app's value is UX + search + pins |
| **File encryptor ("Lockbox")** | Source-available for audit now; plan GPL-3.0 at 1.0; CLA for contributors | Buyers of security apps want to inspect code; GPL stops closed forks; the CLA keeps the option to sell a business licence |
| **Roblox game** | Closed (place files private); data module released as MIT | The game is the product; the module builds reputation on the DevForum |

**Dependency audit for ClipNest 1.0 (from the CI licence report):**

| Package | Licence | Status |
|---|---|---|
| CommunityToolkit.Mvvm | MIT | OK — notice added |
| H.NotifyIcon.Wpf | MIT | OK — notice added |
| Serilog + Serilog.Sinks.File | Apache-2.0 | OK — notice + NOTICE text |
| Microsoft.Data.Sqlite | MIT (.NET) | OK |
| A GitHub snippet for clipboard-format parsing pasted by the agent | No licence in source repo | **Removed** — rewritten from Microsoft docs |
| A "free" icon pack | CC BY-NC 4.0 | **Removed** — non-commercial; replaced with Fluent UI System Icons (MIT) |
| A third-party OCR SDK (text in copied images) | Vendor licence with per-seat fees | **Removed** for 1.0 — redistribution needed a paid tier; Windows' built-in OCR API used instead (**unverified** that its terms cover this use) |

**README line for the MIT library:**

```markdown
## Licence
MIT — see LICENSE. Use it in free or paid apps; keep the copyright notice.
Uses only Windows' built-in clipboard APIs; no third-party SDKs are bundled.
Not affiliated with Microsoft.
```

**README line for the file encryptor while source-available:**

```markdown
## Licence
Source available for review under <licence name> — this is **not** open source yet.
You may read, build and audit the code; you may not redistribute builds.
Planned: GPL-3.0 at 1.0. Contributions require signing the CLA (see CONTRIBUTING.md).
```

### Worked example 2 — a Discord bot with a hosted premium tier

**Situation:** a moderation bot run as a hosted service with a free tier and a premium tier; the developer wants community contributions and transparency for server admins.

| Option | Effect |
|---|---|
| MIT | Anyone can host a clone (including the premium features) and close their changes |
| GPL-3.0 | Hosting isn't "distribution", so a hosted clone needn't share changes |
| **AGPL-3.0** | A hosted clone must offer its modified source to its users — chosen |
| Open core | Core bot AGPL-3.0; premium modules in a private repo — also chosen |

**Set-up:** core repo under AGPL-3.0 with SPDX headers and a DCO sign-off for contributions; premium modules (analytics dashboard, cross-server ban lists) in a private repo loaded as a plugin; licence CI allows MIT/Apache/BSD/ISC plus AGPL for the core's own code. The README states plainly: "Core is AGPL-3.0; premium features are proprietary." See [[Discord Bot Monetisation and Growth]] and [[Plugin and Extension Architectures]]. Not legal advice — the plugin boundary between AGPL and proprietary code should be checked by someone qualified if the business depends on it.

## Pitfalls
- **Calling BSL/FSL "open source".** It isn't, by OSI's definition; people will call it out.
- **No licence file.** Public code with no licence is all rights reserved — nobody can legally use it.
- **GPL dependency in a closed paid app.** Discovered at launch, it's a rewrite.
- **Accepting contributions, then relicensing** without a CLA.
- **Open-sourcing a game with its paid assets** under the code licence by accident.
- **Secrets in git history.** Deleting the file doesn't remove it from history.
- **"Free" assets that are non-commercial.** CC BY-NC icons, fonts or sounds in a paid app. Check every asset's licence, not just code.
- **Agent-pasted snippets with no licence.** Unlicensed code is all rights reserved; rewrite it from docs.
- **A EULA that tries to remove consumer rights** (UK, EU and elsewhere). Unenforceable and looks hostile.

- **No licence check in CI.** One transitive GPL/AGPL dependency in a closed product can force an awkward rewrite later.
- **Relying on unclear AI-authorship law.** Keep human edits and history; don't build the business on the assumption that generated code is or isn't protected.

## FAQ

**Can I sell an app that uses MIT-licensed libraries?**
Yes. Keep their copyright and licence notices (a THIRD-PARTY-NOTICES file and an About link). You don't have to open your own code.

**Will open-sourcing my paid app kill sales?**
Usually less than people fear for desktop utilities — most buyers pay for the signed installer, updates and support, not the source. It does make clones easier, so do it for a reason (trust, contributors), not by default.

**What licence suits a security app (authenticator, encryptor, password manager)?**
Trust matters most: open source (GPL-3.0 for clients, AGPL-3.0 for a sync server) or at least source-available plus an independent audit. Well-known examples such as Bitwarden and KeePassXC are open source ([[Reference Repos - Security and Password Apps]]).

**Can I change my licence later?**
For code you wrote alone, yes — new versions can use a new licence, though old releases keep the old one. Once others contribute, you need their permission or a CLA.

**Is code written by an AI agent mine to license?**
In practice you treat it as yours, but copyright rules for purely AI-generated code differ by country and are unsettled (**unverified**). The bigger risk is the agent reproducing someone else's licensed code — review and ask.

**Do I need a EULA at all?**
For a paid closed app, a short one is wise: it sets the number of PCs, no redistribution and the governing law. Stores (Microsoft Store, Steam) have default terms you can rely on instead.

**Can I use GPL tools to build my closed app?**
Yes — using a GPL compiler, editor or build tool doesn't make your output GPL. The issue is only GPL code you link into or ship with your app.

**Who owns code an AI assistant wrote for me?**
Assistant providers' terms generally assign output rights to the user, but whether copyright exists in purely generated code depends on the country (section "AI-generated code"). Edit and own the result; that's both safer legally and better engineering.

**Can I use AGPL for a bot I host and still sell premium features?**
Yes, with an open-core split: AGPL core, proprietary premium modules kept separate. Make sure the boundary is a real module boundary, and get advice if the business depends on it.

## Unverified / changes fast
- Apple App Store and GPL compatibility is a long-running debate; check current terms.
- AI-generated code copyright rules differ by country and are changing.
- Fair Source licence list (fair.io) may grow; FSL text unchanged as far as checked in 2026-11.

- Vendor SDK licence terms (GPU, OCR, payments, Steamworks) — not re-read for this note; check each.
- US enforceability of reverse-engineering bans and warranty disclaimers varies by state.
- Licence-report tool names for .NET are from general knowledge.

- The AI-authorship table (US Copyright Office 2025 report, Thaler v. Perlmutter, UK s9(3) review, EU position) is from general knowledge, not re-fetched on 2026-12-01; check the latest guidance in your country.
- `license-checker` and `pip-licenses` flags in the CI example were not run.

## Real-world references
- [[Reference Repos - Security and Password Apps]] — open-source security apps and their licences (Bitwarden, KeePassXC).
- [[Reference Repos - Windows Desktop Apps]] — how open-source Windows utilities handle licences and notices.
- [[Postmortems - Supply Chain and Update Failures]] — dependency incidents that licence/audit hygiene would have caught.
- [[Dependency and Supply-Chain Hygiene]] — Build Kit: dependency review, including licences.
- [[Standards, RFCs and Specs Every App Developer Meets]] — includes SPDX.
- choosealicense.com — https://choosealicense.com/
- OSI approved licences — https://opensource.org/licenses
- REUSE (FSFE) — https://reuse.software/ (per-file SPDX licensing)

## Sources
- https://choosealicense.com/licenses — licence permissions, conditions, limitations
- https://choosealicense.com/appendix/ — comparison table
- https://www.mozilla.org/en-US/MPL/2.0/FAQ/ — MPL-2.0 file-level copyleft, combining with proprietary code (checked 2026-11)
- https://spdx.org/licenses/MPL-2.0-no-copyleft-exception.html — MPL variant
- https://fossa.com/blog/open-source-software-licenses-101-agpl-license/ — AGPL
- https://producingoss.com/en/license-choosing.html — choosing a licence
- https://spdx.org/licenses/BUSL-1.1.html — BSL text
- https://mariadb.com/bsl11/ — BSL 1.1 and 4-year Change Date
- https://mariadb.com/bsl-faq-mariadb/ — BSL FAQ
- https://fsl.software/ — FSL text
- https://fair.io/licenses/ — Fair Source licences: FSL, FCL, BUSL (checked 2026-11)
- https://spdx.org/licenses/FSL-1.1-ALv2.html — FSL SPDX id (checked 2026-11)
- https://blog.sentry.io/introducing-the-functional-source-license-freedom-without-free-riding — FSL origin
- https://lucumr.pocoo.org/2023/11/19/cathedral-and-bazaaar-licensing/ — reasoning behind FSL
- https://www.legislation.gov.uk/ukpga/1988/48/section/296A — CDPA 1988 s.296A, void terms on decompilation (general knowledge; not re-fetched 2026-11-28)
- https://www.legislation.gov.uk/ukpga/2015/15/part/1/chapter/3 — Consumer Rights Act 2015, digital content (general knowledge; not re-fetched 2026-11-28)

## Related
- [[Working with Collaborators and Freelancers]] — IP assignment for commissioned work
- [[Legal and Ops for Indie Software]]
- [[Licensing and Anti-Piracy]]
- [[Free vs Pro Feature Splits]] — open core
- [[Free Game Assets & Licences]] — asset licences
- [[Documentation for Solo Products]] — LICENSE, SECURITY, CONTRIBUTING files
- [[Product & Process MOC]]

- [[Dependency and Supply-Chain Hygiene]] — licence and supply-chain checks in CI
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] — assets, fonts and sounds

