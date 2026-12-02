---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [app-building, teardown, education, edtech, learning, flashcards, quiz]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of learning and education apps (Khan Academy and Khanmigo, Anki, Quizlet, Kahoot!, Gimkit and Blooket, Brilliant, Photomath, with Duolingo cross-referenced) covering business models and 2026 prices, the learning science each one uses (retrieval practice, spacing, mastery, worked examples), classroom versus self-learner loops, AI tutors that don't just give answers, student-data rules (COPPA, FERPA, UK Children's Code, GDPR), an edtech quality bar, recipes for an SM-2 spaced-repetition scheduler, a live quiz room with time-weighted scoring and mastery tracking, applied to a Discord study bot and a Roblox educational obby."
use-when: ["building a flashcard, quiz, tutoring, course or study app", "adding learning, tutorials or quizzes to a game or bot", "designing a classroom or live quiz game", "adding an AI tutor or homework helper", "handling student or child data in an education product"]
stack: [typescript, node, websockets, postgres, luau, roblox, discord-js]
level: intermediate
---

# Learning and Education App Teardowns

> [!summary] TL;DR
> - **The apps that teach best use a few proven techniques:** retrieval practice (quiz yourself, don't re-read), spacing (review just before you forget), mastery (don't move on until you've got it), worked examples then practice, and immediate feedback. Anki is spacing; Khan Academy is mastery; Brilliant is learning by doing; Kahoot! is retrieval made social.
> - **Two different loops:** classroom apps (Kahoot!, Gimkit, Blooket, Khan for schools) are driven by a teacher's lesson plan and must work in 10 minutes on bad Wi-Fi; self-learner apps (Anki, Quizlet, Brilliant, Duolingo) need their own habit loop.
> - **AI tutors must not just give answers.** Khanmigo's design is Socratic (asks questions, gives hints); answer engines (Photomath-style "show the solution") help homework completion more than learning. Free Khanmigo for US teachers (funded by Microsoft); learner access is paid (~$4/month or $44/year, 3p).
> - **Prices (checked 2026-12-01, mostly 3p):** Quizlet Plus ~$7.99/mo or $35.99/yr (Plus Unlimited $44.99/yr); Kahoot! study plans from ~$3/mo billed yearly; AnkiMobile is a one-time purchase (about $25 US; €29.99 Ireland), desktop and AnkiDroid free; Anki added FSRS scheduling in 23.10/23.12 and FSRS-6 in 25.07.
> - **Student data is the hard part.** Under-13 users (US COPPA), school records (US FERPA), UK Age Appropriate Design Code, GDPR children's consent ages (13–16 by country). Collect as little as possible, no ads to children, no selling data.
> - **Copy the science, not the gamification.** Points and leaderboards energise a classroom for 10 minutes; streaks keep self-learners coming back; but the learning comes from retrieval, spacing and feedback.

## Use this note when

- You are building a flashcard, quiz, course, tutoring or homework app.
- You want a game, Discord bot or Roblox experience to teach something (tutorials, lore quizzes, school content).
- You are building a live classroom quiz or a study group tool.
- You are adding an AI tutor or "explain this" feature.
- **Read instead:** Duolingo's habit and league design → [[Consumer and Cool App Teardowns]] and [[Competition, Leaderboards and Social Comparison]]; streaks → [[Habit and Streak Design]]; children's psychology and law → [[Designing for Children and Teens - Developmental Psychology]] and [[Dark Patterns and the Law - Regulation Tracker]]; difficulty → [[Difficulty, Flow and Frustration Design]]; AI UX → [[UX Patterns for AI Features]].

**Block order:** What it is · Who uses it · Business model & price · Core loop · Learning science used · Hook features · Onboarding · What to steal · What to avoid. Marks: (v) official page, (3p) third-party, (gk) general knowledge, **unverified**. Checked 2026-12-01.

---

## Learning science in one table (what each technique is and who uses it)

| Technique | What it means | Evidence (gk) | Used by | Copy it as |
|---|---|---|---|---|
| Retrieval practice | Recall from memory instead of re-reading | Strong (testing effect; Roediger & Karpicke 2006) | Anki, Quizlet Learn, Kahoot!, Duolingo | Quiz before showing the answer |
| Spacing | Review at growing intervals | Strong (Cepeda et al. 2006 meta-analysis) | Anki, Duolingo practice hub, Quizlet Learn | A scheduler (recipe 1) |
| Interleaving | Mix problem types | Moderate to strong for maths/categories | Khan mastery challenges, Brilliant | Mixed review sessions |
| Mastery learning | Move on only after showing skill | Strong (Bloom; Khan's model) | Khan Academy | Mastery levels per skill (recipe 3) |
| Worked examples → fading | Show a solved example, then partial, then full problems | Strong for novices (cognitive load theory) | Brilliant, Khan videos + exercises | Step-by-step hints |
| Immediate, specific feedback | Tell why the answer is wrong | Strong (Hattie & Timperley 2007) | All good apps | Explanation on every wrong answer |
| Elaboration / self-explanation | Explain why in your own words | Moderate | Khanmigo, Brilliant | "Explain your answer" prompts |
| Desirable difficulty | Some struggle helps memory | Moderate | Anki (hard recall) | Don't make retrieval too easy |
| Learning styles (visual/auditory) | Teaching to a "style" | **Not supported** | (myth) | Don't build features around it |

---

## Comparison table

| App | Audience | Business model | Core loop | Main technique | Best lesson |
|---|---|---|---|---|---|
| Khan Academy + Khanmigo | Students, teachers, parents | Non-profit, donations, district contracts; Khanmigo paid for learners (3p) | Watch → practise → master → next skill | Mastery + worked examples | Mastery levels and a Socratic AI tutor |
| Anki | Self-learners (medicine, languages) | Desktop free, AnkiDroid free, AnkiMobile paid once (v) | Review due cards daily | Spacing + retrieval | The scheduler is the product |
| Quizlet | Students | Freemium; Plus subscriptions (3p) | Make/find a set → study modes → test | Retrieval | User-generated sets as SEO and content |
| Kahoot! | Classrooms, workplaces | Freemium for teachers; paid tiers (3p) | Teacher hosts → students join by PIN → answer fast → leaderboard | Retrieval made social | Join with a PIN, no account |
| Gimkit / Blooket | Classrooms (K-12) | Freemium for teachers (gk) | Answer questions to earn in-game currency in game modes | Retrieval + game modes | Wrap the same quiz in many game modes |
| Brilliant | Adult/teen self-learners (maths, CS, data) | Subscription (price **unverified**) | Interactive lessons, small steps | Learning by doing | Interactive puzzles over videos |
| Photomath | Students | Freemium (Plus) (gk); owned by Google | Scan problem → steps | Worked examples (on demand) | Cautionary: answers ≠ learning |
| Duolingo | Language learners | Freemium + Super/Max | Daily lesson → streak → league | Spacing + retrieval + habit | See [[Consumer and Cool App Teardowns]] |

---

## Khan Academy and Khanmigo

**What it is.** A non-profit with free videos and exercises (maths, science, humanities), mastery tracking, teacher dashboards and district products; **Khanmigo** is its AI tutor and teacher assistant (gk).

**Business model & price.** Core platform free for learners, teachers and parents (v: Khan Academy support). **Khanmigo for Teachers is free** for US teachers, with Microsoft covering the cost; expanded as a pilot to 180+ countries (v: Khan Academy blog, December 2025 update). Learner/parent access is paid: about **$4/month or $44/year** in the US (3p: softwarefinder, updated 2026-10-23); student access only for US parents/learners, under-18s with parental consent or through school districts (v: Khanmigo pages).

**Core loop.** Course → unit → skill → watch a short video or article → exercise set → mastery level goes up (Attempted → Familiar → Proficient → Mastered, gk) → unit test and course challenge mix skills.

**Hook features (with psychology)**

| Feature | Why it works | Psychology |
|---|---|---|
| Mastery levels per skill | Clear progress you earned | Competence (SDT); goal gradient |
| Hints that show the next step | Stuck → unstuck without the full answer | Scaffolding; keeps flow |
| Course challenges | Test out of what you know | Autonomy; respects prior knowledge |
| Teacher assignments and dashboards | The teacher sees who's stuck | External structure for learners |
| Khanmigo asks, doesn't tell | Students explain their thinking | Self-explanation; avoids answer copying |
| Energy points and avatars (light) | Small rewards | Light gamification; not the main driver |

**What to steal.** Mastery levels per skill; hints as a ladder (nudge → step → worked example); an AI tutor prompt that refuses to give the final answer first and asks a guiding question.

**What to avoid.** Long videos before any practice; Khan has shifted toward shorter content and more practice (gk).

---

## Anki

**What it is.** Open-source spaced-repetition flashcards: desktop (free), AnkiDroid (free, community), AnkiMobile (paid iOS app), free AnkiWeb sync (v: docs.ankiweb.net FAQ "why does AnkiMobile cost more": sales fund development; no subscription; sync included).

**Price.** AnkiMobile is a one-time purchase; it was about **$25** in the US (forum 2023), **€29.99** in Ireland and ¥4,000 in Japan on 2026 store listings (3p/v store pages). 

**Scheduler.** Classic SM-2-derived algorithm and **FSRS** (Free Spaced Repetition Scheduler), added in Anki 23.10 desktop and AnkiMobile 23.12; AnkiMobile 25.07 (2025-07-21) matched desktop 25.07 with **FSRS-6** (v: App Store release notes).

**Core loop.** Open → "N cards due" → recall → reveal → rate (Again / Hard / Good / Easy) → next interval scheduled → done for today.

**Hook features (with psychology)**

| Feature | Why it works | Psychology |
|---|---|---|
| Due count | A finite daily task with a clear end | Completion; Zeigarnik |
| Four-button self-rating | You judge your own recall | Metacognition; honest retrieval |
| Shared decks | Medical students share huge decks (e.g. community decks) | Community; no blank start |
| Add-ons | Heatmaps, image occlusion, custom schedulers | Autonomy; community extension |
| FSRS desired retention setting | You choose 85–95% retention; it plans reviews | Autonomy with a clear trade-off |

**What to steal.** A scheduler that tells users exactly what's due today and when they're done; letting users pick their retention target with a plain explanation of the workload trade-off.

**What to avoid.** Anki's UI is notoriously plain and its learning curve steep (gk). The "review pile-up" after a break (hundreds of due cards) causes quitting; add a "catch-up mode" that spreads overdue cards over several days ([[Churn, Lapsed Users and Win-back Psychology]]).

---

## Quizlet

**What it is.** Flashcard sets made by users and teachers with study modes (Flashcards, Learn, Test, Match game) and AI features (gk).

**Price.** Plus about **$7.99/month or $35.99/year**; Plus Unlimited **$9.99/month or $44.99/year** removes monthly caps (3p: mindomax.com reading quizlet.com/upgrade on 2026-09-08). App prices may differ.

**Hook features.** Millions of public sets ranked in search engines ("biology chapter 5 quizlet") — user content as SEO; Learn mode with adaptive rounds; Match game for speed; paywalling of Learn/Test rounds has been a recurring complaint (gk).

**What to steal.** User-generated study content as the acquisition engine; multiple study modes over the same set (cards → multiple choice → typed answer → test).

**What to avoid.** Moving free features behind a paywall after users depend on them; Quizlet's 2022–2023 limits on Learn and Test got heavy criticism (gk, **unverified** details).

---

## Kahoot!

**What it is.** Live quiz games: a host shows questions on a big screen; players join on their phones with a **game PIN**, answer quickly, see a leaderboard between questions (gk).

**Price.** Free for basic teacher use; paid teacher, family/study and business tiers (3p: Cuemath review citing kahoot.com, April 2026: study plans from about $3/month billed yearly; business plans from about $228/year).

**Hook features (with psychology)**

| Feature | Why it works | Psychology |
|---|---|---|
| Join with a PIN, nickname only | 30 students in in 30 seconds | No friction; privacy for minors |
| Countdown + music | Tension and energy | Arousal; urgency |
| Points for speed and correctness | Rewards knowing it well | Competition; flow |
| Top-5 podium between questions | Drama in the room | Social comparison (risky for low scorers) |
| Answer streak bonus | Keeps attention | Momentum |
| Shapes + colours for answers | Phone shows only colours, screen shows text | Forces eyes up to the shared screen |

**What to steal.** PIN join with no accounts; colour/shape answers on the phone while the question is on the shared screen; time-weighted scoring (recipe 2).

**What to avoid.** Only showing the top 5 publicly leaves most players invisible; let every player see their own rank and "you gained 3 places" ([[Competition, Leaderboards and Social Comparison]]). Speed scoring punishes slower readers and dyslexic students; offer a "no timer" or "accuracy only" mode ([[Accessibility as Motivation and Retention]]).

---

## Gimkit and Blooket

**What they are.** Classroom quiz games where answering questions earns currency used inside a game mode (tower defence, heists, farming, battle royale); teachers reuse the same question set across many modes (gk).

**Lesson.** **Separate the content (question set) from the game mode.** One set of 20 questions can power ten different games, so novelty stays high while teachers do no extra work. This is the same pattern as a Roblox game reusing one quiz bank across many minigames.

**Watch-out.** Some modes let students attack others or steal points; good for energy, bad for students who already feel behind. Give teachers mode filters.

---

## Brilliant

**What it is.** Interactive courses in maths, science, programming and data, built from small hands-on puzzles rather than videos (gk). Subscription; price **unverified** (not found 2026-12-01).

**What to steal.** "Learn by doing" micro-steps: every screen asks you to do something (drag, predict, adjust a slider), then explains. Good for teaching in-game systems too.

---

## Photomath and answer engines (cautionary)

**What it is.** Point the camera at a maths problem, get the answer and steps; owned by Google since 2023 (gk).

**Lesson.** Instant answers maximise convenience and minimise learning for homework. The learning version: show **one step at a time**, ask the student to predict the next step, and only reveal the full solution on request — the Khanmigo approach. AI chatbots made this tension bigger in 2023–2026 ([[AI Features and User Trust Psychology]]).

---

## Cross-cutting patterns

| Pattern | Seen in | Copy it as |
|---|---|---|
| Quiz before explain | Anki, Kahoot!, Brilliant | Ask first, then teach the gap |
| Due-today queue with an end | Anki, Duolingo practice | A finite daily list ("12 to review — about 4 min") |
| Mastery levels per skill | Khan Academy | 0–4 levels per skill; decays slowly without review |
| Hint ladder | Khan, Khanmigo | Nudge → step → worked example → answer |
| Content separate from mode | Gimkit, Blooket, Quizlet modes | One question bank, many activities |
| PIN join | Kahoot! | Short code + nickname; no accounts for live sessions |
| User-generated sets | Quizlet, Anki shared decks | Public sets with search and remix |
| Teacher dashboard | Khan, Kahoot! reports | Per-student "stuck on" list, not just scores |
| Catch-up after a break | (missing in Anki) | Spread overdue reviews over days |

---

## Student and child data (UK / EU / US side by side)

| Topic | US | UK | EU |
|---|---|---|---|
| Under-13 users | COPPA: verifiable parental consent; amended rule compliance date 2026-04-22; school-authorised consent for school use (gk/FTC guidance) | UK GDPR consent age 13; Age Appropriate Design Code (Children's Code) | GDPR Art. 8 consent age 13–16 by country |
| School records | FERPA (school officials exception for vendors under contract); state student-privacy laws (e.g. California SOPIPA) | Data protection via schools as controllers; DfE guidance | Schools as controllers; DPAs with vendors |
| Ads to children | COPPA restricts behavioural ads to under-13s | Children's Code: high-privacy defaults, no nudges | DSA Art. 28: no profiling-based ads to minors |
| AI tutors | FTC/state attention to AI and kids (gk) | Children's Code applies to AI features | AI Act transparency (Art. 50); DSA minors guidelines |

**Defaults for any education product:** no ads; no public profiles for minors; nickname-only live sessions; teacher or parent controls; data deletion on request; a DPA template for schools. See [[GDPR and Data Protection for Small Apps]] and [[Designing for Children and Teens - Developmental Psychology]].

---

## Build recipe 1: SM-2 style spaced-repetition scheduler (TypeScript)

Not run — check before use. A compact SM-2 variant (the classic SuperMemo-2 algorithm, also the base of Anki's legacy scheduler). For best results, consider the open-source FSRS libraries (`ts-fsrs` on npm, gk) — FSRS models memory more accurately — but SM-2 is easy to understand and good enough for most apps.

```ts
// srs.ts — SM-2 variant with four buttons
export type Grade = "again" | "hard" | "good" | "easy";
export type CardState = {
  dueAt: number;          // epoch ms
  intervalDays: number;   // current interval
  ease: number;           // ease factor, starts 2.5, min 1.3
  reps: number;           // successful reviews in a row
  lapses: number;
};

const DAY = 86_400_000;
export const newCard = (now: number): CardState => ({ dueAt: now, intervalDays: 0, ease: 2.5, reps: 0, lapses: 0 });

export function review(card: CardState, grade: Grade, now: number, fuzz = true): CardState {
  let { intervalDays, ease, reps, lapses } = card;
  if (grade === "again") {
    lapses += 1;
    reps = 0;
    ease = Math.max(1.3, ease - 0.2);
    intervalDays = 0;                          // relearn: show again in 10 minutes
    return { dueAt: now + 10 * 60_000, intervalDays, ease, reps, lapses };
  }
  if (grade === "hard") ease = Math.max(1.3, ease - 0.15);
  if (grade === "easy") ease = ease + 0.15;

  if (reps === 0) intervalDays = grade === "easy" ? 4 : 1;
  else if (reps === 1) intervalDays = grade === "easy" ? 8 : grade === "hard" ? 3 : 6;
  else {
    const mult = grade === "hard" ? 1.2 : grade === "easy" ? ease * 1.3 : ease;
    intervalDays = Math.max(intervalDays + 1, Math.round(intervalDays * mult));
  }
  reps += 1;
  intervalDays = Math.min(intervalDays, 365);

  // Fuzz spreads reviews so cards learned together don't all come due on the same day.
  const fuzzDays = fuzz && intervalDays > 2 ? Math.round((Math.random() - 0.5) * 0.1 * intervalDays) : 0;
  return { dueAt: now + (intervalDays + fuzzDays) * DAY, intervalDays, ease, reps, lapses };
}

// Catch-up after a break: cap reviews per day and spread the rest.
export function todaysQueue<T extends { state: CardState }>(cards: T[], now: number, maxReviews = 100): T[] {
  return cards
    .filter(c => c.state.dueAt <= now)
    .sort((a, b) => a.state.dueAt - b.state.dueAt)   // most overdue first
    .slice(0, maxReviews);
}
```

Tests to write: "again" never increases the interval; intervals grow monotonically with "good"; ease never drops below 1.3; time-zone change does not make cards due twice ([[Habit and Streak Design]] shows DST test patterns).

---

## Build recipe 2: live quiz room with time-weighted scoring (TypeScript, Node, `ws`)

Not run — check before use. Uses the `ws` package (8.x, gk). Host creates a room, players join with a 6-digit PIN and a nickname; server owns the timer and scoring so clients can't cheat.

```ts
// quiz-server.ts
import { WebSocketServer, WebSocket } from "ws";
import { randomInt } from "node:crypto";

type Question = { text: string; choices: string[]; correct: number; seconds: number };
type Player = { id: string; nick: string; score: number; streak: number; ws: WebSocket; answeredAt?: number; choice?: number };
type Room = { pin: string; host: WebSocket; questions: Question[]; index: number; openedAt: number; players: Map<string, Player>; timer?: NodeJS.Timeout };

const rooms = new Map<string, Room>();
const send = (ws: WebSocket, msg: unknown) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(msg));
const BLOCKED = /(fuck|shit|nazi)/i;                       // replace with a proper filter

function newPin(): string {
  let pin: string;
  do { pin = String(randomInt(100000, 1000000)); } while (rooms.has(pin));
  return pin;
}

// Score: up to 1000 for a correct answer, falling to 500 at the deadline; +100 per streak step (max +500).
function scoreFor(q: Question, openedAt: number, answeredAt: number, streak: number): number {
  const t = Math.min(1, (answeredAt - openedAt) / (q.seconds * 1000));
  return Math.round(1000 * (1 - t / 2)) + Math.min(streak, 5) * 100;
}

function openQuestion(room: Room) {
  const q = room.questions[room.index];
  room.openedAt = Date.now();
  for (const p of room.players.values()) { p.choice = undefined; p.answeredAt = undefined; }
  send(room.host, { type: "question", index: room.index, text: q.text, choices: q.choices, seconds: q.seconds });
  for (const p of room.players.values()) send(p.ws, { type: "answer-now", count: q.choices.length, seconds: q.seconds });
  room.timer = setTimeout(() => closeQuestion(room), q.seconds * 1000 + 300);
}

function closeQuestion(room: Room) {
  clearTimeout(room.timer);
  const q = room.questions[room.index];
  for (const p of room.players.values()) {
    const right = p.choice === q.correct;
    const gained = right && p.answeredAt ? scoreFor(q, room.openedAt, p.answeredAt, p.streak) : 0;
    p.streak = right ? p.streak + 1 : 0;
    p.score += gained;
    send(p.ws, { type: "result", correct: right, gained, total: p.score });
  }
  const ranking = [...room.players.values()].sort((a, b) => b.score - a.score);
  ranking.forEach((p, i) => send(p.ws, { type: "rank", rank: i + 1, of: ranking.length }));   // everyone sees their own rank
  send(room.host, { type: "leaderboard", top: ranking.slice(0, 5).map(p => ({ nick: p.nick, score: p.score })), correct: q.correct });
}

const wss = new WebSocketServer({ port: 8080 });
wss.on("connection", ws => {
  let myRoom: Room | undefined; let me: Player | undefined;
  ws.on("message", raw => {
    let msg: any; try { msg = JSON.parse(String(raw)); } catch { return; }
    if (msg.type === "host" && Array.isArray(msg.questions)) {
      const room: Room = { pin: newPin(), host: ws, questions: msg.questions, index: -1, openedAt: 0, players: new Map() };
      rooms.set(room.pin, room); myRoom = room;
      send(ws, { type: "hosted", pin: room.pin });
    } else if (msg.type === "join") {
      const room = rooms.get(String(msg.pin));
      const nick = String(msg.nick ?? "").trim().slice(0, 16);
      if (!room) return send(ws, { type: "error", message: "No game with that PIN" });
      if (!nick || BLOCKED.test(nick)) return send(ws, { type: "error", message: "Pick another nickname" });
      me = { id: crypto.randomUUID(), nick, score: 0, streak: 0, ws };
      room.players.set(me.id, me); myRoom = room;
      send(ws, { type: "joined" }); send(room.host, { type: "player-joined", nick });
    } else if (msg.type === "next" && myRoom && ws === myRoom.host) {
      myRoom.index += 1;
      if (myRoom.index < myRoom.questions.length) openQuestion(myRoom);
      else send(ws, { type: "game-over" });
    } else if (msg.type === "answer" && myRoom && me && me.choice === undefined) {
      me.choice = Number(msg.choice); me.answeredAt = Date.now();
      if ([...myRoom.players.values()].every(p => p.choice !== undefined)) closeQuestion(myRoom);
    }
  });
  ws.on("close", () => {
    if (myRoom && me) myRoom.players.delete(me.id);
    if (myRoom && ws === myRoom.host) { clearTimeout(myRoom.timer); rooms.delete(myRoom.pin); }
  });
});
```

Add: rate-limit join attempts per IP (PIN guessing), host kick button, an "accuracy only" mode (score = 1000 if correct, no time factor), and room expiry after 2 hours.

---

## Build recipe 3: mastery tracking per skill (SQL)

Not run — check before use.

```sql
create table skill_mastery (
  learner_id   uuid not null,
  skill_id     text not null,
  level        smallint not null default 0,   -- 0 not started, 1 attempted, 2 familiar, 3 proficient, 4 mastered
  correct_run  smallint not null default 0,   -- consecutive correct answers
  last_seen    timestamptz not null default now(),
  primary key (learner_id, skill_id)
);

-- After each answer: correct moves up after 3 in a row; a wrong answer drops at most one level.
insert into skill_mastery (learner_id, skill_id, level, correct_run)
values ($1, $2, 1, case when $3 then 1 else 0 end)   -- first attempt = level 1 (attempted)
on conflict (learner_id, skill_id) do update set
  correct_run = case when $3 then skill_mastery.correct_run + 1 else 0 end,
  level = case
    when $3 and skill_mastery.correct_run + 1 >= 3 then least(skill_mastery.level + 1, 4)
    when not $3 then greatest(skill_mastery.level - 1, 1)
    else skill_mastery.level end,
  last_seen = now();

-- "Needs review": mastered or proficient skills not seen for 21+ days.
select skill_id from skill_mastery
where learner_id = $1 and level >= 3 and last_seen < now() - interval '21 days'
order by last_seen limit 5;
```

Note: when `correct_run` reaches 3 and the level rises, reset `correct_run` to 0 in application code (or a second statement) so each level needs a new run.

---

## What great looks like (edtech quality bar)

- [ ] Every session **asks before it tells** (retrieval first).
- [ ] Wrong answers show **why**, not only the right answer.
- [ ] A **finite daily task** with an estimate ("8 reviews, ~3 min") and a clear "done" state.
- [ ] Spacing or mastery logic is real (scheduler or levels), not a fixed sequence.
- [ ] A **catch-up mode** after breaks; no wall of 500 overdue items.
- [ ] Hints come in a **ladder**; full answers only after an attempt.
- [ ] AI tutor (if any) is Socratic by default, cites the lesson content, and can be turned off by teachers/parents.
- [ ] Live sessions: PIN + nickname, no accounts, nickname filter, host kick, no chat for minors.
- [ ] Teachers see **who is stuck on what**, not just a score table.
- [ ] Accessibility: no-timer mode, dyslexia-friendly fonts option, screen-reader labels on all question types ([[Accessibility as Motivation and Retention]]).
- [ ] Children's data: no ads, minimal collection, deletion on request, school DPA ready.

---

## Worked example: a Discord study bot with spaced repetition

**Idea.** A bot for study servers: members make decks, the bot DMs or posts daily reviews, and the server runs weekly live quizzes.

**Steal and adapt**

| Stolen from | Hook | Adapted spec |
|---|---|---|
| Anki | Scheduler + due count | `/review` shows "12 cards due (~4 min)" with Again/Hard/Good/Easy buttons; recipe 1 on the backend. |
| Quizlet | Shared sets | `/deck import` from CSV; server decks visible in `/decks`; members can copy a deck to their own. |
| Kahoot! | Live game | `/quiz start deck:biology` in a voice-adjacent text channel; buttons for answers; recipe 2's scoring adapted to interactions; everyone gets an ephemeral "you're 7th of 23". |
| Khan | Hint ladder | "Hint" button reveals the first letter, then a cloze, then the answer (counts as Again). |
| Anki lesson | Catch-up | After 5+ days away: "You have 140 due. We'll spread them over 4 days (35 a day)." |

**Rules.** Reviews in ephemeral replies or DMs (only if the user opted in); no public streaks by default (opt-in "study streak" role); weekly server stats ("1,240 cards reviewed this week") for community pride without ranking individuals. Data: decks per server, review states per user; `/forget-me` deletes a user's states. See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] and [[Discord Bot Features That Make a Great Bot]].

---

## Worked example 2: a Roblox educational obby (quiz gates)

**Idea.** A geography obby where each stage ends with a quiz gate; correct answers open the path, wrong ones show a short explanation and a 3-second retry.

**Steal and adapt**

| Stolen from | Hook | Adapted spec |
|---|---|---|
| Gimkit | Content separate from mode | One `QuestionBank` ModuleScript feeds gates, a boss quiz and a lobby minigame. |
| Anki | Spacing | Questions a player missed come back 2 and 5 stages later. |
| Khan | Mastery | Badge per region at 5 correct in a row ([[Badges, Achievements and Collection Logs in Roblox]]). |
| Kahoot! accessibility lesson | No speed penalty | Gates have no timer; a speed-run mode is optional. |

**Luau sketch (server-checked quiz gate).** Not run — check before use.

```lua
--!strict
-- ServerScriptService/QuizGates.lua
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Bank = require(ReplicatedStorage.Shared.QuestionBank) -- { [string]: { text: string, choices: {string}, correct: number, explain: string } }

local AskRemote = ReplicatedStorage.Remotes.AskQuestion :: RemoteFunction
local AnswerRemote = ReplicatedStorage.Remotes.SubmitAnswer :: RemoteFunction

type PlayerQuiz = { pending: { [string]: string }, missed: { string }, stage: number }
local state: { [Player]: PlayerQuiz } = {}

local function pickQuestion(p: Player, gateId: string): string
	local s = state[p]
	-- Spacing: a missed question returns after at least 2 stages.
	if #s.missed > 0 and s.stage % 2 == 0 then
		return table.remove(s.missed, 1) :: string
	end
	local ids = {}
	for id in Bank do table.insert(ids, id) end
	return ids[math.random(1, #ids)]
end

AskRemote.OnServerInvoke = function(p: Player, gateId: string)
	state[p] = state[p] or { pending = {}, missed = {}, stage = 0 }
	local qid = pickQuestion(p, gateId)
	state[p].pending[gateId] = qid
	local q = Bank[qid]
	return { text = q.text, choices = q.choices } -- never send the correct index to the client
end

AnswerRemote.OnServerInvoke = function(p: Player, gateId: string, choice: number)
	local s = state[p]
	if not s or typeof(choice) ~= "number" then return { ok = false } end
	local qid = s.pending[gateId]
	if not qid then return { ok = false } end
	s.pending[gateId] = nil
	local q = Bank[qid]
	if choice == q.correct then
		s.stage += 1
		-- open the gate for this player only (e.g. set a per-player collision group or move a client-side door)
		return { ok = true, correct = true }
	else
		table.insert(s.missed, qid)
		return { ok = true, correct = false, explain = q.explain }
	end
end

game:GetService("Players").PlayerRemoving:Connect(function(p) state[p] = nil end)
```

Rate-limit the remotes and validate the gate is near the player ([[Client-Server Architecture and Remote Security]]). Check Roblox's content maturity and age guidance if aimed at young children ([[Monetisation Policy, Safety and Age Rules]]).

---

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Show content, then never test it | Re-reading feels productive but teaches little | Retrieval after every short chunk |
| Fixed review every day for every card | Wastes time on known items, overwhelms | A spacing scheduler |
| "Learning styles" personalisation | Not supported by evidence | Personalise by what the learner gets wrong |
| AI tutor that outputs the full answer | Homework done, nothing learned | Socratic prompts; answer only after attempts |
| Public leaderboard of all students by default | Shames low scorers; children's-code risk | Own rank privately; top few optional; team modes |
| Accounts and emails for a 10-minute classroom game | Friction and child-data risk | PIN + nickname |
| Speed-only scoring | Penalises slower readers | Accuracy mode; speed as an option |
| Ads in a kids' learning app | Legal risk and trust damage | No ads; paid by parents/schools |

---

## Pitfalls

- **Review debt** after holidays makes learners quit; cap daily reviews and offer catch-up.
- **Cheating in live quizzes:** keep the correct answer on the server; check timing on the server.
- **Question quality:** one ambiguous question ruins trust; let players flag questions and show the flag count to the author.
- **Teacher time:** anything that adds prep time won't be used; import from CSV, Google Forms or Quizlet-style formats.
- **School procurement:** districts need privacy agreements, accessibility statements (VPAT/ACR in the US) and SSO (Google/Microsoft); plan for it before selling to schools.
- **AI hallucinations** in explanations; ground AI on your content and show the source passage ([[RAG - Embeddings, Chunking and Vector Stores]]).

## FAQ

**SM-2 or FSRS?** FSRS is more accurate and is now Anki's recommended scheduler; SM-2 is simpler. Start with SM-2 if you need to explain it; switch to an FSRS library once you have review logs to fit parameters.

**How long should a lesson be?** Short: 3–7 minutes for self-learners on mobile, with a retrieval check every 1–2 minutes.

**Do points and badges help learning?** They help attendance and energy; learning comes from practice quality. Use light rewards and avoid rewarding speed over understanding.

**Can I use AI to generate questions?** Yes, with review: generate, then have a human or a second check confirm the answer and wording. Mark generated items until reviewed.

**Do I need COPPA compliance?** If your service is directed to under-13s in the US, or you know you have under-13 users, yes. Schools can consent on parents' behalf only for school purposes.

**Should a study app have streaks?** Gentle ones with freezes work for self-learners ([[Habit and Streak Design]]); in classrooms, avoid individual streaks.

## Unverified / changes fast

- Khanmigo learner price ($4/mo, $44/yr) is from a third-party pricing page dated 2026-10-23.
- Quizlet and Kahoot! prices are from third-party pages (2026-09 and 2026-04 readings); app prices differ.
- Brilliant price was not found; Gimkit/Blooket and Photomath business details are general knowledge.
- Quizlet's past free-tier limits and Khan's content-length shift are general knowledge, **unverified**.
- Learning-science citations are from general knowledge; effect sizes vary by study.
- `ws` and `ts-fsrs` package details are from general knowledge; check npm.

## Real-world references

- [[Reading List - Books for App and Game Developers]] — learning and design books.
- [[Platform Policies and Guidelines Directory]] — ICO Children's Code, FTC COPPA pages.
- Anki manual and FSRS documentation (docs.ankiweb.net, gk).
- Khan Academy blog posts on Khanmigo (blog.khanacademy.org).

## Sources

- Khanmigo free for teachers and Microsoft funding: blog.khanacademy.org ("Khanmigo For Teachers Now 100% Free…", "Now Available in Pilot in 180+ Countries"); khanmigo.ai/pricing; softwarefinder.com/lms/khan-academy/pricing (checked 2026-12-01).
- AnkiMobile price and FSRS releases: apps.apple.com/app/id373493387 (various regions); docs.ankiweb.net FAQ; forums.ankiweb.net (checked 2026-12-01).
- Quizlet prices: mindomax.com/quizlet-plus-cost; brighterly.com/blog/quizlet-cost (checked 2026-12-01).
- Kahoot! prices: cuemath.com/blog/kahoot-pricing; kahoot.com/register/kahoot-study-pricing (checked 2026-12-01).
- Learning science: Roediger & Karpicke 2006; Cepeda et al. 2006; Hattie & Timperley 2007 (from knowledge, not re-checked).

## Related

- [[App Teardowns MOC]] · [[Consumer and Cool App Teardowns]] · [[Feature Ideas Bank]] · [[Onboarding Patterns That Work]] · [[Mobile Game Teardowns]]
- [[Habit and Streak Design]] · [[Difficulty, Flow and Frustration Design]] · [[Competition, Leaderboards and Social Comparison]] · [[Designing for Children and Teens - Developmental Psychology]]
- [[UX Patterns for AI Features]] · [[Discord Bots Build Guide]] · [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]]
