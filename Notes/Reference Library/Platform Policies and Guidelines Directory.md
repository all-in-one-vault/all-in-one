---
created: 2026-11-28
updated: 2026-11-30
verified: 2026-11-28
tags: [reference-library, policies, app-stores, compliance, uk-law, eu-law, us-law, roblox]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Links to the official policy pages for the main stores and platforms indie developers ship on (Microsoft Store, winget, SmartScreen, Apple, Google Play, Chrome, Firefox, VS Code, Steam, itch.io, Roblox, Discord, Twitch, Anthropic, GitHub) plus UK, EU and US consumer and data-protection rules, each with the rules most likely to get an app rejected, delisted or banned."
use-when: ["preparing a store submission and checking what gets apps rejected", "an AI is designing monetisation, data collection or permissions for an app that will go on a store", "adding loot boxes, eggs or paid random items to a Roblox or PC game", "selling an app direct to consumers in the UK, EU or US and checking consumer-law and data-protection duties", "building a Discord or Twitch bot or a Claude-powered feature and checking the platform terms"]
stack: [microsoft-store, winget, windows, ios, android, chrome-extensions, firefox-addons, vscode, steam, itch, roblox, discord, twitch, claude, github]
level: intermediate
---

# Platform Policies and Guidelines Directory

> [!summary] TL;DR
> - **Microsoft Store Policies are at v7.20 (page dated 2026-09-14).** For a Win32 utility the rules that bite: privacy policy is mandatory for Win32 (10.5.1); the direct-link installer must be signed by a Trusted Root CA, versioned and silent (10.2.9); no remote code that changes behaviour (10.2.2); change Windows settings only by supported methods with consent (10.2.8); non-game PC apps may use their own payment provider (10.8.1).
> - **Code reputation:** SmartScreen warns on files with no reputation. Smart App Control in enforcement mode blocks unknown **unsigned** code but lets code run if it is signed with a Trusted Root CA certificate. Microsoft's "Trusted Signing" docs now redirect to **Artifact Signing**.
> - **Extensions:** Chrome = single purpose, minimum permissions, no remote code, no obfuscation, privacy fields must match behaviour. Firefox = no remote code, source code for minified builds, consent before data transmission; **Mozilla's policies change on 2026-12-01**. VS Code Marketplace = **global Azure DevOps PATs retire 2026-12-01**, so publish with `vsce publish --oidc` (Trusted Publishing) instead.
> - **Games:** Steam = USD 100 fee per app, 21 days between paying and release, 2+ weeks public "coming soon", disclose AI content in the Content Survey, no ad-funded or blockchain/NFT apps. Roblox = disclose odds for any Robux-bought random item before purchase, check `PolicyService:GetPolicyInfoForPlayerAsync()` (`ArePaidRandomItemsRestricted`, `IsPaidItemTradingAllowed`), and age checks are required for chat (global since January 2026) and Team Create.
> - **AI:** Anthropic Usage Policy effective **2026-11-12**: consumer chatbots must disclose that users are talking to AI; high-risk advice (legal, medical, financial, employment) needs human review; no bots pretending to be human.
> - **Consumer and data law depends on where buyers live, not only where you are.** UK: fake/incentivised reviews unlawful under the DMCC Act since April 2025 (fines up to 10% of global turnover), DMCC **subscription regime delayed to spring 2027**, ICO data protection fee unless exempt. EU: GDPR, ePrivacy cookie consent, 14-day withdrawal right for online sales, fake-review ban (Omnibus Directive). US: FTC rule against fake reviews (from October 2024), COPPA for under-13s, state privacy and auto-renewal laws (California first). EU and US rows are from general knowledge; see the EU and US sections.

## Use this note when

- You are about to submit to a store and want the rules that cause most rejections.
- An AI is designing monetisation (loot boxes, subscriptions, external payments), data collection, permissions or AI features for something that ships on one of these platforms.
- You need the official link to quote in a support reply or appeal.

Read something else when:
- You want store fees and alternatives: [[Store Fees and Alternative Distribution 2026]].
- You want the step-by-step submission process: [[Shipping to the App Stores]], [[Publishing Indie Games]], [[Desktop App Release Checklist]].
- You want the underlying technical specs (OAuth, WCAG): [[Standards, RFCs and Specs Every App Developer Meets]].
- You want framework docs: [[Official Documentation Directory]].

**Not legal advice.** These are summaries of official pages as read on 2026-11-28. Policies change often; open the link before relying on a rule.

## How an AI should use this note

- **Open it at two moments:** when designing a feature that touches money, data, permissions or AI (before code), and again in the week before submission.
- **Find the platform in the Quick index, then read its whole section,** not just the TL;DR. Rule numbers (e.g. Microsoft Store 10.2.9, Firefox 6.2) are what reviewers cite, so quote them.
- **Open the live policy link before relying on a rule.** Everything here was read on 2026-11-28; dates flagged in bold (Mozilla 2026-12-01, VS Code PATs 2026-12-01, DMCC subscriptions spring 2027) mean the rule is moving.
- **Treat anything marked unverified as a lead, not a fact.** Say so in the answer and point to the official page.
- **Stack the rules:** a Windows utility sold direct meets SmartScreen + the consumer and data-protection law of each buyer's region (UK CMA/ICO, EU GDPR and consumer directives, US FTC and state laws); on the Store it also meets Store policy. List every platform and region the release touches.
- **Cite like this:** "Platform Policies and Guidelines Directory (read 2026-11-28) → Microsoft Store 10.2.9 → <link>". Never present a summary as legal advice.
- **Hand off to process notes** for the how: [[Shipping to the App Stores]], [[Desktop App Release Checklist]], [[Monetisation Policy, Safety and Age Rules]].

## Quick index

