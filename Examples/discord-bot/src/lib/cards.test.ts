import { ComponentType, MessageFlags } from "discord.js";
import { describe, expect, it } from "vitest";
import { pollCard, profileCard, reminderSetCard } from "./cards.js";
import { createPoll, vote } from "./polls.js";

const NOW = 1_764_700_000_000;
const first = <T>(items: T[]): T => {
  const v = items[0];
  if (v === undefined) throw new Error("expected at least one item");
  return v;
};

describe("Components V2 cards", () => {
  it("poll card has the V2 flag, one button per option and stays under limits", () => {
    const p = createPoll("abc", "42", "Lunch?", ["Pizza", "Sushi", "Salad"], 60, NOW);
    vote(p, "u1", 0, NOW);
    const msg = pollCard(p, NOW);
    expect(msg.flags).toBe(MessageFlags.IsComponentsV2);
    const json = first(msg.components).toJSON();
    expect(json.type).toBe(ComponentType.Container);
    const rows = json.components.filter((c) => c.type === ComponentType.ActionRow);
    expect(first(rows).components.map((b) => ("custom_id" in b ? b.custom_id : ""))).toEqual([
      "poll:abc:0",
      "poll:abc:1",
      "poll:abc:2",
    ]);
    const text = JSON.stringify(json);
    expect(text).toContain("100% · 1 vote");
    expect(text.length).toBeLessThan(4000);
  });

  it("closed poll disables buttons, drops End poll and marks the winner", () => {
    const p = createPoll("def", "42", "Q", ["A", "B"], 1, NOW);
    vote(p, "u1", 1, NOW);
    p.closed = true;
    const json = first(pollCard(p, NOW).components).toJSON();
    const rows = json.components.filter((c) => c.type === ComponentType.ActionRow);
    expect(rows).toHaveLength(1);
    expect(first(rows).components.every((b) => "disabled" in b && b.disabled)).toBe(true);
    expect(JSON.stringify(json)).toContain("🏆");
  });

  it("reminder card has a cancel button keyed by reminder id", () => {
    const json = first(
      reminderSetCard({
        id: "r9",
        userId: "1",
        channelId: "2",
        text: "Stand up",
        dueAt: NOW,
        createdAt: NOW,
      }).components,
    ).toJSON();
    expect(JSON.stringify(json)).toContain("remind:cancel:r9");
  });

  it("profile card sets avatar alt text", () => {
    const json = first(
      profileCard({
        userId: "1",
        displayName: "Ada",
        username: "ada",
        avatarUrl: "https://cdn.discordapp.com/embed/avatars/0.png",
        createdAt: NOW,
        topRoles: [],
        roleCount: 0,
        pollsStarted: 0,
        pendingReminders: 0,
      }).components,
    ).toJSON();
    expect(JSON.stringify(json)).toContain("Avatar of Ada");
  });
});
