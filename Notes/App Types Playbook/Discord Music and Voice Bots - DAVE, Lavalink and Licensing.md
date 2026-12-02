---
created: 2026-12-01
updated: 2026-12-01
tags: [software, app-types, discord, voice, music, dave, lavalink, licensing, audio]
source: claude-chat
cssclasses: [sec-apptypes]
type: walkthrough
summary: "How to build a Discord voice bot after non-E2EE voice was removed on 2026-03-01: which library versions speak DAVE (@discordjs/voice 0.19 with @snazzah/davey, discord.py 2.7 with davey, Lavalink 4.2 with lavalink-client 2.9.7+), complete code for a queue player in discord.js, the same with Lavalink, and a discord.py cog, reconnect and auto-leave logic, ffmpeg/Opus setup, voice close codes, hosting, and the licensing rules that shut down Rythm and Groovy, with legal audio sources (own files, licensed libraries, radio with permission, TTS)."
use-when: ["building a music, radio, soundboard or text-to-speech bot for Discord voice channels", "a voice bot stopped connecting after Discord required DAVE end-to-end encryption", "choosing between @discordjs/voice, Lavalink and discord.py voice", "checking which audio a Discord bot may legally stream"]
stack: [discordjs, discordjs-voice, lavalink, lavalink-client, discord-py, ffmpeg, opus, typescript, python]
level: advanced
verified: 2026-12-01
---

# Discord Music and Voice Bots - DAVE, Lavalink and Licensing

> [!summary] TL;DR
> - **DAVE is mandatory.** Discord removed non-end-to-end-encrypted voice on **2026-03-01** (announced 2025-09-02). A bot must speak the DAVE protocol (MLS-based E2EE) or it can't join. DAVE-capable versions (checked 2026-12-01): **@discordjs/voice 0.19.x** (depends on `@snazzah/davey`, `daveEncryption` defaults to true, needs Node 22.12+), **discord.py 2.7.0+** with the `voice` extra (pulls `davey`; 2.7.1 warns if it's missing), **Lavalink 4.2.0+** (2026-02-28, first DAVE release; voice state now needs `channelId`) with a DAVE-aware client such as **lavalink-client 2.9.7+**.
> - **The audio source is the legal question, not the code.** Rythm and Groovy shut down in 2021 after YouTube/Google cease-and-desist letters; streaming YouTube, Spotify or other services' content breaks their terms and usually copyright. Build for **audio you have rights to**: your own files, properly licensed libraries (check commercial/redistribution terms), internet radio with the station's permission, or **text-to-speech** with a licence that allows it.
> - **Pick the engine by scale:** `@discordjs/voice` or discord.py voice inside the bot for one process and up to a few hundred concurrent players; **Lavalink** (separate Java server) when you need many concurrent players, filters, or to keep audio CPU off the gateway process.
> - **Robustness rules:** wait for `Ready` with a timeout, handle `Disconnected` by trying to resume for 5 s then destroy, leave when the channel has no humans, one connection per guild per bot user, and never block the event loop with audio work.

## Use this note when
- You're building a radio, soundboard, ambient sound, TTS reader, meditation, language-practice or (licensed) music bot.
- A voice bot that worked in 2025 now fails to connect, times out at `Signalling`/`Connecting`, or closes with a 4xxx code.

Read instead:
- Product view of music bots and the licensing story → [[Discord Bot Teardowns - What the Top Bots Do Right]] (Jockie Music and Rythm) and [[Discord Bot Features That Make a Great Bot]] (Music and media).
- Licences for music and sound effects → [[Sound Effects and Music Sources and Licences]]. TTS voices and their licences → [[Voice-Over and TTS Licensing]] and [[Cloud Speech-to-Text and Text-to-Speech Providers]].
- Watch-together experiences → Activities in [[Discord Activities, User Apps and the Embedded App SDK]].
- Sharding and process layout → [[Discord Bot Architecture and Scaling]].

Part of [[App Types Playbook MOC]].

---

## 1. Licensing first

| Source | Can a public bot stream it? | Notes |
|---|---|---|
| YouTube, YouTube Music | **No** (Terms of Service forbid downloading/streaming outside their players; the 2021 Rythm and Groovy shutdowns followed YouTube/Google letters) | Libraries and plugins that extract YouTube audio exist; using them is the bot owner's legal risk and breaks YouTube's terms. This note doesn't cover them |
| Spotify | **No** (no playback rights through third-party bots; Developer Terms forbid it) | Showing "now playing" metadata via the user's Spotify activity is different from streaming |
| SoundCloud | Only via an approved API use; many tracks' licences don't allow redistribution | **Unverified** current API policy; treat as no unless you have written permission |
| Your own recordings / commissioned music with a written licence covering streaming | Yes | The cleanest source |
| Royalty-free / stock music | Check the licence: many allow use "in your video/game" but not **redistribution as a streaming service** | Read the specific clause for public performance and streaming |
| Creative Commons | CC BY / CC BY-SA: yes with attribution (show it in the now-playing card); **NC** (non-commercial) is a problem if your bot has premium | Public-domain recordings (CC0) are safest |
| Internet radio streams | Only with the station's permission; the station's own licences (PRS/PPL in the UK, ASCAP/BMI/SESAC/SoundExchange in the US, national collecting societies in the EU) usually cover their own stream, not rebroadcast | Get permission in writing; many stations offer "listen in Discord" embeds via their own bots |
| Text-to-speech | Yes, if the TTS provider's terms allow broadcast/redistribution of generated audio | Most cloud TTS terms allow it; check voice-specific restrictions |
| User-uploaded files | Risky: you become a host for whatever users upload | Allow only per-server admin uploads, keep a takedown process, respond to notices (US DMCA, UK/EU notice-and-action under the DSA for hosts) |