| Platform | Main policy link | Vault deep note |
|---|---|---|
| Microsoft Store | https://learn.microsoft.com/en-us/windows/apps/publish/store-policies | [[Shipping to the App Stores]], [[Packaging and Installers]] |
| winget | https://learn.microsoft.com/en-us/windows/package-manager/package/windows-package-manager-policies | [[Packaging and Installers]] |
| SmartScreen / Smart App Control | https://learn.microsoft.com/en-us/windows/apps/develop/smart-app-control/overview | [[Code Signing and SmartScreen]], [[Antivirus False Positives]] |
| Apple App Store | https://developer.apple.com/app-store/review/guidelines/ | [[Shipping to the App Stores]] |
| Google Play | https://play.google/developer-content-policy/ | [[Shipping to the App Stores]] |
| Chrome Web Store | https://developer.chrome.com/docs/webstore/program-policies/policies | [[Browser Extensions Build Guide]] |
| Firefox Add-ons | https://extensionworkshop.com/documentation/publish/add-on-policies/ | [[Browser Extensions Build Guide]] |
| VS Code Marketplace | https://code.visualstudio.com/api/working-with-extensions/publishing-extension | [[VS Code and Obsidian Plugins Build Guide]] |
| Steam | https://partner.steamgames.com/doc/gettingstarted/onboarding | [[Publishing Indie Games]], [[Steam Tools Build Guide]] |
| itch.io | https://itch.io/docs/creators/quality-guidelines | [[Publishing Indie Games]] |
| Roblox | https://en.help.roblox.com/hc/en-us/articles/203313410-Roblox-Community-Standards | [[Monetisation Policy, Safety and Age Rules]] |
| Discord | https://support-dev.discord.com/hc/en-us/articles/8563934450327-Discord-Developer-Policy | [[Discord Bots Build Guide]] |
| Twitch | https://legal.twitch.com/en/legal/developer-agreement/ | [[Streamer Tools Build Guide - Twitch and YouTube]] |
| Anthropic | https://www.anthropic.com/legal/aup | [[Privacy, Safety and Prompt Injection Defences]] |
| GitHub | https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies | [[Git and GitHub Workflow for a Solo Dev]] |
| UK ICO | https://ico.org.uk/for-organisations/ | [[GDPR and Data Protection for Small Apps]] |
| UK CMA | https://www.gov.uk/government/organisations/competition-and-markets-authority | [[Dark Patterns and the Law - Regulation Tracker]] |
| EU (GDPR, consumer law) | https://commission.europa.eu/law/law-topic/data-protection_en · https://commission.europa.eu/live-work-travel-eu/consumer-rights-and-complaints_en | [[GDPR and Data Protection for Small Apps]], [[Dark Patterns and the Law - Regulation Tracker]] |
| US FTC | https://www.ftc.gov/business-guidance | [[Dark Patterns and the Law - Regulation Tracker]] |

---

## Microsoft and Windows

### Microsoft Store Policies (v7.20)

| Page | Link |
|---|---|
| Store Policies (v7.20, `ms.date` 2026-09-14) | https://learn.microsoft.com/en-us/windows/apps/publish/store-policies |
| Policy change history | https://learn.microsoft.com/en-us/windows/apps/publish/store-policies-change-history |
| Publishing hub | https://learn.microsoft.com/en-us/windows/apps/publish/ |
| MSI/EXE package requirements | https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msi/app-package-requirements |
| MSIX package requirements | https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/app-package-requirements |
| Old desktop app certification requirements (archived) | https://learn.microsoft.com/en-us/previous-versions/windows/win32/win_cert/certification-requirements-for-windows-desktop-apps |

**Top rules for a Win32 / WPF / WinUI utility**

| Rule | What it says | What to do |
|---|---|---|
| 10.5.1 Privacy policy | Win32 and Desktop Bridge products "must always have privacy policies"; URL entered in Partner Center | Publish a privacy policy page before submitting, even if you collect nothing |
| 10.2.9 Direct-link installers | Non-game products may submit an HTTPS download URL. Only `.msi` or `.exe`; the binary **and all PE files** signed with a cert chaining to the Microsoft Trusted Root Program; **versioned URL whose binary never changes**; install must be **silent** (UAC allowed) | Sign every DLL and EXE, not just the installer. New URL per version. Support `/quiet` or `/S` |
| 10.2.2 Dynamic code | Must not change or extend described functionality by downloading and running code | No plugin systems that pull unreviewed scripts to add features; auto-update the whole app instead |
| 10.2.8 Changing Windows settings | Use supported methods and get user consent to change any Windows setting; accessibility APIs or undocumented APIs used in unsupported ways are not allowed | Matters for display, power-plan, startup and other tweak tools: use documented APIs, ask first, and make it reversible |
| 10.8 Financial transactions | Games must use Microsoft Store in-product purchase. **Non-game PC products may use a secure third-party purchase API** (e.g. Paddle, Stripe) or the Store API. Randomised paid items require odds disclosure (10.8.4). Individual accounts cannot require "financial information" for primary functionality, and the policy's list includes "API secret keys" and "private keys" (10.8.3) | Fine to sell a Pro licence via Paddle in a utility. If your app asks for a user's API key as its main function, read 10.8.3 carefully or publish from a company account |

Also often hit: 10.1.1 (title must not contain marketing text or keywords), 10.1.3 (**max 7 search terms**), 10.2.7 (clean uninstall), 10.1.2 (fully functional), 10.8.7 (pricing must not be deceptive; references the US FTC Guides Against Deceptive Pricing).

### winget (Windows Package Manager Community Repository)

| Page | Link |
|---|---|
| Policies | https://learn.microsoft.com/en-us/windows/package-manager/package/windows-package-manager-policies |
| Submit a manifest | https://learn.microsoft.com/en-us/windows/package-manager/package/repository |
| Manifest format | https://learn.microsoft.com/en-us/windows/package-manager/package/manifest |
| Repo + contributing guide | https://github.com/microsoft/winget-pkgs · https://github.com/microsoft/winget-pkgs/blob/master/CONTRIBUTING.md |

| Top rule | Detail |
|---|---|
| Installer must come from the publisher | `InstallerUrl` must be the ISV's own release location. Redirectors and URL shorteners fail (`Validation-Indirect-URL`, `Validation-Domain`) |
| Silent install | Installer must support non-interactive mode or it times out (`Validation-Unattended-Failed`) |
| Clean AV scan | Every submission is scanned by Defender and several other AV engines; flagged PUA cannot be added (`Binary-Validation-Error`). Debugging-style tools can be refused even when legitimate |
| Hash must match | `InstallerSha256` must match; a "latest" vanity URL that changes breaks it (`Validation-Hash-Verification-Failed`). HTTPS only |
| One package version per PR, correct path | `manifests/<letter>/<Publisher>/<App>/<Version>/`; must install and uninstall for admin and non-admin |

