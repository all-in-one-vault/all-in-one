// Renders the bot's real Components V2 JSON (from src/lib/cards.ts) into a static HTML page
// that imitates Discord's dark theme. It is a PREVIEW for docs and screenshots, not Discord.
// Run: pnpm preview  →  preview/index.html
import { mkdirSync, writeFileSync } from "node:fs";
import { type APIMessageTopLevelComponent, ButtonStyle, ComponentType } from "discord.js";
import {
  errorCard,
  pollCard,
  profileCard,
  reminderDueCard,
  reminderSetCard,
  type V2Message,
} from "../src/lib/cards.js";
import { createPoll, vote } from "../src/lib/polls.js";

const NOW = Date.UTC(2026, 11, 2, 18, 30); // fixed clock so screenshots are reproducible
const USERS: Record<string, { name: string; color: string }> = {
  "100000000000000001": { name: "Ada", color: "#F47FFF" },
  "100000000000000002": { name: "Sam", color: "#3BA55C" },
};

// ---------- tiny Discord-flavoured markdown ----------
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const dateFmt = (ms: number, style: string) => {
  const d = new Date(ms);
  const opts: Intl.DateTimeFormatOptions = { timeZone: "UTC" };
  if (style === "D")
    return d.toLocaleDateString("en-GB", { ...opts, day: "numeric", month: "long", year: "numeric" });
  if (style === "t") return d.toLocaleTimeString("en-GB", { ...opts, hour: "2-digit", minute: "2-digit" });
  return d.toLocaleString("en-GB", {
    ...opts,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};
const relative = (ms: number) => {
  const diff = ms - NOW;
  const abs = Math.abs(diff);
  const units: [number, string][] = [
    [31_536_000_000, "year"],
    [2_592_000_000, "month"],
    [86_400_000, "day"],
    [3_600_000, "hour"],
    [60_000, "minute"],
  ];
  for (const [size, name] of units) {
    if (abs >= size) {
      const n = Math.round(abs / size);
      const label = `${n} ${name}${n === 1 ? "" : "s"}`;
      return diff > 0 ? `in ${label}` : `${label} ago`;
    }
  }
  return diff > 0 ? "in a few seconds" : "a few seconds ago";
};
function inline(raw: string): string {
  let s = esc(raw);
  s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/~~([^~]+)~~/g, "<s>$1</s>");
  s = s.replace(/&lt;t:(\d+):([RFDdft])&gt;/g, (_m, t: string, style: string) => {
    const ms = Number(t) * 1000;
    return `<span class="ts">${style === "R" ? relative(ms) : dateFmt(ms, style)}</span>`;
  });
  s = s.replace(
    /&lt;@(\d+)&gt;/g,
    (_m, id: string) => `<span class="mention">@${USERS[id]?.name ?? "user"}</span>`,
  );
  return s;
}
function markdown(md: string): string {
  return md
    .split("\n")
    .map((line) => {
      if (line.startsWith("### ")) return `<h3>${inline(line.slice(4))}</h3>`;
      if (line.startsWith("## ")) return `<h2>${inline(line.slice(3))}</h2>`;
      if (line.startsWith("# ")) return `<h1>${inline(line.slice(2))}</h1>`;
      if (line.startsWith("-# ")) return `<div class="sub">${inline(line.slice(3))}</div>`;
      if (line.startsWith("> ")) return `<blockquote>${inline(line.slice(2))}</blockquote>`;
      return `<div>${inline(line) || "&nbsp;"}</div>`;
    })
    .join("");
}

// ---------- component renderer (reads the API JSON, not the builders) ----------
const avatar = (url: string, label: string) => {
  const n = Number(/avatars\/(\d)\.png/.exec(url)?.[1] ?? 0);
  const colours = ["#5865F2", "#757E8A", "#3BA55C", "#FAA61A", "#ED4245", "#EB459E"];
  return `<img class="thumb" alt="${esc(label)}" src="data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'><rect width='80' height='80' rx='12' fill='${colours[n % 6]}'/><text x='40' y='52' font-family='Segoe UI,Arial' font-size='34' font-weight='700' fill='white' text-anchor='middle'>${esc(label.replace("Avatar of ", "").slice(0, 1))}</text></svg>`,
  )}"/>`;
};
const btnClass: Record<number, string> = {
  [ButtonStyle.Primary]: "primary",
  [ButtonStyle.Secondary]: "secondary",
  [ButtonStyle.Success]: "success",
  [ButtonStyle.Danger]: "danger",
  [ButtonStyle.Link]: "secondary",
};
// biome-ignore lint/suspicious/noExplicitAny: walking loosely typed API JSON for a preview
function render(c: any): string {
  switch (c.type) {
    case ComponentType.Container: {
      const accent =
        typeof c.accent_color === "number"
          ? `#${c.accent_color.toString(16).padStart(6, "0")}`
          : "transparent";
      return `<div class="container" style="--accent:${accent}">${c.components.map(render).join("")}</div>`;
    }
    case ComponentType.TextDisplay:
      return `<div class="text">${markdown(c.content)}</div>`;
    case ComponentType.Section:
      return `<div class="section"><div class="section-text">${c.components.map(render).join("")}</div><div class="accessory">${render(c.accessory)}</div></div>`;
    case ComponentType.Thumbnail:
      return avatar(c.media.url, c.description ?? "");
    case ComponentType.Separator:
      return `<div class="sep ${c.divider === false ? "" : "line"} ${c.spacing === 2 ? "large" : ""}"></div>`;
    case ComponentType.ActionRow:
      return `<div class="row">${c.components.map(render).join("")}</div>`;
    case ComponentType.Button:
      return `<button class="btn ${btnClass[c.style] ?? "secondary"}" ${c.disabled ? "disabled" : ""}>${c.emoji?.name ? `${c.emoji.name} ` : ""}${esc(c.label ?? "")}</button>`;
    default:
      return `<div class="unknown">component type ${c.type}</div>`;
  }
}