Discord doesn't license music to bots. Jockie Music and similar bots that continue to operate carry their own legal risk; the vault's advice remains to treat a general "play any song" bot as a licensing business, not a weekend project.

Products that are legal and wanted:
- **Ambient/focus bot** (rain, lo-fi from a licensed library, study timers).
- **Server radio** for a community that owns its music (game soundtrack servers with the studio's permission, bands, labels).
- **TTS reader** for members who can't speak in voice (accessibility).
- **Soundboard** with server-uploaded clips (Discord's native soundboard reduced demand; a bot can still add scheduling or per-role clips).
- **Language practice, guided meditation, quiz host** voice bots.

---

## 2. How Discord voice works now

1. The bot sends a **Voice State Update** (gateway opcode 4) with `guild_id`, `channel_id`, `self_mute`, `self_deaf`.
2. Discord replies with **VOICE_STATE_UPDATE** (session id) and **VOICE_SERVER_UPDATE** (endpoint, token).
3. The bot opens the **voice WebSocket**, identifies, selects a transport encryption mode (AEAD modes such as `aead_xchacha20_poly1305_rtpsize`; older modes were removed in 2024), and sends/receives Opus audio over **UDP**.
4. **DAVE** adds end-to-end encryption on top: participants run an MLS group; each audio frame is encrypted with keys only call members hold, so Discord's servers can't decrypt it. Members joining/leaving trigger key transitions; libraries handle the opcodes (`prepare_transition`, `prepare_epoch`, key packages).

What this means in practice:
- The **library** must implement DAVE (native code: `@snazzah/davey` / `davey` are Rust bindings).
- **Voice receive** (recording, speech-to-text) must decrypt DAVE frames too; @discordjs/voice exposes `decryptionFailureTolerance` (default 24) to re-initialise after consecutive failures.
- Lavalink handles voice itself; your bot only forwards `VOICE_SERVER_UPDATE` and `VOICE_STATE_UPDATE` (now including `channelId`) to it.

Permissions: **Connect** and **Speak** in the channel; **Priority Speaker** optional. Stage channels: the bot joins suppressed; it needs **Request to Speak** approval or **Mute Members** to unsuppress itself.

---

## 3. Library and version map (checked 2026-12-01)

| Stack | DAVE support | Native pieces | Notes |
|---|---|---|---|
| discord.js 14.28.1 + **@discordjs/voice 0.19.2** | Yes (depends on `@snazzah/davey ^0.1.9`; `daveEncryption` defaults to true) | Opus encoder: `@discordjs/opus` (native, fast) or `opusscript` (pure JS, slower); ffmpeg for non-Opus input | `engines.node >= 22.12.0`. Run `generateDependencyReport()` at start-up |
| discord.py **2.7.1** `[voice]` extra | Yes since 2.7.0 (`davey>=0.1.0`); 2.7.1 raises/warns when `davey` is missing and shows it in `python -m discord --version` | `PyNaCl` (pinned `<1.6,>=1.5.0` by the extra), ffmpeg on PATH | Python 3.13+ also installs `audioop-lts` |
| **Lavalink 4.2.2** (2026-03-06) | Yes from 4.2.0 (via koe 3.0.0-pre and libdave-jvm) | Java 17+ server | Voice state requires the new `channelId` field; update clients |
| **lavalink-client 2.11.2** (npm) | Yes from 2.9.7 ("first major release to support DAVE") | none | Works with discord.js via `sendToShard` + raw event forwarding |
| **wavelink 3.5.2** (PyPI) | Requires discord.py ≥ 2.7.0; DAVE handled by the Lavalink server | none | Whether it sends `channelId` correctly to Lavalink 4.2: **unverified**, test before relying on it |
| JDA / Discord.Net / Serenity (songbird) / NetCord | **Unverified** for this note; check each project's changelog for DAVE before choosing | | |

If a bot "times out connecting" on an old version, upgrade the voice stack first; no code change helps an old library.

---

## 4. Build A: queue player with @discordjs/voice

Plays files and HTTP streams you have rights to (a `tracks/` folder and radio URLs on an allow-list). One player per guild.

Install commands: not run as shown (the same package versions were installed for the 2026-12-01 type-check).
```bash
npm i discord.js@14.28.1 @discordjs/voice@0.19.2 @discordjs/opus prism-media
# ffmpeg must be on PATH (apt install ffmpeg / winget install ffmpeg), or add ffmpeg-static
```

### src/voice/player.ts
Type-checked 2026-12-01 (tsc 7.0.2 strict, discord.js 14.28.1, @discordjs/voice 0.19.2); not run against Discord.
```ts
import {
  AudioPlayerStatus, createAudioPlayer, createAudioResource, demuxProbe, entersState, joinVoiceChannel,
  NoSubscriberBehavior, type AudioPlayer, type AudioResource, type VoiceConnection, VoiceConnectionStatus,
} from "@discordjs/voice";
import type { VoiceBasedChannel } from "discord.js";
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";

export interface Track { title: string; source: { kind: "file"; path: string } | { kind: "url"; url: string }; attribution?: string; requestedBy: string }

/** Probe the stream so Ogg/Opus or WebM/Opus input skips ffmpeg transcoding entirely. */
async function toResource(t: Track): Promise<AudioResource<Track>> {
  let input: Readable;
  if (t.source.kind === "file") {
    input = createReadStream(t.source.path);
  } else {
    const res = await fetch(t.source.url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok || !res.body) throw new Error(`stream ${res.status}`);
    input = Readable.fromWeb(res.body as import("node:stream/web").ReadableStream);
  }
  const { stream, type } = await demuxProbe(input);
  return createAudioResource(stream, { inputType: type, metadata: t, inlineVolume: true });
}

export class GuildPlayer {
  readonly queue: Track[] = [];
  readonly player: AudioPlayer;
  current: Track | null = null;
  private connection: VoiceConnection | null = null;
  private volume = 0.5;
  private aloneTimer: NodeJS.Timeout | null = null;

  constructor(readonly guildId: string, private readonly onChange: (gp: GuildPlayer) => void, private readonly onDestroy: (guildId: string) => void) {
    this.player = createAudioPlayer({ behaviors: { noSubscriber: NoSubscriberBehavior.Pause } });
    this.player.on(AudioPlayerStatus.Idle, () => void this.next());
    this.player.on("error", (err) => {
      console.error(`[voice ${guildId}] player error`, err.message);
      void this.next();
    });
  }

  async join(channel: VoiceBasedChannel): Promise<void> {
    const conn = joinVoiceChannel({
      channelId: channel.id,
      guildId: channel.guild.id,
      adapterCreator: channel.guild.voiceAdapterCreator,
      selfDeaf: true,            // a music bot doesn't need to hear anyone; also saves DAVE decrypt work
      daveEncryption: true,      // the default; shown so nobody turns it off (non-E2EE calls are rejected)
    });
    this.connection = conn;
    conn.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        // Moved channel or brief network drop: Discord usually starts reconnecting on its own.
        await Promise.race([
          entersState(conn, VoiceConnectionStatus.Signalling, 5_000),
          entersState(conn, VoiceConnectionStatus.Connecting, 5_000),
        ]);
      } catch {
        this.destroy(); // kicked or the channel was deleted
      }
    });
    conn.on("error", (err) => console.error(`[voice ${this.guildId}] connection error`, err.message));
    try {
      await entersState(conn, VoiceConnectionStatus.Ready, 20_000);
    } catch (err) {
      this.destroy();
      throw new Error("Couldn't connect to voice in 20 s (permissions, region, or a voice library without DAVE).", { cause: err });
    }
    conn.subscribe(this.player);
  }

  async enqueue(t: Track): Promise<number> {
    this.queue.push(t);
    if (this.player.state.status === AudioPlayerStatus.Idle && !this.current) await this.next();
    return this.queue.length;
  }

  async next(): Promise<void> {
    const t = this.queue.shift() ?? null;
    this.current = t;
    if (!t) {
      this.onChange(this);
      return;
    }
    try {
      const res = await toResource(t);
      res.volume?.setVolume(this.volume);
      this.player.play(res);
    } catch (err) {
      console.error(`[voice ${this.guildId}] could not play ${t.title}`, err);
      await this.next();
      return;
    }
    this.onChange(this);
  }

  skip(): void { this.player.stop(true); } // Idle -> next()
  pause(): boolean { return this.player.pause(); }
  resume(): boolean { return this.player.unpause(); }

  setVolume(v: number): void {
    this.volume = Math.min(1, Math.max(0, v));
    const r = this.player.state.status === AudioPlayerStatus.Playing ? this.player.state.resource : null;
    r?.volume?.setVolume(this.volume);
  }

  /** Call from VoiceStateUpdate: leave 60 s after the last human leaves; cancel if someone returns. */
  humansChanged(humans: number): void {
    if (humans > 0) {
      if (this.aloneTimer) clearTimeout(this.aloneTimer);
      this.aloneTimer = null;
    } else if (!this.aloneTimer) {
      this.aloneTimer = setTimeout(() => this.destroy(), 60_000);
    }
  }

  destroy(): void {
    if (this.aloneTimer) clearTimeout(this.aloneTimer);
    this.queue.length = 0;
    this.current = null;
    this.player.stop(true);
    if (this.connection && this.connection.state.status !== VoiceConnectionStatus.Destroyed) this.connection.destroy();
    this.connection = null;
    this.onDestroy(this.guildId);
  }
}
```

### src/voice/commands.ts
Type-checked 2026-12-01; not run against Discord.
```ts
import { generateDependencyReport } from "@discordjs/voice";
import {
  ActionRowBuilder, ButtonBuilder, type ButtonInteraction, ButtonStyle, type ChatInputCommandInteraction, type Client,
  ContainerBuilder, Events, InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder, TextDisplayBuilder,
} from "discord.js";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { GuildPlayer, type Track } from "./player.js";

const TRACK_DIR = path.resolve("tracks");                         // files you hold the rights to
const RADIO: Record<string, { url: string; attribution: string }> = {
  // Add only stations that gave you permission, e.g.:
  // "community": { url: "https://radio.example.org/stream.ogg", attribution: "Community Radio (with permission)" },
};

const players = new Map<string, GuildPlayer>();

export const data = new SlashCommandBuilder()
  .setName("music").setDescription("Play licensed audio in voice").setContexts(InteractionContextType.Guild)
  .addSubcommand((s) => s.setName("play").setDescription("Queue a track from the library")
    .addStringOption((o) => o.setName("track").setDescription("Track").setRequired(true).setAutocomplete(true)))
  .addSubcommand((s) => s.setName("radio").setDescription("Play a radio station")
    .addStringOption((o) => o.setName("station").setDescription("Station").setRequired(true).setAutocomplete(true)))
  .addSubcommand((s) => s.setName("queue").setDescription("Show the queue"))
  .addSubcommand((s) => s.setName("stop").setDescription("Stop and leave"));

export function logVoiceDependencies(): void {
  console.log(generateDependencyReport()); // shows opus, encryption and DAVE packages found
}
// On 2026-12-01 a clean install of @discordjs/voice 0.19.2 reported: "native crypto support for aes-256-gcm: yes",
// "DAVE Libraries - @snazzah/davey: 0.1.12", and FFmpeg "not found" until ffmpeg is installed.

function nowPlaying(gp: GuildPlayer): ContainerBuilder {
  const t = gp.current;
  const text = t
    ? `### ▶ ${t.title}\nRequested by <@${t.requestedBy}>${t.attribution ? `\n-# ${t.attribution}` : ""}\n-# ${gp.queue.length} in queue`
    : "### Queue finished";
  const box = new ContainerBuilder().setAccentColor(0x1db954).addTextDisplayComponents(new TextDisplayBuilder().setContent(text));
  if (t) {
    box.addActionRowComponents(new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId("mu:pause").setLabel("Pause/Resume").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("mu:skip").setLabel("Skip").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("mu:stop").setLabel("Stop").setStyle(ButtonStyle.Danger),
    ));
  }
  return box;
}

