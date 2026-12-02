---
created: 2026-12-01
updated: 2026-12-01
tags: [product, process, incidents, on-call, postmortem, status-page]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "A complete incident process for one person running a live app, SaaS, Discord bot, Roblox game, extension or desktop tool: severity levels with product-type examples, detection sources, a first-15-minutes runbook (mitigate before fixing), rollback paths per platform, status-update templates and timing, breach and vulnerability reporting duties side by side for UK / US / EU (72-hour GDPR, US state laws, EU Cyber Resilience Act reporting from 2026-09-11), a blameless postmortem template, a tested timeline script and a Discord status-post helper."
use-when: ["setting up how to handle outages before launch", "something is broken in production right now", "writing a status update or incident announcement", "deciding whether an incident must be reported to a regulator", "writing a postmortem after an outage, bad release or data bug"]
stack: [python, typescript, discord, github-actions]
level: intermediate
verified: 2026-12-01
---

# Incident Management for Solo Products - Severity, Status Updates and Postmortems

> Breach-notification rows are a summary, not legal advice. If personal data may be involved, read your regulator's guidance the same day.

> [!summary] TL;DR
> - **An incident is anything that stops users getting the core job done, loses or exposes data, or takes money wrongly.** Decide severity in the first five minutes: **SEV1** (core job down for most users, data loss/exposure, wrong charges), **SEV2** (a major feature broken or many users affected), **SEV3** (minor, workaround exists).
> - **Mitigate first, fix second.** Roll back, disable the feature with a flag, pause the job, or halt the staged rollout. Root cause can wait until users are safe.
> - **Communicate early and on a schedule:** first public update within ~15–30 minutes of confirming a SEV1/SEV2, then every 30–60 minutes with a "next update by" time, even if nothing changed.
> - **Data incidents have legal clocks:** UK and EU GDPR require notifying the regulator within **72 hours** of becoming aware of a reportable personal-data breach; US states each have breach laws with different timelines; the EU **Cyber Resilience Act** requires reporting actively exploited vulnerabilities in products with digital elements from **2026-09-11** (24-hour early warning).
> - **Write a blameless postmortem** for every SEV1/SEV2 within a week: timeline, impact, causes, what went well, action items with owners and dates. The timeline script below turns a raw log into the table and the four key times.
> - **Prepare before launch:** monitoring, a status page, rollback steps per platform, templates and a contact list. During an incident, nobody writes good copy from scratch.

## Use this note when

- A product is about to go live and has no incident plan.
- Something is broken now (jump to section 4).
- You need to tell users or a regulator about a problem.

Read instead:
- Monitoring, logs, uptime checks and alerting set-up → [[Observability Logs Metrics Traces and Uptime]].
- Backups and restore drills → [[Backups and Disaster Recovery]].
- Rollback runbook for a release → [[Finishing, Shipping and Killing Projects]] (rollback section).
- Security incidents in security apps (threat model, CRA) → [[Security Mistakes, Incidents and Threat Model]].
- Bug triage for non-urgent issues → [[Bug Triage Repro and Crash Dumps]].
- Real outage stories → [[Postmortems - Outages, Data Loss and Bad Deploys]].

## 1. Severity levels

| Level | Definition | Response | Public comms |
|---|---|---|---|
| **SEV1** | Core job down for most users; data loss or exposure; wrong charges; security exploit in the wild | Drop everything; mitigate now; updates every 30 min | Status page + all channels within ~15–30 min |
| **SEV2** | Major feature broken, a large group affected, or degraded performance making the product hard to use | Same day; mitigate within hours | Status page + main channel; updates every 60 min |
| **SEV3** | Minor feature broken, workaround exists, few users | Next working session | Changelog / known-issues note |
| **SEV4** | Cosmetic | Backlog | None |

Examples by product type:

| Product | SEV1 | SEV2 | SEV3 |
|---|---|---|---|
| SaaS / web app | Site down, login broken, data shown to the wrong account | Billing page errors, exports failing | One integration flaky |
| Discord bot | Bot offline in all servers; moderation actions hitting wrong users | Reminders not firing; one shard down | One slash command error |
| Roblox game | Data loss on save; game-breaking exploit; purchases not granted | One server region broken; event not starting | UI glitch |
| Desktop tool | Update crashes on start for most users; licence check locks out paid users | Feature broken on Windows 10 only | Tray icon blurry at 150% |
| Browser extension | Update breaks pages users rely on; permissions misuse | Sync failing | Options page layout |
| Mobile app | Crash on launch after update; subscription not unlocking | Push notifications not arriving | One screen misaligned |