### SmartScreen, Smart App Control and signing

| Page | Link |
|---|---|
| Microsoft Defender SmartScreen | https://learn.microsoft.com/en-us/windows/security/operating-system-security/virus-and-threat-protection/microsoft-defender-smartscreen/ |
| Smart App Control (developer guidance) | https://learn.microsoft.com/en-us/windows/apps/develop/smart-app-control/overview |
| Smart App Control FAQ (consumer) | https://support.microsoft.com/en-us/windows/security/threat-malware-protection/smart-app-control-frequently-asked-questions |
| App Control for Business | https://learn.microsoft.com/en-us/windows/security/application-security/application-control/app-control-for-business/appcontrol |
| Artifact Signing (formerly Trusted Signing; old URL redirects) | https://learn.microsoft.com/en-us/azure/artifact-signing/ |
| Submit a false positive to Microsoft | https://www.microsoft.com/en-us/wdsi/filesubmission |

| Top rule | Detail |
|---|---|
| Reputation decides the warning | SmartScreen checks the file and the signing certificate. "If there's no reputation, the item is marked as a higher risk" and the user sees a warning |
| Sign everything | Smart App Control blocks "unknown, unsigned code" in enforcement mode, but allows an app the cloud cannot judge if it is signed by a CA in the Trusted Root Program |
| Evaluation vs enforcement | Smart App Control runs in evaluation mode first; users in enforcement mode are where unsigned indie apps break |
| Keep the same signing identity | Reputation builds on the certificate/publisher; changing identity resets it |
| Report false positives | Use the WDSI submission page; winget also points here |

---

## Apple App Store

| Page | Link |
|---|---|
| App Review Guidelines | https://developer.apple.com/app-store/review/guidelines/ |
| App Review overview | https://developer.apple.com/app-store/review/ |
| Developer news (policy announcements) | https://developer.apple.com/news/ |
| Apple Developer Program License Agreement | https://developer.apple.com/support/terms/apple-developer-program-license-agreement/ |

| Top rule | Detail |
|---|---|
| 2.1 App Completeness | Final build, working backend, **demo account** in review notes if there is a login; IAPs complete and visible to the reviewer |
| 2.3 Accurate Metadata | Screenshots and previews show the real app; describe new features in review notes |
| 3.1.1 In-App Purchase | Unlocking features or content needs IAP; licence keys or QR codes to unlock are not allowed. Loot boxes must disclose odds before purchase |
| 3.1.1(a) / 3.1.3 External links | Outside the **US storefront**, links/buttons to other payment methods need a StoreKit External Purchase Link Entitlement in permitted regions; the guidelines say US storefront apps do not need these entitlements |
| 5.1.1 / 5.1.2 Privacy | Privacy policy link in App Store Connect and in the app; consent for data collection; **in-app account deletion** if you offer account creation; disclose and get explicit permission before sharing personal data with third parties "including with third-party AI" (5.1.2(i)) |

Also: 4.2 Minimum Functionality (a wrapped website or trivial utility is rejected), 4.3 Spam (no near-duplicate apps). The "last updated" date of the guidelines was **not captured**.

---

## Google Play

| Page | Link |
|---|---|
| Developer Program Policy centre | https://play.google/developer-content-policy/ (play.google.com/about/... redirects here) |
| Target API level requirement | https://developer.android.com/google/play/requirements/target-sdk · Help: https://support.google.com/googleplay/android-developer/answer/11926878 |
| Testing requirement for new personal accounts | https://support.google.com/googleplay/android-developer/answer/14151465 |
| User Data policy | https://support.google.com/googleplay/android-developer/answer/10144311 |
| Data safety section | https://support.google.com/googleplay/android-developer/answer/10787469 |
| Payments policy | https://support.google.com/googleplay/android-developer/answer/9858738 |
| Permissions and APIs that access sensitive info | https://support.google.com/googleplay/android-developer/answer/16558241 |

| Top rule | Detail |
|---|---|
| Target API level | From **2026-08-31**, new apps and updates must target **Android 16 (API 36)** (Wear OS / Automotive: API 35; TV / XR: API 34). Existing apps below API 35 stop being offered to new users on newer Android. Extension to 2026-11-01 was available |
| Closed test before production (personal accounts) | Accounts created after 2023-11-13 must run a closed test with **at least 12 testers opted in continuously for 14 days** before applying for production |
| Data safety form | Must match what the app and its SDKs actually collect; mismatches are a common enforcement reason |
| Payments | Digital goods in-app use Google Play Billing unless a regional programme allows otherwise (read the Payments policy for current exceptions) |
| Sensitive permissions | Accessibility, SMS, call log, all-files access, background location need a declared, justified core use |

---

## Browser extensions

### Chrome Web Store

| Page | Link |
|---|---|
| Program policies | https://developer.chrome.com/docs/webstore/program-policies/policies |
| Policies hub | https://developer.chrome.com/docs/webstore/program-policies |
| Limited Use (user data) | https://developer.chrome.com/docs/webstore/program-policies/limited-use |
| Troubleshooting violations | https://developer.chrome.com/docs/webstore/troubleshooting |

| Top rule | Detail |
|---|---|
| Single purpose | One "narrow and easy to understand" purpose; bundles of unrelated features get rejected |
| Minimum permissions | Request only what current features need; no permissions "for later" |
| No remote code (MV3) | Full functionality must be discernible from the submitted code. Remote config is OK only if all logic is in the package. Obfuscation banned; minification allowed |
| User data | Prominent disclosure before install; Limited Use (no selling data, no personalised ads); privacy fields must match the policy and real behaviour |
| Listing quality and spam | No keyword stuffing (more than 5 repeats counts as spam), no duplicate extensions, no blank descriptions or missing icon/screenshots; affiliate links need disclosure and a user action; paid features must be stated in the description |

### Firefox Add-ons (AMO)

