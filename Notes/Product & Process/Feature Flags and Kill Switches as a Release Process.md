---
created: 2026-12-01
updated: 2026-12-01
tags: [product, process, feature-flags, kill-switch, release, rollout]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "How one person runs feature flags and kill switches as a release process rather than a library: flag types and their lifetimes, a flag registry with owners and expiry dates, a rollout ladder with go/no-go checks, kill-switch runbooks per platform (SaaS, Discord bot, Roblox, desktop, mobile, browser extension), store-policy and privacy limits side by side for UK / US / EU, a tested flag-audit script for CI, and worked examples for a mobile app and a browser extension."
use-when: ["planning how to release a risky feature to a few users first", "adding a kill switch before launch", "flags are piling up and nobody knows which are safe to delete", "deciding which flag tool or home-made approach fits a product", "checking whether remote flags break App Store, Play or Chrome Web Store rules", "writing the release section of a spec"]
stack: [typescript, python, openfeature, github-actions]
level: intermediate
verified: 2026-12-01
---

# Feature Flags and Kill Switches as a Release Process

> [!summary] TL;DR
> - **A flag is a decision you postpone from deploy time to run time.** Treat each one as a small project: a type, an owner, a rollout plan, and an **expiry date**. Most flags should live for **days to weeks**, not years.
> - **Five flag types:** release (hide unfinished work), experiment (A/B), ops/kill switch (turn off a risky path fast), permission/entitlement (who gets Pro), and config (tunable values). Only kill switches, ops toggles and permissions are allowed to be permanent.
> - **Rollout ladder:** internal → 1% → 10% → 50% → 100%, with written go/no-go checks (error rate, crash-free rate, support tickets, key metric) and a minimum soak time at each step. Then **remove the flag** within two releases.
> - **Every live product needs kill switches** on its riskiest paths (payments, sync, AI calls, notifications, anything that writes data) before launch. A kill switch that needs a store review to change is not a kill switch.
> - **Rules that limit flags:** Apple bars hidden or undocumented features in review (guideline 2.3.1) and downloaded executable code (2.5.2); Chrome Web Store bars remotely hosted code under Manifest V3 (config is fine, code isn't); UK/EU cookie and privacy rules apply when flags store identifiers on a device or target by personal data.
> - **Clean-up is part of the process:** a flag registry plus the audit script below in CI fails the build on expired, unused or unregistered flags.

## Use this note when

- A feature is risky enough that you want it on for a few users first.
- You are preparing for launch and have no way to switch a broken feature off without a release.
- The codebase has flags nobody remembers adding.
- You need to decide between a hosted flag service, OpenFeature with a provider, or a home-made JSON file.

Read instead:
- How to design the configuration and flag code inside an app (layers, typed config, evaluation in C# and TypeScript) → [[Configuration and Feature Flags]].
- Building your own flag and remote-config service (database, caching, API) → [[Feature Flag and Remote Config Service Backend]].
- Running statistically sound experiments with flags → [[Pricing Experiments and A-B Tests for a Solo Product]] and [[Analytics Crash Reporting and Experiments]].
- Staged rollouts in app stores and release rings → [[Roadmaps and Release Planning]] and [[Over-the-air Updates and Release Channels]].
- What to do when something is already broken → [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]].

## 1. Flag types and lifetimes

| Type | Purpose | Who sees it | Typical life | Default when flag service is down |
|---|---|---|---|---|
| **Release** | Merge unfinished work to main; reveal when ready | Internal, then rollout groups | 1–6 weeks | **Off** |
| **Experiment** | Compare variants (A/B, price test) | Random split | Length of the test (2–6 weeks) | Control variant |
| **Ops / kill switch** | Turn off an expensive or risky path quickly | Everyone (it's a switch) | Permanent | **On** for the feature (fail open) unless the feature is the danger, then off |
| **Permission / entitlement** | Pro features, beta testers, staff tools | Specific users or plans | Permanent | Last known entitlement (cached) |
| **Config** | Tunable values (rate limits, batch sizes, copy) | Everyone | Permanent | Safe built-in default |

Two rules follow from the table:

1. **Entitlements are not flags in the release sense.** Pro access belongs to the licensing or billing system ([[Licensing and Anti-Piracy]], [[Free vs Pro Feature Splits]]). Mixing paid access into a flag tool means a flag mistake gives away or removes paid features.
2. **Decide the failure default per flag** and write it in the registry. A release flag that defaults to "on" when the flag service times out turns an outage into a surprise launch.

## 2. The flag lifecycle

```
propose → register → build behind flag → internal → ladder (1% → 10% → 50% → 100%) → soak → remove code → delete flag
                                              │                       │
                                              └── kill / roll back ◄──┘ (any failed check)
```

| Step | What happens | Output |
|---|---|---|
| Propose | Spec says "ships behind flag `new-scheduler`" with type and rollout plan ([[One-Page Spec Template]]) | Spec release section |
| Register | Row in `flags.json` (or the flag tool) with owner, type, created, **expires**, default | Registry entry |
| Build | Code paths for on and off; tests for both | PRs with both branches tested |
| Internal | On for you and test accounts only | Dogfood notes |
| Ladder | Raise the percentage step by step with checks | Rollout log |
| Soak | 100% for one full usage cycle (a week for most products, a weekend for games) | Go to remove |
| Remove | Delete the off path and the flag check; release | Cleanup PR |
| Delete | Remove from registry/tool | Registry row closed |

### Flag registry (repo file)

```json
[
  {
    "key": "new-scheduler",
    "type": "release",
    "owner": "dev",
    "created": "2026-10-01",
    "expires": "2026-12-15",
    "default": false,
    "rollout": 100,
    "description": "Timezone-aware reminder scheduler (spec docs/specs/scheduler.md)",
    "kill_runbook": "docs/runbooks/scheduler.md"
  },
  {
    "key": "reminders-off",
    "type": "kill-switch",
    "owner": "dev",
    "created": "2026-06-01",
    "default": false,
    "rollout": 0,
    "description": "Stops all reminder sends. Use if reminders spam or misfire."
  }
]
```

Naming: lowercase kebab-case, describe the feature not the state (`new-scheduler`, not `enable-new-scheduler-v2-final`). Kill switches end in `-off` so their meaning is obvious at 2 a.m.

## 3. The rollout ladder with go/no-go checks

| Step | Audience | Minimum soak | Go if all hold |
|---|---|---|---|
| 0 | You and test accounts | Until your checklist passes | Acceptance criteria met on the real build |
| 1 | 1% (or 5–10 friendly beta users if total users are small) | 24 h | No new error types; error rate within +0.5 percentage points of control; no support tickets about it |
| 2 | 10% | 48 h | Crash-free sessions ≥ control − 0.2 pp; key metric not worse beyond noise |
| 3 | 50% | 72 h | Same, plus load/cost within budget (AI tokens, database writes) |
| 4 | 100% | One usage cycle | Support volume normal; no rollback in the period |
| 5 | Remove flag | Within 2 releases | Off path deleted, tests updated |

**Small products:** with 300 users, 1% is three people and tells you nothing. Use named cohorts instead: staff → beta channel → 25% → 100%, and lean on qualitative checks (beta feedback, logs read by hand). The sample-size maths in [[Pricing Experiments and A-B Tests for a Solo Product]] shows why percentages need volume.

**Bucketing must be sticky.** Hash `flagKey + userId` (or server id, device id) into 0–99 so the same user stays in the same group as the percentage rises; otherwise users flip between old and new behaviour, which looks like a bug. The audit script below includes a stable bucket function and checks its distribution.

**What to bucket by:**

| Product | Unit | Why |
|---|---|---|
| SaaS (B2B) | Workspace / organisation | Colleagues must see the same thing |
| SaaS (B2C), mobile | User account, or install id if signed out | Consistent per person |
| Discord bot | Guild (server) id | Everyone in a server sees the same command behaviour |
| Roblox game | Server (JobId) for gameplay, UserId for UI | Mixed rules in one server break fairness |
| Desktop tool | Install id (random GUID created on first run) | No account needed |
| Browser extension | Install id in `chrome.storage.local` | Same |

### Rollout log template

```markdown
## Rollout: new-scheduler
| Date | Step | % | Checks | Result | Notes |
|------|------|---|--------|--------|-------|
| 2026-11-03 | 0 | staff | Acceptance list | go | |
| 2026-11-05 | 1 | 1% | errors +0.1pp, 0 tickets | go | |
| 2026-11-07 | 2 | 10% | crash-free 99.6% vs 99.7% | go | |
| 2026-11-10 | 3 | 50% | DB writes +4% | go | |
| 2026-11-13 | 4 | 100% | 1 ticket (timezone label) | go | fixed copy |
| 2026-12-01 | 5 | remove | PR #318 | done | |
```

## 4. Kill switches: design and runbooks

A kill switch is an ops flag that disables one risky path without a release. Design rules:

| Rule | Detail |
|---|---|
| Name the danger, not the feature | `ai-summaries-off`, `payments-checkout-off`, `push-sends-off` |
| Fast to flip | Changing it takes under a minute from a phone (flag tool dashboard, admin command, config file in object storage) |
| Fast to take effect | Clients poll or receive pushes within minutes; servers read on each request or with a short cache (≤ 60 s) |
| Graceful off state | Clear message ("Summaries are paused while we fix an issue"), no crashes, no data loss |
| Tested | Flip it in staging once per release cycle; flip it in production once before launch |
| Logged | Every change recorded with who, when, why (audit log; see [[Audit Logs and Activity Feeds for B2B Apps]]) |
| Documented | Runbook says when to flip it and what users see |

**Where kill switches belong first** (add them before launch):

| Product | Kill switches to have on day one |
|---|---|
| SaaS / web app | Checkout, signup, outbound email, AI calls, imports, any webhook consumer |
| Discord bot | Each automated action that touches many servers (auto-moderation, scheduled posts, DMs), premium SKU purchase flow |
| Roblox game | Trading, shop purchases of new items, a new event, any new remote that writes data |
| Desktop tool | Auto-update channel, cloud sync, telemetry upload, licence server check (with offline grace) |
| Mobile app | New paywall, push campaigns, sync, any server-driven content |
| Browser extension | Content-script features on specific sites (per-domain off list), sync, AI calls |

### Kill-switch runbook template

```markdown
# Runbook: ai-summaries-off

When to flip: AI provider errors > 20% for 10 min; cost per hour > 3× normal; harmful output reported.
How: Flag dashboard → ai-summaries-off → ON (or `/admin flag set ai-summaries-off true` in the ops server).
Takes effect: servers within 60 s; desktop clients on next poll (≤ 15 min).
Users see: "Summaries are paused while we fix an issue. Your notes are safe."
After flipping: post status update (template in INCIDENT.md); open incident if SEV2+.
To restore: confirm root cause fixed in staging; flip OFF for 10% via the release flag first, then 100%.
```

### Per-platform mechanics

| Platform | How flags reach the code | Kill-switch latency | Notes |
|---|---|---|---|
| **SaaS / server** | Flag tool SDK or a table read with a short in-memory cache | Seconds | Use OpenFeature so you can switch providers later |
| **Discord bot** | Database table keyed by flag (and optionally guild id), cached 30–60 s; admin slash command in your private ops server | Under a minute | Restrict the admin command to your user id and ops guild; log every change ([[Discord Bot Security, Permissions and Abuse Prevention]]) |
| **Roblox** | Server reads a config from a DataStore or a published ModuleScript on server start, and listens on MessagingService for live changes | Seconds to minutes (new servers immediately) | Never let clients read or set flags; evaluate on the server. Check current DataStore and MessagingService limits before polling |
| **Desktop (Windows/macOS)** | Signed JSON config fetched from your CDN on start and every 15–60 min; cached on disk with a last-known-good copy | Minutes | Sign the config (Ed25519, as for licences) so a hijacked CDN can't flip switches ([[Licensing and Anti-Piracy]]) |
| **Mobile** | Remote config service or your own endpoint; fetched on launch with a short minimum interval for kill switches | Minutes (next fetch) | Without remote config, a fix waits for store review; OTA updates help for JS bundles ([[Over-the-air Updates and Release Channels]]) |
| **Browser extension** | Service worker fetches a JSON config; stores in `chrome.storage.local` | Minutes | Config values only; no remote code under Manifest V3 |

### Minimal provider-agnostic evaluation (TypeScript with OpenFeature)

Not run — check before use. OpenFeature is a vendor-neutral flag API (a CNCF project); check package names and current API on openfeature.dev. This uses the in-memory provider for tests; swap in your provider in production.

```ts
// src/flags.ts
import { OpenFeature, InMemoryProvider } from "@openfeature/server-sdk";

// Defaults live in code so an outage of the flag service never surprises users.
export const FLAG_DEFAULTS = {
  "new-scheduler": false,      // release flag: off when unknown
  "reminders-off": false,      // kill switch: features run unless explicitly killed
  "ai-summaries-off": false,
} as const;

export type FlagKey = keyof typeof FLAG_DEFAULTS;

export async function initFlags(provider = new InMemoryProvider({
  "new-scheduler": {
    variants: { on: true, off: false },
    defaultVariant: "off",
    disabled: false,
  },
})) {
  await OpenFeature.setProviderAndWait(provider);
}

const client = OpenFeature.getClient("app");

export async function isOn(key: FlagKey, targetingKey: string, attrs: Record<string, string> = {}) {
  return client.getBooleanValue(key, FLAG_DEFAULTS[key], { targetingKey, ...attrs });
}

// usage in a Discord command handler:
// if (await isOn("reminders-off", "global")) return interaction.reply({ content: "Reminders are paused while we fix an issue.", ephemeral: true });
// if (await isOn("new-scheduler", interaction.guildId!)) return scheduleV2(...); else return scheduleV1(...);
```

### Signed remote config for a desktop tool (C#)

Not run — check before use. Verifies an Ed25519 signature over the config bytes before trusting them; keeps the last good copy. Uses NSec (`NSec.Cryptography`); check the current package API.

```csharp
using System.Net.Http;
using System.Text.Json;
using NSec.Cryptography;

public sealed record RemoteFlags(Dictionary<string, bool> Flags, DateTimeOffset IssuedAt);

public static class RemoteConfig
{
    // Public key only; the private key stays in your release pipeline's secret store.
    private static readonly byte[] PublicKeyBytes = Convert.FromBase64String("YOUR_PUBLIC_KEY_BASE64");
    private static readonly string CachePath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MyTool", "flags.json");

    public static async Task<RemoteFlags> LoadAsync(HttpClient http, CancellationToken ct)
    {
        try
        {
            var body = await http.GetByteArrayAsync("https://cdn.example.com/flags.json", ct);
            var sig = Convert.FromBase64String(await http.GetStringAsync("https://cdn.example.com/flags.json.sig", ct));
            var key = PublicKey.Import(SignatureAlgorithm.Ed25519, PublicKeyBytes, KeyBlobFormat.RawPublicKey);
            if (!SignatureAlgorithm.Ed25519.Verify(key, body, sig))
                throw new InvalidDataException("Bad signature");

            var flags = JsonSerializer.Deserialize<RemoteFlags>(body)!;
            if (flags.IssuedAt < DateTimeOffset.UtcNow.AddDays(-30))
                throw new InvalidDataException("Stale config");   // blocks replay of an old file

            Directory.CreateDirectory(Path.GetDirectoryName(CachePath)!);
            await File.WriteAllBytesAsync(CachePath, body, ct);   // last-known-good
            return flags;
        }
        catch (Exception) when (File.Exists(CachePath))
        {
            return JsonSerializer.Deserialize<RemoteFlags>(await File.ReadAllBytesAsync(CachePath, ct))!;
        }
        catch (Exception)
        {
            return new RemoteFlags(new(), DateTimeOffset.MinValue);   // code defaults apply
        }
    }
}
```

Note: `PublicKey` here is NSec's `PublicKey` type; the raw key bytes live in `PublicKeyBytes`. The cached file was verified when first downloaded; if you worry about local tampering, store and re-verify the signature too.

## 5. Choosing a flag tool

Prices and free tiers change often; all **unverified** as of 2026-12-01, check each vendor's pricing page.

| Option | Good for | Trade-offs |
|---|---|---|
| **JSON file in the repo + redeploy** | Server apps with fast deploys; first product | Kill switch speed = deploy speed |
| **Database table + admin command/page** | Discord bots, small SaaS | You build the UI, audit log and caching ([[Admin Back-Office]]) |
| **Signed JSON on a CDN** | Desktop tools, extensions | Must sign and version it; polling latency |
| **OpenFeature + a provider (flagd, a hosted vendor)** | Anything that may grow; avoids lock-in | One more dependency |
| **Hosted flag services** (LaunchDarkly, Unleash, PostHog, GrowthBook, Flagsmith, ConfigCat, Statsig) | Experiments, targeting, audit logs out of the box | Cost per seat or per request; data leaves your servers; check DPA and data region |
| **Platform remote config** (Firebase Remote Config, platform-specific) | Mobile apps | Tied to a vendor; check consent needs for its identifiers |
| **Self-hosted open source** (Unleash, Flagsmith, GrowthBook, flagd) | Privacy-sensitive products, EU data residency | You run and back it up |

Decision guide:

| If… | Then |
|---|---|
| One server app, deploys in under 5 minutes, no experiments | Flags in config + kill switches in a DB table |
| Mobile app (store review delays fixes) | Remote config from day one, with code defaults |
| You plan A/B tests on pricing or onboarding | A tool with experiment analysis, or flags + your own analysis ([[Pricing Experiments and A-B Tests for a Solo Product]]) |
| EU customers and strict data rules | Self-hosted or EU-region vendor; evaluate server-side; avoid sending personal data to the flag service |
| Several products | One flag service shared across products, with a project per product ([[Running Multiple Products - Portfolio Planning for One Person]]) |

## 6. Store policies, privacy and law (UK / US / EU)

Not legal advice.

| Topic | UK | US | EU |
|---|---|---|---|
| **Storing an install id or flag cookie on a device** | PECR: storage/access needs consent unless strictly necessary; the Data (Use and Access) Act 2025 added exceptions (e.g. some analytics and service-improvement uses) and raised PECR fines to GDPR level (in force from early 2026; check ICO guidance) | No general federal consent rule for device storage; state privacy laws (e.g. California CCPA/CPRA) cover sale/sharing and targeting; disclose in the privacy policy | ePrivacy Directive Art. 5(3): consent unless strictly necessary for a service the user asked for. A kill switch fetch with no identifier is usually fine; per-user experiment bucketing via a stored id usually needs consent or a strict-necessity argument |
| **Targeting flags by personal data** (country, age, plan, behaviour) | UK GDPR: lawful basis, minimisation; don't send more to a vendor than needed | Sector and state laws; COPPA for under-13 data | GDPR: lawful basis, DPA with vendor, transfer rules for US vendors |
| **Price experiments via flags** | CMA and DMCC Act unfair-practice rules; personalised pricing must not mislead | FTC Act s.5 (unfair/deceptive); some states regulate algorithmic pricing disclosure | Omnibus Directive: tell consumers when a price is personalised by automated decision |
| **Children** | ICO Age Appropriate Design Code: high-privacy defaults, no nudges | COPPA | GDPR Art. 8 and DSA minors' protections |

| Store / platform | Rule that touches flags (check current text) |
|---|---|
| **Apple App Store** | 2.3.1: no hidden, dormant or undocumented features; features must be reviewable. 2.5.2: apps may not download or execute code that changes features. Server-side flags that turn reviewed features on/off are common; turning on a *new, unreviewed* feature after approval is the risk. Describe flagged features in review notes |
| **Google Play** | Device and Network Abuse policy: no downloading executable code from outside Play (JavaScript in a WebView is the usual exception); hidden behaviour that differs from the listing is a deceptive-behaviour issue |
| **Chrome Web Store (MV3)** | No remotely hosted code; JSON config that switches bundled code paths is allowed. Listing must describe features |
| **Roblox** | Experience guidelines and monetisation rules apply to whatever a flag reveals; paid random items need odds shown ([[Monetisation Policy, Safety and Age Rules]]) |
| **Discord** | Developer Policy: commands and behaviour must match what users and server admins authorised; privileged data needs justification |

## 7. Flag hygiene: the audit script for CI

Run on 2026-12-01 with Python 3.15.0 against the sample registry and code shown; output below. It finds flags that are **expired**, **missing an expiry**, **unused** in code, or **used but unregistered**, prints a cleanup hint for flags at 100%, and checks that the bucket function is stable and even. Exit code 1 fails CI.

```python
#!/usr/bin/env python3
"""Audit feature flags: registry vs code, expiry dates, rollout bucketing.

Usage:
  python flag_audit.py flags.json src/ --today 2026-12-01
Exit code 1 if any flag is expired, unregistered or unused (for CI).

flags.json: [{"key": "new-scheduler", "type": "release", "owner": "dev",
              "created": "2026-10-01", "expires": "2026-12-15", "rollout": 100}]
"""
import argparse
import datetime as dt
import hashlib
import json
import pathlib
import re
import sys

# Matches isEnabled("key"), flag("key"), getFlag('key'), Flags.IsOn("key")
CALL = re.compile(r"""(?:isEnabled|flag|getFlag|IsOn|isOn)\(\s*["']([a-z0-9][a-z0-9-]*)["']""")
CODE_EXT = {".ts", ".tsx", ".js", ".mjs", ".py", ".cs", ".luau", ".lua", ".kt", ".swift", ".dart"}
PERMANENT = {"kill-switch", "ops", "permission"}  # types allowed to live forever


def bucket(flag_key: str, unit_id: str) -> int:
    """Stable 0-99 bucket: same user + same flag always lands in the same bucket."""
    h = hashlib.sha256(f"{flag_key}:{unit_id}".encode()).digest()
    return int.from_bytes(h[:4], "big") % 100


def scan(root: pathlib.Path):
    found = {}
    for p in root.rglob("*"):
        if p.suffix in CODE_EXT and p.is_file():
            for n, line in enumerate(p.read_text(encoding="utf-8", errors="ignore").splitlines(), 1):
                for key in CALL.findall(line):
                    found.setdefault(key, []).append(f"{p}:{n}")
    return found


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("registry")
    ap.add_argument("src")
    ap.add_argument("--today", default=dt.date.today().isoformat())
    a = ap.parse_args()
    today = dt.date.fromisoformat(a.today)

    flags = {f["key"]: f for f in json.loads(pathlib.Path(a.registry).read_text(encoding="utf-8"))}
    used = scan(pathlib.Path(a.src))
    problems = 0

    for key, f in sorted(flags.items()):
        exp = f.get("expires")
        if f["type"] not in PERMANENT:
            if not exp:
                print(f"NO-EXPIRY  {key} ({f['type']}) needs an expires date"); problems += 1
            elif dt.date.fromisoformat(exp) < today:
                print(f"EXPIRED    {key} expired {exp}; remove it (rollout {f.get('rollout')}%)"); problems += 1
            elif f.get("rollout") == 100:
                print(f"CLEANUP    {key} is at 100%; schedule removal before {exp}")
        if key not in used:
            print(f"UNUSED     {key} is in the registry but not in code"); problems += 1
    for key, where in sorted(used.items()):
        if key not in flags:
            print(f"UNREGISTERED {key} used at {where[0]}"); problems += 1

    # Show bucketing is stable and roughly even for a 10% rollout
    sample = [bucket("new-scheduler", f"user-{i}") for i in range(10_000)]
    share = sum(b < 10 for b in sample) / len(sample)
    print(f"\nbucket check: 10% rollout reaches {share:.1%} of 10,000 sample users; "
          f"user-42 -> bucket {bucket('new-scheduler', 'user-42')} (stable across runs)")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
```

Sample input: a registry with `new-scheduler` (release, 100%, expires 2026-12-15), `ai-summaries` (experiment, expired 2026-11-15), `reminders-off` (kill switch), `beta-dashboard` (release, no expiry, not used in code); and a source file that also calls an unregistered `old-export`. Output (2026-12-01):

```text
EXPIRED    ai-summaries expired 2026-11-15; remove it (rollout 50%)
NO-EXPIRY  beta-dashboard (release) needs an expires date
UNUSED     beta-dashboard is in the registry but not in code
CLEANUP    new-scheduler is at 100%; schedule removal before 2026-12-15
UNREGISTERED old-export used at src\app.ts:4

bucket check: 10% rollout reaches 9.8% of 10,000 sample users; user-42 -> bucket 55 (stable across runs)
exit=1
```

GitHub Actions step (not run — check before use):

```yaml
- name: Flag audit
  run: python -I tools/flag_audit.py flags.json src
```

The regex only finds string-literal keys in the listed call shapes; adapt `CALL` to your codebase's helper names. Keys built dynamically (`"exp-" + name`) are invisible to it; ban them in the conventions file.

## 8. Flags in the spec and with AI agents

Add a release section to every spec ([[One-Page Spec Template]]):

```markdown
## Release
- Flag: `new-scheduler` (release, default off, expires 2026-12-15)
- Bucketing unit: guild id
- Ladder: staff → 1% → 10% → 50% → 100%, checks per docs/release-checks.md
- Kill switch: `reminders-off` (existing); runbook docs/runbooks/scheduler.md
- Removal: PR to delete V1 path scheduled for the release after 100%
```

Agent rules (put in CLAUDE.md or AGENTS.md):

```text
- New features ship behind a release flag registered in flags.json with an expires date.
- Use isOn(key, unitId) from src/flags.ts; never read flags any other way; never build keys dynamically.
- Write tests for BOTH flag states.
- Never default a release flag to true.
- When asked to remove a flag: delete the off path, the flag check, its tests for the off state, and the registry row, in one PR.
```

## What great looks like

- [ ] Every flag has a type, owner, default, and (unless permanent) an expiry date in a registry.
- [ ] The default for each flag is chosen deliberately and tested with the flag service unreachable.
- [ ] Bucketing is sticky and uses the right unit (org, guild, server, install).
- [ ] Each rollout step has written checks and a minimum soak; the rollout log is kept.
- [ ] Kill switches exist for payments, data writes, AI calls, notifications and sync before launch, and each has a runbook.
- [ ] Kill switches take effect within minutes and have been flipped once in production on purpose.
- [ ] Flag changes are logged with who, when, why.
- [ ] CI fails on expired, unused or unregistered flags.
- [ ] Flags reach 100% and are removed within two releases.
- [ ] Flagged features are described in store review notes; no remote code.
- [ ] Device identifiers used for bucketing are covered by consent or a documented strict-necessity basis where UK/EU rules apply.

## Worked example 1: a habit-tracker mobile app (Expo) launching a new sync engine

**Context.** An Expo habit tracker with ~8,000 monthly users on iOS and Android, rebuilding cloud sync. Store review means a bad build can take a day or more to replace; OTA updates can patch JavaScript but not native modules.

**Plan.**
- Release flag `sync-v2` (default off, bucket by account id, expires 2027-02-01).
- Kill switch `sync-off` (stops all sync; app works offline; banner "Sync is paused, your habits are saved on this phone").
- Remote config endpoint on the app's own API with a 5-minute minimum fetch interval for kill switches, 12 hours for others; defaults compiled into the app.

**Store and privacy checks.** Review notes describe sync v2 as part of the reviewed build ("rolled out gradually via server configuration"). Bucketing uses the account id the user already created; no new device identifier, so no extra consent prompt in the UK/EU. US: privacy policy updated to mention gradual rollouts.

**Ladder.** Staff (3 devices, one week) → 1% (80 users, 48 h, watched by hand) → 10% (72 h) → 50% → 100% over 19 days. At 10%, conflict errors doubled for users with two devices: `sync-v2` dropped back to 1% within 10 minutes using the dashboard, fixed in an OTA update, then resumed.

**Cleanup.** V1 sync code removed in the next native release; `sync-v2` deleted from the registry; `sync-off` stays as a permanent kill switch. The flag audit runs in EAS build CI.

## Worked example 2: a browser extension with a site-specific feature

**Context.** A Chrome/Firefox/Edge extension that adds a reading-time badge and an AI summary button to article pages. Sites change their HTML without warning; when they do, the content script can break page layouts, which produces one-star reviews within hours.

**Flags.**
- Kill switch per domain: `content-off-domains` (config list) so one broken site can be switched off without touching others.
- Kill switch `ai-summary-off` for AI provider outages or cost spikes ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).
- Release flag `summary-v2-prompt` for a new summary prompt (bucket by install id, expires in 4 weeks).

**Mechanics.** The service worker fetches `https://cdn.example.com/ext-config.json` (signed) on startup and every 30 minutes with `chrome.alarms`; stores it in `chrome.storage.local`; content scripts read it before injecting. No code is fetched, only values, so it stays inside Manifest V3 remote-code rules.

**Privacy.** The install id used for bucketing is random and never sent anywhere except as a hash in the summary request; the privacy policy and the store's data-use disclosure say so. For UK/EU users, bucketing for an experiment is the only non-essential use; the extension asks once on the options page whether to "help test new features", and users who say no get the stable variant.

**Incident drill.** A major news site redesigned its article template; the badge overlapped headlines. Adding the domain to `content-off-domains` fixed it for all users in under 30 minutes, and a selector fix shipped in the next store release ([[Browser Extensions Build Guide]]).

## Common AI mistakes

| Mistake | Why it's wrong | Do instead |
|---|---|---|
| Adding a flag with no expiry or owner | Flags become permanent clutter | Registry row with expiry; CI audit |
| Defaulting release flags to true | Flag service outage = surprise launch | Default off; test with service unreachable |
| Random (non-sticky) bucketing per request | Users flip between variants | Hash flag key + unit id |
| Bucketing a Discord bot by user | Same server sees mixed behaviour | Bucket by guild id |
| Evaluating flags on a Roblox client | Exploiters can flip them | Evaluate on the server only |
| Shipping remote JavaScript "as a flag" in an extension | Violates MV3 remote-code rules | Config values only; code ships in the package |
| Using the flag tool for Pro entitlements | A flag mistake gives away or removes paid features | Entitlements in licensing/billing |
| Leaving the old code path after 100% | Dead code doubles maintenance | Removal PR within two releases |
| Testing only the "on" path | The off path breaks silently and the kill switch fails when needed | Tests for both states |
| Sending emails, names or full profiles to a hosted flag service | Unnecessary personal data transfer | Send an opaque id plus minimal attributes |

## FAQ

**How many flags is too many?**
For one person, more than about 5–10 non-permanent flags at once means you are running too many rollouts in parallel. Finish and remove some before starting more.

**Do I need flags if I deploy many times a day?**
Release flags matter less; kill switches still matter, because a deploy takes minutes and a kill switch takes seconds, and clients (desktop, mobile, extensions) don't update instantly.

**Can I use flags for a staged store rollout instead of the store's own staged rollout?**
Use both. The store's staged rollout limits who gets the new binary; flags limit who gets the new behaviour inside it, and can be reversed without a new build.

**Is a flag that turns on a paid feature for a trial a dark pattern?**
Not by itself. It becomes one if the trial converts to a charge without clear consent or if prices shown differ without disclosure ([[Dark Patterns and Ethical Monetization]]).

**How do I flag a database migration?**
You don't flag the migration itself; use parallel change (expand schema, write to both, read from new behind a flag, contract) as in [[Technical Debt Budgeting and Refactoring Plans for Solo Products]].

**What about Roblox live events?**
Schedule them with server-side time checks and a kill flag per event; test in a private server first ([[Analytics, Live Ops and Events]]).

**Should kill switches fail open or closed?**
Per feature: for a payment path or anything that could harm users, fail closed (feature off if config can't be read). For core features, fail open (feature on) and rely on last-known-good config.

## Pitfalls

- **Flag debt:** dozens of stale flags. Fix: expiry dates, CI audit, removal PRs scheduled with the rollout.
- **Combinatorial bugs** when two flags interact. Fix: limit concurrent flags in one area; test known combinations.
- **Kill switch never tested.** Fix: flip it in production before launch and in staging every release.
- **Config served without signature** to desktop/extension clients. Fix: sign and verify; reject stale files.
- **Percentages on tiny user bases.** Fix: named cohorts and qualitative checks.
- **Flag evaluation on every frame or loop iteration** (games). Fix: read once per session/round and cache.
- **Hidden features in mobile review.** Fix: document flagged features in review notes.

## Unverified / changes fast

- Hosted flag tool prices and free tiers: not checked this session.
- OpenFeature package names (`@openfeature/server-sdk`, `InMemoryProvider`, `setProviderAndWait`) and NSec API shapes: from general knowledge; check current docs.
- Apple guideline numbers 2.3.1 and 2.5.2 and Google Play's Device and Network Abuse wording: from general knowledge of the 2025–2026 texts; re-read before submission.
- UK Data (Use and Access) Act 2025 PECR changes: fines up to £17.5m or 4% of turnover and new cookie exceptions reported in force from early February 2026 by several law firms; exact commencement of each cookie exception **not confirmed on legislation.gov.uk**.
- Roblox DataStore/MessagingService limits change; check the Creator Hub before polling designs.

## Real-world references

- OpenFeature specification and SDKs (openfeature.dev), a CNCF project.
- Pete Hodgson, "Feature Toggles (aka Feature Flags)" on martinfowler.com (2017): release, experiment, ops and permission toggles.
- *Accelerate* (Forsgren, Humble, Kim, 2018) on trunk-based development and deploy frequency.
- Real failures where a missing kill switch or bad rollout hurt: [[Postmortems - Outages, Data Loss and Bad Deploys]].
- App and store rules: [[Platform Policies and Guidelines Directory]].

## Sources

- Flag audit script: run locally 2026-12-01 (Python 3.15.0) on the sample data shown.
- Law-firm summaries of the UK Data (Use and Access) Act 2025 PECR changes (Lewis Silkin 2026-02-09, HSF Kramer 2026, Mayer Brown 2025-06) — fines and commencement, checked 2026-12-01 via search summaries.
- martinfowler.com/articles/feature-toggles.html — toggle categories (general knowledge, not re-fetched).
- Apple App Review Guidelines, Google Play policy centre, Chrome Web Store MV3 remote-code rules — general knowledge, not re-fetched this session.

## Related

- [[Configuration and Feature Flags]] · [[Feature Flag and Remote Config Service Backend]] · [[Over-the-air Updates and Release Channels]]
- [[Roadmaps and Release Planning]] · [[Running a Beta Programme End to End]] · [[Finishing, Shipping and Killing Projects]]
- [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]] · [[Pricing Experiments and A-B Tests for a Solo Product]]
- [[Technical Debt Budgeting and Refactoring Plans for Solo Products]] · [[Sunsetting a Single Feature - Deprecation Without Losing Users]] · [[Platform Risk - Surviving API, Policy and Store Changes]]
- [[Product & Process MOC]]