async function playerFor(i: ChatInputCommandInteraction<"cached">): Promise<GuildPlayer | string> {
  const channel = i.member.voice.channel;
  if (!channel) return "Join a voice channel first.";
  const me = i.guild.members.me!;
  const perms = channel.permissionsFor(me);
  if (!perms.has([PermissionFlagsBits.Connect, PermissionFlagsBits.Speak])) return "I need Connect and Speak in that channel.";
  const existing = players.get(i.guildId);
  if (existing) {
    if (me.voice.channelId && me.voice.channelId !== channel.id) return `I'm already playing in <#${me.voice.channelId}>.`;
    return existing;
  }
  const textChannel = i.channel;
  const gp = new GuildPlayer(
    i.guildId,
    (p) => void textChannel?.send({ components: [nowPlaying(p)], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } }).catch(() => undefined),
    (gid) => players.delete(gid),
  );
  players.set(i.guildId, gp);
  await gp.join(channel);
  return gp;
}

export async function execute(i: ChatInputCommandInteraction<"cached">): Promise<void> {
  const sub = i.options.getSubcommand();
  if (sub === "stop") {
    players.get(i.guildId)?.destroy();
    await i.reply({ content: "Stopped.", flags: MessageFlags.Ephemeral });
    return;
  }
  if (sub === "queue") {
    const gp = players.get(i.guildId);
    const lines = gp?.queue.slice(0, 15).map((t, n) => `${n + 1}. ${t.title}`) ?? [];
    await i.reply({ content: gp?.current ? `Now: **${gp.current.title}**\n${lines.join("\n")}` : "Nothing playing.", flags: MessageFlags.Ephemeral });
    return;
  }
  await i.deferReply({ flags: MessageFlags.Ephemeral }); // joining voice can take a few seconds
  let track: Track;
  if (sub === "play") {
    const file = path.basename(i.options.getString("track", true)); // basename blocks ../ path tricks
    track = { title: file.replace(/\.[^.]+$/, ""), source: { kind: "file", path: path.join(TRACK_DIR, file) }, requestedBy: i.user.id };
  } else {
    const st = RADIO[i.options.getString("station", true)];
    if (!st) { await i.editReply("Unknown station."); return; }
    track = { title: "Radio", source: { kind: "url", url: st.url }, attribution: st.attribution, requestedBy: i.user.id };
  }
  const gp = await playerFor(i).catch((err: Error) => err.message);
  if (typeof gp === "string") { await i.editReply(gp); return; }
  const pos = await gp.enqueue(track);
  await i.editReply(pos > 0 && gp.current !== track ? `Queued at #${pos}.` : "Playing.");
}