| Page | Link |
|---|---|
| Add-on policies | https://extensionworkshop.com/documentation/publish/add-on-policies/ |
| Source code submission | https://extensionworkshop.com/documentation/publish/source-code-submission/ |

| Top rule | Detail |
|---|---|
| Source code for build output (3.1) | Minified/transpiled/bundled code is fine, but upload the original source and exact build steps |
| No remote code (4.2) | Self-contained; no loading remote code for execution; don't weaken page CSP; encrypt data sent remotely |
| Consent for data (6.2) | Users must be able to control data transmission; personal data needs disclosure + opt-in. For Firefox 140+, declare data collection in the manifest for the built-in consent experience (key name **unverified**; reportedly `data_collection_permissions`). **Confirmed 2026-11-28** on Extension Workshop ("Firefox built-in consent for data collection and transmission"): the key is `data_collection_permissions` under `browser_specific_settings.gecko`; supported in Firefox desktop 140+ and Android 142+; required for all **new** extensions from 2025-11-03 |
| Prohibited data practices (6.1) | No intercepting search terms, no ancillary data, browsing activity only as part of the primary function |
| Listing honesty | Disclose when payment is needed; no add-ons whose only job is promoting another site/app |

Mozilla announced a **policy update effective 2026-12-01**, with preview versions linked from the policy page. Re-read before submitting in December 2026.

---

## VS Code Marketplace

| Page | Link |
|---|---|
| Publishing extensions | https://code.visualstudio.com/api/working-with-extensions/publishing-extension |
| Extension manifest reference | https://code.visualstudio.com/api/references/extension-manifest |
| Marketplace Terms of Use (PDF, via `aka.ms/vsmarketplace-ToU`) | https://cdn.vsassets.io/v/M264_20251020.18/_content/Microsoft-Visual-Studio-Marketplace-Terms-of-Use.pdf |
| Marketplace | https://marketplace.visualstudio.com/ |

| Top rule | Detail |
|---|---|
| PAT retirement | **On 2026-12-01 global Azure DevOps Personal Access Tokens are retired.** Use Trusted Publishing with OIDC from GitHub Actions: `npx @vscode/vsce publish --oidc` (or `--azure-credential`) |
| No SVG icon | `icon` in `package.json` may not be SVG; README/CHANGELOG images must be HTTPS and not SVG unless from trusted badge providers |
| Honest manifest | Accurate `displayName`, `description`, `categories`; no impersonating Microsoft or popular extensions |
| Security scanning | The Marketplace scans packages for malware and leaked secrets (**unverified** detail, widely reported in 2025) |
| Terms | No malicious code, no deceptive behaviour, respect user privacy; Microsoft may remove extensions |

---

## Games

### Steam (Steamworks)

| Page | Link |
|---|---|
| Onboarding (fee, timing, content rules) | https://partner.steamgames.com/doc/gettingstarted/onboarding |
| Content Survey (incl. AI disclosure) | https://partner.steamgames.com/doc/gettingstarted/contentsurvey |
| Review process | https://partner.steamgames.com/doc/store/review_process |
| Graphical asset rules | https://partner.steamgames.com/doc/store/assets/rules |
| Steam keys rules | https://partner.steamgames.com/doc/features/keys |
| Pricing | https://partner.steamgames.com/doc/store/pricing |
| App fee | https://partner.steamgames.com/doc/gettingstarted/appfee |
| Uploading builds | https://partner.steamgames.com/doc/sdk/uploading |
| Steam Subscriber Agreement | https://store.steampowered.com/subscriber_agreement/ |

| Top rule | Detail |
|---|---|
| Fee and timing | **USD 100 per product**; **21 days** between paying and releasing; public **"coming soon" page for at least two weeks**; store page and build review take about 1–5 days |
| AI content disclosure | Content Survey asks about **pre-generated** AI content (reviewed like any other content) and **live-generated** AI content (describe your guardrails). Live-generated adult-only sexual AI content is not accepted |
| Banned product types | Apps with **advertising-based business models**; **blockchain apps that issue or exchange crypto or NFTs**; malware or apps that change PCs unexpectedly; apps collecting Steam credentials; content you lack rights to |
| Mature content | Disclose all adult content in the build, even if not reachable |
| Keys | Treat keys like cash; Release State Override (beta) keys generally capped at 2,500 total (e.g. for crowdfunding) |

### itch.io

| Page | Link |
|---|---|
| Quality guidelines | https://itch.io/docs/creators/quality-guidelines |
| Terms | https://itch.io/docs/legal/terms |
| Payments | https://itch.io/docs/creators/payments |
| Creator FAQ | https://itch.io/docs/creators/faq |

| Top rule | Detail |
|---|---|
| AI disclosure | Generative AI must be disclosed in the AI Disclosure section; strictly enforced for assets, soundtracks, comics, books. Mass-produced AI content is treated as spam |
| Honest metadata | Only tick platforms you tested; relevant tags; no other products' assets |
| Real files | Don't offer only Steam keys or external links; upload files to itch.io |
| Genuine sales | No raising price then "discounting" back; no permanent sales |
| Banned | Gambling-style buy-ins with prizes, malware/adware; removing paid content from buyers can get payouts cancelled |

Breaking guidelines first removes a page from browse/search; serious cases lose payments or the account.

### Roblox

| Page | Link |
|---|---|
| Community Standards | https://en.help.roblox.com/hc/en-us/articles/203313410-Roblox-Community-Standards · https://about.roblox.com/community-standards |
| Terms of Use | https://en.help.roblox.com/hc/en-us/articles/115004647846-Roblox-Terms-of-Use |
| Paid random items | https://create.roblox.com/docs/production/monetization/paid-random-items |
| Monetisation docs | https://create.roblox.com/docs/production/monetization |
| Content maturity ratings (creator side) | https://create.roblox.com/docs/production/promotion/content-ratings |
| Content Maturity Ratings (help centre) | https://en.help.roblox.com/hc/en-us/articles/8862768451604-Content-Maturity-Ratings |
| Developer Exchange (DevEx) | https://create.roblox.com/docs/production/monetization/developer-exchange |
| Age checks to chat (January 2026) | https://about.roblox.com/newsroom/2026/01/roblox-age-checks-required-to-chat |