Rule: when unsure between two levels, choose the higher one. Downgrading later is cheap.

## 2. Before launch: be ready

| Prepare | Detail |
|---|---|
| **Detection** | Uptime checks on core endpoints; error tracking (crash reports for desktop/mobile); alert on error-rate spikes; a support inbox filter for "down", "not working", "charged twice" |
| **Status page** | Hosted status page or a pinned status channel; components per product/feature |
| **Rollback paths** | Written for each platform (section 5), tested once |
| **Kill switches** | Feature flags or remote config to disable risky features without a release |
| **Templates** | Status updates, Discord/email announcements, in-app banner text, regulator checklist |
| **Access** | Hosting, DNS, store consoles, payment provider and Discord developer portal reachable from a phone; recovery codes stored safely |
| **Contacts** | Hosting support, payment provider support, platform support links, a lawyer/DPO contact if you process personal data |
| **Data map** | What personal data you hold, where, and who your processors are (needed for breach decisions) |

## 3. Detection sources

| Source | Good at | Weak at |
|---|---|---|
| Uptime monitor (HTTP checks) | Total outages | Partial failures (the server answers but the job fails) |
| Error tracking / crash reporting | New exceptions after a release | Silent wrong results |
| Synthetic checks (scripted user journey) | "Can a user actually do X?" | Setup effort |
| Job heartbeats (cron/queue reports in) | Background jobs that stop | — |
| Support tickets and community | Real impact, wrong-result bugs | Slow, noisy |
| Store reviews | Mobile/desktop regressions | Very slow |
| Payment provider dashboards | Failed or double charges | Not product errors |

The Discord bot example later was detected by support tickets 39 minutes after the bad deploy, because the uptime check only tested that the bot was online. A **heartbeat on the reminders job** would have caught it in minutes.

## 4. The first 15 minutes (runbook)

```markdown
# Incident runbook (copy into INCIDENT.md at the repo root)

0. Breathe. Start a log: `incident-YYYY-MM-DD.md`, one line per event with UTC time.
1. Confirm: reproduce or see evidence (errors, tickets, metrics). Note the start time if known.
2. Severity: SEV1 / SEV2 / SEV3 using the table. Write it in the log.
3. Stop the bleeding (pick the fastest safe option):
   - Roll back the last release (section 5)
   - Turn off the feature flag / kill switch
   - Pause the background job or queue consumer
   - Halt a staged rollout
   - Put the service in read-only / maintenance mode
4. First public update (SEV1/SEV2): what's affected, what still works, next update time.
5. Check data: is any personal data lost, exposed or altered? If yes or unsure → section 7 now.
6. Check money: wrong or double charges? Pause billing jobs; note affected customers.
7. Then diagnose the cause. Keep logging.
8. Resolve when users are fine for 30+ minutes; post the resolved update.
9. Schedule the postmortem within 7 days.
```

Doing this alone:
- You hold every role: incident lead, fixer and communicator. Use a timer: every 30 minutes, stop and post an update.
- If you are not reachable for long periods (day job, school), say so on the status page and support page: "Support and incident response: evenings UK time." Honest hours reduce pressure ([[Focus, Time and Burnout for Part-Time Devs]]).

## 5. Rollback paths by platform

| Platform | Fastest mitigation | Notes |
|---|---|---|
| Web app / SaaS | Redeploy the previous build; feature flag off | Database migrations: design them to be backward-compatible so code rollback is safe ([[Schema Design Indexes and Migrations]]) |
| Discord bot | Redeploy previous version; disable a command via config; unregister a broken slash command | Global command updates can take time to propagate; guild commands update faster |
| Roblox | Revert the place to a previous version in Studio/Creator Hub and publish; shut down servers to force the update | DataStore changes cannot be "rolled back" by reverting the place; use versioned data and backups ([[Roblox Development MOC]]) |
| Desktop app (own updater) | Point the update feed back to the previous version; publish a hotfix with a higher version | Clients that already updated need a new higher version, not a "downgrade" |
| Steam | Set the default branch back to the previous build in Steamworks | Fast; keep previous builds |
| Microsoft Store | Submit a fixed package; certification takes time | Pre-plan a hotfix path |
| Mobile (iOS) | Pause phased release; submit a fix with expedited review request | Phased release pause stops new automatic updates |
| Mobile (Android) | Halt the staged rollout in Play Console; release a fix | Halting stops further rollout; users who updated keep the bad version |
| Browser extension | Publish a fixed version; some stores offer rollback to a previous version (**check** current Chrome Web Store options) | Review times vary |
| Over-the-air updates (Expo) | Republish the previous update to the channel | See [[Over-the-air Updates and Release Channels]] |

