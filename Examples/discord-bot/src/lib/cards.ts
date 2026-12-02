// Components V2 message builders. Pure: no client, no env. The same functions feed the bot
// and scripts/build-preview.ts, so the preview renders the exact JSON the bot would send.
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from "discord.js";
import { BRAND, MUTED } from "./brand.js";
import { bar, isOpen, type Poll, tally } from "./polls.js";
import type { Reminder } from "./reminders.js";

const unix = (ms: number) => Math.floor(ms / 1000);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export type V2Message = { components: ContainerBuilder[]; flags: MessageFlags.IsComponentsV2 };

/** Poll card: question, live bars, one labelled button per option, and a close button. */
export function pollCard(poll: Poll, now = Date.now()): V2Message {
  const open = isOpen(poll, now);
  const counts = tally(poll);
  const total = counts.reduce((a, b) => a + b, 0);
  const leader = Math.max(...counts);

  const card = new ContainerBuilder()
    .setAccentColor(open ? BRAND : MUTED)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `-# ${open ? "📊 Poll" : "🔒 Poll closed"} · started by <@${poll.ownerId}>`,
      ),
      new TextDisplayBuilder().setContent(`## ${poll.question}`),
    )
    .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));

  // One Text Display per option: the container's 8 px gap separates them cleanly.
  card.addTextDisplayComponents(
    poll.options.map((opt, i) => {
      const n = counts[i] ?? 0;
      const pct = total ? Math.round((n / total) * 100) : 0;
      const win = !open && total > 0 && n === leader ? " 🏆" : "";
      return new TextDisplayBuilder().setContent(`**${opt}**${win}
${bar(pct)}  ${pct}% · ${plural(n, "vote")}`);
    }),
  );

  card.addSeparatorComponents(
    new SeparatorBuilder().setDivider(false).setSpacing(SeparatorSpacingSize.Small),
  );
  card.addActionRowComponents(
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      poll.options.map((label, i) =>
        new ButtonBuilder()
          .setCustomId(`poll:${poll.id}:${i}`)
          .setLabel(label.slice(0, 80))
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(!open),
      ),
    ),
  );
  card.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      open
        ? `-# ${plural(total, "vote")} · closes <t:${unix(poll.endsAt)}:R> · click again to change your vote`
        : `-# ${plural(total, "vote")} · closed <t:${unix(Math.min(now, poll.endsAt))}:R>`,
    ),
  );
  if (open) {
    card.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`pollclose:${poll.id}`)
          .setLabel("End poll")
          .setStyle(ButtonStyle.Danger),
      ),
    );
  }
  return { components: [card], flags: MessageFlags.IsComponentsV2 };
}

/** Ephemeral confirmation after /remind, with a cancel button. */
export function reminderSetCard(r: Reminder): V2Message {
  const card = new ContainerBuilder()
    .setAccentColor(BRAND)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent("### ⏰ Reminder set"),
          new TextDisplayBuilder().setContent(`> ${r.text}`),
          new TextDisplayBuilder().setContent(`<t:${unix(r.dueAt)}:F> · <t:${unix(r.dueAt)}:R>`),
        )
        .setButtonAccessory((b) =>
          b.setCustomId(`remind:cancel:${r.id}`).setLabel("Cancel").setStyle(ButtonStyle.Secondary),
        ),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        "-# I'll post it in this channel and mention you. Survives bot restarts.",
      ),
    );
  return { components: [card], flags: MessageFlags.IsComponentsV2 };
}

export function reminderCancelledCard(r: Reminder): V2Message {
  const card = new ContainerBuilder()
    .setAccentColor(MUTED)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`### Reminder cancelled\n~~${r.text}~~\n-# Nothing will be sent.`),
    );
  return { components: [card], flags: MessageFlags.IsComponentsV2 };
}

/** The public message posted when a reminder is due. */
export function reminderDueCard(r: Reminder): V2Message {
  const card = new ContainerBuilder()
    .setAccentColor(BRAND)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`<@${r.userId}> ⏰ **Reminder**`),
      new TextDisplayBuilder().setContent(`> ${r.text}`),
      new TextDisplayBuilder().setContent(`-# You asked for this <t:${unix(r.createdAt)}:R>.`),
    );
  return { components: [card], flags: MessageFlags.IsComponentsV2 };
}

export type ProfileInput = {
  userId: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  createdAt: number;
  joinedAt?: number | undefined;
  topRoles: string[];
  roleCount: number;
  pollsStarted: number;
  pendingReminders: number;
  accentColor?: number | undefined;
};

/** Profile card: Section with avatar thumbnail (alt text set), separator, stats line. */
export function profileCard(p: ProfileInput): V2Message {
  const facts = [
    `-# @${p.username}`,
    `**Account created** <t:${unix(p.createdAt)}:D> (<t:${unix(p.createdAt)}:R>)`,
    p.joinedAt
      ? `**Joined server** <t:${unix(p.joinedAt)}:D> (<t:${unix(p.joinedAt)}:R>)`
      : "**Joined server** not in this server",
  ];
  const card = new ContainerBuilder()
    .setAccentColor(p.accentColor || BRAND)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`## ${p.displayName}`),
          new TextDisplayBuilder().setContent(facts.join("\n")),
        )
        .setThumbnailAccessory((t) => t.setURL(p.avatarUrl).setDescription(`Avatar of ${p.displayName}`)),
    )
    .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**Roles** ${p.roleCount}${p.topRoles.length ? ` · ${p.topRoles.join(", ")}` : ""}`,
          `**Polls started** ${p.pollsStarted} · **Reminders pending** ${p.pendingReminders}`,
        ].join("\n"),
      ),
    );
  return { components: [card], flags: MessageFlags.IsComponentsV2 };
}

/** One-line ephemeral error in a muted container: what happened + what to do. */
export function errorCard(text: string): V2Message {
  const card = new ContainerBuilder()
    .setAccentColor(0xda373c)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`⚠️ ${text}`));
  return { components: [card], flags: MessageFlags.IsComponentsV2 };
}