| Top rule | Detail |
|---|---|
| Odds before purchase | Any random item bought directly or indirectly with Robux (eggs, crates, spins, luck boosts, re-roll tokens) must show **all outcomes with numeric odds as percentages totalling 100%** before purchase. Pop-up trigger must be labelled ("Info"/"Details"), not just an (i) icon. Update odds live for one-time outcomes and active luck boosts |
| PolicyService gate | Call `PolicyService:GetPolicyInfoForPlayerAsync()`. If `ArePaidRandomItemsRestricted` is true, offer a free path, fixed order, direct sale at expected value, or hide/block the item. If `IsPaidItemTradingAllowed` is false, block trading of paid items |
| Age checks | Since January 2026 an age check (Facial Age Estimation or ID) is required for chat globally; chat is limited to similar age bands unless Trusted Connections. Age checks are also required for Team Create collaboration, and Roblox said it would bar creators from posting social media links in experiences |
| Maturity questionnaire | Complete the content maturity questionnaire honestly; the label limits who can find and join |
| Community Standards and Terms | No off-platform payment or trading links, no scams, no content unsuitable for the experience's label; violations can remove the experience or the account and affect DevEx |

Deep detail and recipes: [[Monetisation Policy, Safety and Age Rules]], [[Monetisation]], [[Roblox Platform Changes and Roadmap 2025-2027]].

---

## Bots and integrations

### Discord

| Page | Link |
|---|---|
| Developer Policy | https://support-dev.discord.com/hc/en-us/articles/8563934450327-Discord-Developer-Policy (old `discord.com/developers/docs/policies-and-agreements/developer-policy` redirects here) |
| Developer Terms of Service | https://support-dev.discord.com/hc/en-us/articles/8562894815383-Discord-Developer-Terms-of-Service |
| Community Guidelines | https://discord.com/guidelines |
| Developer docs (change log) | https://docs.discord.com/developers/change-log |

The policy page returned 403 to automated fetching on 2026-11-28; these rules come from search snippets of the version effective 2024-07-08 and should be rechecked.

| Top rule | Detail |
|---|---|
| Privacy and data minimisation | Publish a privacy policy; use API data only for your app's stated purpose; don't sell it |
| No fake activity | Don't automate messages to keep a community looking active |
| No off-platform contact without consent | Don't contact users outside Discord without explicit consent |
| Report breaches | Notify Discord and affected users of possible unauthorised access to API data |
| Privileged data needs approval | Message content, member lists and presence data are gated; verified apps need approval and regular reviews to keep access. Discord says it does not let AI companies train on users' messages, so do not use message content for model training (**check the current policy text**) |

### Twitch

| Page | Link |
|---|---|
| Developer Services Agreement | https://legal.twitch.com/en/legal/developer-agreement/ |
| Extensions guidelines and policies | https://dev.twitch.tv/docs/extensions/guidelines-and-policies/ |
| Community Guidelines | https://legal.twitch.com/en/legal/community-guidelines/ |
| API docs + change log | https://dev.twitch.tv/docs/ · https://dev.twitch.tv/docs/change-log/ |

The agreement page did not render its text for automated reading on 2026-11-28. The rules below are the usual ones for this kind of agreement and are **unverified** against the current text.

| Top rule (**unverified**) | Detail |
|---|---|
| Use data only as needed | Store and cache Twitch data only as long as needed for your feature; delete on request |
| Respect rate limits and auth | Don't circumvent limits or share tokens |
| Brand use | Don't imply Twitch endorsement; follow brand guidelines |
| Privacy policy | Required for apps handling user data |
| Extensions | Extensions go through review and must follow the extensions guidelines (monetisation via Bits/subscriptions only as allowed) |

---

## AI and code hosting

### Anthropic (Claude) Usage Policy

| Page | Link |
|---|---|
| Usage Policy (effective 2026-11-12) | https://www.anthropic.com/legal/aup |
| Commercial Terms (API) | https://www.anthropic.com/legal/commercial-terms |
| Consumer Terms | https://www.anthropic.com/legal/consumer-terms |
| Serving minors guidance | https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors |
| Safeguards, warnings and appeals | https://support.claude.com/en/articles/8241253-safeguards-warnings-and-appeals |

| Top rule | Detail |
|---|---|
| Disclose AI | Consumer-facing chatbots/agents must tell users they are talking to AI, "at a minimum at the beginning of each chat session or in the product interface". You don't need to name Claude |
| No impersonation | No bots claiming to be human; no fake personas that mislead; clearly labelled fiction/parody is fine |
| High-risk recommendations | Legal, medical/mental health, personalised investment, credit, insurance, housing, employment, education: a qualified human must meaningfully review before it reaches the user, and users must be told AI was involved |
| Minors | Minor = under 18 everywhere; products serving minors must follow the extra guidance article |
| Platform abuse | No reselling/proxying Claude access without authorisation; no training other models on outputs without authorisation; no unauthorised jailbreaking or prompt injection; you are responsible for what your agents do through tools |

### GitHub

| Page | Link |
|---|---|
| Acceptable Use Policies | https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies |
| Active malware or exploits | https://docs.github.com/en/site-policy/acceptable-use-policies/github-active-malware-or-exploits |
| Terms of Service | https://docs.github.com/en/site-policy/github-terms/github-terms-of-service |
| Marketplace Developer Agreement | https://docs.github.com/en/site-policy/github-terms/github-marketplace-developer-agreement |

| Top rule | Detail |
|---|---|
| No active malware | Don't host or distribute malware or use GitHub as malware delivery or C2. Dual-use security research is allowed within the policy's limits |
| No spam or inauthentic activity | No fake stars, mass-created accounts or bulk automated activity |
| Actions are for the project | Actions minutes are for building/testing/deploying your repo, not crypto mining or unrelated compute (detail **unverified**; see ToS) |
| Privacy of others | Don't post others' personal data or secrets |
| Marketplace | Apps/Actions sold on Marketplace must follow the developer agreement |

---

## UK regulators and law

### ICO (data protection)