type Scene = {
  id: string;
  title: string;
  user: string;
  command?: string;
  ephemeral?: boolean;
  msg: V2Message;
};
const json = (m: V2Message) => m.components.map((c) => c.toJSON() as APIMessageTopLevelComponent);

// ---------- scenes built with the bot's own functions ----------
const ada = "100000000000000001";
const open = createPoll(
  "p1",
  ada,
  "Where should the team lunch be on Friday?",
  ["Pizza place", "Sushi bar", "Salad spot"],
  120,
  NOW - 15 * 60_000,
);
[
  ["u1", 0],
  ["u2", 1],
  ["u3", 0],
  ["u4", 0],
  ["u5", 2],
  ["u6", 1],
  ["u7", 0],
].forEach(([u, i]) => {
  vote(open, String(u), Number(i), NOW);
});
const closed = createPoll(
  "p2",
  ada,
  "Ship v1.2 this week?",
  ["Yes, Thursday", "Wait for the fix"],
  30,
  NOW - 40 * 60_000,
);
[
  ["u1", 0],
  ["u2", 0],
  ["u3", 1],
  ["u4", 0],
  ["u5", 0],
].forEach(([u, i]) => {
  vote(closed, String(u), Number(i), NOW - 20 * 60_000);
});
const reminder = {
  id: "a1b2c3d4",
  userId: ada,
  channelId: "c",
  text: "Send the release notes to the beta testers",
  dueAt: NOW + 2 * 3_600_000,
  createdAt: NOW,
};

const scenes: Scene[] = [
  {
    id: "poll",
    title: "/poll — live results (Components V2 container, buttons, separators)",
    user: ada,
    command: "poll",
    msg: pollCard(open, NOW),
  },
  {
    id: "poll-closed",
    title: "/poll — after “End poll”: buttons disabled, winner marked",
    user: ada,
    command: "poll",
    msg: pollCard(closed, NOW),
  },
  {
    id: "remind",
    title: "/remind in:2h — ephemeral confirmation with a Cancel button (section accessory)",
    user: ada,
    command: "remind",
    ephemeral: true,
    msg: reminderSetCard(reminder),
  },
  {
    id: "remind-due",
    title: "Reminder delivered when due (posted by the 30-second loop)",
    user: ada,
    msg: reminderDueCard({ ...reminder, dueAt: NOW, createdAt: NOW - 2 * 3_600_000 }),
  },
  {
    id: "profile",
    title: "/profile — section with avatar thumbnail (alt text), separator, stats",
    user: ada,
    command: "profile",
    ephemeral: true,
    msg: profileCard({
      userId: ada,
      displayName: "Ada",
      username: "ada.dev",
      avatarUrl: "https://cdn.discordapp.com/embed/avatars/5.png",
      createdAt: Date.UTC(2019, 4, 14),
      joinedAt: Date.UTC(2025, 8, 3),
      topRoles: ["Maintainer", "Beta tester"],
      roleCount: 4,
      pollsStarted: 2,
      pendingReminders: 1,
      accentColor: 0xf47fff,
    }),
  },
  {
    id: "error",
    title: "/remind in:tomorow 9 — ephemeral error: what happened + how to fix",
    user: ada,
    command: "remind",
    ephemeral: true,
    msg: errorCard("I couldn't read `tomorow 9`. Try `10m`, `2h30m` or `in 3 days`."),
  },
];

