---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, behavioural-science, ux]
source: claude-chat
cssclasses: [sec-psych]
type: reference
summary: "Quick reference of about 25 named behavioural effects (loss aversion, endowed progress, goal gradient, Zeigarnik/Ovsiankina, IKEA effect, peak-end, defaults, anchoring, decoy, social proof, scarcity, variable rewards, flow and more), with the original research, how strong the evidence is, an ethical use and the dark version, for Roblox games, web apps and desktop utilities."
use-when: ["naming the psychology behind a feature idea", "checking if a popular 'UX law' actually replicates", "choosing an ethical version of a persuasive technique", "reviewing a design for manipulation before launch"]
stack: [ux, game-design, product-design]
level: beginner
verified: 2026-11-28
---

# Behavioural Science Cheat Sheet for Product Design

> [!summary] TL;DR
> - Strongest, most reliable effects for product work: **defaults**, **reducing friction (ability)**, **loss aversion**, **goal-gradient / endowed progress**, **peak-end**, **social proof**, **immediate feedback**.
> - Weaker or oversold: **Zeigarnik** (no general memory effect in a 2025 meta-analysis; resumption effect holds), **choice overload** (average effect near zero, depends on context), **ego depletion** (failed large replications), many "priming" claims.
> - Every effect has an ethical use and a dark version. The dark version usually hides information, fakes a fact (fake scarcity, fake discount) or targets people who can't judge well (kids).
> - Rule: use psychology to make the **right** choice easier, never to make the **user's own** choice harder.
> - For classic UI laws (Fitts, Hick, Jakob, Miller) see [[Laws of UX]].

## Use this note when

- You want the name and evidence for an effect before using it.
- You are reviewing a design and want to spot manipulation.
- **Read instead:** motivation frameworks → [[Player Motivation Models]]; loops and rewards → [[Core Loops, Progression and Rewards]]; legal limits → [[Dark Patterns and the Law - Regulation Tracker]].

## Evidence strength key

- **Strong**: many replications, large studies or field experiments.
- **Moderate**: replicated but effect size depends on context.
- **Weak/contested**: mixed or failed replications. Use as inspiration only.

## The cheat sheet

### Value and loss

| Effect | Research | Evidence | Ethical use | Dark version |
|---|---|---|---|---|
| **Loss aversion** | Kahneman & Tversky (1979) prospect theory; losses weigh about 2x gains (estimates vary; later meta-analyses put it somewhat lower, **exact figure unverified**) | Strong (size varies) | Frame a free trial reminder honestly ("Your Pro features end Friday") | "You'll LOSE everything" fear upsells; harsh streak resets |
| **Endowment effect** | Kahneman, Knetsch & Thaler (1990) mug study | Moderate–strong | Let users customise early so the product feels like theirs | Trials that hold user data hostage |
| **IKEA effect** | Norton, Mochon & Ariely (2012): people value things they built more | Moderate | Let players build bases, users build templates | Lock exports so built work can't leave |
| **Sunk cost** | Arkes & Blumer (1985) | Moderate | (Avoid relying on it) | "You've already spent 500 Robux, don't stop now" |
| **Framing** | Tversky & Kahneman (1981) | Strong | "Saves 2 hours a week" vs "costs £3" | Misleading framing of odds ("up to 50%!") |

### Progress and goals

| Effect | Research | Evidence | Ethical use | Dark version |
|---|---|---|---|---|
| **Endowed progress** | Nunes & Drèze (2006): car-wash card 2/10 pre-stamped ~34% completion vs 0/8 ~19% | Moderate | Setup checklist starts at 20% | Fake "you're 90% there" to push a purchase |
| **Goal-gradient** | Kivetz, Urminsky & Zheng (2006): faster buying near a free coffee | Moderate–strong | Milestones close together near the end of a pass | Last tier of a pass priced far above the rest |
| **Zeigarnik / Ovsiankina** | Zeigarnik (1927); 2025 meta-analysis (Ghibellini & Meier): no general memory advantage for unfinished tasks, but a reliable urge to **resume** them | Zeigarnik weak; Ovsiankina moderate | Visible unfinished goals ("3/5 pets") | Cliffhanger paywalls mid-task |
| **Flow** | Csikszentmihalyi (1990); Chen (2006) "Flow in Games" | Moderate | Challenge rises with skill; clear goals, instant feedback | Difficulty spikes that sell skips |
| **Small wins / progress principle** | Amabile & Kramer (2011) | Moderate | Celebrate small completions | — |

