---
created: 2026-11-28
updated: 2026-11-30
verified: 2026-11-28
tags: [reference-library, postmortems, supply-chain, auto-update, security, npm, github-actions]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Real supply-chain and update incidents from CCleaner 2017 to the npm worms of 2025-2026 (CrowdStrike Channel File 291, SolarWinds, xz-utils, 3CX, ASUS ShadowHammer, Notepad++ updater hijack, left-pad, event-stream, ua-parser-js, polyfill.io, tj-actions, Shai-Hulud, axios, TanStack, Bitwarden CLI, MOVEit), each with date, root cause, impact, fix, the lessons for a solo dev's Windows apps and websites, and links to the official postmortems."
use-when: ["designing or reviewing an auto-updater for a Windows app", "hardening a GitHub Actions release pipeline", "deciding how to pin, audit and update npm or NuGet packages", "explaining to an AI assistant why a supply-chain rule exists", "writing a threat model for a desktop app that auto-updates or stores user secrets", "planning staged rollouts and kill switches for updates or remote config"]
stack: [windows, dotnet, csharp, npm, nodejs, github-actions, velopack, web]
level: intermediate
---

# Postmortems - Supply Chain and Update Failures

The incidents below are the reason the vault's update and dependency rules exist. Each one has the date, what happened, the root cause, the impact, how it was found and fixed, and the lessons for **your** apps: Windows desktop apps with auto-update (tray tools, CLI tools, security utilities), websites, and Roblox games. Every lesson links to the vault note that shows how to build it.

Facts come from the official postmortem or advisory where one exists, then from reputable reporting. Numbers are given only when a source states them. Anything unconfirmed is marked **unverified**.

> [!summary] TL;DR
> - **Your update channel is the most valuable thing you own.** CCleaner, ASUS ShadowHammer, SolarWinds, 3CX and Notepad++ all shipped malware through a trusted, often correctly signed, update path. Sign a manifest with an **offline key** and have the client check it, on top of Authenticode. See [[Secure Auto-Update and Supply-Chain Safety]].
> - **Bad updates hurt as much as malicious ones.** CrowdStrike's 2024-07-19 content file crashed about 8.5 million Windows machines because it went to everyone at once. Every update (binaries, config, rules, feature files) needs a **staged rollout, a health check and a kill switch**. See [[Auto-Update Options]] and [[Configuration and Feature Flags]].
> - **Packages are other people's code running with your keys.** From left-pad (2016) to Shai-Hulud (2025) and the 2026 axios, TanStack and Bitwarden CLI compromises, the attack is almost always a stolen maintainer credential or a weak CI workflow. Use lockfiles, a release-age cooldown, `ignore-scripts`, and audits. See [[Dependency and Supply-Chain Hygiene]].
> - **CI is part of the product.** tj-actions (2025) and TanStack (2026) show that mutable tags, `pull_request_target`, shared caches and broad OIDC trust leak publishing rights. Pin actions by full commit SHA, scope tokens to one job, and bind trusted publishing to one workflow on a protected branch. See [[Template - GitHub Actions Release Pipeline for a Windows App]].
> - **Never load scripts from a domain you don't control** (polyfill.io, 2024). Self-host or use Subresource Integrity.
> - **Provenance is not innocence.** The June 2026 Red Hat npm packages carried valid SLSA provenance and were still malicious. Provenance tells you where something was built, not that the build was honest.

## Use this note when

- You are building or changing the updater for a Windows app (Velopack, MSIX, a custom one) and want to know which attacks it must survive.
- You are setting up or reviewing a GitHub Actions workflow that builds, signs or publishes anything.
- You are adding an npm, NuGet or Cargo dependency, or deciding how quickly to take new versions.
- You need real examples to justify a rule to an AI coding assistant ("why must actions be pinned by SHA?").

Read instead:
- For the *how-to* of signing and verifying updates, read [[Secure Auto-Update and Supply-Chain Safety]] and [[Code Signing and SmartScreen]].
- For lockfiles, audit commands and Dependabot/Renovate config, read [[Dependency and Supply-Chain Hygiene]].
- For password-manager and login breaches, read [[Postmortems - Security Breaches in Password Managers and Auth]].
- For outages, data loss and bad deploys, read [[Postmortems - Outages, Data Loss and Bad Deploys]].

## How an AI should use this note

- **Open it when touching the updater, the release pipeline, a dependency, or a third-party script,** and before telling the user a release process is "safe".
- **Match the change to a Part:** updater work → Part A and B; adding or upgrading packages → Part C; workflow YAML or secrets → Part D; self-hosted server software → Part E. Read every entry in that Part, then the checklist.
- **Use the "Lessons for your apps" bullets as acceptance criteria,** not background reading. Each links the vault note with the how-to.
- **Check the date and the source line.** Entries say which sources were fetched on 2026-11-28 and which were not re-fetched; newer incidents (2026 npm waves) may have later updates. Facts marked **unverified** must be presented as such.
- **Quote numbers only as the source states them** (e.g. "about 8.5 million machines" for CrowdStrike), with the source name.
- **Cite like this:** "Postmortems - Supply Chain, D1 tj-actions (GHSA-mrrh-fwg8-r2c3)". In a PR, link the primary source, not this note alone.

## How to read each entry

Each incident uses the same layout: **Date**, **What happened**, **Root cause**, **Impact**, **Detected and fixed**, **Lessons for your apps**, **Sources**. The lessons are written as engineering practices, not slogans. If a lesson has no vault link, the practice is described in full in the entry.

---

## Part A - Trusted update channels that shipped malware

### A1. CCleaner 5.33 backdoor (2017)

- **Date:** malicious build released 2017-08-15; disclosed 2017-09-18 by Cisco Talos and Avast.
- **What happened:** The 32-bit CCleaner 5.33.6162 and CCleaner Cloud 1.07.3191 installers on the official download servers contained a backdoor. The installers were signed with Piriform's valid certificate.
- **Root cause:** Attackers got into Piriform's build environment, before and during Avast's purchase of Piriform (July 2017), and changed the compiled binary. Avast later said the first entry point was a remote-access tool (TeamViewer) on a developer workstation.
- **Impact:** Avast said about 2.27 million users installed the bad version. A second-stage payload was sent to a small number of machines (about 40, per Avast) at large tech and telecoms companies, so the real target was those firms.
- **Detected and fixed:** Talos found it when their own detection flagged the signed installer's outbound traffic. Piriform released 5.34, pushed an automatic update to free users, and took down the command server with law enforcement.
- **Lessons for your apps:**
  - **Authenticode proves who signed, not what was signed.** If the build machine is owned, the attacker's code gets your signature. Build and sign in a clean, short-lived CI runner, not on your everyday PC, and keep the signing key in a cloud HSM (Azure Artifact Signing) that only the release job can reach. See [[Secure Auto-Update and Supply-Chain Safety]] and [[Code Signing and SmartScreen]].
  - **Remote-access tools on a dev machine are part of your attack surface.** No TeamViewer/AnyDesk left running on the machine that holds release credentials.
  - **Have a way to push a fix fast.** Piriform could auto-update free users out of the bad version. Your updater must keep working even if the current version is the bad one. See [[Auto-Update Options]].
  - **Watch your own outbound traffic.** Talos spotted unexpected network calls. Write down every host your app talks to and check a release build against that list. See [[Observability Design for Desktop Apps]].
