---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, postmortems, outages, reliability, backups, deploys, feature-flags, roblox]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Published postmortems of famous outages, data-loss events and bad deploys (Knight Capital 2012, Steam 2015 cache leak, GitLab 2017, AWS S3 2017, Cloudflare 2019/2023/2025/2026, Facebook BGP 2021, Fastly 2021, Roblox 73-hour outage 2021, Log4Shell, Atlassian 2022, Google Cloud UniSuper 2024 and June 2025, AWS us-east-1 October 2025, Inngest 2026, Pokémon GO launch), each with root cause, impact, recovery and concrete lessons for a solo dev's backends, desktop apps and Roblox games."
use-when: ["designing deploys, rollouts and rollbacks for a backend or website", "planning backups and testing restores", "adding feature flags, kill switches or remote config", "preparing a Roblox game or app launch for traffic spikes", "writing a runbook or incident plan", "explaining to an AI assistant why a reliability rule exists"]
stack: [aspnet-core, postgres, sqlite, cloudflare, aws, roblox, luau, web, dotnet]
level: intermediate
---

# Postmortems - Outages, Data Loss and Bad Deploys

These are the published postmortems behind the vault's reliability rules: why deletes should be soft, why config needs a staged rollout, why backups must be restored to count, and why your monitoring can't live on the thing it monitors. Each entry gives the date, what happened, root cause, impact, detection and fix, **lessons for your apps** (Windows apps with a licence/sync backend, websites, Roblox games), linked vault notes, and sources.