## 6. Communicating

### Timing

| Severity | First update | Then | Resolved post | Postmortem summary |
|---|---|---|---|---|
| SEV1 | 15–30 min after confirming | Every 30 min | Yes | Public summary within a week |
| SEV2 | Within 1 hour | Every 60 min | Yes | Short summary if users noticed |
| SEV3 | Known-issues note | — | In changelog | No |

### Templates

Status page / Discord announcement (investigating):

```text
[Investigating] {Feature} is not working for some users.
What's affected: {who/what}. What still works: {what}.
We're investigating and will post the next update by {time UTC / local}.
```

Identified / mitigating:

```text
[Identified] The issue came from today's update ({version}). We've rolled it back.
{Feature} should start working again within {minutes}. {Any action users need to take, or "No action needed."}
Next update by {time}.
```

Resolved:

```text
[Resolved] {Feature} is working normally since {time}. {What happened in one sentence.}
{Impact: e.g. "Reminders scheduled between 18:02 and 19:12 UTC were sent late; all have now been delivered."}
Sorry for the disruption. A short write-up will follow by {date}.
```

Email to affected paying customers (billing incidents):

```text
Subject: We charged some customers twice on {date} — refunds issued

On {date} between {time} and {time}, a billing error charged {n} customers twice.
You were one of them. We've refunded the duplicate charge of {amount} today; banks usually show it within 5–10 days.
No card details were exposed. If you see anything else wrong, reply to this email.
```

Rules: say what is affected and what still works; give a next-update time; never guess the cause publicly; never blame a vendor without evidence; for data incidents, follow the legal rules on what to tell users.

## 7. Data and security incidents: reporting duties

| Duty | UK | US | EU |
|---|---|---|---|
| Personal data breach → regulator | UK GDPR: notify the ICO within **72 hours** of becoming aware, unless unlikely to result in a risk to people's rights and freedoms; record all breaches internally either way | No federal general rule; **every state** has a breach-notification law with its own definitions and timelines (some 30–60 days; some require notifying the state attorney general) | GDPR: notify the lead supervisory authority within **72 hours** unless unlikely to result in a risk; record all breaches |
| → affected people | Without undue delay if **high risk** to them | Per state law (often "without unreasonable delay" or a fixed number of days) | Without undue delay if **high risk** |
| Processor duties | If you are a processor for a business customer, tell them without undue delay | Contractual | Same as UK |
| Actively exploited vulnerability in a product with digital elements | UK PSTI Act covers connectable consumer products; software-only products mostly outside it | No equivalent general federal rule (sector rules apply) | **Cyber Resilience Act**: from **2026-09-11**, manufacturers must report actively exploited vulnerabilities and severe incidents: early warning within **24 hours**, notification within 72 hours, final report later, via the single reporting platform |
| Payment card data | PCI DSS via your provider | PCI DSS; card brand rules | PCI DSS |

Decision steps for a solo developer:
1. **Was personal data involved?** (emails, names, IPs, user content, Discord IDs, Roblox user IDs, payment data via your systems.) If no → normal incident.
2. **What happened to it?** Lost, altered, disclosed or accessed without authorisation → it is a breach.
3. **What is the risk to people?** Low (e.g. encrypted data, key safe) vs risk vs high risk (passwords, financial, sensitive data, large exposure).
4. **Record** it in a breach log in every case.
5. **Notify** the regulator within 72 hours if there is a risk (UK/EU); check each affected US state's law; tell people directly if the risk is high.
6. If you use an MoR or processor (Paddle, Stripe), card data is usually on their side; tell them if your systems were involved.

See [[GDPR and Data Protection for Small Apps]] and [[Security Mistakes, Incidents and Threat Model]] (CRA timelines for security apps).

## 8. The postmortem

Blameless means: focus on how the system allowed the failure, not on who made the mistake (even when "who" is you). The goal is changes that make the next incident less likely or less harmful.