export async function autocomplete(i: import("discord.js").AutocompleteInteraction<"cached">): Promise<void> {
  const q = i.options.getFocused().toLowerCase();
  const choices = i.options.getSubcommand() === "radio"
    ? Object.keys(RADIO)
    : (await readdir(TRACK_DIR).catch(() => [] as string[])).filter((f) => /\.(ogg|opus|webm|mp3|flac|wav)$/i.test(f));
  await i.respond(choices.filter((c) => c.toLowerCase().includes(q)).slice(0, 25).map((c) => ({ name: c.slice(0, 100), value: c })));
}

export async function onButton(i: ButtonInteraction<"cached">): Promise<void> {
  const gp = players.get(i.guildId);
  if (!gp) { await i.reply({ content: "Nothing is playing.", flags: MessageFlags.Ephemeral }); return; }
  if (i.member.voice.channelId !== i.guild.members.me?.voice.channelId) {
    await i.reply({ content: "Join my voice channel to control playback.", flags: MessageFlags.Ephemeral });
    return;
  }
  if (i.customId === "mu:skip") gp.skip();
  else if (i.customId === "mu:stop") gp.destroy();
  else if (!gp.pause()) gp.resume();
  await i.deferUpdate();
}

/** Auto-leave when the bot's channel has no humans. Needs the GuildVoiceStates intent. */
export function watchVoice(client: Client): void {
  client.on(Events.VoiceStateUpdate, (oldS, newS) => {
    const gp = players.get(newS.guild.id);
    const botChannel = newS.guild.members.me?.voice.channel;
    if (!gp || !botChannel) return;
    if (oldS.channelId !== botChannel.id && newS.channelId !== botChannel.id) return;
    gp.humansChanged(botChannel.members.filter((m) => !m.user.bot).size);
  });
}
```

Client set-up: `intents: [Guilds, GuildVoiceStates]`. No message intents are needed for a slash-command voice bot.

Audio format tip: store library tracks as **Ogg/Opus at 48 kHz** (`ffmpeg -i in.flac -c:a libopus -b:a 128k -ar 48000 out.opus`). `demuxProbe` detects Ogg/Opus and the player sends frames without transcoding, which cuts CPU per stream dramatically compared to MP3 → PCM → Opus.

---

## 5. Build B: the same with Lavalink (many players, filters)

Lavalink is a standalone Java audio server. Your bot forwards voice events to it; Lavalink connects to Discord voice, decodes, encodes and sends audio. Use it when you run hundreds of concurrent players or want filters (equaliser, timescale) without burning the bot's CPU.

`application.yml` for Lavalink 4.2.x (minimal, local files and HTTP only):

Not run — check before use (keys from the Lavalink 4 sample config; confirm against the release you deploy).
```yaml
server:
  port: 2333
  address: 0.0.0.0