- **Sources:** Talos, "CCleanup: A Vast Number of Machines at Risk" (2017-09-18) https://blog.talosintelligence.com/avast-distributes-malware/ ; Avast, "Update to the CCleaner 5.33.6162 Security Incident" https://blog.avast.com/update-to-the-ccleaner-5.33.6162-security-incident (both from general knowledge; not re-fetched 2026-11).

### A2. ASUS Live Update - "ShadowHammer" (2018, disclosed 2019)

- **Date:** malicious updates ran from about June to November 2018; Kaspersky disclosed on 2019-03-25.
- **What happened:** ASUS Live Update, the tool preinstalled on ASUS laptops, received trojanised updates from ASUS's own servers, signed with real ASUS certificates.
- **Root cause:** Attackers got into ASUS's update infrastructure and signing process. The backdoor checked the PC's network MAC addresses against a hard-coded list of about 600 targets and only did more for those.
- **Impact:** Kaspersky found the backdoored utility on more than 57,000 of its own users' machines and estimated the real reach was much larger. Only the listed targets got the next stage.
- **Detected and fixed:** Kaspersky's supply-chain detection flagged signed ASUS binaries behaving oddly. ASUS released Live Update 3.6.8 with "multiple security verification mechanisms" and a checking tool.
- **Lessons for your apps:**
  - **Targeted malware is hard to see from the outside.** Most users got a normal-looking update. Logs and telemetry from a few users won't show it. The only real defence is that the client refuses anything not signed by a key the attacker can't reach. See the offline-key manifest in [[Secure Auto-Update and Supply-Chain Safety]].
  - **Preinstalled updaters with SYSTEM rights are a huge prize.** If your app runs an elevated update service, keep it tiny, verify everything in it, and prefer per-user installs that don't need admin. See [[Packaging and Installers]].
- **Sources:** Kaspersky SecureList, "Operation ShadowHammer" https://securelist.com/operation-shadowhammer/89992/ ; ASUS statement 2019-03-26 (from general knowledge; not re-fetched).

### A3. SolarWinds Orion - SUNBURST (2020)

- **Date:** malicious builds shipped from about March 2020; disclosed 2020-12-13 by FireEye; CISA Emergency Directive 21-01 the same day.
- **What happened:** Orion versions 2019.4 HF5 through 2020.2.1 HF1 contained a backdoor inside a correctly signed DLL (`SolarWinds.Orion.Core.BusinessLayer.dll`). It waited up to about two weeks, then called home over traffic designed to look like Orion's own.
- **Root cause:** A build-time implant (CrowdStrike named it SUNSPOT) on SolarWinds' build server watched for Orion builds and swapped a source file just before compile, then put the original back. The git repo stayed clean.
- **Impact:** SolarWinds told the SEC that fewer than 18,000 customers installed affected versions. A much smaller set, including US government agencies and FireEye, got hands-on follow-up. The US government attributed it to Russia's SVR in April 2021.
- **Detected and fixed:** FireEye investigated a breach of its own red-team tools and traced it to Orion. Fixes were hotfixes plus, for many victims, rebuilding networks.
- **Lessons for your apps:**
  - **The source repo being clean proves nothing about the binary.** Make builds reproducible where you can, record what went in (SBOM and build attestation), and compare hashes from two independent builds for major releases. See [[Dependency and Supply-Chain Hygiene]] (SBOMs, attestations).
  - **Ephemeral build machines.** A build server that lives for years can be implanted. GitHub-hosted runners are destroyed after every job; self-hosted runners must be too.
  - **Dormancy beats sandboxes.** Malware that waits two weeks passes quick testing. Your defence is at publishing time, not in QA.
- **Sources:** CISA ED 21-01 https://www.cisa.gov/news-events/directives/ed-21-01-mitigate-solarwinds-orion-code-compromise ; CrowdStrike, "SUNSPOT: An Implant in the Build Process" (2021-01-11) https://www.crowdstrike.com/blog/sunspot-malware-technical-analysis/ ; Mandiant/FireEye original analysis (2020-12-13). Not re-fetched 2026-11.

### A4. 3CX desktop app - the first "double" supply-chain attack (2023)

- **Date:** detected 2023-03-29; Mandiant's root-cause report 2023-04-20.
- **What happened:** The signed 3CX Desktop App (an Electron softphone) for Windows and macOS shipped with trojanised libraries (`ffmpeg.dll` and `d3dcompiler_47.dll` on Windows) that loaded an encrypted payload and downloaded an infostealer.
- **Root cause:** A 3CX employee had installed a trojanised copy of **X_TRADER**, trading software from a different company (Trading Technologies) that had itself been compromised. That gave the attackers the employee's machine, then 3CX's build environment. Mandiant called it the first software supply-chain attack it had seen that led to another. Attributed to a North Korea-nexus group (UNC4736).
- **Impact:** 3CX said its product was used by hundreds of thousands of businesses; the exact number of infected installs was not published (**unverified**).
- **Detected and fixed:** EDR vendors (CrowdStrike, SentinelOne) flagged the signed app. 3CX told customers to uninstall and use the web client while it rebuilt.
- **Lessons for your apps:**
  - **Your release machine's other software is in your supply chain.** Don't install random tools, games or cracked software on the machine (or account) that can publish releases. A dedicated user profile or VM for releases is cheap.
  - **Vendored native DLLs need a hash check.** If your app ships third-party DLLs (FFmpeg, codecs, GPU SDKs), record their hashes in the repo and verify them in CI before signing.
  - **An EDR flag on your app is a signal, not noise.** Have a page in your incident plan for "antivirus says my signed build is malicious" and investigate before assuming a false positive. See [[Antivirus False Positives]] and [[Security Mistakes, Incidents and Threat Model]].
- **Sources:** Mandiant, "3CX Software Supply Chain Compromise Initiated by a Prior Software Supply Chain Compromise" https://cloud.google.com/blog/topics/threat-intelligence/3cx-software-supply-chain-compromise ; CISA alert 2023-03-30. Not re-fetched 2026-11.

### A5. Notepad++ updater hijack (2025, disclosed 2026)

- **Date:** June 2025 to 2025-12-02; publicly disclosed 2026-02-02.
- **What happened:** Some Notepad++ users who asked the built-in updater (WinGUp) for updates were served a malicious update manifest pointing at attacker-controlled installers. Only selected targets were redirected.
- **Root cause:** The compromise was at the **hosting provider**, not in Notepad++'s code. The attackers had the shared server until 2025-09-02 (when the host patched its kernel and firmware) and kept credentials to the host's internal services until 2025-12-02. They could intercept traffic to the update endpoint. The host believed the attackers picked the site because older Notepad++ versions did not verify updates strongly enough: WinGUp fetched an XML file listing download URLs and then ran what it downloaded. Attribution in reporting is a suspected Chinese state-linked group, **unconfirmed**.
- **Impact:** Targeted. No public count of affected users.
- **Detected and fixed:** v8.8.9 made WinGUp verify both the certificate and the signature of the downloaded installer, and the update XML is now signed with XMLDSig. The site moved to a new host. The maintainer said enforcement of certificate and signature checks would follow in v8.9.2, and told users to install the latest version by hand so the updater itself is replaced.
- **Lessons for your apps:**
  - **Assume your web host or CDN can be owned.** TLS to your own domain does not help if the attacker *is* your server. The update manifest must be signed by a key that never touches the host, and the client must verify it. See the manifest design in [[Secure Auto-Update and Supply-Chain Safety]].
  - **Verify the installer's Authenticode signer, not just "is signed".** Check the signer's subject or certificate thumbprint against a pinned value before running anything. Notepad++ added exactly this.
  - **Version 1 of your updater must already verify.** An updater that ships without checks can only be fixed by a manual reinstall. Put signature verification in from the first public build.
  - **Plan for "updater must update itself".** Velopack and MSIX update the whole package; a separate updater EXE (like WinGUp) needs its own update path. See [[Auto-Update Options]].