```markdown
# Postmortem: {title} — {date} — SEV{n}

## Summary
One paragraph: what broke, for whom, for how long, how it was fixed.

## Impact
- Users affected: {number or %}
- Duration: {start} → {resolved} ({minutes})
- Money: {refunds, lost sales, credits issued}
- Data: {none / details and reporting decision}

## Timeline (UTC)
(paste the table from incident_timeline.py)

## Key times
Time to detect / acknowledge / mitigate / resolve; first public update after detection.

## Causes
- Trigger: {the change or event}
- Why it reached users: {missing test, no canary, no heartbeat}
- Why it took {n} minutes to detect: {monitoring gap}

## What went well
- …

## What went badly
- …

## Action items
| Action | Type (prevent / detect / mitigate / process) | Due | Status |
|---|---|---|---|

## Lessons for the vault
- Add to the matching "Errors and Fixes" note or checklist.
```

Good action items are specific and small ("Add heartbeat alert for reminders job, 10-minute threshold"), not vague ("Be more careful").

## 9. Code

### 9.1 Incident log → timeline and key times (Python)

Run on 2026-12-01 with Python 3.15.0; actual output below.

```python
"""Turn a raw incident log into a postmortem timeline and the four times that matter:
time to detect, acknowledge, mitigate and resolve. Python 3.10+, stdlib only.

Log format, one line per event (UTC, ISO 8601), a keyword in brackets:
2026-11-14T18:02Z [start] deploy 1.8.2 reaches 100% of servers
Keywords: start, detect, ack, mitigate, resolve, note, comms
"""
from datetime import datetime

def parse(text):
    events = []
    for line in text.strip().splitlines():
        ts, rest = line.split(" ", 1)
        kind = rest[rest.index("[") + 1 : rest.index("]")]
        what = rest[rest.index("]") + 1 :].strip()
        events.append((datetime.fromisoformat(ts.replace("Z", "+00:00")), kind, what))
    return sorted(events)

def minutes(a, b):
    return round((b - a).total_seconds() / 60)

def summary(events):
    first = {}
    for t, k, _ in events:
        first.setdefault(k, t)
    start = first["start"]
    out = {}
    for k, label in (("detect", "time to detect"), ("ack", "time to acknowledge"),
                     ("mitigate", "time to mitigate"), ("resolve", "time to resolve")):
        if k in first:
            out[label] = minutes(start, first[k])
    comms = [t for t, k, _ in events if k == "comms"]
    if comms:
        out["first public update after detect"] = minutes(first["detect"], comms[0])
    return out

def markdown(events):
    start = events[0][0]
    rows = ["| T+min | UTC | Type | What happened |", "|---|---|---|---|"]
    for t, k, what in events:
        rows.append(f"| {minutes(start, t)} | {t:%H:%M} | {k} | {what} |")
    return "\n".join(rows)

LOG = """
2026-11-14T18:02Z [start] Bot 1.8.2 deploy reaches all shards; reminders job uses new cron parser
2026-11-14T18:41Z [detect] Uptime check passes but 3 support tickets: reminders not firing
2026-11-14T18:47Z [ack] Developer acknowledges, opens incident channel, declares SEV2
2026-11-14T18:55Z [comms] Status post: reminders delayed, other commands fine, next update 19:30
2026-11-14T19:06Z [note] Cause found: timezone offset parsed as minutes, not hours
2026-11-14T19:12Z [mitigate] Rolled back to 1.8.1 on all shards; reminders resume
2026-11-14T19:30Z [comms] Update: fixed by rollback, missed reminders being replayed
2026-11-14T20:05Z [resolve] Missed reminders replayed (412), error rate normal for 30 min
"""

if __name__ == "__main__":
    ev = parse(LOG)
    print(markdown(ev))
    print()
    for k, v in summary(ev).items():
        print(f"{k}: {v} min")
```

```text
| T+min | UTC | Type | What happened |
|---|---|---|---|
| 0 | 18:02 | start | Bot 1.8.2 deploy reaches all shards; reminders job uses new cron parser |
| 39 | 18:41 | detect | Uptime check passes but 3 support tickets: reminders not firing |
| 45 | 18:47 | ack | Developer acknowledges, opens incident channel, declares SEV2 |
| 53 | 18:55 | comms | Status post: reminders delayed, other commands fine, next update 19:30 |
| 64 | 19:06 | note | Cause found: timezone offset parsed as minutes, not hours |
| 70 | 19:12 | mitigate | Rolled back to 1.8.1 on all shards; reminders resume |
| 88 | 19:30 | comms | Update: fixed by rollback, missed reminders being replayed |
| 123 | 20:05 | resolve | Missed reminders replayed (412), error rate normal for 30 min |

time to detect: 39 min
time to acknowledge: 45 min
time to mitigate: 70 min
time to resolve: 123 min
first public update after detect: 14 min
```

