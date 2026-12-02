---
created: 2026-12-01
updated: 2026-12-01
tags: [product, research, interviews, research-ops, feedback]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "A repeatable customer-research system for a live product run by one person: a research question backlog, consented recruiting panels segmented by behaviour (power users, new and stalled, churned payers), interview, usability-test and diary formats, privacy and incentives (UK / US / EU), a lightweight research repository with tags and an evidence rule (three people, two segments), AI-assisted synthesis with guardrails, a tested recruiting and tally script, and worked examples for a desktop tool and a Roblox game."
use-when: ["a product is live and you want to talk to users regularly, not once", "deciding who to interview after launch and how to recruit them", "running usability tests or churn interviews alone", "storing research so findings survive months and feed the roadmap", "using AI to summarise interviews without inventing findings"]
stack: [python, markdown, obsidian]
level: intermediate
verified: 2026-12-01
---

# Customer Research After Launch - Research Ops for One Person

> [!summary] TL;DR
> - **After launch, research is a habit, not a project.** Two to four short conversations a month, tied to a written question backlog, beat one big study a year.
> - **Recruit by behaviour, not by who replies first.** Segment users into power payers, engaged free users, new activated, new stalled and churned payers; pick a few from each; only contact people who opted in.
> - **Match method to question:** interviews for "why", usability tests for "can they", diary studies for "over time", surveys for "how many", analytics for "what happened". Don't ask a survey to answer a why question.
> - **Evidence rule:** call something a *finding* only when it appears in at least **three people across two segments**; otherwise it is a *signal* to watch. The script below enforces it.
> - **Store research where you plan work.** One note per session, tagged; a findings table linked to roadmap items ([[Roadmaps and Release Planning]]).
> - **AI can transcribe, cluster and draft, not decide.** Every AI-produced theme must link to verbatim quotes; delete anything it cannot cite.
> - **Privacy and incentives differ by region:** consent and a lawful basis under UK GDPR / EU GDPR, honest recording notices everywhere (some US states require all-party consent to record), and incentives that may count as income or a promotion.

## Use this note when

- The product has real users and you want a steady stream of insight.
- Metrics show a problem (activation drop, churn spike) and you need the "why".
- You have feedback piling up but no system to turn it into decisions.

Read instead:
- Before launch, validating an idea with interviews → [[Validating App Ideas]] (Mom Test and switch interviews).
- Collecting and triaging inbound feedback, surveys and public building → [[User Feedback Loops and Building in Public]].
- Metrics and cohorts → [[Product Metrics for Solo Builders]].
- Beta testers before 1.0 → [[Running a Beta Programme End to End]].
- Usability testing as QA → [[Beta Testing and Manual QA]].

## 1. The research loop

```
Question backlog → Pick 1 question → Choose method → Recruit (segmented, consented) → Run sessions
      ↑                                                                                  │
      └──── Roadmap decision ← Findings table ← Synthesis (tags + evidence rule) ← Notes ─┘
```

| Cadence | What happens | Time |
|---|---|---|
| Weekly | Read new feedback and session notes; tag them | 20–30 min |
| Fortnightly | One or two sessions (interview or usability test) | 1–2 h |
| Monthly | Synthesis: update the findings table, close or open questions | 1 h, in the monthly review ([[Weekly and Monthly Review Template]]) |
| Quarterly | Refresh panel; one bigger study if a big decision is coming (pricing, redesign) | 3–6 h |

## 2. The question backlog

Write research questions like engineering tickets: one decision each.

| Field | Example |
|---|---|
| Question | Why do 40% of new users never create a second snippet? |
| Decision it informs | Rework onboarding vs add templates |
| What we already know | Activation funnel drop at step 2 ([[Product Metrics for Solo Builders]]) |
| Method | 5 usability tests with new users + 3 interviews with stalled users |
| Segment(s) | new_stalled, new_activated |
| Done when | We can name the top cause seen in ≥ 3 people across 2 segments, or rule out the top two hypotheses |
| Status | Open / Running / Answered / Dropped |

Rules:
- Every question has a decision. No decision, no research.
- Keep at most **three open questions**. A solo builder can't run more.
- Drop questions when the decision gets made anyway.

## 3. Choosing the method