> [!summary] TL;DR
> - **Most big outages are a config or data change pushed everywhere at once.** Cloudflare 2019 (a regex), 2025 (a feature file) and 2026 (an API flag), Google Cloud 2025 (a policy with blank fields), Fastly 2021 (one customer's config). Stage config like code, validate it like user input, and keep a global kill switch. See [[Configuration and Feature Flags]].
> - **A backup you haven't restored is a hope.** GitLab 2017 found five backup methods broken on the day it needed them. UniSuper 2024 survived Google deleting its whole private cloud only because it had backups somewhere else. See [[Backups and Disaster Recovery]].
> - **Deletes must be soft, scoped and slow.** Atlassian 2022 hard-deleted 883 sites with the wrong kind of ID; AWS S3 2017 removed too many servers with one typo. Use soft delete, confirm counts, and rate-limit destructive tools.
> - **Monitoring, status pages and recovery tools must not depend on the system that's down.** Roblox 2021 (telemetry on Consul), Facebook 2021 (badge access and tools on the same network), AWS 2017 (status page on S3).
> - **Recover slowly.** Roblox let players back in about 10% at a time; Google 2025 and AWS 2025 both made things worse with retry storms. Use jittered exponential backoff and admit load gradually. See [[Error Handling Result Types and Resilience]].
> - **Remove dead code and never reuse flags.** Knight Capital lost about 460 million dollars in 45 minutes when a reused flag woke up old code on one server that missed the deploy.

## Use this note when

- You're designing how a backend, website or Roblox game deploys, rolls back and fails.
- You're setting up backups and want proof that restores work.
- You're adding remote config, feature flags or kill switches.
- You're preparing for a launch or an event that might bring 10x traffic.
- You need a real example to justify a rule to an AI coding assistant.

Read instead:
- For update-channel and package attacks: [[Postmortems - Supply Chain and Update Failures]].
- For password-manager and login breaches: [[Postmortems - Security Breaches in Password Managers and Auth]].
- For building the backup scripts and DR runbook: [[Backups and Disaster Recovery]].
- For Roblox player-data safety: [[DataStores, Session Locking and ProfileStore]].

## How an AI should use this note

- **Open it when designing deploys, rollbacks, config/flag systems, backups, failover or launch capacity** for a backend, website or Roblox game, and when writing a runbook.
- **Match the change to a Part:** a deploy or config push → Part A; anything that deletes, migrates or caches user data → Part B; dependence on a cloud, DNS or platform → Part C; a launch or event → Part D. Then use "Checklist distilled from these incidents".
- **Turn lessons into concrete controls with numbers** (rollout percentages, restore time targets, cache headers), not "be careful".
- **Check each entry's Sources line.** Some sources were fetched on 2026-11-28, some were not re-fetched; say which when quoting figures.
- **Scale down.** These are big-company incidents. Keep the principle (staged rollout, tested restore, kill switch) and drop the machinery.
- **Cite like this:** "Postmortems - Outages, B1 GitLab 2017 (GitLab postmortem)". Link the primary source in runbooks and PRs.

---

## Part A - Bad deploys and config changes

### A1. Knight Capital (2012)

- **Date:** 2012-08-01; SEC order 2013-10-16.
- **What happened:** On the first morning of a new NYSE retail programme, Knight's order router (SMARS) sent millions of unintended orders. Knight lost about 460 million dollars in about 45 minutes and had to be rescued.
- **Root cause (SEC order):** New code was deployed to seven of eight SMARS servers by hand; the eighth was missed. The new code **reused a flag** that used to switch on an old function called "Power Peg", dead code that hadn't been used since 2003. On the eighth server, the flag woke Power Peg, which sent child orders in a loop without tracking fills. There was no automated deploy check and no written procedure for a second person to verify.
- **Impact:** The SEC said Knight sent more than 4 million executions in 154 stocks. The SEC fined Knight 12 million dollars.
- **Detected and fixed:** Staff saw the problem but had no kill switch; one attempted fix (rolling back the new code on the other seven servers) made it worse, because it put the old flag behaviour on all eight.
- **Lessons for your apps:**
  - **Delete dead code.** Code that's "switched off" can be switched on by accident. Remove it, don't flag it off forever. See [[Refactoring Legacy Code Safely]].
  - **Never reuse a flag name or config key for a new meaning.** Give new behaviour a new key and retire old keys explicitly. See [[Configuration and Feature Flags]].
  - **Automated, verified deploys.** Every instance must report its version after a deploy; the deploy fails if any is wrong. A health endpoint that returns the build SHA makes this a one-liner. See [[Deploying Backends Docker PaaS and VPS]].
  - **A kill switch that stops the action, not just the deploy.** For anything that spends money or sends messages (payments, emails, Robux grants), have a server-side switch that halts it instantly. See [[Payments Backend Deep Dive - Stripe Paddle and Polar]].
  - **Rollback must be tested too.** Knight's rollback was the second failure.
- **Sources:** SEC Administrative Proceeding, Knight Capital Americas LLC (2013-10-16) https://www.sec.gov/litigation/admin/2013/34-70694.pdf (from general knowledge; not re-fetched 2026-11).

### A2. Cloudflare WAF regex (2019)

- **Date:** 2019-07-02, starting 13:42 UTC, for about 27 minutes.
- **What happened:** A new WAF managed rule, deployed globally in one go, contained a regular expression that backtracked catastrophically. CPU hit 100% on every machine serving HTTP and Cloudflare returned 502 errors worldwide.
- **Root cause:** a regex with nested `.*` patterns (roughly `.*(?:.*=.*)`) that took exponential time on some inputs; WAF rules were pushed to the whole network at once because they were treated as urgent security content; and a protection that limited regex CPU use had been removed weeks earlier in a refactor.
- **Detected and fixed:** alerts fired within minutes; engineers used a global kill switch for WAF managed rules, then reverted the rule.
- **Lessons for your apps:**
  - **Regex on untrusted input needs a timeout or a linear-time engine.** In .NET use `RegexOptions.NonBacktracking` or pass a `matchTimeout`; in JS avoid nested quantifiers on user input. See [[Regex and Text Processing Cheat Sheet]].
  - **"Urgent security update" is still a deploy.** Stage it, even if the stages are minutes long.
  - **Keep the kill switch.** Cloudflare could turn off a whole feature globally in seconds; that's what ended it.
- **Sources:** Cloudflare, "Details of the Cloudflare outage on July 2, 2019" https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/ (not re-fetched).

### A3. Fastly (2021)

- **Date:** 2021-06-08.
- **What happened:** Large parts of the web (news sites, shops, government sites) returned errors for about an hour.
- **Root cause:** A software release on 2021-05-12 contained a bug that could be triggered by a specific, valid customer configuration. On 2021-06-08 one customer pushed exactly that configuration, and 85% of Fastly's network began returning errors.
- **Detected and fixed:** Fastly said it detected the disruption within one minute; 95% of the network was back to normal within 49 minutes after the faulty config was identified and disabled; the bug fix rolled out the same day.
- **Lessons for your apps:**
  - **Latent bugs sit for weeks.** Testing must include odd-but-valid configurations. Property-based tests generate them. See [[Property-Based Testing and Fuzzing]].
  - **One tenant must not be able to break all tenants.** In a multi-tenant backend, isolate per-customer config processing so a failure stays local. See [[Multi-Tenant and Team Accounts]].
- **Sources:** Fastly, "Summary of June 8 outage" https://www.fastly.com/blog/summary-of-june-8-outage (not re-fetched).

### A4. Google Cloud Service Control (June 2025)

- **Date:** 2025-06-12, from 10:51 PDT; most regions recovered within a few hours; full incident closed 18:18 PDT.
- **What happened:** Google Cloud API requests failed worldwide, taking down Google services and many customers (and, through them, sites like Cloudflare's dependent products).
- **Root cause:** A feature added to Service Control on 2025-05-29 performed extra quota policy checks. It had no proper error handling and **was not behind a feature flag**. On 2025-06-12 a policy change with unintended **blank fields** was written to the regional Spanner tables; it replicated globally within seconds; the code hit a null pointer and every regional binary crash-looped.
- **Detected and fixed:** engineers rolled out a "red button" to disable the code path, completed about 40 minutes in. In us-central1, restarting tasks overloaded the Spanner table because the system had **no randomised exponential backoff**, so full recovery there took up to about 2 hours 40 minutes.
- **Remediation published:** fail open when a check fails, propagate globally replicated data incrementally, require feature flags (off by default) for critical binary changes, audit for exponential backoff, keep monitoring and comms running during outages.
- **Lessons for your apps:**
  - **New code paths ship dark.** Merge behind a flag that's off, then turn it on for 1%, then more. See [[Configuration and Feature Flags]].
  - **Validate data before it replicates,** and treat blank/null fields as invalid at write time. See [[Schema Design Indexes and Migrations]].
  - **Fail open or fail closed deliberately.** For a licence check, failing *open* for a grace period beats locking every paying user out when your server is down. See [[In-App Licensing Engineering]].
  - **Jittered exponential backoff on every retry loop,** in desktop clients too. 10,000 copies of your app retrying every second is a DDoS on your own server. See [[Error Handling Result Types and Resilience]].
- **Sources:** Google Cloud incident report https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW (fetched 2026-11-28; confirmed timeline, root cause, red button, backoff issue and remediation).

### A5. Cloudflare bot-management feature file (November 2025)

- **Date:** 2025-11-18. Database change deployed 11:05 UTC; failures from 11:20 UTC; main impact resolved 14:30 UTC; fully restored 17:06 UTC.
- **What happened:** Cloudflare's core proxy returned 5xx errors for a large share of the internet's traffic for about three hours.
- **Root cause:** A ClickHouse permission change made extra table metadata visible. The query that builds the Bot Management "feature file" didn't filter by database name, so it returned duplicate rows and the file roughly doubled in size. The proxy module has a hard limit of 200 features (about 60 were in use); the oversized file exceeded it, and Rust code in the new FL2 proxy panicked on the unhandled error.
- **Why it was confusing:** the file was regenerated every five minutes, and only some database nodes had the permission change, so the network flipped between working and failing. Cloudflare's separately hosted status page also went down by coincidence, so engineers first suspected a large DDoS attack.
- **Detected and fixed:** stopped generating new files, pushed a known-good file, restarted the proxy. Follow-ups: treat internally generated config files with the same validation as user input, add more global kill switches, stop error reporting from exhausting resources, review failure modes in all proxy modules.
- **Lessons for your apps:**
  - **Generated files are input.** If a job builds a file your app loads (a game profile list, a rules file, a price table), validate size, count and schema before publishing, and make the loader reject bad files and keep the old one. See [[Postmortems - Supply Chain and Update Failures]] (CrowdStrike entry).
  - **Hard limits need a graceful path.** If over the limit, log, truncate or keep the previous version; never crash. In Rust, no `unwrap()` on config; in C#, no unguarded `.First()` or array index.
  - **A flapping incident is often a partial rollout.** If errors come and go on a timer, look for something regenerating on that timer.
- **Sources:** Cloudflare, "Cloudflare outage on November 18, 2025" https://blog.cloudflare.com/18-november-2025-outage/ (fetched 2026-11-28).

### A6. Cloudflare global config change (December 2025)

- **Date:** 2025-12-05, about 25 minutes (from general knowledge of the postmortem; **verify** times).
- **What happened:** While rolling out a change to protect customers against a React Server Components vulnerability, Cloudflare changed request body handling and used its **global** (instant) configuration system to turn off an internal testing tool. On the older FL1 proxy this hit a Lua code path with a nil value, returning errors for a sizeable share of HTTP traffic.
- **Lesson:** two outages in three weeks from global config pushes led Cloudflare to its "Code Orange: Fail Small" plan: controlled, staged rollouts for configuration, not just code.
- **Lessons for your apps:** the instant global switch is for *turning things off in an emergency*, not for routine changes. Routine config goes through the staged path. See [[Configuration and Feature Flags]].
- **Sources:** Cloudflare, "Cloudflare outage on December 5, 2025" https://blog.cloudflare.com/5-december-2025-outage/ (not re-fetched; details **unverified**).

### A7. Cloudflare BYOIP prefixes withdrawn (February 2026)

- **Date:** 2026-02-20; impact from about 17:56 UTC; fully restored 23:03 UTC.
- **What happened:** About 25% of the 4,306 customer IP prefixes in Cloudflare's Bring Your Own IP service were withdrawn from the internet via BGP, making those customers' services unreachable. Cloudflare said it was not an attack.
- **Root cause:** A new scheduled cleanup sub-task (part of automating prefix removal) called an internal API to get "pending deletions" **without giving the flag a value**. The server treated the empty value as "all prefixes", and the task began deleting every one it got back, along with service bindings. The flag was handled as a string, which made validation hard, and staging tests didn't cover a task runner making changes without explicit input.
- **Detected and fixed:** alerted at 18:13 by failures on the 1.1.1.1 website; an engineer killed the sub-task at 18:46; customers could re-advertise from the dashboard from 19:19; about 300 prefixes whose config had been removed from the edge had to be restored by hand and a global config rollout, completed 23:03.
- **Remediation published:** strict API schema types for the flag; separate operational state from configured state and deploy snapshots through health-mediated rollouts; a **circuit breaker** that pauses when withdrawals or deletions are unusually fast or broad; use customer-health signals to trip it.
- **Lessons for your apps:**
  - **An empty filter must mean "nothing", never "everything".** In every delete or bulk API, missing or blank parameters are a 400 error. In EF Core, refuse `ExecuteDelete()` without a `Where`, and use typed booleans/enums, not strings. See [[API Security Hardening Checklist]].
  - **Circuit breakers on destructive automation.** A cleanup job that would delete more than N items or X% of a table must stop and alert instead. See [[Background Jobs and Queues]].
- **Sources:** Cloudflare, "Cloudflare outage on February 20, 2026" https://blog.cloudflare.com/cloudflare-outage-february-20-2026/ (fetched 2026-11-28; the post's own summary gives slightly different start times and a duration that doesn't match its timeline).

### A8. Inngest - feature-flag vendor outage (July 2026)

- **Date:** 2026-07-10; function execution degraded about 60 minutes, run scheduling about 125 minutes; resolved 18:44 UTC.
- **What happened:** A disruption at a third-party infrastructure provider cut Inngest's services off from their feature-flag values. Newly started containers in a release that day fell back to **default** flag values. Two defaults did the damage: some internal traffic moved from gRPC back to a legacy HTTP path (kept as a per-customer opt-out), overloading the internal network with about ten times the normal DNS queries; and scheduling retries for some customers went to the wrong place. A separate regression in the same release broke some idempotent retries.
- **Detected and fixed:** rolled the release back; network recovered within minutes. Follow-ups: some critical flags moved to static values, instrumentation for flag-loading failures, more network alerting, and faster rollbacks.
- **Lessons for your apps:**
  - **The default value of every flag must be the safe, current behaviour,** not the legacy one. When a flag has been 100% on for a while, remove the flag and make it code.
  - **Cache last-known flag values on disk** so a client or server that can't reach the flag service uses yesterday's values, not compiled-in defaults. Desktop apps especially: ship with the current defaults and persist fetched values. See [[Configuration and Feature Flags]].
  - **Don't bundle a risky release with a dependency failure.** If startup can't load flags, fail the health check and don't take traffic.
- **Sources:** Inngest, incident RCA July 2026 https://www.inngest.com/blog/2026-07-23-incident-rca-july-2026 (fetched 2026-11-28).

---

## Part B - Data loss and destructive operations

### B1. GitLab.com database deletion (2017)

- **Date:** 2017-01-31, deletion about 23:30 UTC; service restored about 18:00 UTC on 2017-02-01 (about 18 hours).
- **What happened:** While trying to rebuild a lagging replica under heavy load (caused partly by spam), a tired engineer ran a command to wipe the PostgreSQL data directory on what he thought was the secondary, `db2`. He was on the primary, `db1`. About 300 GB was removed before he stopped it.
- **Why recovery was hard:** every backup method had a problem. `pg_dump` backups ran with version 9.2 against a 9.6 database and silently failed; the S3 bucket was empty. Failure emails were rejected because they lacked DMARC, so nobody saw them. Azure disk snapshots were on for file servers but not database servers. Replication was the thing being repaired.
- **Impact:** database changes made between about 17:20 and 23:30 UTC were lost: at least about 5,000 projects, 5,000 comments and 700 new user accounts. Git repositories and wikis were safe.
- **Fixed with:** an LVM snapshot about 6 hours old, taken by hand earlier that day for staging; copying it from slow disks took most of the 18 hours. GitLab live-streamed the recovery and published a blameless postmortem.
- **Improvements published:** hourly LVM snapshots, point-in-time recovery with WAL archiving, automated restore testing, a backup monitoring dashboard, and a named owner for data durability.
- **Lessons for your apps:**
  - **Restore tests are the backup.** Run a scheduled job that restores last night's backup to a scratch database and checks row counts, and alert if it fails. See [[Backups and Disaster Recovery]] (restore-test script).
  - **Alerts must reach you.** Test that backup-failure alerts actually arrive (email deliverability, a push notification, or a dead-man's-switch ping like Healthchecks.io that alerts when the job *doesn't* report). See [[Observability Logs Metrics Traces and Uptime]].
  - **Make the prompt tell you where you are.** Colour production shells red and put the hostname in the prompt. Destructive commands go through a script that asks you to type the host name.
  - **Don't do risky repairs exhausted.** GitLab's engineer was working late after a long day. Stop, sleep, ask.
  - **Point-in-time recovery beats nightly dumps** once the data matters. See [[Backups and Disaster Recovery]] (pgBackRest/WAL-G, Litestream for SQLite).
- **Sources:** GitLab, "Postmortem of database outage of January 31" (2017-02-10) https://about.gitlab.com/blog/2017/02/10/postmortem-of-database-outage-of-january-31/ (fetched 2026-11-28).

### B2. AWS S3 us-east-1 (2017)

- **Date:** 2017-02-28, from 09:37 PST, about four hours.
- **What happened:** An S3 engineer ran an established playbook command to remove a small number of servers from a billing subsystem. One input was mistyped and a much larger set was removed, including servers for the S3 index and placement subsystems. Both needed a full restart, which hadn't been done in the larger regions for many years and took far longer than expected. Many websites and apps that used S3 in us-east-1 broke.
- **Side effect:** the AWS Service Health Dashboard depended on S3, so it couldn't show the outage for a while.
- **Fixed with:** restarts; AWS then changed the tool to remove capacity more slowly and to refuse to take any subsystem below its minimum capacity, and audited other tools.
- **Lessons for your apps:**
  - **Destructive tools need guard rails:** a maximum batch size, a floor ("never below N"), a dry run that prints the count, and a delay between batches.
  - **Practise cold starts.** If your backend has never been started from zero, you don't know how long it takes. Do it in a DR drill. See [[Backups and Disaster Recovery]].
  - **Host your status page elsewhere.** A different provider from your app, so it stays up when you're down. See [[Observability Logs Metrics Traces and Uptime]].
- **Sources:** AWS, "Summary of the Amazon S3 Service Disruption in the Northern Virginia (US-EAST-1) Region" https://aws.amazon.com/message/41926/ (not re-fetched).

### B3. Atlassian site deletion (2022)

- **Date:** 2022-04-05 from 07:38 UTC; all sites restored by 2022-04-18 (up to 14 days for some).
- **What happened:** A script meant to remove a retired app ("Insight - Asset Management") from customer sites was run with **site IDs instead of app IDs**, so it deleted 883 whole sites belonging to 775 customers (Jira, Confluence and more) in about 23 minutes.
- **Root cause:** a communication gap between the team that asked for the deletion and the team that ran it; an API that accepted either kind of ID without warning; **immediate, permanent deletion** with no soft-delete step; and the same script also removed customer URLs and admin contacts, so Atlassian struggled even to reach affected customers.
- **Recovery:** two methods. Re-creating sites with new IDs took about 48 hours per batch (53% of affected users, 112 sites); re-creating deleted records with the original IDs took about 12 hours per site (about 47% of users, 771 sites). Data was restored to five minutes before deletion for most; some databases for 57 customers had to go further back.
- **Remediation published:** soft delete only, with staged rollout and tested rollback; automated multi-site restore tested in DR exercises; a large-incident playbook; back up customer contacts outside the product.
- **Lessons for your apps:**
  - **Soft delete first, hard delete later by a separate job** after a retention period (for example 30 days). Users and you can undo. See [[Schema Design Indexes and Migrations]].
  - **Typed IDs.** In C#, use distinct ID types (`readonly record struct SiteId(Guid Value)`) so passing the wrong kind is a compile error. See [[Domain Modelling for Apps]].
  - **Bulk operations print and confirm counts** ("this will delete 883 sites; expected about 50") and refuse if the count is far off.
  - **Keep a copy of customer contact data outside the system it describes,** so you can email users when the app is down. Your payment provider (Stripe/Paddle) customer list is a natural second copy. See [[Transactional Email for Apps]].
  - **Restore of one customer is a feature.** Practise restoring a single user's data without rolling back everyone else.
- **Sources:** Atlassian, "Post-Incident Review on the Atlassian April 2022 outage" https://www.atlassian.com/engineering/post-incident-review-april-2022-outage (fetched 2026-11-28).

### B4. Google Cloud deletes UniSuper's private cloud (2024)

- **Date:** deletion 2024-05-02 (UniSuper services out for about two weeks, back by mid-May; dates from general knowledge, **verify**); Google's incident post 2024-05.
- **What happened:** UniSuper, an Australian pension fund with about 647,000 members, lost its entire Google Cloud VMware Engine (GCVE) private cloud, across two regions.
- **Root cause (Google):** when the private cloud was provisioned in 2023 using an internal Google tool, an operator left one parameter blank. The tool defaulted to a **fixed one-year term**, and at the end of that term the system automatically deleted the private cloud, with no customer notification.
- **Recovery:** UniSuper had backups in Google Cloud Storage that weren't affected and backups with another provider, and rebuilt from them. Google deprecated the internal tool, said the case was a one-off, and changed its processes.
- **Lessons for your apps:**
  - **Backups must survive the loss of your whole provider account.** Keep at least one encrypted copy with a different company (for example, Hetzner Storage Box or Backblaze B2 if your main backups are on R2). See [[Backups and Disaster Recovery]].
  - **Blank must not mean a dangerous default** (same lesson as Cloudflare 2026).
  - **Know your provider's deletion rules:** what happens when a card fails, a trial ends or an account is flagged. Set billing alerts and a second payment method.
- **Sources:** Google Cloud, "Sharing details on a recent incident impacting one of our customers" https://cloud.google.com/blog/products/infrastructure/details-of-google-cloud-gcve-incident (not re-fetched); UniSuper and Google joint statements (2024-05).

### B5. Steam cache leak (Christmas 2015)

- **Date:** 2015-12-25, between about 11:50 and 13:20 PST (Valve's statement; not re-fetched).
- **What happened:** During a large DoS attack, Valve's caching partner deployed a new caching configuration to absorb traffic. It wrongly cached pages for logged-in users, so some users saw other users' account pages.
- **Impact:** Valve said about 34,000 users' pages may have been shown to others, including billing address, last four card digits, partial phone number, email and purchase history. No full card numbers or passwords.
- **Lessons for your apps:**
  - **Never cache authenticated responses at a shared cache.** Send `Cache-Control: private, no-store` on any response that depends on the user, and make the CDN bypass when a session cookie is present. See [[Caching and Scaling Just Enough]] and [[Hosting and Deploying Websites]].
  - **Emergency changes during an attack are the riskiest changes.** Pre-build your "under attack" config (Cloudflare's Under Attack mode, rate-limit rules) and test it before you need it.
- **Sources:** Valve, Steam news statement (2015-12) https://store.steampowered.com/news/19852/ (not re-fetched).

### B6. GitHub - 43-second network partition, 24-hour degradation (October 2018)

- **Date:** 2018-10-21 22:52 UTC to 2018-10-22 23:03 UTC; GitHub reported **24 hours and 11 minutes** of degraded service. Post-incident analysis published 2018-10-30.
- **What happened:** routine maintenance to replace failing 100G optical equipment cut the link between GitHub's US East Coast network hub and its primary East Coast data centre for **43 seconds**. In that window Orchestrator, the tool managing MySQL failover, promoted West Coast database primaries, and the application tier started writing to them.
- **Root cause:** automatic failover was allowed to move primaries **across regions** on a very short partition. When the link came back, both sites held writes the other did not have, so GitHub could not simply fail back. East Coast applications could not work well with cross-country latency to the new primaries either.
- **Impact:** a day of degraded service, with webhooks and Pages builds delayed. GitHub chose to protect data integrity over speed: it kept the West Coast writes, restored multiple terabytes from backups, and then worked through a backlog of over five million webhook events and 80,000 Pages builds.
- **Detected and fixed:** GitHub decided to "fail forward" on the West Coast data, restored databases from remote backups (which took hours, slowed further by replication lag at peak traffic), then processed the queued work. Follow-up: configure Orchestrator so it cannot promote primaries across regions, a status page that shows per-service state, a push towards an active/active/active design that can lose one facility, and more fault injection and chaos testing.
- **Lessons for your apps:**
  - **Automatic failover needs a longer fuse than a network blip.** A 43-second outage became a 24-hour one because the system reacted too fast. If you run a primary/replica database for a licence, sync or game backend, failover should wait, and cross-region promotion should be a human decision.
  - **Choose data integrity over uptime, and say so.** GitHub kept every write and told users why the site was slow. For a notes or habit-tracker sync server, losing or forking a user's data is worse than an hour of downtime ([[Sync and Conflict Resolution as Architecture]]).
  - **Know how long a restore takes before you need one.** "Restore from backup" took hours at terabyte scale. Time a full restore of your own database once a quarter ([[Backups and Disaster Recovery]]).
  - **Have a status page that shows parts, not just "up/down".** Users forgive slowness they can see explained ([[Observability Logs Metrics Traces and Uptime]]).
- **Sources:** GitHub Blog, "October 21 post-incident analysis" (Jason Warner, 2018-10-30) https://github.blog/news-insights/company-news/oct21-post-incident-analysis/ (fetched 2026-11-28; confirmed timeline, 43-second partition, Orchestrator cross-region promotion, backlog numbers and follow-ups).

---

## Part C - Platform and dependency outages

### C1. Roblox 73-hour outage (2021)

- **Date:** 2021-10-28 13:37 PST to 2021-10-31 16:45 PST (about 73 hours). Postmortem published 2022-01.
- **What happened:** Roblox went down almost completely for three days.
- **Root cause:** two separate problems inside HashiCorp Consul, which Roblox used for service discovery, health checks, scheduling (Nomad) and secrets (Vault):
  1. A new Consul **streaming** feature, enabled the day before on a traffic-routing service, caused heavy contention on a single Go channel under very high read and write load, slowing writes.
  2. Consul's BoltDB storage for Raft logs had built up a huge **freelist**, making each log write very expensive, so leaders were slow and the cluster unstable.
- **Why it took so long:** the two issues were unrelated and deep inside Consul; **monitoring depended on Consul**, so visibility vanished exactly when needed; Consul was a single point of failure for almost everything.
- **Recovery:** disabled streaming, stopped slow leaders being elected, compacted BoltDB, rebuilt the cache layer, then used DNS steering to let players back in about 10% at a time while watching databases and caches.
- **Remediation published:** telemetry decoupled from what it monitors; Consul/BoltDB alerting; critical services split onto dedicated Consul clusters; move to multiple availability zones and a geographically separate data centre; streaming re-enabled only after a fix tested at scale.
- **Lessons for your apps and Roblox games:**
  - **When Roblox services are down, your game must not lose data.** DataStore calls fail during platform incidents. Use session locking, retry with backoff, never overwrite a profile with defaults after a failed load, and kick with a message rather than letting a player play unsaved. See [[DataStores, Session Locking and ProfileStore]].
  - **Separate your monitoring from your app.** Uptime checks from an outside service; logs shipped to a different provider. See [[Observability Logs Metrics Traces and Uptime]].
  - **Enable new infrastructure features one service at a time,** and don't enable them right before a big event. Roblox turned on streaming the day before the outage began.
  - **Admit load gradually after an outage.** For a backend: a "max concurrent sessions" setting you can raise in steps. For a Roblox game: soft-launch features with server-side flags. See [[Analytics, Live Ops and Events]].
- **Sources:** Roblox, "Roblox Return to Service 10/28-10/31 2021" (2022-01) https://about.roblox.com/newsroom/2022/01/roblox-return-to-service-10-28-10-31-2021 (fetched 2026-11-28; old blog.roblox.com links redirect here).

### C2. Facebook / Meta BGP and DNS (2021)

- **Date:** 2021-10-04, about six hours (from about 15:40 UTC).
- **What happened:** Facebook, Instagram, WhatsApp and Messenger vanished from the internet.
- **Root cause (Meta engineering blog):** during routine maintenance, a command meant to assess global backbone capacity unintentionally took down all backbone connections between Meta's data centres. An audit tool that should have stopped the command had a bug. Meta's DNS servers are designed to withdraw their BGP route advertisements when they can't reach the data centres, so the DNS servers disappeared too.
- **Why recovery was slow:** remote tools ran over the network that was down; engineers had to get physical access to data centres, which are hard to enter by design. Bringing everything back at once risked power and cache surges, so they ramped up carefully (practised in earlier "storm" drills).
- **Lessons for your apps:**
  - **Have an out-of-band way in.** For a VPS: the provider's web console, plus SSH keys stored somewhere you can reach when your own systems are down. For domains: registrar access with MFA that doesn't depend on your own email domain. See [[Deploying Backends Docker PaaS and VPS]].
  - **Don't host your DNS, email and status page all on one provider** you can lock yourself out of.
  - **Safety checks need tests.** The audit tool that should have blocked the command was the real failure.
- **Sources:** Meta Engineering, "More details about the October 4 outage" (2021-10-05) https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/ (not re-fetched).

### C3. Log4Shell - CVE-2021-44228 (2021)

- **Date:** reported privately to Apache on 2021-11-24 by Alibaba Cloud's security team; public 2021-12-09.
- **What happened:** Log4j 2, the most common Java logging library, would interpret `${jndi:ldap://...}` strings inside logged messages and fetch and run remote code. Anyone who could get a string logged (a chat message, a username, a User-Agent header) could run code on the server. Early public exploitation included Minecraft chat.
- **Fix sequence:** 2.15.0, then 2.16.0 (CVE-2021-45046), 2.17.0 (CVE-2021-45105) and 2.17.1 (CVE-2021-44832) within about three weeks.
- **Impact:** the US Cyber Safety Review Board (2022-07) called it an "endemic vulnerability" that would remain for years, because many organisations couldn't even find where Log4j was used.
- **Lessons for your apps:**
  - **Never let logged data be interpreted.** Use structured logging with message templates (`logger.LogInformation("User {Name} joined", name)`), never string concatenation into a format. See [[Logging and Telemetry for Desktop Apps]].
  - **SBOMs answer "am I affected?" in minutes.** Generate one per release. See [[Dependency and Supply-Chain Hygiene]].
  - **Features you don't use should be off.** JNDI lookups in log messages were on by default.
  - **Game chat is untrusted input** that reaches your servers and logs. Treat it like any web form. See [[Client-Server Architecture and Remote Security]].
- **Sources:** Apache Log4j security page https://logging.apache.org/log4j/2.x/security.html ; CISA Log4j guidance https://www.cisa.gov/news-events/news/apache-log4j-vulnerability-guidance ; CSRB report (2022-07-11) https://www.cisa.gov/resources-tools/resources/csrb-report-log4j-event (not re-fetched).

### C4. Cloudflare control plane and analytics (November 2023)

- **Date:** from 2023-11-02 11:43 UTC; some services took about two days to fully recover (from general knowledge; **verify**).
- **What happened:** A power failure at a Flexential data centre in Portland that housed much of Cloudflare's control plane (dashboard, API, analytics, logging) took those services down. Traffic through the edge kept flowing, but customers couldn't change config or see analytics.
- **Root cause (Cloudflare's own view):** the facility failed in ways worse than expected, but the real problem was Cloudflare's: many newer products had never been set up on the high-availability cluster, had dependencies on that one site, and the failover had never been tested end to end.
- **Lessons for your apps:**
  - **"Highly available" is only true if you've failed over.** Schedule a drill: turn off the primary and see what breaks. See [[Backups and Disaster Recovery]].
  - **New features inherit the old architecture only if you make them.** Add "runs in the HA setup?" to the definition of done.
- **Sources:** Cloudflare, "Post Mortem on Cloudflare Control Plane and Analytics Outage" https://blog.cloudflare.com/post-mortem-on-cloudflare-control-plane-and-analytics-outage/ (not re-fetched).

### C5. AWS us-east-1 DynamoDB DNS (October 2025)

- **Date:** 2025-10-19 23:48 PDT to 2025-10-20 14:20 PDT (about 14.5 hours).
- **What happened:** DynamoDB in us-east-1 became unreachable, and because many AWS services depend on it, EC2 launches, Lambda, ECS/EKS, load balancers, IAM sign-in and others failed in turn. Many popular apps and games went down.
- **Root cause (AWS):** a latent race condition in DynamoDB's automated DNS management. Two "DNS Enactor" processes interacted badly: a delayed one applied an old plan over a newer one, and the newer one's cleanup then deleted the old plan, leaving the regional endpoint with an **empty DNS record** that the automation couldn't repair by itself.
- **Knock-on:** after DynamoDB recovered, the EC2 system that manages physical hosts went into congestive collapse; Network Load Balancer health checks flapped and triggered automatic failovers that removed healthy capacity.
- **Remediation published:** disabled the DNS automation worldwide until fixed; velocity limits on how much capacity NLB failover can remove; tests for the EC2 recovery workflow; rate-limiting work by queue size.
- **Lessons for your apps:**
  - **Automation that can delete everything needs a "this would leave zero" check.** Same pattern as Cloudflare 2026 and AWS 2017.
  - **Health checks can make outages worse.** Limit how much an automatic failover or restart loop can remove at once.
  - **Know your single region.** If your licence server is in one region, decide how the desktop app behaves when it's unreachable for 15 hours: cached licence with a grace period, not a lockout. See [[In-App Licensing Engineering]] and [[Licence Server and Activation Backend]].
- **Sources:** AWS, "Summary of the Amazon DynamoDB Service Disruption in the Northern Virginia (US-EAST-1) Region" https://aws.amazon.com/message/101925/ (fetched 2026-11-28).

---

## Part D - Launch and traffic spikes

### D1. Pokémon GO launch (2016)

- **Date:** launch week, 2016-07.
- **What happened:** Niantic's servers on Google Cloud were overwhelmed. According to Google's CRE team, the plan assumed 1x target traffic with a worst case of 5x; real traffic reached **50x the target, ten times the worst-case estimate**. Google's engineers helped Niantic scale (including moving to a newer load balancer) and the launch was staggered by country.
- **Lessons for your apps and Roblox games:**
  - **Plan for 10x your worst case on day one,** or plan how to degrade: a queue screen, disabled non-essential features, read-only mode.
  - **Staggered launches are a capacity tool.** Release by region, by platform or by invite wave.
  - **Load test the backend you actually run** (licence activation, sync, leaderboards) at a multiple of expected peak. On Roblox, test DataStore and MemoryStore budgets with many servers. See [[MemoryStore and MessagingService]] and [[Performance, Streaming and Mobile]].
- **Sources:** Google Cloud blog, "Bringing Pokémon GO to life on Google Cloud" https://cloud.google.com/blog/products/containers-kubernetes/bringing-pokemon-go-to-life-on-google-cloud (figures confirmed via search 2026-11-28).

### D2. Roblox game launches (pattern, not one incident)

There's no single public postmortem to cite, but the platform realities are in the vault: a popular update or a front-page placement can multiply concurrent players in an hour, and DataStore request budgets scale per server and per player. The 2021 outage above shows the platform itself can fail. Build for it:
- server-side feature flags so you can switch off a broken event without a new publish;
- data writes that survive throttling (queue and retry with backoff, session-locked profiles);
- soft launch to a private server or a small audience first.
See [[DataStores, Session Locking and ProfileStore]] and [[Analytics, Live Ops and Events]].

---

## Patterns across all of these

| Pattern | Incidents | Control |
|---|---|---|
| Config or data pushed globally at once | Cloudflare 2019, 2025 (x2), Google 2025, Fastly 2021, CrowdStrike 2024 | Staged rollout for config; validate generated files; global kill switch for emergencies only |
| Blank/missing parameter means "all" or a dangerous default | Cloudflare 2026, Google 2025, UniSuper 2024 | Required, typed parameters; reject blanks at write time |
| Destructive tool with no guard rails | AWS S3 2017, Atlassian 2022, GitLab 2017, AWS 2025 | Soft delete, count checks, floors, circuit breakers, dry runs |
| Backups untested or in the same blast radius | GitLab 2017, UniSuper 2024 | Automated restore tests; one copy at another provider |
| Monitoring/tools depend on the failed system | Roblox 2021, Facebook 2021, AWS 2017 | Out-of-band monitoring, status page and admin access |
| Retry storms and thundering herds in recovery | Google 2025, AWS 2025, Roblox 2021 | Jittered exponential backoff; admit load gradually |
| Dead code, reused flags, bad defaults | Knight 2012, Inngest 2026 | Delete dead code; never reuse flags; safe defaults; cache last-known config |
| Cached private data | Steam 2015 | `Cache-Control: private, no-store`; bypass cache with session |
| Untrusted input interpreted | Log4Shell, Cloudflare 2019 | Structured logging; regex timeouts / linear engines |

## Lessons mapped to vault notes

| Practice | Where it's built |
|---|---|
| Feature flags, kill switches, last-known-good config, flag hygiene | [[Configuration and Feature Flags]] |
| Backup scripts, restore tests, PITR, off-provider copies, DR runbook | [[Backups and Disaster Recovery]] |
| Roblox player data under failure: session locking, retries, BindToClose | [[DataStores, Session Locking and ProfileStore]] |
| Retries, backoff, circuit breakers, fail open/closed | [[Error Handling Result Types and Resilience]] |
| Soft delete, migrations, constraints on blank fields | [[Schema Design Indexes and Migrations]] |
| Typed IDs | [[Domain Modelling for Apps]] |
| Uptime checks, alerting, status page | [[Observability Logs Metrics Traces and Uptime]] |
| Desktop app behaviour when the server is down | [[In-App Licensing Engineering]], [[Licence Server and Activation Backend]] |
| Deploy verification and rollback on a VPS/PaaS | [[Deploying Backends Docker PaaS and VPS]] |
| Cache headers for logged-in pages | [[Caching and Scaling Just Enough]] |
| Structured logging | [[Logging and Telemetry for Desktop Apps]] |
| Destructive background jobs with limits | [[Background Jobs and Queues]] |
| Bad update rollout on the desktop | [[Auto-Update Options]], [[Postmortems - Supply Chain and Update Failures]] |

## Checklist distilled from these incidents

**Deploys and config**
- [ ] Every deploy is automated and verifies each instance reports the new build SHA. (Knight)
- [ ] Rollback is one command and has been tested this month. (Knight)
- [ ] New code paths merge behind a flag that's off by default, then roll out 1% → 10% → 100%. (Google 2025)
- [ ] Config and generated data files go through validation (schema, size, counts) and a staged rollout, the same as code. (Cloudflare 2025, Fastly, CrowdStrike)
- [ ] Loaders keep the last known good file and never crash on bad input. (Cloudflare 2025)
- [ ] A global kill switch exists for each risky feature, used only for emergencies. (Cloudflare 2019, Google 2025)
- [ ] Flag defaults equal current safe behaviour; fetched flag values are cached on disk. (Inngest)
- [ ] Old flags and dead code are removed once a rollout finishes; flag names are never reused. (Knight, Inngest)
- [ ] No big infrastructure change right before a launch or event. (Roblox 2021)

**Destructive operations**
- [ ] Deletes are soft by default; a separate job hard-deletes after a retention period. (Atlassian)
- [ ] Bulk/delete APIs reject blank or missing filters; parameters are typed, not strings. (Cloudflare 2026, UniSuper)
- [ ] Destructive jobs have a maximum batch size, a floor and a circuit breaker on unusual counts. (AWS 2017, AWS 2025, Cloudflare 2026)
- [ ] Bulk scripts print the affected count and require confirmation if it's unexpected. (Atlassian)
- [ ] IDs are distinct types in code. (Atlassian)
- [ ] Production shells are visibly different (red prompt, hostname shown). (GitLab)

**Backups and recovery**
- [ ] Nightly encrypted backups plus point-in-time recovery once data matters. (GitLab)
- [ ] An automated restore test runs weekly and alerts on failure. (GitLab)
- [ ] Backup-failure alerts are tested end to end, including a dead-man's-switch. (GitLab)
- [ ] One backup copy lives with a different provider and survives losing the main account. (UniSuper)
- [ ] I can restore one user's data without rolling back everyone. (Atlassian)
- [ ] Customer contact list exists outside the product (for example, in the payment provider). (Atlassian)
- [ ] I have done a cold start of the whole backend from backups and timed it. (AWS 2017)

**Resilience**
- [ ] All retry loops (server and desktop client) use jittered exponential backoff with a cap. (Google 2025, AWS 2025)
- [ ] Desktop apps keep working with a cached licence and grace period when the server is unreachable. (AWS 2025)
- [ ] Roblox games never overwrite player data after a failed load and use session locking. (Roblox 2021)
- [ ] After an outage, load is admitted gradually. (Roblox 2021)
- [ ] Monitoring, status page and admin access don't depend on the main provider. (Roblox 2021, Facebook, AWS 2017)
- [ ] Out-of-band access works: VPS console, registrar login, SSH keys reachable offline. (Facebook)

**Input and caching**
- [ ] Logged-in responses send `Cache-Control: private, no-store`; CDN bypasses on session cookie. (Steam)
- [ ] Logging uses message templates; nothing in a log message is interpreted. (Log4Shell)
- [ ] Regex on user input uses timeouts or `RegexOptions.NonBacktracking`. (Cloudflare 2019)
- [ ] An SBOM exists for each release so "am I affected?" takes minutes. (Log4Shell)

**Launch**
- [ ] Load test at a multiple of expected peak; a degrade plan exists for 10x. (Pokémon GO)
- [ ] Launch is staged by region, platform or invite wave where possible. (Pokémon GO)

## Worked example

**Task:** plan launch week for a new Roblox simulator and the licence server behind a paid screenshot tool's v2 release, using this note.

1. **Roblox launch (C1, D1, D2):** expect the first weekend to bring the most players at once. Budget DataStore requests per player (load once, save on an interval and on leave, never on every click). Test with many players in a test server. Use ProfileStore session locking so a server crash cannot duplicate items ([[DataStores, Session Locking and ProfileStore]]). Add a "maintenance" flag in a config place or MemoryStore that the game checks, so a broken shop can be switched off without a new publish.
2. **Licence server deploy (A2, A5, A6):** ship v2 behind a feature flag. Roll the new validation logic out to a small share of activations first, watch error rates for an hour, then widen. Config files and rules go through the same rollout as code; Cloudflare's 2025 feature-file outage shows a config file can take everything down.
3. **Data safety (B1 GitLab, B6 GitHub):** take a backup before the migration and **time a restore** on a spare database the week before. Destructive scripts need a typed confirmation of the host name. Database failover is manual.
4. **Dependencies (C2, C5):** the app must keep working if the licence server is unreachable: cached licence plus an offline grace period, so an AWS us-east-1 bad day does not lock paying users out ([[In-App Licensing Engineering]]).
5. **Caching (B5 Steam):** responses that depend on a logged-in user send `Cache-Control: private, no-store`.
6. **Comms:** a status page and a pinned Discord message template ready before launch.
7. **After launch:** write a short postmortem for anything that broke, in this note's format, and add new lessons to the checklist.

## Pitfalls

- **"It's only a config change."** Most of the outages above were config. Fix: the same rollout path as code.
- **Testing the happy path of backups.** Fix: restore, then query the restored data.
- **Hard-coded "safe" defaults that are actually old behaviour.** Fix: review defaults when a flag reaches 100% and remove the flag.
- **Emergency changes skipping review.** Steam and Cloudflare 2025 were emergency-time changes. Fix: pre-built emergency configs and a fast-but-staged path.
- **Retrying immediately in a loop.** Fix: jittered exponential backoff with a maximum, in clients and servers.
- **Status page on the same host as the app.** Fix: a separate provider.
- **Doing risky repairs late at night alone.** Fix: write the plan down, sleep, then do it. As a solo dev, your rested self is your second reviewer.
- **Assuming the platform never fails** (Roblox, AWS, Cloudflare). Fix: decide in advance what your app or game does when it does.
- **Blameful postmortems.** GitLab and Atlassian published honest, blameless reviews and kept customers' trust. Fix: write your own incidents up the same way, even if only for yourself. See [[Documentation for Solo Products]].

## FAQ

**What is the most common root cause across these incidents?**
A change pushed everywhere at once: a deploy, a config file, a regex or a feature file. Staged rollout plus a fast rollback would have shrunk most of them.

**Do backups count if I have never restored one?**
No. GitLab in 2017 found its backups were not working when it needed them. Time a real restore regularly.

**Should my small backend fail over automatically?**
Usually not across regions. GitHub's 2018 incident shows fast automatic failover can turn a 43-second blip into a day of repair. Prefer manual failover with a runbook.

**How do I protect a Roblox game launch?**
Session-locked data, a DataStore request budget, a server-side kill switch for risky features, and a test with many players before launch. See C1 and D2.

**My desktop app depends on my licence server. What if it is down?**
Cache the last good licence and allow an offline grace period, so a server or cloud outage does not lock out paying users.

**What should a status page show?**
Each part separately (website, licence checks, sync, downloads) and a short human update. GitHub added per-service status after 2018.

**What do I write after my own incident?**
Use this note's format: date, what happened, root cause, impact, how it was found and fixed, lessons. Keep it blameless and short.

## Unverified / changes fast

- **Cloudflare 2025-12-05** details (25 minutes, React Server Components mitigation, FL1 Lua nil) are from general knowledge; the postmortem was not re-fetched.
- **Cloudflare 2023-11** recovery duration is approximate.
- **UniSuper** exact outage dates and whether all recovery data came from Google Cloud Storage or the other provider: check Google's post.
- **Knight Capital** and **Steam** figures are from the SEC order and Valve's statement as remembered; not re-fetched.
- **Cloudflare 2026-02-20** post's own start time (17:48 vs 17:56 UTC) and duration don't agree internally.
- **Facebook** outage start time is approximate.
- Older postmortems (AWS 2017, Fastly, Facebook, Log4Shell, Cloudflare 2019 and 2023) were not re-fetched on 2026-11-28.

## Sources

"Fetched" means read on 2026-11-28 to confirm the facts above.

- Roblox return to service (fetched): https://about.roblox.com/newsroom/2022/01/roblox-return-to-service-10-28-10-31-2021
- GitLab database outage postmortem (fetched): https://about.gitlab.com/blog/2017/02/10/postmortem-of-database-outage-of-january-31/
- GitHub October 21 post-incident analysis (fetched): https://github.blog/news-insights/company-news/oct21-post-incident-analysis/
- Atlassian April 2022 PIR (fetched): https://www.atlassian.com/engineering/post-incident-review-april-2022-outage
- Google Cloud incident, 2025-06-12 (fetched): https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW
- AWS DynamoDB us-east-1, 2025-10 (fetched): https://aws.amazon.com/message/101925/
- Cloudflare 2025-11-18 (fetched): https://blog.cloudflare.com/18-november-2025-outage/
- Cloudflare 2026-02-20 (fetched): https://blog.cloudflare.com/cloudflare-outage-february-20-2026/
- Inngest July 2026 RCA (fetched): https://www.inngest.com/blog/2026-07-23-incident-rca-july-2026
- Cloudflare 2025-12-05: https://blog.cloudflare.com/5-december-2025-outage/
- Cloudflare 2019-07-02: https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/
- Cloudflare 2023-11 control plane: https://blog.cloudflare.com/post-mortem-on-cloudflare-control-plane-and-analytics-outage/
- AWS S3 2017: https://aws.amazon.com/message/41926/
- Meta October 2021: https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/
- Fastly June 2021: https://www.fastly.com/blog/summary-of-june-8-outage
- SEC Knight Capital order: https://www.sec.gov/litigation/admin/2013/34-70694.pdf
- Google Cloud UniSuper incident: https://cloud.google.com/blog/products/infrastructure/details-of-google-cloud-gcve-incident
- Valve Steam statement 2015: https://store.steampowered.com/news/19852/
- Apache Log4j security: https://logging.apache.org/log4j/2.x/security.html
- CSRB Log4j report: https://www.cisa.gov/resources-tools/resources/csrb-report-log4j-event
- Google Cloud, Pokémon GO (confirmed via search): https://cloud.google.com/blog/products/containers-kubernetes/bringing-pokemon-go-to-life-on-google-cloud
- Dan Luu's postmortem collection (index for more reading): https://github.com/danluu/post-mortems

## Related

- [[Backups and Disaster Recovery]] - scripts and runbook these incidents call for
- [[Configuration and Feature Flags]] - kill switches, staged config, flag hygiene
- [[DataStores, Session Locking and ProfileStore]] - Roblox data under platform failure
- [[Error Handling Result Types and Resilience]]
- [[Observability Logs Metrics Traces and Uptime]]
- [[Deploying Backends Docker PaaS and VPS]]
- [[In-App Licensing Engineering]]
- [[Auto-Update Options]]
- [[Postmortems - Supply Chain and Update Failures]]
- [[Postmortems - Security Breaches in Password Managers and Auth]]
- [[Postmortems - Game Launches, Live Ops and Economy Failures]] — game launch capacity, patch and economy failures (added 2026-12-01)
- [[Postmortems - Platform Shutdowns, API Pricing and Bill Shocks]] · [[Postmortems - Discord Bots and Platform Changes]]