### 9.2 Post a status update to a Discord channel (TypeScript, Node 20+)

Not run — check before use. Uses a Discord **webhook URL from an environment variable** (never commit it). Works for a status channel in your support server.

```ts
// status-post.ts — usage: node status-post.js investigating "Reminders delayed" "Other commands work" "19:30 UTC"
type Phase = "investigating" | "identified" | "monitoring" | "resolved";

const COLOURS: Record<Phase, number> = {
  investigating: 0xe67e22, // orange
  identified: 0xf1c40f,    // yellow
  monitoring: 0x3498db,    // blue
  resolved: 0x2ecc71,      // green
};

async function postStatus(phase: Phase, title: string, detail: string, nextUpdate?: string) {
  const url = process.env.STATUS_WEBHOOK_URL;
  if (!url) throw new Error("Set STATUS_WEBHOOK_URL");
  const body = {
    username: "Status",
    allowed_mentions: { parse: [] }, // never ping @everyone by accident
    embeds: [{
      title: `[${phase[0].toUpperCase()}${phase.slice(1)}] ${title}`,
      description: detail + (nextUpdate && phase !== "resolved" ? `\n\nNext update by ${nextUpdate}.` : ""),
      color: COLOURS[phase],
      timestamp: new Date().toISOString(),
    }],
  };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Discord webhook failed: ${res.status} ${await res.text()}`);
}

const [phase, title, detail, next] = process.argv.slice(2);
postStatus(phase as Phase, title, detail ?? "", next).catch((e) => {
  console.error(e);
  process.exit(1);
});
```

### 9.3 Job heartbeat check (GitHub Actions schedule)

Not run — check before use. Fails (and emails the repo owner via GitHub's workflow-failure notification) when the job hasn't reported in for 15 minutes. Your job writes a timestamp to an endpoint such as `/health/reminders`.

```yaml
# .github/workflows/heartbeat.yml
name: heartbeat
on:
  schedule:
    - cron: "*/15 * * * *"   # GitHub may delay scheduled runs; use a real monitor for tight SLAs
  workflow_dispatch:
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - name: Check reminders heartbeat
        run: |
          last=$(curl -fsS "$HEALTH_URL" | jq -r '.lastRunUtc')
          age=$(( $(date -u +%s) - $(date -u -d "$last" +%s) ))
          echo "Last run $last ($age s ago)"
          test "$age" -lt 900
        env:
          HEALTH_URL: ${{ secrets.REMINDERS_HEALTH_URL }}