| Question type | Method | Sample size (solo, per round) | Time per participant |
|---|---|---|---|
| Why do they do X / stop doing X? | **Interview** (semi-structured) | 5–8 | 30 min |
| Can they do X without help? | **Usability test** (think-aloud, moderated or unmoderated) | 5 per round, then fix and repeat | 20–30 min |
| How does use change over weeks? | **Diary study** (short prompts in Discord, email or a form) | 5–10 | 5 min a day for 1–2 weeks |
| Why did they cancel? | **Churn interview** or exit survey + follow-up | 3–5 interviews | 15–20 min |
| How many people want/feel X? | **Survey** (after interviews told you what to ask) | 50+ for rough shares | 3 min |
| What actually happened? | **Analytics / logs** | All users | — |
| Which version is better? | **A/B test** (if traffic allows) | See [[Pricing Experiments and A-B Tests for a Solo Product]] | — |
| Which feature matters most? | **Kano or max-diff survey** | 50+ | 5 min |

Five usability participants per round find most of the big problems in one flow; the gain comes from fixing and testing again, not from testing more people at once.

## 4. Recruiting: a consented panel

### Build the panel

- Add an **opt-in** at sign-up or in settings: "Happy to be contacted for 20-minute feedback calls? (Optional, you can leave any time.)" Store the timestamp and wording.
- Add a link in the app's Help menu, Discord server or community page: "Join the research panel."
- For games and bots, recruit in your community server with a pinned post and a form.
- **Never** cold-email users who didn't opt in for research, even if you have their email for receipts. Under UK/EU GDPR the receipt purpose doesn't cover research outreach; under US rules, honour what your privacy policy says.

### Segment by behaviour

| Segment | Definition (example) | What they tell you |
|---|---|---|
| Power payer | Paid plan, high usage | What to protect; expansion ideas |
| Engaged free | Free plan, regular use | What would make them pay |
| New activated | Joined in the last 30 days, reached the activation event | What worked in onboarding |
| New stalled | Joined in the last 30 days, didn't activate | Where onboarding breaks |
| Churned payer | Paid, then inactive 30+ days or cancelled | Why value stopped |

### Incentives

| | UK | US | EU |
|---|---|---|---|
| Typical for 20–30 min | £10–25 voucher or a free month | $15–40 gift card or a free month | €10–30 voucher or a free month |
| Free months / credits | Simple; no cash handling | Simple | Simple |
| Prize draws instead | Must follow promotion rules (free entry, clear terms) | State sweepstakes rules; "no purchase necessary" | National rules differ widely; some restrict draws |
| Minors | Avoid researching under-13s; parental consent and age-appropriate design rules for children (UK Age Appropriate Design Code) | COPPA for under-13s: verifiable parental consent | GDPR age of digital consent 13–16 by country |

Roblox and Discord audiences often include minors. For research with players, prefer anonymous in-experience surveys and public community feedback over one-to-one calls, and follow platform rules on contacting users.

## 5. Running sessions

### Interview guide (30 minutes)

```markdown
# Interview: {segment} — {date} — P{n}
Consent recorded: yes / no (recording: yes / no)

1. Warm-up (2 min): What do you use {product} for? When did you last use it?
2. Last time (10 min): Walk me through the last time you used it. What were you trying to do? What happened next?
3. Struggles (8 min): What's the most annoying part? What did you try instead? What did that cost you?
4. Alternatives (5 min): What would you use if {product} disappeared tomorrow?
5. Value (3 min): If you could change one thing, what would it be? (Ask why twice.)
6. Close (2 min): Anything I should have asked? Can I follow up by email?

Rules: ask about past behaviour, not hypotheticals; never pitch; silence is fine; note exact words in quotes.
```

### Usability test script (20 minutes)

```markdown
# Usability test: {flow} — P{n} — {date}
Setup: fresh install / test account; screen share; think-aloud explained.

Task 1: "You want to {goal}. Show me how you'd do that." (No hints. Note time, path, errors.)
Task 2: ...
Task 3: ...

After each task: "How easy was that, 1–7?" (Single Ease Question)
End: "What was the most confusing moment?"

Record per task: success (yes / with help / no), time, errors, quotes.
```

### Churn interview (15 minutes)