lavalink:
  server:
    password: "CHANGE_ME_LONG_RANDOM"
    sources:
      youtube: false      # deliberately off: see the licensing section
      bandcamp: false
      soundcloud: false
      twitch: false
      vimeo: false
      http: true          # allow-listed radio/library URLs
      local: true         # files mounted into the container
    bufferDurationMs: 400
    frameBufferDurationMs: 5000
    playerUpdateInterval: 5
logging:
  level:
    root: INFO
```

Docker: run the official image with Java 17 (the 4.1.2 release moved images back to Java 17), mount `application.yml` and your `tracks/` folder, and keep port 2333 on a private network with the bot.

### src/voice/lavalink.ts
Type-checked 2026-12-01 against lavalink-client 2.11.2 and discord.js 14.28.1; not run against a Lavalink server.
```ts
import { type Client, Events, GatewayDispatchEvents } from "discord.js";
import { LavalinkManager, type Player } from "lavalink-client";

export function createLavalink(client: Client): LavalinkManager {
  const manager = new LavalinkManager({
    nodes: [{
      id: "main",
      host: process.env.LAVALINK_HOST ?? "lavalink",
      port: Number(process.env.LAVALINK_PORT ?? 2333),
      authorization: process.env.LAVALINK_PASSWORD ?? "",
      secure: false,
      retryAmount: 10,
      retryDelay: 5_000,
    }],
    // Lavalink asks us to send voice state updates (op 4) on the right shard.
    sendToShard: (guildId, payload) => client.guilds.cache.get(guildId)?.shard?.send(payload),
    autoSkip: true,
    linksAllowed: true,
    linksWhitelist: [/^https:\/\/radio\.example\.org\//], // only stations you have permission for
    playerOptions: {
      defaultSearchPlatform: "local",
      onDisconnect: { autoReconnect: true, destroyPlayer: false },
      onEmptyQueue: { destroyAfterMs: 60_000 },
    },
  });

  // Forward raw VOICE_STATE_UPDATE / VOICE_SERVER_UPDATE packets to Lavalink.
  client.on(Events.Raw, (d: { t?: string }) => {
    if (d.t === GatewayDispatchEvents.VoiceStateUpdate || d.t === GatewayDispatchEvents.VoiceServerUpdate) {
      void manager.sendRawData(d as Parameters<LavalinkManager["sendRawData"]>[0]);
    }
  });
  client.once(Events.ClientReady, (c) => void manager.init({ id: c.user.id, username: c.user.username }));

  manager.on("trackStart", (player: Player, track) => {
    const ch = player.textChannelId ? client.channels.cache.get(player.textChannelId) : undefined;
    if (ch?.isSendable()) void ch.send({ content: `▶ **${track?.info.title ?? "Unknown"}**`, allowedMentions: { parse: [] } }).catch(() => undefined);
  });
  manager.nodeManager.on("error", (node, err) => console.error(`[lavalink ${node.id}]`, err));
  return manager;
}

/** Join (or reuse) the guild's player and queue a URL or local path Lavalink can load. */
export async function playOn(
  manager: LavalinkManager, guildId: string, voiceChannelId: string, textChannelId: string, query: string, requester: string,
): Promise<string> {
  const player = manager.getPlayer(guildId) ?? manager.createPlayer({
    guildId, voiceChannelId, textChannelId, selfDeaf: true, volume: 60,
  });
  if (!player.connected) await player.connect();
  const res = await player.search({ query }, requester);
  const track = res.tracks[0];
  if (!track) return "Nothing found (is the source enabled and allowed?).";
  await player.queue.add(track);
  if (!player.playing) await player.play();
  return `Queued **${track.info.title}**.`;
}
```

Lavalink operations:

| Concern | Practice |
|---|---|
| DAVE | Lavalink **4.2.0+** server and a client that sends the voice state's `channelId` (lavalink-client 2.9.7+). An older client against 4.2 fails to connect |
| Plugins | Every plugin runs in the audio server with full network access; only install plugins you've reviewed and whose sources you're licensed to use |
| Capacity | Roughly hundreds of players per node depending on CPU and whether audio needs transcoding (**estimate, unverified**); watch the node's `stats` (CPU, frame deficit) |
| Placement | Same region/data centre as the bot; voice UDP latency matters more than the REST link |
| Security | Strong password, private network, never expose 2333 to the internet |
| Failover | Several nodes; lavalink-client can move players (`autoMove`) when a node dies |

---

## 6. Build C: discord.py 2.7 cog

Install commands: `pip install "discord.py[voice]==2.7.1"` was run in a venv on 2026-12-01 and pulled davey 0.2.0.
```bash
pip install "discord.py[voice]==2.7.1"   # pulls PyNaCl and davey (DAVE)
python -m discord --version              # 2.7.1 shows the davey version; fix it if missing
# ffmpeg must be on PATH
```

### bot/cogs/radio.py
Checked 2026-12-01 with mypy 2.4.1 `--strict` against discord.py 2.7.1 with davey 0.2.0 installed (`python -m discord --version` listed `davey v0.2.0`); not run against Discord.
```python
from __future__ import annotations

import asyncio
from dataclasses import dataclass, field
from pathlib import Path

import discord
from discord import app_commands
from discord.ext import commands

TRACK_DIR = Path("tracks")  # audio you have the rights to


@dataclass
class GuildQueue:
    tracks: list[Path] = field(default_factory=list)
    current: Path | None = None
    text_channel_id: int | None = None


class Radio(commands.Cog):
    music = app_commands.Group(name="radio", description="Play licensed audio", guild_only=True)

    def __init__(self, bot: commands.Bot) -> None:
        self.bot = bot
        self.queues: dict[int, GuildQueue] = {}

    def _queue(self, guild_id: int) -> GuildQueue:
        return self.queues.setdefault(guild_id, GuildQueue())

    async def _ensure_voice(self, interaction: discord.Interaction) -> discord.VoiceClient | str:
        assert interaction.guild is not None
        member = interaction.guild.get_member(interaction.user.id)
        if member is None or member.voice is None or member.voice.channel is None:
            return "Join a voice channel first."
        channel = member.voice.channel
        vc = interaction.guild.voice_client
        if isinstance(vc, discord.VoiceClient):
            if vc.channel.id != channel.id:
                return f"I'm already playing in {vc.channel.mention}."
            return vc
        try:
            # self_deaf: the bot doesn't need to hear anyone. DAVE is negotiated automatically when davey is installed.
            return await channel.connect(timeout=20.0, reconnect=True, self_deaf=True)
        except (asyncio.TimeoutError, discord.ClientException) as exc:
            return f"Couldn't connect to voice: {exc}"

    def _play_next(self, guild: discord.Guild) -> None:
        q = self._queue(guild.id)
        vc = guild.voice_client
        if not isinstance(vc, discord.VoiceClient) or not vc.is_connected():
            return
        if not q.tracks:
            q.current = None
            return
        q.current = q.tracks.pop(0)
        # Ogg/Opus files are passed through without re-encoding; other formats are transcoded by ffmpeg.
        source = discord.FFmpegOpusAudio(str(q.current), codec="copy" if q.current.suffix in {".opus", ".ogg"} else None)

        def after(err: Exception | None) -> None:
            # Runs in the audio thread: hop back onto the event loop.
            if err:
                print(f"[radio {guild.id}] playback error: {err}")
            self.bot.loop.call_soon_threadsafe(self._play_next, guild)

        vc.play(source, after=after)

    @music.command(name="play", description="Queue a track from the library")
    @app_commands.describe(track="File name in the library")
    async def play(self, interaction: discord.Interaction, track: str) -> None:
        assert interaction.guild is not None
        path = TRACK_DIR / Path(track).name  # .name blocks ../ path tricks
        if not path.is_file():
            await interaction.response.send_message("No such track.", ephemeral=True)
            return
        await interaction.response.defer(ephemeral=True, thinking=True)
        vc = await self._ensure_voice(interaction)
        if isinstance(vc, str):
            await interaction.followup.send(vc, ephemeral=True)
            return
        q = self._queue(interaction.guild.id)
        q.text_channel_id = interaction.channel_id
        q.tracks.append(path)
        if not vc.is_playing() and not vc.is_paused():
            self._play_next(interaction.guild)
            await interaction.followup.send(f"Playing **{path.stem}**.", ephemeral=True)
        else:
            await interaction.followup.send(f"Queued at #{len(q.tracks)}.", ephemeral=True)

    @play.autocomplete("track")
    async def track_autocomplete(self, interaction: discord.Interaction, current: str) -> list[app_commands.Choice[str]]:
        files = sorted(p.name for p in TRACK_DIR.glob("*") if p.suffix.lower() in {".opus", ".ogg", ".mp3", ".flac", ".wav"})
        return [app_commands.Choice(name=f[:100], value=f) for f in files if current.lower() in f.lower()][:25]

    @music.command(name="skip", description="Skip the current track")
    async def skip(self, interaction: discord.Interaction) -> None:
        assert interaction.guild is not None
        vc = interaction.guild.voice_client
        if isinstance(vc, discord.VoiceClient) and vc.is_playing():
            vc.stop()  # triggers after() -> next track
        await interaction.response.send_message("Skipped.", ephemeral=True)

    @music.command(name="stop", description="Stop and leave")
    async def stop(self, interaction: discord.Interaction) -> None:
        assert interaction.guild is not None
        self.queues.pop(interaction.guild.id, None)
        vc = interaction.guild.voice_client
        if vc is not None:
            await vc.disconnect(force=False)
        await interaction.response.send_message("Stopped.", ephemeral=True)

    @commands.Cog.listener()
    async def on_voice_state_update(self, member: discord.Member, before: discord.VoiceState, after: discord.VoiceState) -> None:
        vc = member.guild.voice_client
        if not isinstance(vc, discord.VoiceClient):
            return
        if before.channel is None or before.channel.id != vc.channel.id:
            return
        humans = [m for m in vc.channel.members if not m.bot]
        if not humans:
            await asyncio.sleep(60)
            if not [m for m in vc.channel.members if not m.bot]:
                self.queues.pop(member.guild.id, None)
                await vc.disconnect(force=False)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(Radio(bot))
```

Intents: `discord.Intents.default()` already includes `guilds` and `voice_states`. Project layout, extension loading and command sync: [[Template - discord.py Bot]].

---

## 7. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Stuck at `Signalling` or `Connecting`, then timeout | Missing Connect/Speak, Stage suppression, or a voice library without DAVE | Check permissions; upgrade to @discordjs/voice 0.19.x / discord.py 2.7.x / Lavalink 4.2.x |
| Voice WebSocket closes with **4017** | Discord rejected a non-E2EE (non-DAVE) session (code meaning **unverified**, reported for DAVE enforcement) | Upgrade the voice stack |
| Close **4014** | Bot was disconnected (kicked, moved, channel deleted) | Treat as final unless you get a new state within 5 s (the Disconnected handler) |
| Close **4006** | Session no longer valid | Rejoin |
| Close **4016** | Unknown encryption mode | Upgrade (old xsalsa20 modes were removed in 2024) |
| `Error: Cannot play audio as no valid encryption package is installed` | Older @discordjs/voice without sodium/AEAD support | 0.19.x uses Node's crypto for AEAD; upgrade |
| discord.py: `RuntimeError` about `davey` / DAVE | `pip install discord.py` without `[voice]` | `pip install "discord.py[voice]"` |
| Robotic or stuttering audio | CPU starved: transcoding many streams in the gateway process, or a blocked event loop | Pre-encode to Opus; move audio to Lavalink or worker processes; avoid sync work in handlers |
| Plays silence | Wrong input type to `createAudioResource`, or ffmpeg missing | Use `demuxProbe`; run `generateDependencyReport()` |
| Bot stays in empty channels for days | No auto-leave | `humansChanged` timer / `on_voice_state_update` |
| Two commands race and the bot joins twice | No per-guild map or lock | One player per guild; reuse it |
| Lavalink 4.2 connect fails with an older client | Missing voice-state `channelId` | lavalink-client 2.9.7+ or another updated client |
| Voice receive decrypt errors in big calls | DAVE key transitions | Raise `decryptionFailureTolerance`; drop frames gracefully |

---

## 8. Hosting

| Item | Note |
|---|---|
| Network | Voice uses **UDP** to Discord voice servers; some PaaS hosts block or throttle outbound UDP. A VPS is the safe default |
| CPU | Transcoding is the cost. Pass-through Opus is cheap; MP3 → Opus per stream is not |
| Memory | Lavalink: plan ~512 MB–1 GB heap for small fleets (**estimate**) |
| Region | Host near your users' voice regions (Discord picks the voice server per channel/region) |
| Multiple channels per server | One bot user = one voice connection per guild. To play in several channels at once you need several bot applications (Jockie Music's "Jockie Music 1–3" pattern); each needs its own token and verification |
| Process layout | Gateway process forwards to Lavalink; or with @discordjs/voice, cluster by guild so audio work is spread out ([[Discord Bot Architecture and Scaling]]) |

---

## What great looks like
- [ ] Voice stack versions that support DAVE are pinned, and start-up logs the dependency report (`generateDependencyReport()` / `python -m discord --version`).
- [ ] Every audio source has a documented licence or permission; attribution shows in the now-playing card where required.
- [ ] `deferReply` before joining; join waits for `Ready` with a timeout and gives a clear error.
- [ ] Disconnect handling: 5 s resume window, then clean destroy; auto-leave after 60 s alone.
- [ ] Only members in the bot's channel can control playback.
- [ ] Library audio is stored as Ogg/Opus 48 kHz so playback is pass-through.
- [ ] No arbitrary URLs: radio/library URLs are allow-listed; file names are reduced to a basename.
- [ ] Lavalink (if used) runs on a private network with a strong password and no unreviewed plugins.
- [ ] Graceful shutdown destroys all voice connections before exit.

---

## Worked example: a focus-music bot for study servers

- **Content:** 120 tracks commissioned from two composers under a written licence that covers streaming in Discord and premium use; stored as Opus; credits in the now-playing card.
- **Features:** `/focus start minutes:50` joins voice, plays a shuffled playlist, posts a Pomodoro timer card that edits every minute (throttled), plays a chime at the break, auto-leaves when the room empties.
- **Engine:** @discordjs/voice in-process (each stream is pass-through Opus, so CPU stays low into the hundreds of concurrent rooms).
- **Premium:** extra playlists and custom timers per server via a guild subscription ([[Discord Bot Monetisation and Growth]]). Because the music is licensed, premium doesn't add legal risk.
- **Metrics:** concurrent rooms, average session length, sessions per server per week.

## Second worked example: a TTS reader for a community with members who can't use a mic

- `/tts join` joins the member's voice channel; messages typed in a configured text channel by members in that voice channel are read aloud with a cloud TTS voice whose terms allow broadcasting ([[Cloud Speech-to-Text and Text-to-Speech Providers]], [[Voice-Over and TTS Licensing]]).
- Reading messages requires the **Message Content** intent (privileged) for that one channel's messages; an intent-free alternative is a `/say text:` command.
- TTS output is requested as Ogg/Opus so it plays without transcoding; a per-user rate limit and a 300-character cap stop spam; mentions and links are spoken as "a link" / the user's display name.
- Discord's DAVE encryption means only call members hear the audio, which is what users expect; the bot is a call member, so treat its access with care in the privacy policy.

---

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Copying a 2023 `ytdl-core` music bot tutorial | Breaks YouTube's terms, copyright risk, and the old voice stack can't do DAVE | Licensed sources; @discordjs/voice 0.19+ |
| `@discordjs/voice` 0.16–0.18 or discord.py 2.4–2.6 | No DAVE: can't connect since 2026-03-01 | Upgrade |
| Turning `daveEncryption` off "to fix connection issues" | Non-E2EE sessions are rejected | Keep it on; fix versions |
| Lavalink 3.x or a client without `channelId` | Can't connect | Lavalink 4.2+ and an updated client |
| Joining voice before deferring | Interaction expires during the voice handshake | Defer first |
| One global audio player for all guilds | Audio plays in the wrong servers | Map of players by guild id |
| Letting users pass any URL | SSRF to internal services, unlicensed streams | Allow-list |
| Transcoding everything with ffmpeg | CPU melts at scale | Pre-encode to Opus |
| Storing the queue only in memory with no restart plan | Queues vanish on deploy | Acceptable for radio; for long playlists persist queue state |
| Recording voice "for moderation" without consent | Privacy and wiretap-law exposure in many places | Don't; if needed, explicit consent from everyone and visible indicators |

---

## FAQ

**Can I still make a "play any song" bot?** Technically yes; legally it's the reason Rythm and Groovy closed. Without licences, expect takedowns and possibly Discord action. This vault doesn't document YouTube extraction.

**Does DAVE stop my bot from hearing audio?** No. The bot is a call participant with keys; libraries decrypt received audio (receive support depends on the library). Recording others still needs consent.

**Are Stage channels encrypted with DAVE too?** The 2026-03-01 requirement covers voice calls; how Stage channels are handled is **unverified** here. Test your library in a Stage channel before relying on it.

**Lavalink or @discordjs/voice?** Start in-process. Move to Lavalink when audio CPU starts affecting command latency, or you need filters/many nodes.

**Python with Lavalink?** wavelink 3.5.2 targets discord.py ≥ 2.7; confirm it works with a Lavalink 4.2 node in a test server before production.

**Do I need the Opus native module?** `@discordjs/opus` is fastest; `opusscript` works without build tools but uses more CPU. For pass-through Opus files, the encoder is barely used.

---

## Pitfalls

| Pitfall | Fix |
|---|---|
| `selfDeaf: false` on a music bot | Wastes DAVE decryption work and bandwidth; deafen |
| Forgetting `GuildVoiceStates` intent | `member.voice.channel` is always null; enable the intent |
| ffmpeg missing in the Docker image | Install it in the image; log `generateDependencyReport()` |
| Now-playing message edited every second | Rate limits; post on track change only |
| Volume via ffmpeg filters per stream | Use `inlineVolume` sparingly (it forces decoding); prefer normalising files ahead of time |
| Bot can't speak in Stage | Needs to be invited to speak or have Mute Members to unsuppress |

## Unverified / changes fast
- Voice close code 4017 meaning, Stage-channel DAVE behaviour, and DAVE support in JDA, Discord.Net, Serenity/songbird and NetCord: **unverified**.
- wavelink + Lavalink 4.2 `channelId` compatibility: **unverified**.
- Lavalink capacity and memory numbers are estimates.
- Licensing positions of SoundCloud's API and collecting societies change; check current terms.
- Library versions: @discordjs/voice 0.19.2, @snazzah/davey 0.2.0 (voice depends on ^0.1.9), lavalink-client 2.11.2, Lavalink 4.2.2, discord.py 2.7.1, davey 0.2.0, wavelink 3.5.2 (registries checked 2026-12-01).

## Real-world references
- **Jockie Music:** multiple bot instances for several channels, premium for extra instances; operates under ongoing licensing risk.
- **Rythm and Groovy:** shut down in 2021 after YouTube/Google cease-and-desist letters; Rythm later relaunched as a licensed listening product.
- **Lavalink** (lavalink-devs): the standard audio node for large bots; DAVE added in 4.2.0.
- **Discord's native Soundboard and Activities** reduced demand for clip and watch-together bots.

## Sources
- Discord developer changelog: non-E2EE voice removed 2026-03-01 (announced 2025-09-02), as recorded in [[Discord Bot Architecture and Scaling]]; DAVE protocol site daveprotocol.com (linked from the Lavalink release notes).
- npm registry (2026-12-01): `@discordjs/voice` 0.19.2 depends on `@snazzah/davey ^0.1.9`, `engines.node >=22.12.0`; typings show `daveEncryption` (default true) and `decryptionFailureTolerance` (default 24).
- PyPI (2026-12-01): discord.py 2.7.1 `voice` extra requires `PyNaCl<1.6,>=1.5.0` and `davey>=0.1.0`; discord.py "What's New": v2.7.0 "Add DAVE protocol support for voice connections", v2.7.1 davey diagnostics.
- GitHub releases, lavalink-devs/Lavalink: 4.2.0 (2026-02-28) first DAVE release, voice state `channelId` required; 4.2.2 (2026-03-06); 4.1.2 Docker images on Java 17.
- GitHub releases, Tomato6966/lavalink-client: 2.9.7 (2026-03-05) "first major release to support DAVE".
- Rythm/Groovy shutdowns (2021) — widely reported (The Verge, 2021), from memory.

## Related
- [[Discord Bot Features That Make a Great Bot]] · [[Discord Bot Teardowns - What the Top Bots Do Right]] · [[Discord Bot Architecture and Scaling]]
- [[Sound Effects and Music Sources and Licences]] · [[Voice-Over and TTS Licensing]] · [[Cloud Speech-to-Text and Text-to-Speech Providers]]
- [[Template - Discord Bot]] · [[Template - discord.py Bot]] · [[Audio in Games]]
- [[App Types Playbook MOC]]