```

## What great looks like

- [ ] Severity table written for this product, with examples.
- [ ] Monitoring covers outages **and** silent failures (heartbeats, synthetic checks).
- [ ] A status page or status channel exists and is linked from the app and support page.
- [ ] Rollback steps written and tested once for every platform the product ships on.
- [ ] Kill switches for risky features.
- [ ] INCIDENT.md runbook and comms templates in the repo.
- [ ] A data map and a breach log; the 72-hour rule and relevant US state rules understood; CRA reporting understood if you sell a product with digital elements in the EU.
- [ ] Every SEV1/SEV2 has a postmortem with dated action items.
- [ ] Support hours stated honestly.

## Worked example 1: a Discord reminder bot, bad deploy

The log in section 9.1 is this incident.
- Trigger: version 1.8.2 changed the cron parser; a timezone offset was read as minutes instead of hours.
- Detection gap: the uptime check only checked that the bot was online. Support tickets caught it after 39 minutes.
- Mitigation: rollback to 1.8.1 at T+70; missed reminders replayed from the job table.
- Comms: status embed in the support server at T+53 (14 minutes after detection) with a next-update time; resolved post with the replay count.
- Data: no personal data exposed; breach log entry "not a breach" recorded.
- Action items: heartbeat for the reminders job (10-minute threshold); unit tests for timezone offsets across UTC−12 to UTC+14 ([[Testing Discord Bots]]); canary shard deploy first ([[Roadmaps and Release Planning]] staged rollouts).

## Worked example 2: a SaaS notes app exposes shared links

- Report: a user emails that a shared-note link shows someone else's note.
- SEV1 (data exposure). Mitigation in 12 minutes: shared links disabled with a feature flag; status page "Shared links temporarily disabled."
- Cause: a cache key missed the workspace ID after a refactor.
- Data assessment: logs show 37 notes viewed by the wrong accounts over 6 hours; content was ordinary notes but could contain personal data.
- Reporting:
  - **UK/EU users:** risk to individuals cannot be ruled out → notify the ICO (UK) and the lead EU supervisory authority within 72 hours of awareness; tell the 37 affected users directly because some notes contained personal details.
  - **US users:** check the states of affected users; most state laws focus on specific data types (e.g. SSNs, financial account numbers, credentials), so ordinary note content may not trigger a statutory notice, but the honest email still goes out.
  - Breach log updated with facts, decision and reasoning.
- Postmortem actions: cache keys include tenant ID by type, a test that two tenants never share a cache entry ([[Multi-Tenant and Team Accounts]]), and a synthetic check that opens a shared link from a second account every 10 minutes.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Debugging for an hour before mitigating | Users suffer meanwhile | Roll back or flag off first |
| Writing "everything is fine" until the fix is ready | Destroys trust | Early update with next-update time |
| Guessing the cause publicly | Often wrong | Say what is affected and what you're doing |
| Treating every data bug as non-reportable | Breach rules may apply | Run the decision steps; log the decision |
| Quoting one US breach deadline for all states | Each state differs | Check affected users' states |
| Postmortem action items like "be careful" | Not actionable | Specific, small, dated |
| Pinging @everyone with status updates | Annoys users; spam | `allowed_mentions` off; dedicated status channel |

## FAQ

**Do I need a status page for a tiny product?**
A pinned status channel or a simple page is enough. What matters is one place users know to check.

**What if I'm asleep or at work?**
Say your support hours. For SaaS with business customers, put hours in your terms. Automated alerts help you decide when to wake up.

**Do I need to notify the ICO for every bug that shows data wrongly?**
Record every breach. Notify when there is a risk to individuals; if unsure, read the ICO's breach self-assessment and err towards reporting.

**How long should a postmortem take?**
One to two hours for a solo developer. Short and actionable beats long.

**Do players or bot users need a public postmortem?**
A short, plain summary builds trust for SEV1s. Skip internal detail.

**Does the CRA apply to my app?**
The CRA covers products with digital elements placed on the EU market, with exemptions (e.g. some open-source and SaaS cases). Check [[Security Mistakes, Incidents and Threat Model]] and current EU guidance.

## Pitfalls

- **Monitoring only "is it up?"** misses silent failures.
- **Rollbacks that don't work** because the migration was irreversible.
- **No access from a phone** when away from the desk.
- **Promising fixed times** you can't meet; promise update times instead.
- **Skipping the postmortem** because it was "just a small thing": small things repeat.
- **Deleting logs** that you need for the breach assessment.

## Unverified / changes fast

- EU Cyber Resilience Act reporting obligations from 2026-09-11 (24 h / 72 h / final report): as recorded in [[Security Mistakes, Incidents and Threat Model]]; scope and exemptions should be checked with current EU guidance.
- US state breach-notification deadlines vary and change; not checked per state.
- Store rollback options (Chrome Web Store rollback, Apple expedited review behaviour) change; **check** current docs.
- GitHub Actions scheduled runs can be delayed; not suitable for strict SLAs.

## Real-world references

- [[Postmortems - Outages, Data Loss and Bad Deploys]] — real outage write-ups.
- [[Observability Logs Metrics Traces and Uptime]] — monitors and alerts.
- [[Backups and Disaster Recovery]] — restore drills.
- ICO "Personal data breaches: a guide", EDPB breach notification guidelines, the EU CRA text, and state breach-law summaries from state attorneys general.
- Google SRE book chapter on postmortem culture (blameless postmortems).

## Sources

- GDPR / UK GDPR Articles 33–34 (72-hour regulator notification, high-risk notice to people) — long-standing rule; not re-checked on 2026-12-01.
- CRA reporting date (2026-09-11) — from [[Security Mistakes, Incidents and Threat Model]] (checked there in 2026-11).
- No other fast-changing figures in this note.

## Related

- [[Product & Process MOC]]
- [[Finishing, Shipping and Killing Projects]]
- [[Roadmaps and Release Planning]]
- [[Focus, Time and Burnout for Part-Time Devs]]
- [[Documentation for Solo Products]]
- [[Observability Logs Metrics Traces and Uptime]]
- [[Backups and Disaster Recovery]]
- [[Security Mistakes, Incidents and Threat Model]]
- [[Customer Support and Refunds Playbook]]
- [[Running Multiple Products - Portfolio Planning for One Person]]