const botAvatar = avatar("https://cdn.discordapp.com/embed/avatars/0.png", "O");
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Orbit Helper — Components V2 preview (mock)</title>
<style>
  :root { --bg:#313338; --text:#DBDEE1; --muted:#949BA4; --head:#F2F3F5; --container:#2B2D31; --line:#3F4147; }
  * { box-sizing:border-box; }
  body { margin:0; background:#1E1F22; font:16px/1.375 "gg sans","Noto Sans","Segoe UI",Helvetica,Arial,sans-serif; color:var(--text); }
  .banner { background:#F0B232; color:#1E1F22; font-weight:700; font-size:13px; padding:8px 16px; text-align:center; letter-spacing:.02em; }
  .scene { width:720px; margin:24px auto; background:var(--bg); border-radius:8px; overflow:hidden; }
  .label { display:flex; gap:8px; align-items:center; padding:8px 16px; background:#2B2D31; border-bottom:1px solid #1E1F22; font-size:12px; color:var(--muted); }
  .label b { color:#F0B232; letter-spacing:.06em; }
  .msg { padding:12px 16px 16px 72px; position:relative; }
  .reply { font-size:13px; color:var(--muted); margin:0 0 4px; display:flex; align-items:center; gap:6px; }
  .reply .mini { width:16px; height:16px; border-radius:50%; background:#EB459E; display:inline-block; }
  .reply .who { color:#F47FFF; font-weight:500; }
  .reply .cmd { color:#00A8FC; }
  .avatar { position:absolute; left:16px; width:40px; height:40px; border-radius:50%; overflow:hidden; }
  .avatar img { width:40px; height:40px; }
  .head { display:flex; align-items:baseline; gap:6px; margin-bottom:4px; }
  .name { color:var(--head); font-weight:600; }
  .app { background:#5865F2; color:#fff; font-size:10px; font-weight:700; padding:1px 5px; border-radius:4px; position:relative; top:-1px; }
  .time { color:var(--muted); font-size:12px; }
  .container { background:var(--container); border:1px solid var(--line); border-left:4px solid var(--accent); border-radius:8px; padding:16px; max-width:520px; display:flex; flex-direction:column; gap:8px; }
  .text h1 { font-size:24px; margin:0 0 4px; color:var(--head); line-height:1.25; }
  .text h2 { font-size:20px; margin:0 0 2px; color:var(--head); line-height:1.25; }
  .text h3 { font-size:16px; margin:0 0 2px; color:var(--head); }
  .text .sub { font-size:13px; color:var(--muted); }
  .text strong { color:var(--head); }
  .text code { font-family:Consolas,"Cascadia Mono",monospace; font-size:85%; background:#1E1F22; padding:1px 4px; border-radius:4px; }
  .text blockquote { margin:2px 0; padding-left:12px; border-left:4px solid #4E5058; }
  .ts { background:rgba(255,255,255,.06); border-radius:3px; padding:0 2px; }
  .mention { background:rgba(88,101,242,.3); color:#C9CDFB; border-radius:3px; padding:0 2px; font-weight:500; }
  .section { display:flex; gap:16px; align-items:flex-start; justify-content:space-between; }
  .section-text { display:flex; flex-direction:column; gap:8px; }
  .thumb { width:80px; height:80px; border-radius:8px; display:block; }
  .sep { height:4px; } .sep.line { height:1px; background:var(--line); margin:4px 0; } .sep.large { margin:12px 0; }
  .row { display:flex; gap:8px; flex-wrap:wrap; }
  .btn { height:32px; padding:0 16px; border:0; border-radius:8px; color:#fff; font:500 14px/1 inherit; font-family:inherit; cursor:pointer; }
  .btn.primary { background:#5865F2; } .btn.secondary { background:#4E5058; } .btn.success { background:#248046; } .btn.danger { background:#DA373C; }
  .btn:disabled { opacity:.5; cursor:not-allowed; }
  .eph { margin-top:6px; font-size:12px; color:var(--muted); display:flex; align-items:center; gap:4px; }
  .eph a { color:#00A8FC; text-decoration:none; }
</style></head><body>
<div class="banner">PREVIEW — mock render of the bot's real Components V2 JSON in a Discord-like dark theme. Not a Discord screenshot.</div>
${scenes
  .map(
    (s) => `<section class="scene" id="${s.id}">
  <div class="label"><b>PREVIEW</b> ${esc(s.title)}</div>
  <div class="msg">
    ${s.command ? `<div class="reply"><span class="mini"></span><span class="who">${USERS[s.user]?.name}</span> used <span class="cmd">/${s.command}</span></div>` : ""}
    <div class="avatar">${botAvatar}</div>
    <div class="head"><span class="name">Orbit Helper</span><span class="app">APP</span><span class="time">Today at 18:30</span></div>
    ${json(s.msg).map(render).join("")}
    ${s.ephemeral ? `<div class="eph">👁 Only you can see this · <a href="#">Dismiss message</a></div>` : ""}
  </div>
</section>`,
  )
  .join("\n")}
</body></html>`;

mkdirSync("preview", { recursive: true });
writeFileSync("preview/index.html", html, "utf-8");
writeFileSync(
  "preview/messages.json",
  JSON.stringify(Object.fromEntries(scenes.map((s) => [s.id, json(s.msg)])), null, 2),
);
console.log(`Wrote preview/index.html with ${scenes.length} scenes`);