| Page | Link |
|---|---|
| ICO for organisations | https://ico.org.uk/for-organisations/ |
| Advice for small organisations | https://ico.org.uk/for-organisations/advice-for-small-organisations/ |
| UK GDPR guidance hub | https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/ |
| Data protection principles | https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/ |
| Data protection fee | https://ico.org.uk/for-organisations/data-protection-fee/ |
| Children's code (Age Appropriate Design Code) | https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/ |
| Cookies and similar technologies (PECR) | https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/cookies-and-similar-technologies/ |

| Top rule | Detail |
|---|---|
| Pay the fee | Most businesses processing personal data must pay the annual data protection fee unless exempt; use the ICO self-assessment |
| Lawful basis + privacy notice | Know your lawful basis for each use and explain it in a clear privacy notice |
| Cookie consent | Non-essential cookies and similar tech (analytics, ads, fingerprinting) need consent under PECR; the Data (Use and Access) Act 2025 added some exemptions, so check the current ICO page |
| Children | If children are likely to use the service (gaming tools, Roblox companions), the Children's code applies: high-privacy defaults, no nudge techniques, minimal data |
| Security and breaches | Appropriate security; report notifiable breaches to the ICO within 72 hours |

### CMA and consumer law

| Page | Link |
|---|---|
| CMA home | https://www.gov.uk/government/organisations/competition-and-markets-authority |
| Unfair commercial practices guidance (CMA207) | https://www.gov.uk/government/publications/unfair-commercial-practices-cma207 |
| Online choice architecture paper | https://www.gov.uk/government/publications/online-choice-architecture-how-digital-design-can-harm-competition-and-consumers |
| Digital Markets, Competition and Consumers Act 2024 | https://www.legislation.gov.uk/ukpga/2024/13/contents |
| Consumer Rights Act 2015 | https://www.legislation.gov.uk/ukpga/2015/15/contents |
| Consumer Contracts Regulations 2013 | https://www.legislation.gov.uk/uksi/2013/3134/contents |
| Online Safety Act 2023 | https://www.legislation.gov.uk/ukpga/2023/50/contents · Ofcom: https://www.ofcom.org.uk/online-safety |
| ASA / CAP non-broadcast code (ads, influencer posts) | https://www.asa.org.uk/codes-and-rulings/advertising-codes/non-broadcast-code.html |

| Top rule | Detail |
|---|---|
| No fake or incentivised reviews | Since April 2025 fake reviews, undisclosed incentivised reviews and hiding negative reviews are automatically unfair under the DMCC Act; the CMA can fine up to 10% of global turnover |
| No dark patterns | False urgency, fake countdowns, hidden costs, confirm-shaming and pre-ticked upsells are unfair practices under CMA207 / DMCC. Show mandatory fees in the headline price |
| Digital content rights | Under the Consumer Rights Act 2015, digital content must be of satisfactory quality, fit for purpose and as described; buyers get repair/replacement or a price reduction/refund |
| 14-day cancellation | Under the 2013 Regulations, buyers of digital content online can cancel within 14 days **unless** they gave express consent to immediate supply and acknowledged losing the right. Put this checkbox in checkout (Paddle as merchant of record handles much of it) |
| Subscriptions | The DMCC **subscription contracts regime** (reminders, easy cancellation, cooling-off) was pushed back; the government's April 2026 response targets **spring 2027**. Build easy cancel and renewal reminders now |

If you add user-to-user features (chat, sharing, public profiles), the Online Safety Act duties enforced by Ofcom may apply. Check before launching social features.

---

## EU regulators and law

From general knowledge, not re-checked on 2026-11-30. Open each link before relying on it.

| Page | Link |
|---|---|
| GDPR (Regulation (EU) 2016/679) | https://eur-lex.europa.eu/eli/reg/2016/679/oj |
| ePrivacy Directive (cookies) | https://eur-lex.europa.eu/eli/dir/2002/58/oj |
| Consumer Rights Directive 2011/83/EU | https://eur-lex.europa.eu/eli/dir/2011/83/oj |
| Unfair Commercial Practices Directive (as amended by the Omnibus Directive 2019/2161) | https://eur-lex.europa.eu/eli/dir/2005/29/oj |
| Digital Services Act | https://eur-lex.europa.eu/eli/reg/2022/2065/oj |

| Top rule | Detail |
|---|---|
| Lawful basis + privacy notice | Same shape as UK GDPR; if you have no EU establishment but target EU users, check whether you need an EU representative (Article 27) |
| Cookie consent | Non-essential cookies need prior consent under ePrivacy, implemented per member state |
| 14-day withdrawal | Online buyers can withdraw within 14 days; for instant digital delivery get express consent and an acknowledgement that the right is lost |
| Reviews and pricing | Fake reviews presented as genuine are banned; announced price reductions must reference the prior lowest price |
| User-generated content | The Digital Services Act adds notice-and-action duties for hosting and platform features |

## US regulators and law

From general knowledge, not re-checked on 2026-11-30. Open each link before relying on it.

| Page | Link |
|---|---|
| FTC business guidance | https://www.ftc.gov/business-guidance |
| FTC rules library (includes the consumer reviews and testimonials rule, 16 CFR Part 465) | https://www.ftc.gov/legal-library/browse/rules |
| COPPA (children under 13) | https://www.ftc.gov/business-guidance/privacy-security/childrens-privacy |
| California Privacy Protection Agency (CCPA/CPRA) | https://cppa.ca.gov/ |