1. When did you decide to stop? What happened just before?
2. What were you hoping it would do that it didn't?
3. What are you using now? How did you choose it?
4. Was price part of it? (Ask last, and neutrally.)
5. Would anything bring you back? (Don't sell; just note.)

## 6. Privacy, consent and recording (UK / US / EU)

| Topic | UK | US | EU |
|---|---|---|---|
| Lawful basis | UK GDPR: consent or legitimate interests (with a balancing test); be specific | No federal GDPR equivalent; state privacy laws (e.g. California CCPA/CPRA) and your privacy policy promises | GDPR: consent or legitimate interests |
| Recording calls | Tell participants and get agreement; record consent at the start | Federal law is one-party consent, but several states require all-party consent; get everyone's agreement on the recording | Inform and get consent; some countries are strict about recording |
| Storage | Minimise; delete recordings after synthesis (e.g. 90 days) | Same practice; honour policy | Same; data processing agreements with transcription vendors |
| Transcription / AI tools | Vendor is a processor; check where data goes | Check vendor terms and data use for training | Processor agreement; transfers outside the EU need a mechanism |
| Participant rights | Access, deletion | State-law rights where applicable | Access, deletion, objection |

Defaults that satisfy all three: opt-in panel with clear wording, consent captured at the start of each session (written or on the recording), pseudonymous IDs (P1, P2) in notes, recordings deleted after synthesis, a sentence in the privacy policy about research. See [[GDPR and Data Protection for Small Apps]].

## 7. The research repository (in Obsidian or a repo folder)

```
research/
  questions.md          # the backlog table
  sessions/
    2026-11-18-P07-new_stalled-usability.md
    2026-11-20-P08-churned_payer-interview.md
  observations.csv      # one row per tagged observation
  findings.md           # the findings table, linked to roadmap items
```

Session note frontmatter:

```yaml
---
date: 2026-11-20
participant: P08          # never real names in notes
segment: churned_payer
method: interview
question: Q3-why-do-payers-churn-after-month-2
consent: recorded-verbal
recording_delete_by: 2027-02-18
tags: [price-too-high-for-use, switched-to-free-tool]
---
```

Observation rows (`observations.csv`): `participant,segment,tag,quote,session`. Tags are short, lower-case, reused (`setup-confusing`, `export-to-csv-missing`). Keep a tag list at the top of `findings.md` and merge near-duplicates monthly.

Findings table:

| Finding | People | Segments | Confidence | Decision / roadmap link | Status |
|---|---|---|---|---|---|
| Setup confuses new users at the template step | 3 | 2 | Medium | Onboarding rework (Now) | In progress |
| CSV export missing blocks work use | 3 | 2 | Medium | Export (Next) | Planned |
| Team sharing wanted | 1 | 1 | Low (signal) | Watch | Open |

## 8. Code: recruit and tally

Run on 2026-12-01 with Python 3.15.0; actual output below. Standard library only. Replace the sample CSVs with your exports.

```python
"""Research recruiting + insight tally for a live product, one person, no tools.
1) recruit: pick a balanced interview list from a user export (consented users only)
2) tally:   count tagged observations by theme, but only call a theme a finding
            when it shows up in >= MIN_PEOPLE distinct participants across >= 2 segments
Python 3.10+, standard library only.
"""
import csv
import io
import random
from collections import defaultdict
from datetime import date

TODAY = date(2026, 12, 1)
PER_SEGMENT = 3
MIN_PEOPLE = 3

def segment(u) -> str:
    days_since_signup = (TODAY - date.fromisoformat(u["signup"])).days
    days_idle = (TODAY - date.fromisoformat(u["last_active"])).days
    events = int(u["events_30d"])
    if u["plan"] == "pro" and days_idle > 30:
        return "churned_payer"
    if u["plan"] == "pro" and events >= 50:
        return "power_payer"
    if days_since_signup <= 30 and events >= 5:
        return "new_activated"
    if days_since_signup <= 30 and events < 5:
        return "new_stalled"
    if u["plan"] == "free" and events >= 20:
        return "engaged_free"
    return "other"

def recruit(users, seed=2026):
    rng = random.Random(seed)                       # same input + seed -> same list
    pools = defaultdict(list)
    for u in users:
        if u["research_consent"].strip().lower() != "yes":
            continue                                # never contact people who did not opt in
        pools[segment(u)].append(u)
    picks = {}
    for seg, pool in sorted(pools.items()):
        if seg == "other":
            continue
        rng.shuffle(pool)
        picks[seg] = [u["user_id"] for u in pool[:PER_SEGMENT]]
    return picks

def tally(observations):
    by_tag = defaultdict(lambda: {"people": set(), "segments": set(), "count": 0})
    for o in observations:
        t = by_tag[o["tag"]]
        t["people"].add(o["participant"])
        t["segments"].add(o["segment"])
        t["count"] += 1
    rows = []
    for tag, t in by_tag.items():
        status = "finding" if len(t["people"]) >= MIN_PEOPLE and len(t["segments"]) >= 2 else "signal"
        rows.append((len(t["people"]), tag, len(t["segments"]), t["count"], status))
    return sorted(rows, reverse=True)

USERS = """user_id,signup,last_active,plan,events_30d,research_consent
u01,2026-11-20,2026-11-30,free,12,yes
u02,2026-11-25,2026-11-26,free,2,yes
u03,2026-05-02,2026-11-30,pro,140,yes
u04,2026-03-10,2026-09-01,pro,0,yes
u05,2026-11-18,2026-11-29,free,8,no
u06,2026-07-07,2026-11-30,free,44,yes
u07,2026-11-28,2026-11-28,free,1,yes
u08,2026-02-14,2026-11-30,pro,77,yes
u09,2026-04-01,2026-10-10,pro,0,yes
u10,2026-11-15,2026-11-30,free,9,yes
u11,2026-08-19,2026-11-29,free,25,yes
u12,2026-01-05,2026-11-30,pro,210,yes
"""

OBS = """participant,segment,tag
u03,power_payer,export-to-csv-missing
u08,power_payer,export-to-csv-missing
u06,engaged_free,export-to-csv-missing
u04,churned_payer,price-too-high-for-use
u09,churned_payer,switched-to-free-tool
u02,new_stalled,setup-confusing
u07,new_stalled,setup-confusing
u01,new_activated,setup-confusing
u12,power_payer,wants-team-sharing
"""

if __name__ == "__main__":
    for seg, ids in recruit(csv.DictReader(io.StringIO(USERS))).items():
        print(f"{seg:<14} {', '.join(ids)}")
    print()
    print("people  segs  obs  status   tag")
    for people, tag, segs, count, status in tally(csv.DictReader(io.StringIO(OBS))):
        print(f"{people:>6} {segs:>5} {count:>4}  {status:<8} {tag}")
```

```text
churned_payer  u09, u04
engaged_free   u06, u11
new_activated  u10, u01
new_stalled    u07, u02
power_payer    u03, u08, u12

people  segs  obs  status   tag
     3     2    3  finding  setup-confusing
     3     2    3  finding  export-to-csv-missing
     1     1    1  signal   wants-team-sharing
     1     1    1  signal   switched-to-free-tool
     1     1    1  signal   price-too-high-for-use
```

Notes on the output:
- `u05` is excluded because research consent is "no", even though they fit `new_activated`.
- The fixed seed makes the recruit list reproducible, so re-running doesn't silently change who you contacted.
- "Price too high" from one churned payer is a **signal**, not a finding. It becomes a finding only if more people in more segments say it.

## 9. Synthesis with AI (guardrails)

| Step | AI can do | You must do |
|---|---|---|
| Transcription | Yes (with consent, approved vendor) | Check names are removed |
| First-pass tagging | Suggest tags from your tag list | Accept/reject each; add new tags deliberately |
| Clustering | Group observations into candidate themes | Check each theme against quotes |
| Summaries | Draft a session summary | Correct it against the recording |
| Findings | **No** | Apply the evidence rule yourself |
| Recommendations | Draft options | Decide; link to roadmap |

Prompt for a session summary:

```text
You are summarising one user research session. Use ONLY the transcript below.
Output:
1. Five bullet observations, each with a verbatim quote (max 25 words) and a timestamp.
2. Suggested tags from this list only: {tag list}. If none fit, say "new tag needed: <name>" and why.
3. Anything the participant did that contradicts what they said.
Do not infer motives that aren't stated. Do not recommend features. If unsure, say "unclear".
Transcript:
{transcript}
```

Delete any AI bullet you cannot match to a quote.

## 10. Turning findings into work

1. Each finding gets a row in the findings table with its decision.
2. Findings feed the prioritisation score as **evidence**, raising confidence in RICE/ICE ([[Prioritisation Frameworks]]).
3. The roadmap item links back to the finding and the sessions ([[Roadmaps and Release Planning]]).
4. When the change ships, tell the participants who raised it ("You mentioned X in November; it's in 1.6"). This is the cheapest retention tactic there is ([[User Feedback Loops and Building in Public]]).
5. Re-test the flow with 3–5 new participants to confirm the fix.

## 11. Lightweight methods that run without you

Not every insight needs a call. These run in the background and feed the same repository.

| Method | How | Good for | Watch out for |
|---|---|---|---|
| **Micro-survey after a key moment** | One question shown once after an event (e.g. after the 5th export: "How easy was that? 1–7") | Measuring a flow over time | Show rarely; never during a task; let users dismiss forever |
| **Exit survey on cancel/uninstall** | One multiple-choice reason + optional text | Churn reasons by count | Keep it optional; must not block cancellation ([[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]]) |
| **Unmoderated usability test** | Send a task list and ask for a screen recording with think-aloud | Volume when you can't schedule calls | Lower quality "why"; check consent for recordings |
| **Feature-request voting** | Public board or a Discord forum channel with reactions | Spotting demand clusters | Loud users dominate; weigh by segment |
| **Session notes from support** | Tag tickets with the same tags as research | Free observations | Support users are not typical |
| **Diary prompts in Discord** | A private thread per participant with a daily question | Habits over two weeks | Participants drop off; keep prompts under a minute |
| **Store review tagging** | Tag new store reviews monthly | Mobile and desktop store products | Biased towards extremes |

All of these produce rows for `observations.csv` with the source noted (`source: micro-survey`, `source: support`). The evidence rule still applies: three people across two segments before it is a finding.

## 12. Research by product type

| Product | Best recruiting route | Best methods | Special care |
|---|---|---|---|
| Desktop tool | In-app opt-in on first run; Help menu link | Remote usability test on a fresh VM; interviews | Test on the Windows versions and DPI scales users have |
| SaaS / web app | Opt-in in settings; email to consented panel | Interviews, usability tests, exit survey | Business users may need employer permission to talk |
| Discord bot | Support server; `/feedback` command with opt-in | Admin interviews; member surveys via the bot; diary threads | Don't DM members unprompted; minors in many servers |
| Browser extension | Options page link; store listing link | Unmoderated tasks; interviews | Permissions are a trust issue; ask about them |
| Mobile app | In-app prompt after activation; TestFlight/closed testers | Usability tests on the user's own phone; micro-surveys | Store rules on incentivised reviews (never ask for reviews in exchange for rewards) |
| Roblox game | Community server; in-experience anonymous surveys | Surveys, observation with adult testers, analytics | Children's privacy; Roblox community rules |
| CLI / dev tool | GitHub Discussions; issue template opt-in | Interviews; watching a screen-share of real use | Developers over-explain; watch what they do |

## 13. Research plan template (one per question)

```markdown
# Research plan — Q{n}: {question}
Decision this informs: {decision} — by {date}
Hypotheses (max 3):
1. …
2. …
Method: {interview / usability / diary / survey} — why this method: …
Participants: {n} from segments {…}; recruiting from {panel / support / community}
Incentive: {free month / voucher}; consent wording: {link}
Script: {link to guide}
Schedule: sessions {dates}; synthesis {date}; decision {date}
What would change our mind: {e.g. "fewer than 2 of 6 struggle with step 2"}
Privacy: recordings deleted by {date}; notes pseudonymous
```

The "what would change our mind" line keeps the research honest: it is written before the sessions, so results can't be read selectively afterwards.

## What great looks like

- [ ] A question backlog with at most three open questions, each tied to a decision.
- [ ] An opt-in research panel with consent wording and timestamps.
- [ ] Recruiting by behavioural segment, reproducible, consent-filtered.
- [ ] Method chosen to fit the question type.
- [ ] Session notes with pseudonymous IDs, tags and a recording-delete date.
- [ ] A findings table using the three-people/two-segments rule, linked to roadmap items.
- [ ] AI used for transcription, tagging suggestions and drafts only; every theme cites quotes.
- [ ] Participants told when their feedback ships.
- [ ] Privacy policy mentions research; recordings deleted on schedule.

## Worked example 1: a Windows clipboard-history tool, activation problem

- Metric: 41% of new installs never create a second pinned snippet (activation event).
- Question Q1: "Why do new users stop after the first snippet?" Decision: rework onboarding vs add templates.
- Recruit: 3 `new_stalled` and 3 `new_activated` from the opt-in panel (consent asked on the first-run screen).
- Method: 5 remote usability tests on a fresh Windows 11 VM with the first-run flow, plus 3 short interviews with stalled users.
- Findings (evidence rule met): "Pinning is hidden behind a right-click" (4 people, 2 segments); "Hotkey clash with another tool" (3 people, 2 segments).
- Signal: "Wants cloud sync" (1 person).
- Decision: onboarding gets a pin button and a hotkey-conflict check in 1.3; templates postponed. Re-test after release showed 4 of 5 new users pinned within 2 minutes.
- Privacy: UK and EU participants consented in the app; US participants consented on the call; recordings deleted after 60 days.

## Worked example 2: a Roblox tycoon game, mid-game drop-off

- Metric: day-7 retention fell after the 2026-11 update; analytics show players quit at the third upgrade tier.
- Constraint: many players are under 13, so no one-to-one calls. Research uses:
  - An in-experience, anonymous 2-question survey after the third tier ("How do you feel about upgrade costs?" with emoji choices, plus "What would you change?" from preset options).
  - Public feedback threads in the community Discord (no DMs to minors).
  - Observation: watching public play sessions in a private test server with adult testers from the community team.
- Segments: new players (sessions 1–3), mid players (tier 2–4), long-term players.
- Finding: the third-tier price jump feels unfair (seen in survey shares and in 4 adult testers across 2 segments).
- Decision: smooth the price curve and add a mid-tier reward; measure day-7 retention for the next cohort ([[Product Metrics for Solo Builders]]).
- Rules followed: Roblox's community and safety rules; no personal data collected from minors; survey answers aggregated only ([[Monetisation Policy, Safety and Age Rules]]).

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Summarising five interviews into confident "users want X" | One loud quote becomes a "finding" | Apply the evidence rule; cite quotes |
| Writing leading questions ("Wouldn't it be great if…?") | Produces false yeses | Ask about past behaviour |
| Recruiting from everyone with an email | Breaks consent and privacy law | Opt-in panel only |
| Treating survey percentages from 20 replies as precise | Huge uncertainty | Report counts and ranges ([[Product Metrics for Solo Builders]]) |
| Proposing a 30-person study for a solo dev | Not sustainable | 5 per round, repeat |
| Ignoring minors on Roblox/Discord | Legal and platform risk | Anonymous surveys, adult testers, no DMs |
| Storing real names in notes | Privacy risk | Pseudonymous IDs |

## FAQ

**How many interviews are enough?**
For one question in one segment, 5–8 often reach repetition. Stop when new sessions stop adding tags.

**Should I pay participants?**
A free month or small voucher shows respect and improves show-up rates. Paying churned users is especially worth it.

**What if only fans reply?**
That's why recruiting is by segment. Write to stalled and churned users separately and keep the ask short.

**Can I use support tickets as research?**
Yes, tag them in the same `observations.csv`, but note the source: people who write to support are not typical users.

**How do I research a Discord bot's users?**
Server admins are the buyers; members are users. Interview admins; survey members through the bot with an opt-in command; read support-server threads.

**Moderated or unmoderated usability tests?**
Moderated when you need to ask "why"; unmoderated (recorded tasks) when you need volume and can watch later.

**What if research contradicts the metrics?**
Metrics say what; research says why. If they conflict, check the segment and the instrumentation before trusting either.

## Pitfalls

- **Researching without a decision:** interesting notes, no change.
- **Asking about the future:** people are poor at predicting what they would pay or use.
- **Selling during interviews:** you hear politeness, not truth.
- **One segment only:** power users would have you build pro features forever.
- **No follow-through:** participants who see nothing change stop joining.
- **Keeping recordings forever:** privacy risk with no benefit.

## Unverified / changes fast

- Incentive amounts are typical ranges, not benchmarks (**unverified**).
- US state call-recording consent rules vary; check the participant's state.
- AI transcription vendors' data-use terms change; re-check before use.
- GDPR age of digital consent differs by EU country (13–16).

## Real-world references

- [[Validating App Ideas]] — Mom Test and switch interviews (pre-launch).
- [[User Feedback Loops and Building in Public]] — feedback channels and surveys.
- [[First-Time User Experience]] and [[Onboarding Patterns That Work]] — what usability tests often reveal.
- [[GDPR and Data Protection for Small Apps]] — consent and processors.
- Nielsen Norman Group articles on usability testing sample sizes and the Single Ease Question; ICO guidance on lawful basis; FTC COPPA guidance.

## Sources

- No fast-changing numbers in this note were re-checked on the web on 2026-12-01; legal rows summarise well-established rules (UK GDPR/EU GDPR lawful bases, COPPA under-13 consent, one-party vs all-party recording consent in US states). Check current guidance from the ICO, FTC and your EU data protection authority before relying on them.

## Related

- [[Product & Process MOC]]
- [[User Feedback Loops and Building in Public]]
- [[Product Metrics for Solo Builders]]
- [[Prioritisation Frameworks]]
- [[Roadmaps and Release Planning]]
- [[Validating App Ideas]]
- [[Weekly and Monthly Review Template]]
- [[Competitor Research and Positioning for a New Product]]
- [[Running Multiple Products - Portfolio Planning for One Person]]
