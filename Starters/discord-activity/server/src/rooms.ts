import type { PlayerView, RoomView } from "../../shared/protocol.js";

/** Pure, synchronous room state keyed by Discord instanceId. No I/O, so it is easy to test. */
export type Room = {
  instanceId: string;
  round: number;
  target: number;
  winner: string | null;
  players: Map<string, PlayerView>;
  lastTapAt: Map<string, number>;
};

export const TAP_TARGET = 50;
export const MIN_TAP_INTERVAL_MS = 60; // ~16 taps/s per user; faster is a script

export class RoomStore {
  private readonly rooms = new Map<string, Room>();

  get(instanceId: string): Room {
    let room = this.rooms.get(instanceId);
    if (!room) {
      room = { instanceId, round: 1, target: TAP_TARGET, winner: null, players: new Map(), lastTapAt: new Map() };
      this.rooms.set(instanceId, room);
    }
    return room;
  }

  join(instanceId: string, user: { id: string; name: string }): Room {
    const room = this.get(instanceId);
    if (!room.players.has(user.id)) room.players.set(user.id, { id: user.id, name: user.name, taps: 0 });
    return room;
  }

  leave(instanceId: string, userId: string): void {
    const room = this.rooms.get(instanceId);
    if (!room) return;
    room.players.delete(userId);
    room.lastTapAt.delete(userId);
    if (room.players.size === 0) this.rooms.delete(instanceId); // free memory when the activity ends
  }

  /** Returns "ok", "ignored" (round over / unknown player) or "rate_limited". */
  tap(instanceId: string, userId: string, now: number): "ok" | "ignored" | "rate_limited" {
    const room = this.rooms.get(instanceId);
    const player = room?.players.get(userId);
    if (!room || !player || room.winner) return "ignored";
    const last = room.lastTapAt.get(userId) ?? 0;
    if (now - last < MIN_TAP_INTERVAL_MS) return "rate_limited";
    room.lastTapAt.set(userId, now);
    player.taps += 1;
    if (player.taps >= room.target) room.winner = userId;
    return "ok";
  }

  reset(instanceId: string): void {
    const room = this.rooms.get(instanceId);
    if (!room) return;
    room.round += 1;
    room.winner = null;
    room.lastTapAt.clear();
    for (const p of room.players.values()) p.taps = 0;
  }

  view(instanceId: string): RoomView {
    const room = this.get(instanceId);
    const players = [...room.players.values()].sort((a, b) => b.taps - a.taps || a.name.localeCompare(b.name));
    return { round: room.round, target: room.target, winner: room.winner, players };
  }

  get size(): number {
    return this.rooms.size;
  }
}