- **Sources:** Notepad++, "Hijacked Incident Info Update" https://notepad-plus-plus.org/news/hijacked-incident-info-update/ (fetched 2026-11-28; confirmed dates, mechanism, v8.8.9 and XMLDSig changes) ; The Register 2026-02-02 https://www.theregister.com/2026/02/02/notepad_plusplus_intrusion/ ; Help Net Security 2026-02-02 https://www.helpnetsecurity.com/2026/02/02/2025-notepad-supply-chain-compromise/

---

## Part B - Non-malicious bad updates

### B1. CrowdStrike Falcon Channel File 291 (2024)

- **Date:** 2024-07-19. Bad content update released 04:09 UTC, reverted 05:27 UTC.
- **What happened:** CrowdStrike pushed a "Rapid Response Content" file (Channel File 291) to Falcon sensors on Windows. The sensor's kernel driver read past the end of an array while parsing it and crashed. Machines blue-screened and many went into boot loops.
- **Root cause (from CrowdStrike's Root Cause Analysis, 2024-08-06):** A new IPC Template Type defined 21 input fields, but the sensor code that fed it supplied only 20. Earlier template instances never used the 21st field, so tests passed. The new instance did, and the Content Interpreter read out of bounds. The Content Validator had a bug that let the file through, and rapid response content went to all sensors at once rather than in rings.
- **Impact:** Microsoft estimated about 8.5 million Windows devices were affected (under 1% of Windows machines). Airlines, hospitals, banks and broadcasters were hit. Recovery often needed hands on each machine (boot to Safe Mode or WinRE and delete the `C-00000291*.sys` file), slowed further when BitLocker recovery keys were needed.
- **Detected and fixed:** CrowdStrike reverted the file in 78 minutes, but machines that had already crashed couldn't receive the fix. Microsoft released a USB recovery tool. CrowdStrike promised: staged deployment of rapid response content (canary first), customer control over when content updates land, runtime bounds checks in the Content Interpreter, more validator tests, and third-party code reviews.
- **Lessons for your apps:**
  - **Treat data updates like code updates.** Rules, signatures, game profiles, "feature files" and remote config can crash your app as surely as a bad EXE. They need the same staging. See [[Configuration and Feature Flags]].
  - **Rings, not big bang.** Ship to 1% (or to your own machines and beta channel), wait, check crash reports, then widen. Velopack channels and a server-side percentage gate make this easy for a solo dev. See [[Auto-Update Options]].
  - **Parse everything defensively.** Bounds-check every field count and length in any file your app loads, even files you made. Fuzz your parsers. See [[Property-Based Testing and Fuzzing]].
  - **Fail safe on bad content.** If a downloaded rules/config file fails validation or crashes the parser twice, fall back to the last known good file and report it. Never let content take down startup.
  - **Keep the recovery path outside the thing that breaks.** A crashing app or driver can't download its own fix. A separate tiny launcher, or "start in safe mode" on repeated crash, keeps users out of a loop. Gaming utilities that load at login need this most.
  - **Kernel code is a liability.** If a gaming utility can do its job from user mode, do it there. See [[Overlays, FPS Counters and Anti-Cheat Safety]].
- **Sources:** CrowdStrike, "Channel File 291 Incident Root Cause Analysis" (2024-08-06) https://www.crowdstrike.com/wp-content/uploads/2024/08/Channel-File-291-Incident-Root-Cause-Analysis-08.06.2024.pdf ; CrowdStrike remediation hub https://www.crowdstrike.com/falcon-content-update-remediation-and-guidance-hub/ ; Microsoft, "Helping our customers through the CrowdStrike outage" (2024-07-20) https://blogs.microsoft.com/blog/2024/07/20/helping-our-customers-through-the-crowdstrike-outage/ (from general knowledge; not re-fetched 2026-11).

---

## Part C - Package registry incidents (npm and friends)

### C1. left-pad unpublished (2016)

- **Date:** 2016-03-22.
- **What happened:** A developer unpublished all 273 of his npm packages after npm transferred the name of one of them (`kik`) to Kik Interactive in a trademark dispute. One of them, `left-pad` (about 11 lines), was a transitive dependency of Babel, React tooling and thousands of builds. Builds failed worldwide.
- **Root cause:** npm allowed any author to remove any published version at any time, and almost nobody cached their dependencies.
- **Impact:** Widespread broken builds for a few hours. No malware, but someone could have re-registered the freed names.
- **Detected and fixed:** npm took the unusual step of restoring ("un-unpublishing") left-pad, and then changed its policy so authors can only unpublish within a short window after publishing or when nothing depends on the package (the current window is 72 hours; check npm docs).
- **Lessons for your apps:**
  - **Lockfiles plus a cache.** Commit `package-lock.json` / `packages.lock.json`, restore with `npm ci` / `dotnet restore --locked-mode`, and let CI cache packages so a vanished upstream doesn't stop a release. See [[Dependency and Supply-Chain Hygiene]].
  - **Tiny dependencies cost more than they save.** An 11-line function is cheaper to copy (with licence) than to depend on.
- **Sources:** npm blog, "kik, left-pad, and npm" (2016-03-23) https://blog.npmjs.org/post/141577284765/kik-left-pad-and-npm ; npm unpublish policy https://docs.npmjs.com/policies/unpublish (from general knowledge; not re-fetched).

### C2. event-stream / flatmap-stream (2018)

- **Date:** malicious dependency added 2018-09-09; discovered 2018-11-20 (GitHub issue 116 on dominictarr/event-stream); npm statement 2018-11-26.
- **What happened:** The burnt-out author of `event-stream` (about 2 million weekly downloads at the time) handed it to a volunteer ("right9ctrl"), who added a new dependency, `flatmap-stream`, carrying an encrypted payload.
- **Root cause:** Social engineering of a maintainer. The payload was encrypted with a key derived from the description of one specific downstream package, so it only decrypted inside the Copay bitcoin wallet's build, where it tried to steal wallets.
- **Impact:** Copay wallet versions 5.0.2 to 5.1.0 shipped the code. Everyone else carried an inert payload.
- **Detected and fixed:** A developer investigating a deprecation warning found the obfuscated code. npm removed `flatmap-stream`; Copay released a fix and told users to move funds.
- **Lessons for your apps:**
  - **A new transitive dependency in a patch release is a red flag.** Review lockfile diffs in update PRs; a bot PR that adds a package nobody asked for deserves a look. See [[Dependency and Supply-Chain Hygiene]].
  - **High-value apps are the target.** Payloads are often aimed at one app worth robbing, here a bitcoin wallet. Any app that holds secrets (wallets, 2FA authenticators, file encryptors, password managers) should have as few runtime dependencies as possible.
- **Sources:** npm blog, "Details about the event-stream incident" https://blog.npmjs.org/post/180565383195/details-about-the-event-stream-incident ; GitHub issue https://github.com/dominictarr/event-stream/issues/116 (not re-fetched).

### C3. ua-parser-js hijacked (2021)

- **Date:** 2021-10-22.
- **What happened:** Versions 0.7.29, 0.8.0 and 1.0.0 of `ua-parser-js` (millions of weekly downloads) were published from the maintainer's hijacked npm account. A preinstall script dropped a cryptominer and, on Windows, a credential-stealing trojan.
- **Root cause:** Account takeover of a maintainer without strong 2FA on publishing.
- **Impact:** Any machine or CI runner that installed during the window of a few hours. CISA issued an alert the same day.
- **Detected and fixed:** Users reported it on GitHub; clean versions 0.7.30, 0.8.1 and 1.0.1 followed within hours.
- **Lessons for your apps:**
  - **Install scripts run as you.** Set `ignore-scripts=true` in `.npmrc` for app projects and allow-list the few packages that genuinely need a build step. See [[Dependency and Supply-Chain Hygiene]].
  - **Release-age cooldown.** Most malicious versions are pulled within hours or days. Configure Renovate's `minimumReleaseAge` (or equivalent) to 3 to 7 days for non-security updates.
  - **CI runners hold secrets.** A compromised install in CI steals the publish token, not just your laptop's data. Keep secrets out of the job that runs `npm install`.
- **Sources:** GitHub advisory GHSA-pjwm-rvh2-c87w https://github.com/advisories/GHSA-pjwm-rvh2-c87w ; CISA alert 2021-10-22 (not re-fetched).

### C4. xz-utils backdoor - CVE-2024-3094 (2024)

- **Date:** backdoored releases 5.6.0 (2024-02-24) and 5.6.1 (2024-03-09); disclosed 2024-03-29.
- **What happened:** A contributor ("Jia Tan") spent about two years earning maintainer rights on xz-utils, then hid a backdoor in the release tarballs. On some Linux distributions, `sshd` loads `liblzma` indirectly (via a systemd patch), so the backdoor could hijack SSH authentication for whoever held the attacker's key.
- **Root cause:** Long-term social engineering of a single, overworked maintainer, helped by sock-puppet accounts pressuring him to hand over control. The malicious build logic lived in the **release tarball** (a modified `build-to-host.m4`) and in binary "test files", not in plain view in the git history.
- **Impact:** Rated CVSS 10. Caught before it reached most stable distributions; it was in Fedora Rawhide/40 beta, Debian testing/unstable, Kali, Arch and openSUSE Tumbleweed packages for a short time.
- **Detected and fixed:** Andres Freund, a Microsoft engineer, noticed SSH logins using unusual CPU and taking about 500 ms longer while benchmarking, and traced it. Distributions rolled back to 5.4.x within a day.
- **Lessons for your apps:**
  - **Build from the source you reviewed.** Don't trust a release tarball that differs from the tagged git tree. For your own releases, build from the tag in CI so what you publish matches the repo.
  - **Performance regressions can be security bugs.** Keep startup-time and CPU baselines for your app and investigate unexplained jumps. See [[Performance Budgets and Measurement Recipes]].
  - **Single-maintainer packages are a risk to budget for.** Prefer well-staffed libraries for crypto and compression in any app that encrypts user data. See [[Crypto Libraries - Don't Roll Your Own]].
- **Sources:** Andres Freund, oss-security post (2024-03-29) https://www.openwall.com/lists/oss-security/2024/03/29/4 ; NVD CVE-2024-3094 https://nvd.nist.gov/vuln/detail/CVE-2024-3094 ; Russ Cox timeline https://research.swtch.com/xz-timeline (not re-fetched).

### C5. polyfill.io domain takeover (2024)

- **Date:** domain and project sold around February 2024; malicious code reported by Sansec on 2024-06-25.
- **What happened:** `cdn.polyfill.io`, embedded by `<script>` tag on a huge number of websites, was bought by a company (Funnull). The service then started serving JavaScript that redirected some mobile visitors to scam and betting sites.
- **Root cause:** Sites loaded executable code from a third-party domain they did not control. When ownership changed, so did the code. Subresource Integrity was not possible because the service returned different code per browser.
- **Impact:** Sansec said more than 100,000 sites embedded it (other scans reported more; **unverified** exact count).
- **Detected and fixed:** Sansec spotted the injected code. The original author had warned site owners in February 2024 to remove it. Cloudflare and Fastly offered mirrors and Cloudflare rewrote links automatically; the registrar suspended the domain on about 2024-06-27.
- **Lessons for your apps:**
  - **Self-host your front-end scripts.** Bundle them with your site build. If you must load from a CDN, use a versioned URL with an `integrity="sha384-..."` attribute and `crossorigin`. See [[Hosting and Deploying Websites]] and [[File Storage and CDNs]].
  - **Add a Content Security Policy.** A strict `script-src` list limits what a hijacked third party can do. See [[API Security Hardening Checklist]].
  - **Audit embedded third parties yearly** (analytics, chat widgets, fonts). Ownership changes quietly.
- **Sources:** Sansec, "Polyfill supply chain attack hits 100K+ sites" https://sansec.io/research/polyfill-supply-chain-attack ; Cloudflare blog, "Automatically replacing polyfill.io links with Cloudflare's mirror" (2024-06) https://blog.cloudflare.com/automatically-replacing-polyfill-io-links-with-cloudflares-mirror-for-a-safer-internet (not re-fetched).

### C6. Shai-Hulud worm (September 2025)

- **Date:** first malicious versions about 2025-09-14/15; CISA alert 2025-09-23.
- **What happened:** A self-replicating worm spread through npm. Each infected package ran a script on install that searched the machine for secrets (npm tokens, GitHub personal access tokens, AWS/GCP/Azure keys), published them to a public GitHub repo, and used the victim's npm token to publish infected versions of the victim's own packages. It also added a GitHub Actions workflow to keep leaking secrets.
- **Root cause:** Long-lived, broad npm publish tokens and GitHub PATs sitting on developer machines and CI runners, plus install scripts that run automatically.
- **Impact:** CISA said over 500 packages were compromised, including some published by CrowdStrike's npm account (per Socket).
- **Detected and fixed:** Spotted by several security vendors (Socket, Aikido, StepSecurity and others). npm removed versions and revoked tokens. CISA advised pinning to versions published before 2025-09-16 and rotating developer credentials. GitHub then announced npm changes: trusted publishing (OIDC), short-lived granular tokens, and mandatory 2FA for local publishing (see "Unverified / changes fast" for the current state).
- **Lessons for your apps:**
  - **No long-lived publish tokens on your PC.** Use npm trusted publishing from CI with OIDC, or short-lived granular tokens scoped to one package.
  - **Rotate everything after any suspected install.** Have a written list of every secret you own and where it lives, so rotation takes an hour, not a weekend. See [[Backups and Disaster Recovery]] (secret inventory).
  - **Use a separate GitHub account or fine-grained tokens for automation**, so a leaked token can't touch every repo.
- **Sources:** CISA, "Widespread Supply Chain Compromise Impacting npm Ecosystem" (2025-09-23) https://www.cisa.gov/news-events/alerts/2025/09/23/widespread-supply-chain-compromise-impacting-npm-ecosystem (confirmed 2026-11-28) ; Unit 42, npm supply-chain attack write-up https://unit42.paloaltonetworks.com/npm-supply-chain-attack/ ; Help Net Security (2025-09-16) https://www.helpnetsecurity.com/2025/09/16/self-replicating-worm-hits-180-npm-packages-in-largely-automated-supply-chain-attack/

### C7. Shai-Hulud 2.0 (November 2025)

- **Date:** malicious versions uploaded 2025-11-21 to 2025-11-23 (Wiz, Aikido).
- **What happened:** A second wave hit packages from Zapier, ENS Domains, PostHog, Postman and others. This version ran in the **preinstall** step (so it ran even if install later failed), used the Bun runtime (`setup_bun.js`, `bun_environment.js`) to evade Node-focused tools, and leaked secrets to new GitHub repos. Several reports describe a destructive fallback that tried to wipe the user's home directory if it could not steal or spread.
- **Root cause:** Same as wave one, plus CI weaknesses. PostHog's postmortem said a flaw in a CI workflow let a malicious pull request steal a token with publishing rights.
- **Impact:** Counts vary by source: about 700 packages (Wiz at the time) and over 25,000 GitHub repositories holding leaked secrets (The Register, others). PostHog called it the largest and most impactful security incident it had experienced.
- **Detected and fixed:** Security vendors flagged it within hours; npm removed versions; affected companies rotated secrets and fixed workflows.
- **Lessons for your apps:**
  - **Pull requests from forks must never get secrets.** Avoid `pull_request_target` workflows that check out PR code. See [[Template - GitHub Actions Release Pipeline for a Windows App]].
  - **Don't assume a destructive payload won't run on your PC.** Keep source and signing material backed up off the dev machine. See [[Backups and Disaster Recovery]].
- **Sources:** Wiz, "Shai-Hulud 2.0 ongoing supply chain attack" https://www.wiz.io/blog/shai-hulud-2-0-ongoing-supply-chain-attack ; The Register (2025-11-24) https://www.theregister.com/2025/11/24/shai_hulud_npm_worm/ ; The Register on PostHog (2025-11-28) https://www.theregister.com/2025/11/28/posthog_shaihulud/

### C8. axios hijacked (March 2026)

- **Date:** 2026-03-31, roughly 00:21 to 03:15 UTC.
- **What happened:** Two malicious releases of `axios`, one of the most used HTTP libraries in JavaScript, were published: 1.14.1 and 0.30.4. Each added a single new dependency, `plain-crypto-js@4.2.1`, whose postinstall hook dropped a cross-platform remote-access trojan on Windows, macOS and Linux.
- **Root cause:** A maintainer's npm account was taken over after a social-engineering campaign against the lead maintainer about two weeks earlier (per reporting). The other maintainers reportedly couldn't revoke the attacker at first because the stolen account had higher npm permissions than theirs. Google attributed it to a North Korean cluster (UNC1069); Datadog assessed it as unrelated to the TeamPCP campaign below.
- **Impact:** Anyone who installed during the roughly three-hour window, including CI systems that resolve `^1.x`.
- **Detected and fixed:** Removed from npm within hours; the dependency was replaced with a security placeholder. The safe version was 1.14.0.
- **Lessons for your apps:**
  - **Caret ranges + no lockfile = you install the attack.** Lock exact versions and let a bot propose updates after a cooldown.
  - **Give co-maintainers equal or higher recovery rights.** If you ever share a package or org, make sure at least two people can revoke a compromised account.
  - **Watch for "one new dependency" patch releases** (same pattern as event-stream).
- **Sources:** Datadog Security Labs https://securitylabs.datadoghq.com/articles/axios-npm-supply-chain-compromise/ ; Cisco Talos https://blog.talosintelligence.com/axois-npm-supply-chain-incident/ ; InfoQ (2026-04) https://infoq.com/news/2026/04/axios-supply-chain (no official axios postmortem found as of 2026-11-28).

### C9. The 2026 "Mini Shai-Hulud" waves: Bitwarden CLI, SAP, TanStack, AntV, Red Hat, AsyncAPI

Unit 42's running write-up (updated 2026-07-15) tracks a string of related npm compromises, most attributed to a group called TeamPCP:

| Date | What was hit | How |
|---|---|---|
| 2026-04-22 | `@bitwarden/cli@2026.4.0` | Malicious preinstall hook, part of a campaign linked to a compromised Checkmarx GitHub Action in Bitwarden's CI. Live for about 93 minutes. Full entry in [[Postmortems - Security Breaches in Password Managers and Auth]]. |
| 2026-04-29 | `@cap-js/sqlite`, `@cap-js/postgres`, `@cap-js/db-service`, `mbt` (SAP) | Malicious preinstall hook (`node setup.mjs`) |
| 2026-05-11 | 84 artifacts in 6 minutes across 42 `@tanstack/*` packages; 373 versions across 169 packages plus PyPI by end of day | **No stolen credential.** Chained GitHub Actions weaknesses: a "pwn request", cache poisoning, and extracting the OIDC token from runner memory. The npm trusted-publisher binding trusted the whole repo rather than one workflow on a protected branch. |
| 2026-05-19 | 639 versions across 323 packages in about an hour (`@antv` and others) | Compromised maintainer account |
| 2026-06-01 | At least 32 `@redhat-cloud-services` packages | Compromised employee GitHub account; malicious orphan commits bypassed code review; **published with valid SLSA provenance** |
| 2026-07-14 | Five `@asyncapi/*` packages | Direct commits to unprotected release branches triggered workflows that exposed `NPM_TOKEN` and `GITHUB_TOKEN` |

- **Lessons for your apps:**
  - **Trusted publishing must be narrow.** Bind it to one workflow file, on one protected branch or tag pattern, with a required environment and reviewer. A repo-wide binding lets any workflow that runs in the repo publish.
  - **Protect release branches and tags.** Require PRs and status checks on `main`, `release/*` and tags; block direct pushes, including your own, except via the release flow. See [[Git and GitHub Workflow for a Solo Dev]].
  - **Don't share caches between untrusted and release jobs.** Cache poisoning lets a PR job plant files a release job later restores. Give release jobs their own cache key or no cache.
  - **Provenance is necessary, not sufficient.** Verify provenance (`npm audit signatures`) *and* still apply cooldowns and review lockfile diffs.
  - **Egress-limit CI.** Tools like StepSecurity Harden-Runner caught tj-actions; an allow-list of outbound hosts stops most exfiltration.
- **Sources:** Unit 42, "Monitoring npm supply chain attacks" (updated 2026-07-15) https://unit42.paloaltonetworks.com/monitoring-npm-supply-chain-attacks/ (fetched 2026-11-28; source of the table) ; Cloud Security Alliance, "npm Supply Chain Under Siege" https://labs.cloudsecurityalliance.org/research/csa-whitepaper-npm-ai-toolchain-supply-chain-security-v1-0-c/

---

## Part D - CI/CD and GitHub Actions

### D1. tj-actions/changed-files - CVE-2025-30066 (March 2025)

- **Date:** 2025-03-14 to 2025-03-15.
- **What happened:** The popular `tj-actions/changed-files` GitHub Action was changed so that it downloaded a Python script that read secrets out of the GitHub runner's process memory and printed them, base64-encoded, into the workflow log. The attacker also **re-pointed existing version tags** (for example `v1.0.0`, `v35.7.7-sec`, `v44.5.1`) at the malicious commit, so workflows using `@v44` or similar got it without any change on their side.
- **Root cause:** According to Wiz and Unit 42 analysis, the attackers first compromised `reviewdog/action-setup` (CVE-2025-30154), which was used in tj-actions' own CI, and used that to steal a token with write access to tj-actions. Unit 42 reported that the original target appeared to be a Coinbase project. (The GitHub advisory itself doesn't describe the entry path.)
- **Impact:** The advisory says over 23,000 repositories used the action. For repos with public logs, secrets were readable by anyone.
- **Detected and fixed:** StepSecurity's Harden-Runner flagged an unexpected outbound call to `gist.githubusercontent.com`. GitHub removed the action temporarily; a clean v46.0.1 followed. Advice: rotate any secret that appeared in logs during the window.
- **Lessons for your apps:**
  - **Pin every third-party action to a full commit SHA**, with the version in a comment (`uses: actions/checkout@<40-char-sha> # v4.2.2`). Tags can be moved; SHAs cannot. Let Dependabot or Renovate update the SHAs. See [[Dependency and Supply-Chain Hygiene]] and [[Template - GitHub Actions Release Pipeline for a Windows App]].
  - **Least-privilege `permissions:`** at the top of every workflow (`contents: read`), widened per job only where needed.
  - **Keep signing out of jobs that run third-party actions.** The signing job should use as few actions as possible, ideally only first-party ones.
  - **Prefer private logs** for repos whose workflows touch secrets, and never `echo` secrets.
- **Sources:** GitHub advisory GHSA-mrrh-fwg8-r2c3 https://github.com/advisories/GHSA-mrrh-fwg8-r2c3 (fetched 2026-11-28; confirmed dates, versions, tags, 23,000 repos, fixed version) ; StepSecurity write-up https://www.stepsecurity.io/blog/harden-runner-detection-tj-actions-changed-files-action-is-compromised ; Wiz, "GitHub Action tj-actions/changed-files supply chain attack" https://www.wiz.io/blog/github-action-tj-actions-changed-files-supply-chain-attack-cve-2025-30066 ; Unit 42 follow-up https://unit42.paloaltonetworks.com/github-actions-supply-chain-attack/ (last three not re-fetched).

### D2. Codecov Bash Uploader modified (January-April 2021)

- **Date:** changes began 2021-01-31; found 2021-04-01; disclosed 2021-04-15 (updated 2021-04-29).
- **What happened:** Codecov's Bash Uploader script, which thousands of CI pipelines downloaded and piped into a shell on every run, was altered so that it sent the CI job's **environment variables** and git remote information to a third-party server. The GitHub Action, CircleCI Orb and Bitrise Step that wrapped the script were affected too.
- **Root cause:** per Codecov, "an error in Codecov's Docker image creation process" exposed the credential (a Google Cloud Storage key, per its FAQ) that let the attacker change the hosted script.
- **Impact:** any pipeline that ran the uploader between 2021-01-31 and 2021-04-01 **without checksum validation** may have leaked every secret in its environment (tokens, keys, credentials).
- **Detected and fixed:** a **customer noticed a checksum mismatch** between the downloaded script and the published hash. Codecov fixed the script the same day, rotated internal credentials including the abused key, added monitoring and auditing, got the exfiltration server taken down and reported to law enforcement. Customers were told to rotate CI secrets and run `env` in CI to see what was exposed.
- **Lessons for your apps:**
  - **Never `curl | bash` an unpinned script in CI.** Pin the tool version and verify a checksum or signature before running it, the same habit as pinning actions to SHAs in D1.
  - **Keep CI environments thin.** The signing certificate and store credentials should only exist in the one job that needs them; a coverage or lint job should not see them.
  - **Checksums only help if someone checks them.** The detection came from a user comparing hashes. Publish hashes for your own installers and make the updater verify them ([[Secure Auto-Update and Supply-Chain Safety]]).
  - **Have a "rotate everything" runbook** listing every secret CI holds, so a vendor breach takes an hour, not a weekend.
- **Sources:** Codecov, "Bash Uploader Security Update" https://about.codecov.io/security-update/ (fetched 2026-11-28; confirmed dates, Docker image credential, environment-variable exfiltration, affected wrappers, customer guidance).

---

## Part E - Third-party server software

### E1. MOVEit Transfer mass exploitation (2023)

- **Date:** exploitation from about 2023-05-27; Progress Software advisory 2023-05-31; CISA/FBI advisory AA23-158A on 2023-06-07.
- **What happened:** The Cl0p extortion group used a zero-day SQL injection in MOVEit Transfer (CVE-2023-34362), a file-transfer product, to install a web shell (`LEMURLOOT`) and download stored files from thousands of organisations, then extorted them.
- **Root cause:** An SQL injection in an internet-facing web app, combined with organisations keeping large volumes of sensitive files on the server long after they were needed.
- **Impact:** Thousands of organisations and tens of millions of people; one widely quoted tally (Emsisoft) reached about 2,700 organisations and about 93 million individuals (**unverified**; counts were compiled from disclosures). UK victims included organisations whose payroll provider used MOVEit.
- **Detected and fixed:** Progress shipped patches and further fixes for related flaws over the following weeks.
- **Lessons for your apps:**
  - **Your vendor's breach is your breach.** For any backend you run (licence server, sync server, admin panel), list the third-party software exposed to the internet and subscribe to its security advisories. See [[Licence Server and Activation Backend]] and [[Admin Back-Office]].
  - **Use parameterised queries everywhere.** EF Core, Dapper with parameters, never string-built SQL. See [[API Security Hardening Checklist]].
  - **Delete what you don't need.** Retention limits on uploaded files and logs shrink the blast radius. See [[GDPR and Data Protection for Small Apps]].
- **Sources:** CISA AA23-158A https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-158a ; Progress MOVEit Transfer critical vulnerability notice (2023-05-31) (not re-fetched).

---

## Patterns across all of these

| Pattern | Seen in | The control that stops it |
|---|---|---|
| Build machine or pipeline owned, output still validly signed | CCleaner, SolarWinds, ASUS, 3CX | Ephemeral CI builds, HSM-held signing key, offline-key manifest signature, reproducible builds |
| Update server or host owned | Notepad++, ASUS | Client verifies a manifest signed by a key the server never holds; pin the installer's signer |
| Content/config pushed to everyone at once | CrowdStrike | Rings, health checks, automatic halt, last-known-good fallback |
| Maintainer account stolen | ua-parser-js, axios, Shai-Hulud, AntV | Lockfiles, cooldowns, `ignore-scripts`, phishing-resistant 2FA, short-lived tokens |
| Maintainer socially engineered over months | event-stream, xz | Prefer well-staffed packages; review new transitive deps; build from reviewed source |
| CI workflow leaks publish rights | tj-actions, PostHog, TanStack, AsyncAPI | SHA-pinned actions, least-privilege permissions, no secrets in PR jobs, narrow trusted publishing, protected branches, egress allow-list |
| Third-party code loaded at runtime from someone else's domain | polyfill.io | Self-host, SRI, CSP |
| Signed and provenance-attested but malicious | Red Hat (June 2026) | Provenance plus cooldown plus diff review |

## Lessons mapped to vault notes

| Practice | Where it's built |
|---|---|
| Ed25519-signed update manifest with an offline key, rollback/freeze protection | [[Secure Auto-Update and Supply-Chain Safety]] |
| Authenticode via a cloud HSM, timestamping, pinned signer check | [[Code Signing and SmartScreen]], [[Secure Auto-Update and Supply-Chain Safety]] |
| Update channels (beta/stable), staged percentage rollout, Velopack vs MSIX | [[Auto-Update Options]] |
| Kill switches, remote config with last-known-good, feature flags | [[Configuration and Feature Flags]] |
| Lockfiles, NuGetAudit, `npm audit signatures`, Renovate cooldowns, SBOMs | [[Dependency and Supply-Chain Hygiene]] |
| SHA-pinned actions, permissions, release job layout | [[Template - GitHub Actions Release Pipeline for a Windows App]] |
| Crash reporting to spot a bad update fast | [[Desktop Testing Crash Reporting and CI]] |
| Secret inventory and rotation runbook | [[Backups and Disaster Recovery]] |
| Threat model and incident plan | [[Security Mistakes, Incidents and Threat Model]] |
| Release-day checks | [[Desktop App Release Checklist]] |

## Checklist distilled from these incidents

**Updater (desktop apps)**
- [ ] The very first public version verifies updates; there is no "add checks later". (Notepad++)
- [ ] Update manifest is signed with an Ed25519 key kept **offline**; the web host, CDN and CI never hold it. (Notepad++, ASUS)
- [ ] Client checks manifest signature, version is higher than installed (no rollback), and manifest is not older than N days (no freeze).
- [ ] Client checks the installer's SHA-256 from the signed manifest **and** its Authenticode signer against a pinned subject/thumbprint before running it.
- [ ] Updates roll out in rings: your own machines, then beta channel, then 5%, 25%, 100%, with a pause to read crash reports between steps. (CrowdStrike)
- [ ] A server-side switch can halt a rollout and point clients back to the previous version.
- [ ] Downloaded content and config files are validated and bounds-checked; on failure the app keeps the last known good copy. (CrowdStrike)
- [ ] Repeated crash on startup triggers a safe mode that skips plugins/content and can still update.
- [ ] Updater works even if the current version is broken, and can update itself.

**Build and signing**
- [ ] Releases are built from a tag, in CI, on fresh runners; not on an everyday PC. (CCleaner, SolarWinds, xz)
- [ ] Signing key lives in a cloud HSM / Artifact Signing, reachable only by the release job, which needs manual approval in a protected environment.
- [ ] Vendored native DLLs have recorded hashes checked in CI. (3CX)
- [ ] SBOM and build attestation published with each release.
- [ ] No remote-access tools, cracked software or random utilities on the release account or VM. (CCleaner, 3CX)

**GitHub Actions**
- [ ] Every third-party action pinned to a full commit SHA with a version comment. (tj-actions)
- [ ] `permissions: contents: read` at workflow level; extra rights only per job.
- [ ] No `pull_request_target` that checks out PR code; no secrets in jobs that build PRs. (Shai-Hulud 2.0, TanStack)
- [ ] Release jobs don't restore caches written by PR jobs. (TanStack)
- [ ] `main`, release branches and tags are protected; direct pushes blocked. (AsyncAPI)
- [ ] Trusted publishing bound to one workflow file and one protected ref. (TanStack)
- [ ] Outbound network from CI limited to an allow-list where possible. (tj-actions)

**Dependencies**
- [ ] Lockfiles committed; CI restores in locked mode (`npm ci`, `dotnet restore --locked-mode`). (left-pad, axios)
- [ ] `ignore-scripts=true` for app projects, with an allow-list. (ua-parser-js, Shai-Hulud, axios)
- [ ] Renovate/Dependabot with a 3 to 7 day release-age cooldown for non-security updates.
- [ ] Lockfile diffs reviewed for new transitive packages. (event-stream, axios)
- [ ] `npm audit signatures` and `dotnet package list --vulnerable` (or NuGetAudit) fail the build on problems.
- [ ] Publish tokens are short-lived and scoped, or replaced by trusted publishing; none on a personal PC. (Shai-Hulud)

**Websites**
- [ ] No `<script src>` to domains I don't control; third-party scripts are self-hosted or pinned with SRI. (polyfill.io)
- [ ] Content-Security-Policy with an explicit `script-src`.

**Response**
- [ ] A written secret inventory so I can rotate everything in under an hour.
- [ ] An incident page for "my signed release is flagged as malware".
- [ ] A plan to tell users what to do, including manual reinstall if the updater itself is suspect.

## Worked example

**Task:** use this note's checklist to harden a Windows clipboard-history tool's updater and release pipeline before v1.0 (clipboard history holds whatever users copy, so a hijacked update would be a serious leak).

| Incident | What it teaches | Change to make | Where |
|---|---|---|---|
| A1 CCleaner, A3 SolarWinds | A correctly signed build can still be malicious if the build machine is owned | Build releases only in CI from a tagged commit; record the commit SHA and a hash of every artefact in the release notes | [[Template - GitHub Actions Release Pipeline for a Windows App]] |
| A5 Notepad++ updater | The update channel itself is a target | The client downloads a manifest signed with an **offline** key and checks signature, version and hash before running anything; Authenticode is checked too | [[Secure Auto-Update and Supply-Chain Safety]] |
| B1 CrowdStrike | A bad update to everyone at once is an outage | Staged rollout (5% → 25% → 100%) via a `rollout` field in the manifest; a remote kill switch that pauses updates; the app keeps the previous version to roll back | [[Auto-Update Options]], [[Configuration and Feature Flags]] |
| C2 event-stream, C8 axios | Dependencies run with your rights | Lockfile committed; a 7-day release-age cooldown before taking new versions of crypto or HTTP packages; `dotnet list package --vulnerable` in CI | [[Dependency and Supply-Chain Hygiene]] |
| D1 tj-actions, D2 Codecov | CI secrets leak through third-party steps | Pin actions by full SHA; `permissions: contents: read` by default; the signing job uses only first-party actions; no `curl \| bash` without a checksum | Release pipeline template |

Then run the "Checklist distilled from these incidents" end to end and record anything not done as a known risk in the release notes for the beta. The update design ends up written in [[Secure Auto-Update and Supply-Chain Safety]], with one line per incident explaining why each control exists.

## Pitfalls

- **"It's signed, so it's safe."** Every Part A incident was signed. Fix: verify a second, independent signature (your manifest key) and pin the signer.
- **Trusting HTTPS to your own domain as integrity.** If the host is owned (Notepad++), TLS protects the attacker's payload perfectly. Fix: signed manifest with an offline key.
- **Pinning actions by tag.** `@v4` can be re-pointed (tj-actions). Fix: full SHA, updated by a bot.
- **Treating config and content as "not code".** CrowdStrike's file was data. Fix: same rings, validation and kill switch as binaries.
- **Big-bang rollouts because "it's only a small fix".** Small fixes caused CrowdStrike and many outages in [[Postmortems - Outages, Data Loss and Bad Deploys]]. Fix: always use rings; make the fast path still staged, just shorter.
- **Assuming provenance means safe.** Red Hat's malicious packages had valid provenance. Fix: provenance plus cooldown plus review.
- **Auto-merging dependency bots without a cooldown.** You become an early adopter of every hijack. Fix: `minimumReleaseAge` and grouped weekly PRs.
- **Keeping one GitHub PAT with `repo` scope on your laptop "for scripts".** Shai-Hulud's favourite find. Fix: fine-grained, expiring tokens per task, or the `gh` CLI's device login with short sessions.
- **Letting an AI assistant add packages freely.** Hallucinated or typosquatted names are a live attack. Fix: the rules in [[Dependency and Supply-Chain Hygiene]] and [[Reviewing AI-Generated Code Checklist]].

## FAQ

**Isn't Authenticode signing enough for my updater?**
No. CCleaner, ASUS and 3CX shipped malware with valid signatures. Add a signed update manifest with an offline key and have the client verify it.

**What is the cheapest single fix for GitHub Actions?**
Pin every third-party action to a full commit SHA and set `permissions: contents: read` at the top of each workflow. That closes the tj-actions route.

**Do staged rollouts matter for a solo app with a few thousand users?**
Yes. CrowdStrike shows that one bad file shipped to everyone at once is the whole outage. Even "10% for a day" catches crash-on-start bugs.

**How quickly should I take new package versions?**
Wait a few days for anything security-critical unless it fixes a vulnerability you are exposed to. Most hijacked versions (axios, Shai-Hulud) were pulled within hours to days.

**Is SLSA provenance proof a package is safe?**
No. It shows where a package was built, not that the build was honest; the June 2026 Red Hat npm packages had valid provenance.

**What should I do if a CI vendor I use is breached?**
Rotate every secret that CI environment could see, check logs from the start of the exposure window, and read the vendor's guidance (D2 Codecov is the model).

**Does any of this apply to a Roblox game?**
Less of it. Roblox has no updater you control, but third-party modules from the toolbox or Wally can carry backdoors. Pin versions and read code before requiring it.

**Where is the how-to, not the history?**
[[Secure Auto-Update and Supply-Chain Safety]] and [[Dependency and Supply-Chain Hygiene]].

## Unverified / changes fast

- **npm platform changes after Shai-Hulud.** GitHub announced trusted publishing, short-lived granular tokens, mandatory 2FA for local publishing and removal of legacy classic tokens in late 2025. Reports in June 2026 said install scripts would be disabled by default (npm 12). Check the npm docs and GitHub changelog for what is actually live before relying on it.
- **Counts** for Shai-Hulud 2.0 (about 492 to 800 packages, 25,000+ repos), MOVEit (about 2,700 organisations / 93 million people) and polyfill.io (100,000+ sites) vary by source.
- **Attribution** for Notepad++ (suspected Chinese state-linked), axios (UNC1069 per Google; disputed link to TeamPCP) and the 2026 waves (TeamPCP, with copycats) is from vendor reporting, not official government statements.
- **tj-actions entry path** via reviewdog comes from Wiz and Unit 42, not GitHub's advisory.
- **Notepad++ versions:** the advisory said enforcement would come in v8.9.2; check the current release notes for the exact behaviour.
- Older incident details (CCleaner, ASUS, SolarWinds, 3CX, left-pad, event-stream, ua-parser-js, xz, polyfill.io, MOVEit, CrowdStrike) are from general knowledge of the cited sources and were not re-fetched on 2026-11-28.

## Sources

Official postmortems and advisories first, then reporting. "Fetched" means read on 2026-11-28 to confirm the facts above.

- CrowdStrike Channel File 291 RCA (2024-08-06): https://www.crowdstrike.com/wp-content/uploads/2024/08/Channel-File-291-Incident-Root-Cause-Analysis-08.06.2024.pdf
- Microsoft on 8.5 million devices (2024-07-20): https://blogs.microsoft.com/blog/2024/07/20/helping-our-customers-through-the-crowdstrike-outage/
- Notepad++ incident update (fetched): https://notepad-plus-plus.org/news/hijacked-incident-info-update/
- GitHub advisory, tj-actions CVE-2025-30066 (fetched): https://github.com/advisories/GHSA-mrrh-fwg8-r2c3
- Codecov, Bash Uploader Security Update, 2021-04-15 (fetched): https://about.codecov.io/security-update/
- CISA npm alert 2025-09-23 (confirmed via search): https://www.cisa.gov/news-events/alerts/2025/09/23/widespread-supply-chain-compromise-impacting-npm-ecosystem
- Unit 42, Monitoring npm supply chain attacks, updated 2026-07-15 (fetched): https://unit42.paloaltonetworks.com/monitoring-npm-supply-chain-attacks/
- Wiz, Shai-Hulud 2.0: https://www.wiz.io/blog/shai-hulud-2-0-ongoing-supply-chain-attack
- Datadog Security Labs, axios: https://securitylabs.datadoghq.com/articles/axios-npm-supply-chain-compromise/
- CISA ED 21-01, SolarWinds: https://www.cisa.gov/news-events/directives/ed-21-01-mitigate-solarwinds-orion-code-compromise
- CrowdStrike, SUNSPOT: https://www.crowdstrike.com/blog/sunspot-malware-technical-analysis/
- Mandiant, 3CX: https://cloud.google.com/blog/topics/threat-intelligence/3cx-software-supply-chain-compromise
- Kaspersky, ShadowHammer: https://securelist.com/operation-shadowhammer/89992/
- Talos, CCleaner: https://blog.talosintelligence.com/avast-distributes-malware/
- Andres Freund, xz disclosure: https://www.openwall.com/lists/oss-security/2024/03/29/4
- npm, left-pad: https://blog.npmjs.org/post/141577284765/kik-left-pad-and-npm
- npm, event-stream: https://blog.npmjs.org/post/180565383195/details-about-the-event-stream-incident
- GitHub advisory, ua-parser-js: https://github.com/advisories/GHSA-pjwm-rvh2-c87w
- Sansec, polyfill.io: https://sansec.io/research/polyfill-supply-chain-attack
- CISA AA23-158A, MOVEit: https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-158a
- The Register, Notepad++ (2026-02-02): https://www.theregister.com/2026/02/02/notepad_plusplus_intrusion/
- The Register, Shai-Hulud 2.0 (2025-11-24) and PostHog (2025-11-28): https://www.theregister.com/2025/11/24/shai_hulud_npm_worm/ , https://www.theregister.com/2025/11/28/posthog_shaihulud/
- Help Net Security, Shai-Hulud wave one (2025-09-16): https://www.helpnetsecurity.com/2025/09/16/self-replicating-worm-hits-180-npm-packages-in-largely-automated-supply-chain-attack/

## Related

- [[Secure Auto-Update and Supply-Chain Safety]] - how to build the signed manifest and hardened pipeline these incidents call for
- [[Dependency and Supply-Chain Hygiene]] - lockfiles, audits, bots, SHA pins
- [[Auto-Update Options]] - Velopack, MSIX, channels and rollout
- [[Code Signing and SmartScreen]]
- [[Template - GitHub Actions Release Pipeline for a Windows App]]
- [[Configuration and Feature Flags]] - kill switches and staged config
- [[Security Mistakes, Incidents and Threat Model]]
- [[Backups and Disaster Recovery]]
- [[Postmortems - Security Breaches in Password Managers and Auth]]
- [[Postmortems - Outages, Data Loss and Bad Deploys]]