### Rewards and feedback

| Effect | Research | Evidence | Ethical use | Dark version |
|---|---|---|---|---|
| **Variable reward** | Skinner's schedules; Schultz, Dayan & Montague (1997) reward prediction error | Strong | Free random drops, surprise bonus on top of a fixed reward | Paid random items with hidden odds; fake near-misses |
| **Immediate feedback** | Operant learning basics | Strong | Instant sound/animation on every action ([[Game Feel and Juice]]) | — |
| **Overjustification** | Deci (1971); Lepper, Greene & Nisbett (1973) | Moderate | Reward chores, not things users love; use recognition for creative work | Paying for play then removing pay |
| **Peak-end rule** | Kahneman et al. (1993) | Moderate–strong | End sessions on a high; smooth the last step of checkout and cancellation | Pleasant ending used to hide a bad charge |
| **Present bias / hyperbolic discounting** | Laibson (1997); Thaler | Strong | Give some reward now, not only at day 30 | "Pay now to skip the wait" aimed at kids |

### Choices and defaults

| Effect | Research | Evidence | Ethical use | Dark version |
|---|---|---|---|---|
| **Default effect** | Johnson & Goldstein (2003) organ-donation opt-out vs opt-in | Strong | Safe, privacy-friendly defaults; auto-lock on in a 2FA or password app; analytics off until opted in | Pre-ticked paid add-ons or marketing (banned in EU) |
| **Friction / ability** | Fogg B = MAP; "sludge" (Thaler & Sunstein) | Strong | Remove steps to the good action | Add steps to cancelling (Amazon's case) |
| **Anchoring** | Tversky & Kahneman (1974) | Strong (in pricing) | Show the annual plan next to monthly with the real saving | Invented "was 999 Robux" prices |
| **Decoy effect** | Huber, Payne & Puto (1982) | Moderate | A clearly better middle tier | Useless tier that exists only to push the expensive one (a grey area) |
| **Choice overload** | Iyengar & Lepper (2000) jam study; Scheibehenne et al. (2010) meta-analysis: mean effect about zero; Chernev et al. (2015): depends on complexity and clarity of preference | Weak/contested | Fewer, clearer plan options; good filters | — |
| **Hick's law** | More choices → longer decision time | Strong for simple choices | Short menus, progressive disclosure ([[Laws of UX]]) | — |

### Social

| Effect | Research | Evidence | Ethical use | Dark version |
|---|---|---|---|---|
| **Social proof** | Cialdini (1984); Goldstein, Cialdini & Griskevicius (2008) hotel towels | Strong | "Most players start with this egg"; real review counts | Fake reviews (banned under UK DMCC Act and by FTC rule on fake reviews) |
| **Reciprocity** | Cialdini | Moderate–strong | A genuinely useful free tier or gift first | "Free gift" that starts a subscription |
| **Scarcity** | Worchel, Lee & Adewole (1975) cookie jars | Moderate | Truly limited seasonal items, announced in advance | Fake low-stock and fake countdowns (on the DFA blacklist) |
| **Commitment & consistency** | Cialdini; foot-in-the-door (Freedman & Fraser 1966) | Moderate | Let users set their own goal and remind them of it | Tiny "yes" steps leading to a surprise charge |
| **Authority / identity** | Cialdini; identity-based habits | Moderate | "You're a 30-day learner" badges | — |

### Effects to be careful quoting

- **Ego depletion** (willpower runs out): large multi-lab replications (Hagger et al. 2016) found effects near zero.
- **"21 days to form a habit"**: not from research. Lally et al. (2010) found a median of 66 days with a huge range.
- **"Goldfish attention span"**: the 8-second claim has no solid source.
- **Miller's 7±2** is about short-term memory span for lists, not "max 7 menu items"; Cowan (2001) suggests about 4 chunks.

## Applying the strongest effects by platform

| Effect | Roblox game | Web app | Desktop utility |
|---|---|---|---|
| Defaults | Sensible graphics preset for phones; music volume low | Privacy-friendly analytics off by default in the EU | Start-with-Windows offered, not forced; auto-lock on |
| Friction | One-tap claim, auto-equip best pet | One-click template | One hotkey to toggle |
| Endowed progress | Quest 1 nearly done | Checklist 2/5 | "Detected 6 games, 3 profiles ready" |
| Goal-gradient | Pass milestones bunch near the end | Progress bar to "set up" | — |
| Peak-end | Big reward + tease at session end | Success screen after first task | Satisfying "done" toast after setup |
| Social proof | "12 friends play this" (Roblox shows this natively) | Testimonials, team count | Download count, reviews on the store page |
| Loss aversion | Soft streaks only | Honest trial end reminder | Never use fear in security upsells |

## How big are nudge effects really? (the meta-analysis debate)

Popular books make nudges sound like magic. The research since 2020 says they work, but usually by less than the headline studies suggest. Plan for small effects and test.

| Study | What it found | What it means for you |
|---|---|---|
| Mertens, Herberz, Hahnel and Brosch (2022), *PNAS*, meta-analysis of 200+ studies, 440+ effect sizes | Average choice-architecture effect about **d = 0.43** (small to medium); **defaults and other "decision structure" changes** had the biggest effects, information-only nudges the smallest | Change the default or the structure before you change wording |
| Maier et al. (2022), *PNAS* letter re-analysing the same data | After correcting for **publication bias**, evidence for an average nudge effect became weak or absent; only some categories (defaults among them) held up better | Expect many published effects to shrink in your product |
| DellaVigna and Linos (2022), *Econometrica*, 126 trials by US nudge units (23M+ people) | Nudge-unit trials averaged about **1.4 percentage points** lift vs about **8.7 points** in academic papers | Real-world nudges are smaller but still useful at scale; a 1–2 point lift in activation is a normal win |
| Brown, Imai, Vieider and Camerer (2024), *Journal of Economic Literature*, loss aversion meta-analysis | Mean loss-aversion coefficient around **1.8–2.0**, lower than the classic 2.25, with wide variation by method (**exact figure from knowledge**) | Loss framing works, but don't assume a fixed "2x" |
| Gal and Rucker (2018), *Journal of Consumer Psychology* | Argued loss aversion is narrower than claimed; many "losses" don't loom larger | Test loss framing against neutral framing; it's not guaranteed |

All effect sizes above are from knowledge and were not re-checked on 2026-11-28; treat the exact numbers as **unverified** and the direction as reliable.

### Sludge: the reverse nudge

Cass Sunstein's *Sludge* (2021) and the UK Behavioural Insights Team use "sludge" for friction that stops people doing what they want: long cancel flows, forms that ask again for known data, hidden settings. Regulators now treat sludge as a harm. The CMA's online choice architecture paper (2022) and the FTC's Amazon Prime case (settled September 2025 for $2.5B in penalties and refunds) are both about sludge in cancel flows. **Audit your cancel, export and opt-out paths with the same care as your sign-up path.**

### Personalisation and vulnerable users

The same nudge has different effects on different people. Children, people with gambling problems and people under stress are more affected by scarcity, variable rewards and loss framing. The UK CMA and the EU's proposed Digital Fairness Act (adopted by the Commission 2026-11-11) both judge practices against the average **and** vulnerable consumer. In a Roblox game, assume the most vulnerable likely player is a 9-year-old.

## Worked example

**Using the strongest effects to build a recipe-saving habit (recipe and meal-planning web app plus browser extension), ethically.**

The goal is the behaviour "save every recipe you cook", which predicts long-term use. The trigger already exists: the user finds a recipe on a website or in a video.

| Step | Effect used | Design | Dark version we rejected |
|---|---|---|---|
| Install | **Default** | Saved recipes private by default; weekly email digest **off**; analytics **off** until opted in | Analytics on by default "to improve the product" |
| First run | **Friction removal** | Import from browser bookmarks, another recipe app's export file or a CSV in one screen; paste a URL to save one | Asking for an account and email before import |
| After import | **Endowed progress** | "Kitchen set up: 3 of 5 done" (import ✓, extension ✓, first tag ✓, plan a meal, shopping list) | Fake "you're 90% organised" score |
| Tidy-up | **Goal-gradient** | "Tag 6 untagged recipes" with the count falling; the last 2 are shown as "almost there" | Score that never reaches 100% unless you buy Pro |
| Save prompt | **Immediate feedback** | One-click "Save recipe" on any recipe page with a small tick animation | Prompt that hides "Never on this site" |
| End of setup | **Peak-end** | Success screen: "142 recipes imported, ingredients found in 97% of them" | Upsell modal on the success screen |
| Pro prompt | **Anchoring (honest)** | Annual price shown next to monthly with the real saving | Invented "was $60" price |
| Sharing | **Social proof (real)** | "Used by N households" only if N is real and current | Fake testimonial avatars |

**Events to track (opt-in, no recipe contents or notes ever):**

| Event | Property | Healthy target to test |
|---|---|---|
| `import_completed` | source, item count bucket | 60%+ of new accounts in session 1 |
| `checklist_step_done` | step 1–5 | Step 4 (first meal planned) reached by 50%+ |
| `recipe_saved` | via extension / manual | 3+ in week 1 for activated users |
| `recipe_cooked` | — | 2+ per week for retained users |
| `recipe_tagged` | count bucket | Rising for 4 weeks |
| `export_started` | — | Watch for spikes after a pricing change (a churn signal) |

**A/B test to run first:** checklist starting at 2/5 (import and extension counted) vs 0/3 (only the remaining steps). Measure step-4 completion. Following Nunes and Drèze, the endowed version should help, but follow DellaVigna and Linos and expect a few points, not double.

## More effects worth knowing (habit, timing and perception)

| Effect | Research | Evidence | Ethical use | Dark version |
|---|---|---|---|---|
| **Implementation intentions** ("if X, then I will Y") | Gollwitzer & Sheeran (2006) meta-analysis of 94 studies: medium-to-large effect on goal attainment (d ≈ 0.65, from knowledge) | Strong | Ask "When will you practise? After breakfast / after school / evening" during onboarding, then remind at that time | Using the stated time to push sales messages |
| **Fresh start effect** | Dai, Milkman & Riis (2014): more goal-starting behaviour after temporal landmarks (Mondays, new month, birthdays) | Moderate | Offer "start a new streak" or a reset on Mondays and the 1st of the month; re-engagement messages at landmarks | "New year, new you" urgency sales with fake deadlines |
| **Temptation bundling** | Milkman, Minson & Volpp (2014): audiobooks only at the gym raised visits | Moderate | Pair a chore (inbox zero, revision) with a treat (a cosmetic, a story chapter) | — |
| **Labour illusion** | Buell & Norton (2011): showing the work behind a result raises perceived value | Moderate | Show real progress steps during a scan, search or AI generation | Fake "analysing…" delays to look clever |
| **Commitment devices** | Ariely & Wertenbroch (2002) self-imposed deadlines; Giné, Karlan & Zinman (2010) | Moderate | User-set goals with an optional public pledge in a Discord server | Pledges that cost money if broken, aimed at kids |
| **Hedonic adaptation** | Brickman & Campbell (1971); Frederick & Loewenstein (1999) | Moderate | Rotate small novelties (new cosmetics, seasonal themes) instead of inflating rewards | Endless reward inflation to keep the same buzz |
| **Mere exposure** | Zajonc (1968) | Moderate (weak for ads) | Consistent icons and colours so the product feels familiar | Re-showing a declined offer until it "feels normal" |
| **Licensing / moral credit** | Merritt, Effron & Monin (2010) | Weak/contested | Avoid "you've earned a cheat day" messages in health apps | — |

## Translating effects into tuned parameters

Effects are only useful once they become numbers in a spec. These starting values are rules of thumb from practice (not published constants); test them.

| Effect | Parameter | Starting value | Why |
|---|---|---|---|
| Endowed progress | Pre-filled share of a first checklist or loyalty card | 20–30% (e.g. 2 of 8–10) | Nunes & Drèze pre-stamped 2 of 10; more than ~40% feels fake |
| Goal-gradient | Spacing of the last milestones of a pass or quest | Last 20% of steps at half the earlier spacing | Speeds up the final stretch where motivation is highest |
| Variable reward | Share of rewards that are surprise bonuses on top of a fixed reward | 10–25% of reward events | Keeps novelty without making the base reward feel unreliable |
| Immediate feedback | Delay from action to visible response | Under 100 ms for UI, under 1 s for a reward animation | Matches the human sense of "instant" (Nielsen's 0.1 s / 1 s / 10 s limits) |
| Peak-end | Final screen of a session or flow | One clear success moment, no upsell on the same screen | The end is remembered disproportionately |
| Defaults | Optional data sharing, notifications, add-ons | Off; ask in context | Defaults are the strongest lever, so set them in the user's interest |
| Social proof | Minimum real count before showing a number | Show only when the number is real and impressive enough to help (e.g. 100+); otherwise show nothing | A tiny number is negative social proof |
| Fresh start | Re-engagement timing | Monday morning or the 1st of the month, user's local time | Temporal landmarks raise goal pursuit |

## A "nudge registry" so every persuasive element is accountable

Make persuasion visible in code review. Each nudge declares its effect, its user benefit, its audience limits and a kill switch. Anything not in the registry fails review.

```ts
// nudges.ts — Not run — check before use.
export type Audience = "all" | "adults_only" | "off_for_minors";

export interface Nudge {
  id: string;
  effect: "default" | "endowed_progress" | "goal_gradient" | "social_proof" |
          "scarcity" | "loss_framing" | "variable_reward" | "anchoring" | "reminder";
  userBenefit: string;          // what the user gets, in plain words
  factBehindIt: string;         // the real fact the nudge relies on (stock count, real price, real count)
  audience: Audience;
  maxPerDay?: number;           // frequency cap for prompts and reminders
  enabled: boolean;             // remote kill switch
}

export const NUDGES: Nudge[] = [
  {
    id: "setup_checklist_prefill",
    effect: "endowed_progress",
    userBenefit: "Shows real steps already completed during install",
    factBehindIt: "Import and extension steps really are done",
    audience: "all",
    enabled: true,
  },
  {
    id: "seasonal_item_ends",
    effect: "scarcity",
    userBenefit: "Tells players when a seasonal item stops being sold",
    factBehindIt: "Server-side end date in the item catalogue",
    audience: "all",
    enabled: true,
  },
  {
    id: "trial_ending_reminder",
    effect: "reminder",
    userBenefit: "Avoids an unexpected charge",
    factBehindIt: "Billing date from the payment provider",
    audience: "all",
    maxPerDay: 1,
    enabled: true,
  },
];

// Guard used by UI code: refuse to render a nudge that is unknown, disabled or not allowed for this user.
export function canShow(id: string, user: { isMinor: boolean; shownToday: Record<string, number> }): boolean {
  const n = NUDGES.find((x) => x.id === id);
  if (!n || !n.enabled) return false;
  if (user.isMinor && (n.audience === "adults_only" || n.audience === "off_for_minors")) return false;
  if (n.maxPerDay !== undefined && (user.shownToday[id] ?? 0) >= n.maxPerDay) return false;
  return true;
}
```

A unit test should fail if any `scarcity` nudge has no server-side source for its fact, and if any `loss_framing` or `variable_reward` nudge is shown to a minor in a paid context.

## The tests that separate persuasion from manipulation

Run each persuasive element through these four questions. One "no" means redesign.

1. **Light-of-day test** (Thaler): would you be comfortable showing users the internal doc that explains why this element exists?
2. **Reversal test:** is the opposite action (decline, cancel, opt out, close) as easy as the action you want?
3. **True-fact test:** is every number, timer, count and price behind the nudge real and current?
4. **Vulnerable-user test:** would this still be fair for a 9-year-old, a person with a gambling problem, or someone tired at 2 a.m.? If not, switch it off for minors and add limits for everyone.

## Second worked example: a study-buddy Discord bot

**Goal:** help members of a study server revise daily, using strong effects without pressure.

| Step | Effect | Design | Rejected dark version |
|---|---|---|---|
| `/study setup` | Implementation intention | User picks a time slot ("After school 16:00–17:00") and a subject; the bot confirms "When it's 16:00, you'll do 25 minutes of maths" | — |
| Reminder | Defaults + reminder | DM reminder **off by default**; offered after the first completed session; max 1 per day | Daily DMs on by default to everyone in the server |
| Session | Immediate feedback | `/study start` shows a 25-minute timer embed that updates every 5 minutes, then a completion embed | — |
| Weekly goal | Goal-gradient + endowed progress | "4 of 5 sessions this week"; the first session of the week counts double toward the badge, shown honestly | A badge counter that resets if one day is missed |
| Community | Social proof (real) | Server-wide "38 people studied today" when 10+ did | Inflated counts or naming people who missed days |
| Fresh start | Fresh start effect | Every Monday, "New week, new goal": streak breaks are forgiven at the week boundary | — |
| Leaving | Reversal test | `/study stop` deletes the schedule and data in one command | A confirm maze or guilt message |

Measure: share of members who set an implementation intention (target 40%+ of `/study setup` users), sessions per active user per week (target 3+), and opt-out rate of reminders (keep under 10% per month; higher means reminders feel naggy). Build details for slash commands and embeds are in [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

## Common AI mistakes with behavioural science

- **Quoting effect sizes from headline studies** (e.g. "endowed progress doubles completion"). Real-product lifts are a few points; say so.
- **Using "21 days to form a habit."** It is not from research; Lally et al. found a 66-day median with a range of 18–254 days.
- **Treating every effect as safe for all ages.** Scarcity, loss framing and variable rewards need extra care or switching off for minors.
- **Adding social proof with fake or tiny numbers.** Show nothing until the number is real.
- **Stacking effects on purchase screens.** Timer + scarcity + anchor + social proof on one screen reads as pressure and is what regulators cite.
- **Forgetting the exit path.** Optimising sign-up while leaving cancel, export and opt-out untouched creates sludge.

 Fix: check the evidence column; prefer field experiments.
- **Stacking every effect on one screen** (timer + scarcity + social proof + anchor). Fix: one honest nudge per decision.
- **Using effects on kids the same way as on adults.** Fix: children are less able to resist; regulators judge you by the most vulnerable likely user.
- **Faking the fact behind the effect** (fake scarcity, fake prices, fake reviews). Fix: it is illegal in the EU, UK and US, not just unethical.
- **Mistaking correlation for effect.** Fix: A/B test changes ([[Analytics Crash Reporting and Experiments]]).

## Checklist

- [ ] Every persuasive element in the design is named and has an ethical justification
- [ ] No fake facts (scarcity, discount, reviews, countdowns)
- [ ] Defaults favour the user's interests (privacy, safety, no add-ons)
- [ ] Cancel/decline paths have no extra friction
- [ ] Claims in docs/pitches use effects with strong evidence only
- [ ] Cancel, export and opt-out paths audited for sludge
- [ ] Expected effect sizes written down before an A/B test (small, not "double")

## FAQ

**Which single effect gives the most for the least work?**
Defaults. They had the largest effects in the 2022 PNAS meta-analysis and held up best under bias correction. Pick the defaults a careful friend would pick for the user.

**Is it manipulation to use these effects at all?**
Not if you make the user's own goal easier and don't fake any fact. It becomes manipulation when you hide information, invent scarcity or prices, or target people who can't judge well. See [[Dark Patterns and Ethical Monetization]].

**Does the Zeigarnik effect work for "unfinished" progress bars?**
The memory claim is weak (2025 meta-analysis), but the urge to resume unfinished tasks (Ovsiankina) is reliable. Visible "3/5" goals work; cliffhanger paywalls are the dark version.

**Is loss aversion still real?**
Yes, but smaller and more context-dependent than the classic 2.25. Use it for honest reminders ("Pro ends Friday"), never for fear-based security upsells.

**How much lift should I expect from a nudge?**
In real products, a few percentage points. Nudge-unit trials averaged about 1.4 points. If a test claims a doubling, check for bugs or a tiny sample.

**What's the difference between a nudge and sludge?**
A nudge makes the good choice easier; sludge makes the user's chosen action harder (usually cancelling or opting out). Regulators fine sludge.

**Should I use these effects differently for kids on Roblox?**
Yes. Avoid scarcity timers on paid items, variable paid rewards and loss-framed streaks for young players. Regulators judge you by the most vulnerable likely user.

**Where are the UI-specific laws (Fitts, Hick, Jakob)?**
In [[Laws of UX]].

**What is the best way to make a reminder actually work?**
Tie it to a time or cue the user chose (an implementation intention). "Remind me after school" beats a generic daily push, and users opt out less when they picked the moment.

**When should a re-engagement campaign run?**
Around temporal landmarks: Mondays, the 1st of the month, the start of a school term or season (fresh start effect). Keep it to one message, with an easy opt-out.

**How many persuasive elements can one screen have?**
One per decision is a good rule. More than that reads as pressure and makes it hard to know which one helped.

## Unverified / changes fast

- Parameter starting values in "Translating effects into tuned parameters" are practitioner rules of thumb, not published constants.
- Gollwitzer & Sheeran (2006), Dai, Milkman & Riis (2014), Milkman et al. (2014), Buell & Norton (2011) effect sizes are from knowledge, not re-checked 2026-12-01.
- Loss-aversion coefficient: classic ~2.25 (Tversky & Kahneman 1992); newer meta-analytic estimates differ. Not re-checked 2026-11.
- Effect sizes quoted from memory for classic studies; read the original papers before publishing claims.
- Mertens et al. (2022), Maier et al. (2022), DellaVigna and Linos (2022) and Brown et al. (2024) figures are from knowledge, not re-checked 2026-11-28.
- FTC v. Amazon settlement amount ($2.5B, September 2025) from knowledge.

## Real-world references

- [[Reading List - Books for App and Game Developers]]: *Laws of UX* (2nd ed., 2024), *The Design of Everyday Things*, and the $100M Offers caveat on scarcity.
- [[Laws of UX]]: the vault's own summary of UI heuristics.
- [[Platform Policies and Guidelines Directory]]: CMA and FTC pages on choice architecture and dark patterns.
- Mertens, S. et al. (2022), "The effectiveness of nudging: A meta-analysis of choice architecture interventions across behavioral domains", *PNAS* 119(1): https://doi.org/10.1073/pnas.2107346118 (DOI from knowledge)
- DellaVigna, S. and Linos, E. (2022), "RCTs to Scale: Comprehensive Evidence From Two Nudge Units", *Econometrica* 90(1): https://doi.org/10.3982/ECTA18709 (DOI from knowledge)
- Thaler, R. and Sunstein, C., *Nudge: The Final Edition* (2021); Sunstein, C., *Sludge* (2021), MIT Press.
- CMA (2022), Online choice architecture: https://www.gov.uk/government/publications/online-choice-architecture-how-digital-design-can-harm-competition-and-consumers

## Sources

- https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html (Zeigarnik/Ovsiankina meta-analysis, 2025; checked 2026-11)
- https://en.wikipedia.org/wiki/Zeigarnik_effect (background)
- https://thenextweb.com/news/eu-digital-fairness-act-loot-boxes-dark-patterns (false scarcity on DFA blacklist; checked 2026-11)
- https://lawsofux.com/ (UI laws; from knowledge)
- Kahneman & Tversky (1979), "Prospect Theory", *Econometrica* 47 (from knowledge)
- Nunes & Drèze (2006), *Journal of Consumer Research* 32(4) (from knowledge)
- Kivetz, Urminsky & Zheng (2006), *Journal of Marketing Research* 43(1) (from knowledge)
- Norton, Mochon & Ariely (2012), "The IKEA effect", *Journal of Consumer Psychology* 22(3) (from knowledge)
- Johnson & Goldstein (2003), "Do Defaults Save Lives?", *Science* 302 (from knowledge)
- Scheibehenne, Greifeneder & Todd (2010), choice overload meta-analysis, *Journal of Consumer Research* 37(3) (from knowledge)
- Hagger et al. (2016), ego-depletion registered replication, *Perspectives on Psychological Science* 11(4) (from knowledge)
- Lally et al. (2010), *European Journal of Social Psychology* 40(6) (from knowledge)
- Cialdini, *Influence* (1984; new edition 2021) (from knowledge)
- Gollwitzer, P. & Sheeran, P. (2006), "Implementation intentions and goal achievement: A meta-analysis", *Advances in Experimental Social Psychology* 38 (from knowledge)
- Dai, H., Milkman, K. & Riis, J. (2014), "The Fresh Start Effect", *Management Science* 60(10) (from knowledge)
- Milkman, K., Minson, J. & Volpp, K. (2014), "Holding the Hunger Games Hostage at the Gym", *Management Science* 60(2) (from knowledge)
- Buell, R. & Norton, M. (2011), "The Labor Illusion", *Management Science* 57(9) (from knowledge)
- Nielsen, J. (1993), *Usability Engineering*, response-time limits 0.1 s / 1 s / 10 s (from knowledge)

## Related

- [[Player & User Psychology MOC]]
- [[Laws of UX]] · [[Player Motivation Models]] · [[Core Loops, Progression and Rewards]]
- [[Habit and Streak Design]] · [[Dark Patterns and Ethical Monetization]] · [[Dark Patterns and the Law - Regulation Tracker]]
- [[UI Patterns That Keep Users]] · [[Paywalls and Upgrade Prompts in Desktop Apps]]
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Pricing Experiments and A-B Tests for a Solo Product]]