| Top rule | Detail |
|---|---|
| No fake or bought reviews | The FTC reviews rule (in force since October 2024) allows civil penalties for fake reviews and undisclosed incentivised reviews |
| Honest subscriptions | The FTC's federal click-to-cancel rule was vacated by a court in 2025 (verify current status), but state auto-renewal laws (California and others) still require clear terms, consent and easy online cancellation |
| Children | If under-13s may use the app (Roblox companions, kids' games), COPPA needs verifiable parental consent before collecting personal data |
| State privacy laws | California and a growing list of states give users access, deletion and opt-out rights above size or revenue thresholds |

---

## Decision guide

| If you are… | Check first |
|---|---|
| Shipping a Win32 utility on the Microsoft Store | 10.5.1 privacy policy, 10.2.9 signed silent versioned installer, 10.2.8 settings changes |
| Distributing outside the Store | SmartScreen + Smart App Control + Artifact Signing; then winget policies |
| Adding paid randomness to any game | Roblox paid random items page / Microsoft 10.8.4 / Apple 3.1.1 odds rules; also consumer dark-pattern guidance (UK CMA, EU consumer authorities, US FTC) |
| Building a Chrome or Firefox extension | Single purpose, minimum permissions, no remote code, data disclosure |
| Publishing a VS Code extension after 2026-12-01 | OIDC Trusted Publishing, not a PAT |
| Launching on Steam | Content Survey AI section, 21-day wait, 2-week coming-soon page, no ad-funded model |
| Adding a Claude chat feature | Anthropic AUP AI disclosure, high-risk rule, minors guidance; Apple 5.1.2(i) if on iOS |
| Making a Discord or Twitch bot | Developer policy: privacy policy, data minimisation, privileged intents |
| Selling direct to UK buyers | ICO fee, privacy notice, PECR cookies, Consumer Contracts 14-day rule, DMCC reviews and pricing rules |
| Selling direct to EU buyers | GDPR privacy notice and lawful basis, ePrivacy cookie consent, 14-day withdrawal waiver for instant digital delivery, EU VAT (a merchant of record handles it) |
| Selling direct to US buyers | FTC reviews rule, clear auto-renewal terms (state laws), COPPA if under-13s may use it, state privacy laws such as California's |

## Worked example

**Task:** ship version 1.0 of a paid focus-timer tray app (signed Win32 installer) both direct from the developer's own site, to buyers in the UK, EU and US, and on the Microsoft Store and winget.

1. **List the platforms and regions touched:** Microsoft Store, winget, SmartScreen / Smart App Control, plus consumer and data-protection law for each buyer region (UK CMA/DMCC and ICO, EU GDPR and consumer directives, US FTC and state laws). Nothing else applies unless a browser extension or a Discord bot is added later.
2. **Microsoft Store pass (section "Microsoft Store Policies (v7.20)"):** publish a privacy policy URL (10.5.1, mandatory for Win32); make the direct-link installer signed by a Trusted Root CA, versioned and silent (10.2.9); keep features in the shipped binary, with no remote code that changes behaviour (10.2.2); turn on Windows "Do not disturb" during a focus session only through supported APIs and with the user's consent (10.2.8). As a non-game PC app it may keep its own payment provider (10.8.1).
3. **winget pass:** the manifest must point at a stable, versioned, silent-installable URL. That is the same installer, so one fix serves both stores.
4. **SmartScreen pass:** sign every release; expect warnings until reputation builds. See [[Code Signing and SmartScreen]] and [[Antivirus False Positives]].
5. **Consumer-law pass:** no incentivised reviews (UK DMCC since April 2025, US FTC rule since October 2024, EU Omnibus Directive). Show a clear total price and refund terms on the checkout page, with the 14-day withdrawal waiver checkbox for UK and EU buyers. Check data-protection duties per region (UK ICO fee unless exempt, EU GDPR, US state laws). If a subscription is added later, follow the UK DMCC regime (spring 2027) and US state auto-renewal laws.
6. **Write it down:** add each rule number and link to the release checklist ([[Desktop App Release Checklist]]) so the next release reuses it.

Result: one checklist with about 10 cited rules, made before submission rather than after a rejection.

## Pitfalls

| Mistake | Fix |
|---|---|
| Signing only the installer for a Store direct-link submission | 10.2.9 needs **all PE files** signed |
| Replacing the binary behind the same download URL | Store (10.2.9) and winget both need a versioned URL with a fixed hash |
| Hosting the installer behind a redirect or CDN alias for winget | Use the direct publisher URL |
| Using an (i) icon for Roblox odds | Use a labelled "Info"/"Details" button and show odds before purchase |
| Forgetting indirect purchases (keys, tickets, luck boosts) bought with Robux currency | They count as paid random items too |
| Not calling `PolicyService` | Restricted users must get an alternative or a block |
| Chrome extension asks for `<all_urls>` "just in case" | Request per-site or optional permissions |
| Remote-loaded JS in an extension or Store app | Banned on Chrome, Firefox and Microsoft Store (10.2.2) |
| Publishing VS Code extensions with a PAT in December 2026 | Switch to `vsce publish --oidc` before 2026-12-01 |
| Not declaring AI-generated art on Steam or itch.io | Disclose in the Content Survey / AI Disclosure section |
| Claude chatbot with no "you're chatting with AI" note | Required by the Usage Policy |
| Asking friends for 5-star reviews in exchange for a free key without disclosure | Unlawful in the UK (DMCC Act) and the US (FTC reviews rule), and banned in the EU (Omnibus Directive); also breaks store rules |
| Pre-ticked "add Pro for $2" in checkout | Dark pattern; remove |

## Checklist

- [ ] Privacy policy published and linked in every store listing and in the app
- [ ] All binaries signed; installer silent; versioned download URLs
- [ ] Odds shown before any paid random item; `PolicyService` checked on Roblox
- [ ] Permissions minimal; no remote code
- [ ] AI disclosure in any chatbot; high-risk uses avoided or human-reviewed
- [ ] AI-generated content disclosed on Steam/itch.io
- [ ] VS Code publishing moved to OIDC
- [ ] Data-protection duties checked for each buyer region (UK ICO fee, EU GDPR, US state laws); cookie consent for non-essential cookies
- [ ] Checkout has 14-day-waiver consent for instant digital delivery; no pre-ticked upsells
- [ ] Review solicitation is honest and disclosed

## FAQ

**Is this legal advice?**
No. It summarises official pages read on 2026-11-28. For anything with real money or legal risk at stake, read the live page and, if needed, ask a professional.

**Can a Windows utility on the Microsoft Store take payments through Stripe or Paddle?**
Store policy 10.8.1 lets non-game PC apps use their own payment provider. Check the live policy before launch, because the in-app purchase rules are revised often.

**Do I need a privacy policy if I collect nothing?**
For a Win32 app on the Microsoft Store, yes: 10.5.1 makes it mandatory. A short, honest "we collect nothing" page is fine.

**Will signing my installer stop the SmartScreen warning?**
Not straight away. Signing with a Trusted Root CA certificate gets code past Smart App Control. SmartScreen reputation still builds up over downloads and time.

**My Roblox game sells random items for Robux. What must it do?**
Show the odds before purchase, and check `PolicyService:GetPolicyInfoForPlayerAsync()` for `ArePaidRandomItemsRestricted` and `IsPaidItemTradingAllowed` per player. Details are in the Roblox section and [[Monetisation Policy, Safety and Age Rules]].

**What is the Firefox data-consent key?**
`data_collection_permissions` under `browser_specific_settings.gecko` in `manifest.json`, confirmed on Extension Workshop on 2026-11-28. It is required for new extensions from 2025-11-03.

**I publish a VS Code extension with a PAT. What changes?**
Global Azure DevOps PATs retire on 2026-12-01. Move to `vsce publish --oidc` (Trusted Publishing) from CI.

**My AI chatbot feature talks to users. What does Anthropic's policy require?**
Under the policy effective 2026-11-12, consumer chatbots must tell users they are talking to AI. High-risk advice needs human review.

## Unverified / changes fast

- **Apple** guidelines "last updated" date not captured. US storefront external-link rules have changed several times since 2025.
- **Google Play** target API dates roll forward every August.
- **Mozilla** add-on policies change on **2026-12-01**; the Firefox data-consent manifest key name is **unverified**. (Update 2026-11-28: key name confirmed as `browser_specific_settings.gecko.data_collection_permissions` on Extension Workshop; the 2026-12-01 policy text itself still needs a recheck after that date.)
- **Discord** Developer Policy: current text not read (403). Rules are from the 2024-07-08 version via search snippets.
- **Twitch** Developer Services Agreement: text not readable by automated fetch; all Twitch rules above are **unverified**.
- **VS Code Marketplace** malware/secret scanning detail is **unverified**.
- **GitHub** Actions-for-mining rule is **unverified** against the current ToS text.
- **Microsoft Store** 10.8.3's mention of "API secret keys" is quoted, but how reviewers apply it to bring-your-own-key AI apps is **unverified**.
- **Roblox** said it would bar social media links in experiences; check the current Community Standards / experience guidelines for the exact rule and date.
- **UK DMCC subscription regime** date: government said spring 2027 (April 2026 response); some law firms reported January 2027. Check gov.uk before building for it.
- **Data (Use and Access) Act 2025** cookie exemptions: commencement of each part is staged; check the ICO page.
- **EU and US sections** were added on 2026-11-30 from general knowledge and not re-checked against the live pages: in particular the status of the FTC click-to-cancel rule, the EU price-reduction rule details, and which US states have privacy and auto-renewal laws. Open each link before relying on it.

## Sources

| Source | What it confirmed | Checked |
|---|---|---|
| https://learn.microsoft.com/en-us/windows/apps/publish/store-policies | v7.20, `ms.date` 2026-09-14; text of 10.1–10.8 | 2026-11-28 |
| https://learn.microsoft.com/en-us/windows/package-manager/package/repository | winget submission expectations and error labels | 2026-11-28 |
| https://learn.microsoft.com/en-us/windows/apps/develop/smart-app-control/overview | Unsigned unknown code blocked; Trusted Root signed allowed | 2026-11-28 |
| https://learn.microsoft.com/en-us/azure/trusted-signing/ | Redirects to `/azure/artifact-signing/` | 2026-11-28 |
| https://developer.apple.com/app-store/review/guidelines/ | 2.1, 2.3, 3.1.1, 3.1.1(a), 3.1.3, 4.2, 4.3, 5.1.1, 5.1.2(i) text | 2026-11-28 |
| https://developer.android.com/google/play/requirements/target-sdk | API 36 from 2026-08-31, extension to 2026-11-01 | 2026-11-28 |
| https://support.google.com/googleplay/android-developer/answer/14151465 | 12 testers, 14 days, accounts after 2023-11-13 | 2026-11-28 |
| https://developer.chrome.com/docs/webstore/program-policies/policies | Single purpose, permissions, MV3 remote code, data, spam | 2026-11-28 |
| https://extensionworkshop.com/documentation/publish/add-on-policies/ | 3.1, 4.2, 6.1, 6.2; update on 2026-12-01 | 2026-11-28 |
| https://code.visualstudio.com/api/working-with-extensions/publishing-extension | PAT retirement 2026-12-01, `--oidc`, SVG rules | 2026-11-28 |
| https://partner.steamgames.com/doc/gettingstarted/onboarding · /contentsurvey · /features/keys | Fee, 21 days, coming soon 2 weeks, banned types, AI disclosure, key limits | 2026-11-28 |
| https://itch.io/docs/creators/quality-guidelines | AI disclosure, metadata, sales, payments rules | 2026-11-28 |
| https://create.roblox.com/docs/production/monetization/paid-random-items | Odds format, PolicyService fields, alternatives | 2026-11-28 |
| Web search: Roblox newsroom and DevForum (age checks) | Global age check for chat (January 2026), Team Create age checks | 2026-11-28 |
| https://www.anthropic.com/legal/aup | Effective 2026-11-12; AI disclosure, high-risk, minors, platform abuse | 2026-11-28 |
| Web search: Discord developer policy snippets | 2024-07-08 version rules | 2026-11-28 |
| Web search: UK subscription regime (law-firm updates, gov response 2026-04-02) | Spring 2027 target; fake reviews unlawful since April 2025 | 2026-11-28 |
| HTTP status check of every other link | Live (200) or redirect target | 2026-11-28 |

## Related

- [[Official Documentation Directory]]
- [[Standards, RFCs and Specs Every App Developer Meets]]
- [[Store Fees and Alternative Distribution 2026]]
- [[Shipping to the App Stores]]
- [[Code Signing and SmartScreen]]
- [[Antivirus False Positives]]
- [[Monetisation Policy, Safety and Age Rules]]
- [[Dark Patterns and the Law - Regulation Tracker]]
- [[Dark Patterns and Ethical Monetization]]
- [[Legal and Ops for Indie Software]]
- [[GDPR and Data Protection for Small Apps]]
- [[In-app Purchases and Subscriptions]]
- [[Overlays, FPS Counters and Anti-Cheat Safety]]
