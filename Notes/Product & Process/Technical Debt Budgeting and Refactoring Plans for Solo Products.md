---
created: 2026-12-01
updated: 2026-12-01
tags: [product, process, technical-debt, refactoring, maintenance, dependencies]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "A process for one person (plus AI coding agents) to find, price, budget and pay down technical debt in a live product: a debt register (DEBT.md) with interest and risk, a tested ranking script that fits work into an hours budget, budget models per product stage, a refactoring plan template (characterisation tests, strangler fig, parallel change), dependency-debt cadence, agent guardrails, the money side for UK / US / EU sellers, and worked examples for a Discord bot and a Roblox simulator."
use-when: ["a live product is getting slower to change and you can't say why", "deciding how much time to spend on refactoring vs features", "writing a refactoring plan before letting an AI agent touch old code", "dependencies are several majors behind and updates feel risky", "planning a quarter that includes maintenance work", "deciding between a rewrite and a refactor"]
stack: [python, github-actions, renovate, dependabot]
level: intermediate
verified: 2026-12-01
---

# Technical Debt Budgeting and Refactoring Plans for Solo Products

> [!summary] TL;DR
> - **Technical debt is anything in the code, tests, tooling or infrastructure that makes the next change slower or riskier than it should be.** It only matters when it charges *interest*: hours lost every week, bugs, or risk of an outage. Debt nobody touches is free; leave it.
> - **Keep a debt register** (`DEBT.md` or issues with a `debt` label) with four numbers per item: weekly interest in hours, risk (1–5), and a low/high fix estimate. Without numbers, debt work loses every argument with features.
> - **Budget it like rent:** a fixed share of build hours (default **20%** for a live product, **10%** pre-launch, **30–50%** for one "stabilise" cycle after a messy launch), spent on the items with the best payback inside 12 weeks. The ranking script below does the maths.
> - **Never refactor without a safety net:** characterisation tests first, then small steps (parallel change, strangler fig, branch by abstraction), each shippable and reversible. AI agents are excellent at mechanical refactors *inside* that net and dangerous outside it.
> - **Dependency debt is the debt that bites hardest** (platform API removals, security fixes you can't take). Update on a schedule: patch weekly, minor monthly, major quarterly, with Renovate or Dependabot grouping.
> - **Rewrite only when** the platform itself is going away or the core data model is wrong; otherwise refactor in place. Most solo rewrites never ship.

## Use this note when

- Features that used to take an evening now take a week, and the code is the reason.
- An AI agent keeps breaking unrelated parts of the app when it changes something.
- A platform deadline is coming (Discord API version, Roblox deprecation, Chrome Manifest change, Android target API level) and the code is behind.
- You are planning a quarter and need to decide how much maintenance to include.
- You are about to say "I'll just rewrite it".

Read instead:
- The mechanics of refactoring old code safely (seams, test doubles, specific patterns in C# and TypeScript) → [[Refactoring Legacy Code Safely]].
- Architecture smells to look for → [[Architecture Anti-Patterns Checklist]].
- Recording a big technical decision → [[Architecture Decision Records]].
- Keeping dependencies clean and safe → [[Dependency and Supply-Chain Hygiene]].
- Deciding between debt work and features with RICE or value-vs-effort → [[Prioritisation Frameworks]] (this note supplies the debt-side numbers).
- Running several products, each with its own maintenance floor → [[Running Multiple Products - Portfolio Planning for One Person]].

## 1. What counts as technical debt

Ward Cunningham's original metaphor (OOPSLA 1992) was about shipping code that reflects your current understanding and refactoring as understanding improves. Martin Fowler's "technical debt quadrant" (2009) splits it by *deliberate vs inadvertent* and *prudent vs reckless*. For a solo builder, a type table is more useful because each type has a different fix and a different budget line.

| Type | Examples | Typical interest | Typical fix |
|---|---|---|---|
| **Code debt** | Copy-pasted handlers, 900-line files, unclear names, dead code | Slower changes, bugs where copies drift apart | Extract function/module, delete dead code |
| **Design / architecture debt** | UI talks straight to the database; one global state object; no boundary between game logic and Roblox instances | Every feature touches everything | Introduce a boundary (service, module, interface), strangler fig |
| **Test debt** | No tests on the money path; flaky end-to-end tests; tests that assert implementation | Fear of change; slow releases; regressions | Characterisation tests, delete or quarantine flaky tests |
| **Dependency debt** | Framework two majors behind; abandoned package; pinned to an old SDK | Security fixes you can't take; forced big-bang upgrade at the worst moment | Scheduled updates, replace abandoned packages |
| **Platform debt** | Using an API version or feature with an announced removal date | A hard deadline you don't control | Migrate before the deadline (see [[Platform Risk - Surviving API, Policy and Store Changes]]) |
| **Infrastructure / ops debt** | Manual deploys; hand-run migrations; no backups tested; secrets in a text file | Outages, slow recovery, lost evenings | Automate one step at a time; CI release pipeline |
| **Data debt** | Inconsistent formats, missing migrations, duplicated user records | Bugs that corrupt data; painful support | Schema versioning, migration scripts, clean-up jobs |
| **Documentation debt** | No ARCHITECTURE.md, no RELEASING.md, outdated README | Agents and future-you guess wrong | Write the missing file the next time you need it |
| **AI-generated debt** | Plausible but duplicated helpers; inconsistent patterns between agent sessions; unused abstractions; over-broad try/catch | Codebase drifts into several styles; agents copy the worst one | Conventions file, lint rules, periodic consolidation pass |
| **Flag debt** | Feature flags left in after full rollout | Dead branches, confusing config | Flag expiry dates (see [[Feature Flags and Kill Switches as a Release Process]]) |

**Not debt:** code you dislike but never change; a "better" framework you'd like to try; missing features. Calling these debt inflates the register and makes the real items look smaller.

## 2. Interest, principal and risk: putting numbers on debt

| Term | Meaning | How to estimate quickly |
|---|---|---|
| **Principal** | Hours to fix it | Three-point estimate (low, likely, high) as in [[MVP Scoping and Estimation]] |
| **Interest** | Hours lost per week because it exists | Look at the last 4–8 weeks: how many sessions touched this area, and how much extra time did each take? |
| **Risk** | Chance × cost of a bad event (outage, data loss, security hole, missed platform deadline) | Score 1–5 and convert to expected hours per week (table below) |
| **Payback** | Principal ÷ (interest + risk hours per week) | Under 12 weeks = do it soon; over 26 weeks = only if it unblocks the roadmap |

Risk conversion used by the ranking script (a deliberate simplification; tune it):

| Risk score | Meaning | Expected cost per week |
|---|---|---|
| 1 | Cosmetic; nothing bad happens | 0 h |
| 2 | Occasional small bug | 0.25 h |
| 3 | Likely bug in a used feature; support tickets | 0.75 h |
| 4 | Could break the money path, lose data, or miss a platform deadline | 1.5 h |
| 5 | Security exposure or a deadline inside 3 months | 3 h |

Signals that debt is charging interest (collect them in the weekly review, [[Weekly and Monthly Review Template]]):

| Signal | Where to see it |
|---|---|
| Change in one place breaks another | Bug tracker labels, rollback count |
| Same file appears in most commits | `git log --format= --name-only --since=8.weeks | sort | uniq -c | sort -rn | head` |
| Estimates in this area overrun by 2× or more | Estimate-vs-actual sheet ([[MVP Scoping and Estimation]]) |
| Agent sessions in this area need many retries | Session notes, NEXT.md |
| Dependabot/Renovate PRs pile up unmerged | Open PR count |
| Support tickets cluster on one feature | Feedback log ([[User Feedback Loops and Building in Public]]) |
| Onboarding a collaborator takes days | Collaborator feedback ([[Working with Collaborators and Freelancers]]) |

### Hotspot command (git)

Not run — check before use. Lists the files changed most often in the last 12 weeks, which is where debt costs the most.

```bash
git log --since="12 weeks ago" --format= --name-only \
  | grep -vE '^(package-lock\.json|pnpm-lock\.yaml|.*\.lock)$' \
  | sort | uniq -c | sort -rn | head -20
```

Combine with file size (lines) to find **large and frequently changed** files: those are the best refactoring targets. A large file nobody touches is not a priority.

## 3. The debt register

Keep it in the repo so agents can read it. One table, one row per item, short.

```markdown
# DEBT.md

Budget: 20% of build hours (about 2 h of every 10). Reviewed: monthly. Last review: 2026-12-01.

| ID | Title | Type | Interest h/wk | Risk 1-5 | Fix h (low-high) | Blocks roadmap | Payback wk | Status | Notes |
|----|-------|------|---------------|----------|------------------|----------------|-----------|--------|-------|
| D1 | Permission checks copy-pasted in 14 command handlers | code | 1.5 | 3 | 4-8 | n | 2.7 | planned | Drifted copies caused #212 |
| D2 | No tests on reminder scheduler | tests | 1.0 | 4 | 5-10 | y | 3.0 | doing | Needed before timezone feature |
| D3 | discord.js two majors behind | dependency | 0.25 | 4 | 3-12 | n | 4.3 | next | Check changelog for breaking changes |

## Rules
- An item needs evidence (issue link, commit, ticket) for its interest number.
- Items with payback over 26 weeks and no roadmap block are closed as "accepted debt" (keep the row, mark it).
- Every new deliberate shortcut gets a row the day it is taken, with the reason and a review date.
```

**Deliberate debt** is fine when it is written down: "Shipped raid mode with in-memory state; move to Redis before sharding (review 2027-03-01)." The danger is the shortcut nobody records.

## 4. Ranking script: fit debt into an hours budget

Run on 2026-12-01 with Python 3.15.0 on the sample CSV below; output shown. It ranks items by hours saved over a horizon divided by fix cost, doubles the score of roadmap blockers, plans on the **pessimistic** estimate, and marks items that don't pay back inside the horizon as WAIT.

```python
#!/usr/bin/env python3
"""Rank a technical-debt register and fit it into an hours budget.

Usage: python debt_rank.py debt.csv --budget-hours 24 --weeks 12

CSV columns:
id,title,area,interest_hours_per_week,risk(1-5),fix_hours_low,fix_hours_high,blocks_roadmap(y/n)
"""
import argparse
import csv
import sys

RISK_HOURS = {1: 0.0, 2: 0.25, 3: 0.75, 4: 1.5, 5: 3.0}  # expected weekly cost of the risk


def load(path):
    rows = []
    with open(path, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            low = float(r["fix_hours_low"])
            high = float(r["fix_hours_high"])
            if high < low:
                sys.exit(f"{r['id']}: fix_hours_high < fix_hours_low")
            risk = int(r["risk"])
            if risk not in RISK_HOURS:
                sys.exit(f"{r['id']}: risk must be 1-5")
            rows.append({
                "id": r["id"],
                "title": r["title"],
                "area": r["area"],
                "interest": float(r["interest_hours_per_week"]),
                "risk": risk,
                "fix": (low + 4 * ((low + high) / 2) + high) / 6,  # PERT-style mean
                "fix_high": high,
                "blocks": r["blocks_roadmap"].strip().lower() == "y",
            })
    return rows


def score(row, weeks):
    weekly_cost = row["interest"] + RISK_HOURS[row["risk"]]
    saved = weekly_cost * weeks
    payback_weeks = row["fix"] / weekly_cost if weekly_cost else float("inf")
    ratio = saved / row["fix"] if row["fix"] else float("inf")
    if row["blocks"]:
        ratio *= 2  # roadmap blockers jump the queue
    return weekly_cost, saved, payback_weeks, ratio


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("csv")
    ap.add_argument("--budget-hours", type=float, required=True)
    ap.add_argument("--weeks", type=int, default=12, help="horizon the fix must pay back in")
    a = ap.parse_args()

    rows = load(a.csv)
    scored = []
    for r in rows:
        wc, saved, pb, ratio = score(r, a.weeks)
        scored.append((ratio, r, wc, saved, pb))
    scored.sort(key=lambda t: t[0], reverse=True)

    used = 0.0
    print(f"{'id':<6}{'ratio':>7}{'fix h':>7}{'payback wk':>12}  plan   title")
    for ratio, r, wc, saved, pb in scored:
        fits = used + r["fix_high"] <= a.budget_hours  # plan on the pessimistic estimate
        worth = pb <= a.weeks
        if fits and worth:
            used += r["fix_high"]
            plan = "DO"
        elif not worth:
            plan = "WAIT"
        else:
            plan = "NEXT"
        print(f"{r['id']:<6}{ratio:>7.1f}{r['fix']:>7.1f}{pb:>12.1f}  {plan:<5}  {r['title']}")
    print(f"\nPlanned {used:.1f} of {a.budget_hours:.1f} budget hours (pessimistic estimates).")


if __name__ == "__main__":
    main()
```

Sample `debt.csv`:

```csv
id,title,area,interest_hours_per_week,risk,fix_hours_low,fix_hours_high,blocks_roadmap
D1,Command handlers copy-paste permission checks,code,1.5,3,4,8,n
D2,No tests on reminder scheduler,tests,1.0,4,5,10,y
D3,discord.js two majors behind,dependency,0.25,4,3,12,n
D4,Config spread across env and JSON,code,0.5,2,2,4,n
D5,Hand-rolled SQL migrations,infra,0.25,3,6,16,n
D6,Logs have no request id,observability,0.75,2,1,3,n
```

Output (2026-12-01):

```text
id      ratio  fix h  payback wk  plan   title
D2        8.0    7.5         3.0  DO     No tests on reminder scheduler
D6        6.0    2.0         2.0  DO     Logs have no request id
D1        4.5    6.0         2.7  DO     Command handlers copy-paste permission checks
D4        3.0    3.0         4.0  NEXT   Config spread across env and JSON
D3        2.8    7.5         4.3  NEXT   discord.js two majors behind
D5        1.1   11.0        11.0  NEXT   Hand-rolled SQL migrations

Planned 21.0 of 24.0 budget hours (pessimistic estimates).
```

Read it with judgement: D3 (dependency) has a low ratio but a risk that grows over time and a likely platform deadline; if a security advisory or a removal date appears, bump its risk to 5 and it jumps the queue.

## 5. Budget models: how much time, and how to protect it

| Model | How it works | Good for | Watch out for |
|---|---|---|---|
| **Fixed share** | 10–30% of build hours every week go to the register | Live products with steady work | Gets skipped in "busy" weeks unless it is a named block |
| **Boy-scout rule** | Leave each file you touch a little better (rename, extract, add a test) | All stages; costs minutes | Can turn into unplanned refactors; cap it at ~15 minutes per task |
| **Paired debt** | Each feature card that touches a debt area includes fixing that debt | Debt that blocks a planned feature | Feature estimates must include the debt fix |
| **Cleanup cycle** | One cycle (1–2 weeks) per quarter only for debt and polish | After a big launch or season; Roblox update cadence; game jams | Easy to postpone forever; put it on the roadmap ([[Roadmaps and Release Planning]]) |
| **Stabilise cycle** | 30–50% for one cycle after a messy launch or incident run | Post-launch firefighting | End it with a written exit criterion (e.g. "zero SEV2 for 3 weeks") |
| **Deadline-driven** | Platform removal date forces a migration | Platform debt | Start at least 2 release cycles before the date |

Default budget by product stage:

| Stage | Debt share | Why |
|---|---|---|
| Prototype / validation | 0–5% | Code may be thrown away; record shortcuts only |
| Pre-launch MVP | 10% | Keep the money path, data and release pipeline clean |
| First 6 weeks after launch | 30–50% (stabilise) | Bugs and support dominate; make change safe again |
| Growing live product | 20% | Steady state |
| Maintenance mode | Most of the remaining hours | Dependencies and platform changes are the job now |
| Sunset planned | Only security and data-export work | No point polishing ([[Finishing, Shipping and Killing Projects]]) |

**Protecting the budget:** put debt cards on the same board as features with a `debt` label ([[Solo Planning and Task Management]]), and add a line to the weekly scorecard: "Debt hours this week / budget". If the number is zero three weeks running, the budget is fictional; either lower it honestly or schedule a cleanup cycle.

## 6. Refactoring plan template

Use this before any refactor longer than one session, and give it to the agent as the brief.

```markdown
# Refactor plan: <title> (DEBT row D<n>)

## Goal (one sentence, measurable)
e.g. "All 14 command handlers use one requirePermission() helper; no handler contains its own permission logic."

## Why now
Interest: <h/week>, risk: <1-5>, blocks: <roadmap item or none>.

## Behaviour that must not change
- List of user-visible behaviours, error messages, data formats, API responses, save formats.

## Safety net (must exist before step 1)
- [ ] Characterisation tests covering the behaviours above (record current output, assert it stays the same)
- [ ] CI runs them on every commit
- [ ] Rollback path: revert commit / previous release / flag off

## Steps (each one shippable on its own)
1. Add the new structure alongside the old (parallel change: expand)
2. Move callers one at a time (migrate)
3. Delete the old structure when nothing uses it (contract)

## Out of scope
- No behaviour changes, no renames outside the touched module, no dependency upgrades.

## Done when
- Goal met, tests green, no new warnings, DEBT row closed with a link to the PR.

## Time box
Pessimistic estimate <h>. Circuit breaker: if 1.5× the estimate is spent, stop, ship what is done, re-plan.
```

### Refactoring patterns that suit one person

| Pattern | Use when | Steps |
|---|---|---|
| **Characterisation tests** | Code has no tests and you need to change it | Call the code with real inputs, record outputs, assert them; fix the tests only if behaviour was a bug you intend to change |
| **Parallel change (expand → migrate → contract)** | Changing an interface, data format or function signature | Add new alongside old, move callers, remove old; each step a separate release |
| **Strangler fig** | Replacing a large module or service gradually | Route new behaviour through a new module; move old behaviour across feature by feature; delete the old module last (Fowler, 2004) |
| **Branch by abstraction** | Swapping an implementation (database, HTTP client, renderer) | Introduce an interface, make old code implement it, add the new implementation behind a flag, switch, delete old |
| **Extract and test** | One huge function | Extract pure logic into functions, test them, leave I/O at the edges |
| **Delete first** | Dead code, unused flags, unused settings | Search usages, delete, run tests; cheapest refactor there is |

Mechanics of each in C# and TypeScript: [[Refactoring Legacy Code Safely]].

### Characterisation test example (TypeScript, Vitest)

Not run — check before use. Records the current output of a price formatter before refactoring it.

```ts
// tests/characterisation/formatPrice.test.ts
import { describe, it, expect } from "vitest";
import { formatPrice } from "../../src/billing/formatPrice";

const cases: Array<[number, string, string]> = [
  [599, "GBP", "en-GB"],
  [699, "USD", "en-US"],
  [699, "EUR", "de-DE"],
  [0, "USD", "en-US"],
  [123456, "JPY", "ja-JP"],
];

describe("formatPrice (characterisation)", () => {
  it.each(cases)("%i %s %s", (minor, currency, locale) => {
    // toMatchSnapshot records today's behaviour on first run.
    // Review the snapshot file once by hand; after that any change fails the test.
    expect(formatPrice(minor, currency, locale)).toMatchSnapshot();
  });
});
```

## 7. Refactoring with AI coding agents

Agents are fast at mechanical change across many files and poor at noticing that a behaviour silently changed. Rules:

| Rule | Why |
|---|---|
| Write or generate characterisation tests **in a separate session** before the refactor, and review them yourself | An agent that writes tests and refactor together can make both wrong in the same way |
| One refactor goal per session, stated as the plan's goal sentence | Stops "while I'm here" changes |
| Forbid behaviour changes in the brief, and list protected files (save formats, migrations, public API) | See hooks that block protected files in [[Writing Specs for AI Coding Agents]] |
| Ask for a plan and a list of files first; approve before edits | Plan → build → verify loop in [[Working with AI Coding Assistants]] |
| Require a diff summary: "behaviour changes: none" plus any exceptions | Forces the agent to look |
| Review the test diff before the code diff | A changed snapshot is a changed behaviour |
| Add a conventions file entry after the refactor ("use requirePermission(); never inline checks") | Stops the next session reintroducing the old pattern |

Prompt (copy and fill):

```text
You are refactoring, not adding features. Read DEBT.md row D1 and docs/refactor-D1.md.
1. List every file you will change and why. Stop and wait for approval.
2. After approval, make the change in small commits following the plan's steps.
3. Do not change user-visible behaviour, error text, data formats or tests' expected values.
   If a characterisation test fails, stop and report; do not update the snapshot.
4. Finish with: files changed, tests run and their result, "behaviour changes: none" or a list.
```

**AI-generated debt** needs its own monthly pass: search for duplicate helpers (`rg -n "function (format|parse|validate)" src | sort`), unused exports (`npx knip` for TypeScript, `dotnet build -warnaserror` with IDE0051/IDE0052 analyzers for C#), and inconsistent error handling. Consolidate, then record the winning pattern in CLAUDE.md or AGENTS.md ([[CLAUDE.md and AGENTS.md Templates per Project Type]]).

## 8. Dependency debt: update on a schedule

| Update type | Cadence | How |
|---|---|---|
| Security advisories | Same week | Dependabot security updates or Renovate `vulnerabilityAlerts` |
| Patch | Weekly, grouped, auto-merge if CI passes | Group all patches into one PR |
| Minor | Monthly | One grouped PR, read release notes for deprecations |
| Major | Quarterly, one at a time | Read migration guide, run full test suite, release alone |
| Runtime (Node, .NET, Python, Luau tooling) | Track end-of-life dates; move before EOL | Put the EOL date in the obligations calendar ([[Running Multiple Products - Portfolio Planning for One Person]]) |
| Abandoned packages | When last release > 18 months and open security issues | Replace or vendor; record in DEBT.md |

### Renovate config (grouped, scheduled)

Not run — check before use; Renovate option names change, check the docs.

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": ["config:recommended"],
  "timezone": "Europe/London",
  "schedule": ["before 9am on monday"],
  "prConcurrentLimit": 3,
  "packageRules": [
    {
      "matchUpdateTypes": ["patch"],
      "groupName": "patch updates",
      "automerge": true
    },
    {
      "matchUpdateTypes": ["minor"],
      "groupName": "minor updates",
      "schedule": ["before 9am on the first day of the month"]
    },
    {
      "matchUpdateTypes": ["major"],
      "dependencyDashboardApproval": true
    }
  ],
  "vulnerabilityAlerts": { "labels": ["security"], "schedule": ["at any time"] }
}
```

Set `timezone` to your own (for example `America/New_York` or `Europe/Berlin`).

### Dependabot equivalent

Not run — check before use.

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
      day: "monday"
    open-pull-requests-limit: 3
    groups:
      minor-and-patch:
        update-types: ["minor", "patch"]
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "monthly"
```

More on lockfiles, pinning and supply-chain checks: [[Dependency and Supply-Chain Hygiene]].

## 9. Debt by product type

| Product | Debt that bites most | Typical forced deadline | Budget tip |
|---|---|---|---|
| **Discord bot** | Library major versions (discord.js, discord.py), gateway/intent changes, in-memory state that blocks sharding | Discord API version deprecations; library EOL | Keep a canary bot on the next library version ([[Discord Bot Architecture and Scaling]]) |
| **Roblox game** | Client-trusting remotes, DataStore code without session locking, giant LocalScripts, deprecated APIs | Roblox deprecations and engine changes ([[Roblox Platform Changes and Roadmap 2025-2027]]) | Cleanup cycle after each major update; strict typing as you touch files ([[Luau Strict Typing and the New Type Solver]]) |
| **Desktop tool** | Framework version (.NET LTS end dates), installer and updater scripts, Win32 interop sprawl | .NET support end dates; code-signing certificate changes | Upgrade .NET on the LTS cadence; keep release pipeline in CI |
| **Mobile app** | SDK versions (Expo SDK, Flutter), store target API level, native module upgrades | Google Play target API level each year; Xcode/iOS SDK minimums | Upgrade Expo/Flutter SDK within 1–2 releases of each new one |
| **Web / SaaS** | Framework majors, ORM migrations, auth library changes, billing webhooks | Runtime EOL (Node LTS); provider API versions (Stripe API versions) | Pin provider API versions and upgrade deliberately |
| **Browser extension** | Manifest version, permissions creep, unsupported APIs per browser | Chrome Manifest changes; store policy updates | Keep a cross-browser test run ([[Browser Extension End-to-End Testing]]) |
| **CLI** | Argument parsing sprawl, platform-specific paths, packaging | Runtime EOL; package registry changes | Tests on all three OSes in CI |
| **Indie game** | Engine version, save-format migrations, platform SDKs (Steamworks) | Engine LTS end; console/store SDK minimums | Stay on engine LTS; version every save file |

## 10. Refactor or rewrite?

| Situation | Choice |
|---|---|
| Code works, is ugly, and changes often | **Refactor** in place, hotspots first |
| Code works and rarely changes | **Leave it**; accept the debt |
| The platform or runtime is going away (MV2-only extension, unsupported framework) | **Port** (a targeted rewrite of the layer that touches the platform), keep the logic |
| Core data model is wrong (e.g. one record per user where it must be per team) | **Migrate the model** with parallel change; rewrite only the parts that depend on it |
| You want to learn a new stack | Not a reason; build something new instead |
| Product is being sunset within a year | Neither; security and export fixes only |
| Rewrite is the only option | Ship it behind a flag to a small group, keep the old version running, and set a kill date for the old one |

Most solo rewrites fail because the old product keeps needing fixes while the new one is built, so neither ships. If you rewrite, freeze features on the old version and cap the rewrite with an appetite (weeks, not months) and a circuit breaker, as in [[MVP Scoping and Estimation]].

## 11. The money side: debt work, tax and contracts (UK / US / EU)

Not tax advice; check with HMRC, the IRS or your EU country's tax office, or an accountant.

| Question | UK | US | EU |
|---|---|---|---|
| Are your own refactoring hours deductible? | No for a sole trader's own time (you can't pay yourself a deductible wage); tools, hosting and contractor fees for the work are allowable expenses | No for a sole proprietor's own time; tools and contractor costs are Schedule C expenses | Generally no for own time; contractor and tool costs deductible under national rules |
| Can refactoring count as R&D for tax relief? | Rarely. The merged R&D scheme (accounting periods from 2024-04-01) needs an advance in science or technology; routine refactoring and upgrades usually don't qualify | Rarely as a research credit (Section 41 has a four-part test). Domestic software development costs can be expensed again under Section 174A from 2025 tax years (2025 law change; **check** the transition rules) | Country-specific credits (e.g. France CIR, Netherlands WBSO) with their own tests; routine maintenance rarely qualifies |
| Paying a contractor to fix debt | IR35 rules apply if the contractor works like an employee (mainly for medium/large clients) | Form 1099-NEC for US contractors paid $600+ in a year (threshold rises to $2,000 for payments from 2026 under the 2025 law; **check**) | Check false self-employment rules in the contractor's country |
| Licence obligations when replacing dependencies | Keep third-party notices up to date ([[Open Source, Closed Source and Licences]]) | Same | Same; also the EU Cyber Resilience Act expects you to handle vulnerabilities in components of products with digital elements (reporting obligations from 2026-09-11) |

The practical point: debt work costs your time, which is not deductible, so the business case must come from saved hours and lower risk, not tax.

## What great looks like

- [ ] A `DEBT.md` (or labelled issues) exists, with interest, risk and fix estimates on every row, and evidence links.
- [ ] A named debt budget (percentage or hours) appears on the board and in the weekly scorecard, and actual hours are tracked.
- [ ] The top items come from hotspots (frequently changed files), not from taste.
- [ ] Every refactor longer than one session has a written plan with a safety net, out-of-scope list and circuit breaker.
- [ ] Characterisation tests exist before risky refactors and were reviewed by a human.
- [ ] Dependencies update on a schedule; no major is more than one behind without a written reason.
- [ ] Platform deadlines are in the calendar with migrations planned two release cycles ahead.
- [ ] Deliberate shortcuts are recorded the day they are taken, with a review date.
- [ ] Flags past full rollout are removed or have an expiry date.
- [ ] Closed debt rows link to the PR and note the hours spent vs estimated.

## Worked example 1: a Discord moderation bot, one quarter of debt budget

**Context.** A discord.js moderation bot in about 3,000 servers. One developer, ~10 build hours a week. The next feature on the roadmap is timezone-aware scheduled reminders. Recent weeks: two regressions where a permission check was fixed in one command but not its copies, and Renovate PRs for a discord.js major sitting unmerged for six weeks.

**Step 1: find hotspots.** The git hotspot command shows `src/commands/*.ts` in 70% of commits over 12 weeks and `src/scheduler.ts` in 40%. Both are on the list.

**Step 2: fill the register.** The six rows in the sample CSV above, with evidence: issue #212 (permission drift), the open Renovate PR, two support tickets about duplicate log lines.

**Step 3: budget.** 20% of 10 h × 12 weeks = **24 hours** for the quarter.

**Step 4: rank.** The script (output above) plans D2 (scheduler tests, a roadmap blocker), D6 (request ids in logs) and D1 (permission helper) for **21 pessimistic hours**. D3, the discord.js major, is NEXT.

**Step 5: adjust with judgement.** The library's previous major has a published end-of-support date eight months away (hypothetical). Risk raised from 4 to 5 → D3 moves above D1. The quarter becomes D2, D6, D3 (pessimistic 25 h, slightly over; D6 is done as boy-scout work while adding the scheduler tests).

**Step 6: execute with an agent.**
- Session 1 (human-reviewed): characterisation tests for the scheduler using fake timers.
- Sessions 2–3: the agent adds a request id to the logger and threads it through handlers. Plan approved before edits.
- Sessions 4–6: discord.js upgrade on a branch, running against a canary bot in a test server for a week before release ([[Running a Beta Programme End to End]] canary pattern).

**Result after 12 weeks.** 23 hours spent (estimate 25). Scheduler bugs: 0 in the period. Timezone feature built in 6 hours instead of the 10 originally estimated, because tests made the change safe. D1 rolled into next quarter with a feature that touches all commands (paired debt).

## Worked example 2: a Roblox simulator after a busy launch

**Context.** A Roblox simulator with a Rojo project. Launch went well; the following four weeks were patches. Signs: a duplication exploit through a client-trusted remote, three players reporting lost progress, LocalScripts over 1,500 lines, and Studio warnings about deprecated APIs.

**Step 1: declare a stabilise cycle.** Two weeks at 50% debt (the other 50% on a small content update so players see progress). Exit criterion: zero data-loss reports and zero new exploits for 14 days after release.

**Step 2: register with risk first.**

| ID | Title | Type | Interest h/wk | Risk | Fix h | Notes |
|---|---|---|---|---|---|---|
| R1 | Shop purchase remote trusts client price | design | 0.5 | 5 | 3–6 | Exploit in the wild |
| R2 | DataStore saves without session lock | data | 1.0 | 5 | 6–12 | Lost-progress reports |
| R3 | 1,500-line client UI script | code | 2.0 | 2 | 8–16 | Every UI change slow |
| R4 | Deprecated API calls flagged in Studio | platform | 0.25 | 3 | 2–4 | Check deprecation dates |

**Step 3: order.** R1 and R2 first regardless of ratio (risk 5: security and data). Server-authoritative purchase validation per [[Roblox Development MOC]] guidance and a session-locked profile library for saves ([[DataStores, Session Locking and ProfileStore]]). R4 next (cheap, deadline risk). R3 becomes a strangler-fig refactor over the next two content updates: each new UI panel is a separate module; old panels move across when touched.

**Step 4: safety net in Roblox.** Characterisation tests for the purchase handler and save serialisation in a test runner ([[Testing Roblox Games]]), and a private test place to replay saves from the old format ([[Running a Beta Programme End to End]] private-test pattern).

**Result.** Exit criterion met on day 16. The cleanup cycle is now on the live-ops calendar after every major update ([[Roadmaps and Release Planning]]).

## Common AI mistakes

| Mistake | Why it's wrong | Do instead |
|---|---|---|
| Proposing a full rewrite when asked to "clean up" | Rewrites rarely ship for one person and freeze the live product | Hotspot-driven refactor with a plan and time box |
| Refactoring and changing behaviour in the same PR | Impossible to review; regressions hide in noise | Separate PRs: refactor (no behaviour change) then feature |
| Updating snapshots/expected values when tests fail | Turns the safety net into a rubber stamp | Stop and report; the human decides if the old behaviour was a bug |
| Listing "debt" with no numbers | Can't be prioritised against features | Interest, risk, fix estimate and evidence per row |
| Upgrading every dependency at once | One failure blocks all; hard to bisect | Grouped patches, monthly minors, majors one at a time |
| Introducing new abstractions "for future flexibility" | Adds AI-generated debt | Only extract when there are at least two real callers |
| Touching save formats or migrations during a refactor | Data loss risk | List them as protected files; separate migration plan |
| Ignoring platform deadlines because the code "works" | Removal dates are hard stops | Calendar the date; migrate two cycles ahead |
| Treating lint warnings as debt items one by one | Floods the register | One row: "enable rule X and fix all"; batch it |

## FAQ

**How do I know my debt budget is the right size?**
Track interest signals monthly. If overruns, regressions and hotspot churn fall, the budget is enough. If they rise, increase it for a cycle. If they're flat and low, lower it.

**Should debt work go in the changelog?**
Only when users notice: performance, reliability, fewer crashes ("Reminders are now more reliable across timezones"). Internal refactors go in the commit history and DEBT.md ([[Versioning, Changelogs and Release Notes]]).

**Is 100% test coverage the goal?**
No. Cover the money path, data saving and loading, permissions and the hotspots. Coverage numbers are a weak signal ([[Mutation Testing and Code Coverage]]).

**What if I don't remember why the code is the way it is?**
Write characterisation tests to record what it does, then decide whether that behaviour is correct. Add an ADR for any decision you make while untangling it ([[Architecture Decision Records]]).

**How do I handle debt in a product I'm about to sell?**
Buyers discount for debt they find in due diligence. Fix security and data issues, update dependencies, write ARCHITECTURE.md and RELEASING.md, and disclose remaining items honestly ([[Selling Your App or Software Business - Valuation, Marketplaces and Handover]]).

**Can an AI agent maintain DEBT.md for me?**
It can draft rows from TODO comments, hotspot output and issue labels. You set interest and risk; agents guess both badly because they can't see support load or deadlines.

**How long should a single refactor take?**
Aim for slices under one session (2–3 hours) each shippable on its own. If the whole plan is over ~20 hours, split it into several DEBT rows.

**Debt in a game jam or prototype?**
Ignore it, but write a one-line DEBT.md note for each shortcut if the prototype might become a product ([[Scope Control and Game Jams]]).

## Pitfalls

- **Debt budget as the first thing cut.** Fix: name the block on the calendar and track actual hours on the scorecard.
- **Polishing code nobody changes.** Fix: hotspots first; ignore cold code.
- **No safety net.** Fix: characterisation tests and a rollback path before step 1.
- **Big-bang upgrades** after ignoring Renovate for a year. Fix: schedule and group updates.
- **Refactors that never finish** (old and new patterns coexist forever). Fix: every expand step has a contract step with a date; track "old pattern count" until zero.
- **Unrecorded shortcuts.** Fix: a DEBT row on the day, with a review date.
- **Refactoring during an incident.** Fix: mitigate, then plan the refactor after the postmortem ([[Incident Management for Solo Products - Severity, Status Updates and Postmortems]]).

## Unverified / changes fast

- US Section 174A domestic expensing from 2025 tax years and the 1099-NEC threshold change to $2,000 (both from the July 2025 US tax law): stated from general knowledge, **not re-checked this session**.
- UK merged R&D scheme start (accounting periods from 2024-04-01) and its qualifying tests: from general knowledge, **not re-checked**.
- Renovate option names (`config:recommended`, `dependencyDashboardApproval`, `vulnerabilityAlerts`) and Dependabot `groups` syntax: check current docs before use.
- Library end-of-support dates in the worked examples are hypothetical.

## Real-world references

- Ward Cunningham, "The WyCash Portfolio Management System" (OOPSLA 1992 experience report) — the original debt metaphor.
- Martin Fowler, "TechnicalDebtQuadrant" (2009) and "StranglerFigApplication" (2004, updated 2024) on martinfowler.com.
- Michael Feathers, *Working Effectively with Legacy Code* (2004) — characterisation tests and seams; summarised in [[Refactoring Legacy Code Safely]].
- *Software Engineering at Google* (O'Reilly, 2020), chapters on deprecation and large-scale changes.
- Renovate docs (docs.renovatebot.com) and GitHub Dependabot docs (docs.github.com/code-security/dependabot).
- Real deploy and data failures from neglected systems: [[Postmortems - Outages, Data Loss and Bad Deploys]] and [[Postmortems - Supply Chain and Update Failures]].

## Sources

- Ranking script and output: run locally on 2026-12-01 (Python 3.15.0), sample data above.
- martinfowler.com/bliki/TechnicalDebtQuadrant.html and /bliki/StranglerFigApplication.html — definitions (from general knowledge, not re-fetched 2026-12).
- docs.renovatebot.com and docs.github.com (Dependabot configuration) — config shape (not re-fetched 2026-12; marked "check before use").
- Tax rows: general knowledge of HMRC R&D guidance, IRS Section 41/174 and EU national schemes; **not verified this session**.

## Related

- [[Refactoring Legacy Code Safely]] · [[Architecture Anti-Patterns Checklist]] · [[Architecture Decision Records]] · [[Dependency and Supply-Chain Hygiene]]
- [[Prioritisation Frameworks]] · [[MVP Scoping and Estimation]] · [[Roadmaps and Release Planning]] · [[Weekly and Monthly Review Template]]
- [[Working with AI Coding Assistants]] · [[Writing Specs for AI Coding Agents]] · [[CLAUDE.md and AGENTS.md Templates per Project Type]]
- [[Feature Flags and Kill Switches as a Release Process]] · [[Platform Risk - Surviving API, Policy and Store Changes]] · [[Sunsetting a Single Feature - Deprecation Without Losing Users]]
- [[Running Multiple Products - Portfolio Planning for One Person]] · [[Product & Process MOC]]
