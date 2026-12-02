---
created: 2026-12-01
updated: 2026-12-01
tags: [testing, realtime, websockets, multiplayer, netcode, socket-io, vitest, roblox, godot, unity, chaos]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "How to test realtime and multiplayer code: protocol/state-machine unit tests, a seeded fake network with latency, loss and reordering, in-process servers with several real WebSocket clients (ws, Socket.IO) in Vitest, Playwright routeWebSocket, reconnect and resume tests, latency tools (Toxiproxy, tc netem, clumsy), WebSocket load tests, and engine multi-client testing in Godot, Unity, Unreal and Roblox."
use-when: ["testing a WebSocket or Socket.IO server (chat, presence, live dashboards, collaboration)", "testing multiplayer game logic for desync, cheating or reconnect bugs", "simulating latency, packet loss and disconnects in tests", "running several clients against one server in CI", "testing Roblox server/client remotes or Godot/Unity multiplayer"]
stack: [typescript, nodejs, ws, socket-io, vitest, playwright, k6, luau, godot, unity]
level: advanced
verified: 2026-12-01
---

# Testing Realtime, WebSockets and Multiplayer Code

Realtime features fail in ways single-request tests never see: two clients act at the same moment, messages arrive out of order or twice, a phone drops off Wi-Fi for 8 seconds and resumes, a player with 250 ms ping sees a different world. This note shows how to make those situations reproducible in tests: first by moving logic into pure, deterministic state machines, then by simulating the network, then by running real clients against a real server, and finally by testing with real latency and load.

> [!summary] TL;DR
> - **Make the core deterministic.** Server state = `reduce(state, message, now)`; client prediction = pure function. Test them with plain unit and property tests (thousands of random message orders in milliseconds).
> - **Simulate the network in-process** with a seeded fake transport that adds latency, jitter, loss, duplication and reordering. Same seed = same failure, every time. This finds desync and ordering bugs that real-network tests find once a month.
> - **Then run real sockets:** start the server on port 0 inside the test, connect 2-5 real clients (`ws` 8.23.1, `socket.io-client` 4.8.4), and assert on what *each* client receives. Use condition-based waits (`waitForMessage(pred, timeout)`), never sleeps.
> - **Test reconnect explicitly:** kill the socket mid-action, reconnect with a resume token, assert no lost or duplicated effects (idempotency keys, sequence numbers).
> - **Browser clients:** Playwright `page.routeWebSocket()` mocks or intercepts WebSockets; DevTools network throttling is not a reliable WebSocket latency tool — use Toxiproxy (2.13.0), Linux `tc netem` or Windows clumsy for real latency.
> - **Engines:** Godot "Customize Run Instances", Unity Multiplayer Play Mode, Unreal PIE with multiple clients / CQTest `PIENetworkComponent`, Roblox Studio "Clients and Servers" local test with N players, plus Jest-Lua on server modules with fake players.

## Use this note when

- You build chat, presence, notifications, live dashboards, collaborative editing, multiplayer games, or a Discord-style realtime service.
- Bugs only happen "sometimes", with "two people", or "on bad Wi-Fi".
- You need CI tests for a WebSocket/Socket.IO server, or multi-client tests in a game engine.
- **Read instead:** netcode design (prediction, reconciliation, interpolation) in [[Multiplayer Netcode]]; API styles and realtime transport choices in [[API Styles and Realtime]]; Discord gateway bots in [[Testing Discord Bots]]; general fault injection (HTTP, disk, crash) in [[Fault Injection and Resilience Testing]]; load tests in [[Load and Soak Testing for Backends]]; sync engines in [[Sync Engines for Local-First Apps - Server Side]].

## 1. What goes wrong in realtime systems

| Failure | Example | Test technique |
|---|---|---|
| Race between clients | Two players buy the last item; both succeed | Deterministic reducer test + real concurrent clients |
| Out-of-order delivery | "edit" arrives before "create" after reconnect | Fake network with reordering; sequence numbers |
| Duplicates | Client retries after timeout; server applies twice | Idempotency key tests; fake network duplication |
| Lost messages on reconnect | Chat message sent during a 5 s drop disappears | Kill-and-resume test |
| Stale state after reconnect | Client shows old room membership | Resume protocol test asserting full snapshot or replay |
| Desync | Clients disagree on score/positions | Seeded simulation comparing client and server state hashes |
| Fan-out bugs | Message sent to everyone instead of the room | Multi-client assertions on *who did not receive* |
| Backpressure | Slow client blows server memory | Test with a client that never reads; assert server drops or disconnects it |
| Auth on upgrade | WebSocket accepts unauthenticated upgrade or stale token | Upgrade-request tests (no token, expired, wrong origin) |
| Cheating | Client sends "I hit for 9999" | Server-authority tests with malicious messages |
| Timer edge cases | Round ends at the exact tick a player scores | Fake clock + reducer tests at boundaries |

## 2. Layer 1: deterministic core

Design the server so the realtime layer is a thin adapter around a pure state machine:

```typescript
// src/room/core.ts — pure, no sockets, no timers
export type PlayerId = string;

export type ClientMsg =
  | { t: "join"; player: PlayerId; name: string }
  | { t: "leave"; player: PlayerId }
  | { t: "bid"; player: PlayerId; amount: number; clientSeq: number }
  | { t: "tick" };                                   // injected by the server's clock

export type ServerEvent =
  | { to: "all" | PlayerId; t: "state"; state: PublicState }
  | { to: PlayerId; t: "rejected"; clientSeq: number; reason: string };

export type PublicState = {
  phase: "lobby" | "bidding" | "sold";
  players: Array<{ id: PlayerId; name: string }>;
  highBid: { player: PlayerId; amount: number } | null;
  endsAt: number | null;
};

export type RoomState = PublicState & { lastSeq: Record<PlayerId, number> };

export const initial = (): RoomState =>
  ({ phase: "lobby", players: [], highBid: null, endsAt: null, lastSeq: {} });

const pub = (s: RoomState): PublicState =>
  ({ phase: s.phase, players: s.players, highBid: s.highBid, endsAt: s.endsAt });

export function reduce(s: RoomState, m: ClientMsg, now: number): [RoomState, ServerEvent[]] {
  switch (m.t) {
    case "join": {
      if (s.players.some((p) => p.id === m.player)) return [s, []];          // idempotent join
      const players = [...s.players, { id: m.player, name: m.name.slice(0, 24) }];
      const next: RoomState = players.length >= 2 && s.phase === "lobby"
        ? { ...s, players, phase: "bidding", endsAt: now + 30_000 }
        : { ...s, players };
      return [next, [{ to: "all", t: "state", state: pub(next) }]];
    }
    case "leave": {
      const next = { ...s, players: s.players.filter((p) => p.id !== m.player) };
      return [next, [{ to: "all", t: "state", state: pub(next) }]];
    }
    case "bid": {
      if ((s.lastSeq[m.player] ?? -1) >= m.clientSeq) return [s, []];         // duplicate or replay
      const seqd = { ...s, lastSeq: { ...s.lastSeq, [m.player]: m.clientSeq } };
      const reject = (reason: string): [RoomState, ServerEvent[]] =>
        [seqd, [{ to: m.player, t: "rejected", clientSeq: m.clientSeq, reason }]];
      if (s.phase !== "bidding") return reject("not bidding");
      if (!s.players.some((p) => p.id === m.player)) return reject("not in room");
      if (!Number.isInteger(m.amount) || m.amount <= 0 || m.amount > 1_000_000) return reject("bad amount");
      if (s.endsAt !== null && now >= s.endsAt) return reject("too late");
      if (s.highBid && m.amount <= s.highBid.amount) return reject("too low");
      const next: RoomState = { ...seqd, highBid: { player: m.player, amount: m.amount },
        endsAt: Math.max(s.endsAt ?? now, now + 5_000) };                          // anti-sniping extension
      return [next, [{ to: "all", t: "state", state: pub(next) }]];
    }
    case "tick": {
      if (s.phase === "bidding" && s.endsAt !== null && now >= s.endsAt) {
        const next: RoomState = { ...s, phase: "sold" };
        return [next, [{ to: "all", t: "state", state: pub(next) }]];
      }
      return [s, []];
    }
  }
}
```

Unit tests (Vitest 5.1.2; not run — check before use):

```typescript
// src/room/core.test.ts
import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { initial, reduce, type ClientMsg, type RoomState } from "./core";

const run = (msgs: Array<[ClientMsg, number]>, s: RoomState = initial()) =>
  msgs.reduce((st, [m, now]) => reduce(st, m, now)[0], s);

describe("auction room", () => {
  const joined = run([[{ t: "join", player: "a", name: "A" }, 0], [{ t: "join", player: "b", name: "B" }, 0]]);

  it("starts bidding when the second player joins", () => {
    expect(joined.phase).toBe("bidding");
    expect(joined.endsAt).toBe(30_000);
  });

  it("ignores a duplicated bid (same clientSeq)", () => {
    const bid: ClientMsg = { t: "bid", player: "a", amount: 10, clientSeq: 1 };
    const once = run([[bid, 1000]], joined);
    const twice = run([[bid, 1000], [bid, 1001]], joined);
    expect(twice).toEqual(once);
  });

  it("rejects a bid exactly at the deadline", () => {
    const [, events] = reduce(joined, { t: "bid", player: "a", amount: 10, clientSeq: 1 }, 30_000);
    expect(events).toEqual([{ to: "a", t: "rejected", clientSeq: 1, reason: "too late" }]);
  });

  it("property: the high bid never decreases, whatever the message order", () => {
    const msg = fc.oneof(
      fc.record({ t: fc.constant("bid" as const), player: fc.constantFrom("a", "b", "c"),
                  amount: fc.integer({ min: -5, max: 200 }), clientSeq: fc.integer({ min: 0, max: 20 }) }),
      fc.constant({ t: "tick" as const }),
      fc.record({ t: fc.constant("leave" as const), player: fc.constantFrom("a", "b") }));
    fc.assert(fc.property(fc.array(fc.tuple(msg, fc.integer({ min: 0, max: 40_000 })), { maxLength: 60 }), (msgs) => {
      let s = joined;
      let best = 0;
      for (const [m, now] of [...msgs].sort((x, y) => x[1] - y[1])) {
        s = reduce(s, m as ClientMsg, now)[0];
        const amount = s.highBid?.amount ?? 0;
        if (amount < best) return false;
        best = amount;
      }
      return true;
    }));
  });
});
```

Because time is a parameter (`now`), boundaries (exactly at the deadline, anti-sniping extension) are trivial to test. See [[Property-Based Testing and Fuzzing]].

## 3. Layer 2: a seeded fake network

To test client/server interaction without sockets, connect clients and server through an in-memory "network" that delivers messages with seeded latency, loss, duplication and reordering. Run thousands of simulated sessions per second.

Not run — check before use.

```typescript
// test/sim/network.ts
export type Packet<T> = { from: string; to: string; payload: T; deliverAt: number; id: number };

export type NetConfig = {
  baseLatencyMs: number;
  jitterMs: number;
  lossRate: number;          // 0..1
  duplicateRate: number;     // 0..1
};

/** Mulberry32: tiny seeded PRNG so failures replay exactly. */
export function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class FakeNetwork<T> {
  private queue: Packet<T>[] = [];
  private nextId = 0;
  now = 0;
  private handlers = new Map<string, (p: Packet<T>) => void>();
  private partitioned = new Set<string>();
  readonly log: string[] = [];

  constructor(private cfg: NetConfig, private rand: () => number) {}

  attach(node: string, onMessage: (p: Packet<T>) => void) { this.handlers.set(node, onMessage); }
  partition(node: string) { this.partitioned.add(node); }
  heal(node: string) { this.partitioned.delete(node); }

  send(from: string, to: string, payload: T) {
    if (this.partitioned.has(from) || this.partitioned.has(to)) { this.log.push(`drop(partition) ${from}->${to}`); return; }
    if (this.rand() < this.cfg.lossRate) { this.log.push(`drop(loss) ${from}->${to}`); return; }
    const copies = this.rand() < this.cfg.duplicateRate ? 2 : 1;
    for (let i = 0; i < copies; i++) {
      const delay = this.cfg.baseLatencyMs + Math.floor(this.rand() * this.cfg.jitterMs);
      this.queue.push({ from, to, payload, deliverAt: this.now + delay, id: this.nextId++ });
    }
  }

  /** Advances virtual time, delivering due packets in deliverAt order (jitter causes reordering). */
  advance(ms: number) {
    const target = this.now + ms;
    for (;;) {
      this.queue.sort((a, b) => a.deliverAt - b.deliverAt || a.id - b.id);
      const p = this.queue[0];
      if (!p || p.deliverAt > target) break;
      this.queue.shift();
      this.now = p.deliverAt;
      if (this.partitioned.has(p.to)) continue;
      this.handlers.get(p.to)?.(p);
    }
    this.now = target;
  }
}
```

A simulation test: three clients bid with retries (resend unacknowledged bids every 300 ms) over a lossy, jittery network; at the end every client must converge to the server's final state, and the server must never apply a duplicate. Run 500 seeds; print the failing seed so it can be replayed:

```typescript
// test/sim/auction.sim.test.ts (sketch, not run)
import { it, expect } from "vitest";
import { FakeNetwork, rng } from "./network";
import { initial, reduce, type ClientMsg, type ServerEvent } from "../../src/room/core";

it("clients converge under loss, duplication and reordering (500 seeds)", () => {
  for (let seed = 1; seed <= 500; seed++) {
    const net = new FakeNetwork<ClientMsg | ServerEvent>({ baseLatencyMs: 40, jitterMs: 120, lossRate: 0.1, duplicateRate: 0.05 }, rng(seed));
    let server = initial();
    const views = new Map<string, unknown>();
    net.attach("server", (p) => {
      const [next, events] = reduce(server, p.payload as ClientMsg, net.now);
      server = next;
      for (const e of events) for (const to of e.to === "all" ? server.players.map((x) => x.id) : [e.to]) net.send("server", to, e);
    });
    for (const id of ["a", "b", "c"]) net.attach(id, (p) => { const e = p.payload as ServerEvent; if (e.t === "state") views.set(id, e.state); });

    for (const id of ["a", "b", "c"]) net.send(id, "server", { t: "join", player: id, name: id.toUpperCase() });
    // ...each client resends join/bids until it sees itself in state (omitted)...
    for (let t = 0; t < 40_000; t += 100) { net.advance(100); net.send("clock", "server", { t: "tick" }); }

    // Final snapshot broadcast and convergence check (a real protocol would include a version number)
    expect(server.phase, `seed ${seed}`).toBe("sold");
  }
});
```

The key properties to assert in simulations: **convergence** (all clients end with the server's state or version), **no duplicate effects** (server-side effect log has unique `(player, clientSeq)`), **liveness** (the round ends), and **safety** (no invariant violated at any step).

## 4. Layer 3: real sockets in-process

Start the real server on an ephemeral port, connect real clients, assert per client. Not run — check before use. `ws` 8.23.1.

```typescript
// test/integration/ws-helpers.ts
import { WebSocket } from "ws";

export type TestClient = {
  ws: WebSocket;
  received: unknown[];
  send(msg: unknown): void;
  waitFor<T = any>(pred: (m: any) => boolean, timeoutMs?: number): Promise<T>;
  close(): Promise<void>;
};

export async function connect(url: string, headers: Record<string, string> = {}): Promise<TestClient> {
  const ws = new WebSocket(url, { headers });
  const received: unknown[] = [];
  const waiters: Array<{ pred: (m: any) => boolean; resolve: (m: any) => void }> = [];

  ws.on("message", (data) => {
    const msg = JSON.parse(String(data));
    received.push(msg);
    for (const w of [...waiters]) if (w.pred(msg)) { waiters.splice(waiters.indexOf(w), 1); w.resolve(msg); }
  });
  await new Promise<void>((res, rej) => { ws.once("open", () => res()); ws.once("error", rej); });

  return {
    ws, received,
    send: (m) => ws.send(JSON.stringify(m)),
    waitFor: (pred, timeoutMs = 2000) => {
      const already = received.find(pred);
      if (already) return Promise.resolve(already as any);
      return new Promise((resolve, reject) => {
        const w = { pred, resolve };
        waiters.push(w);
        setTimeout(() => { const i = waiters.indexOf(w); if (i >= 0) { waiters.splice(i, 1); reject(new Error(`timeout waiting; got ${JSON.stringify(received.slice(-5))}`)); } }, timeoutMs);
      });
    },
    close: () => new Promise((res) => { ws.once("close", () => res()); ws.close(); }),
  };
}
```

```typescript
// test/integration/auction.ws.test.ts
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import { startServer, type RunningServer } from "../../src/server";   // your app's factory: returns { httpServer, close }
import { connect, type TestClient } from "./ws-helpers";

let srv: RunningServer;
let url: string;
const clients: TestClient[] = [];

beforeEach(async () => {
  srv = await startServer({ port: 0, auth: { verify: async (t) => (t.startsWith("test-") ? { userId: t.slice(5) } : null) } });
  url = `ws://127.0.0.1:${(srv.httpServer.address() as AddressInfo).port}/rooms/r1`;
});
afterEach(async () => { await Promise.all(clients.splice(0).map((c) => c.close())); await srv.close(); });

const join = async (id: string) => {
  const c = await connect(url, { authorization: `Bearer test-${id}` });
  clients.push(c);
  c.send({ t: "join", name: id.toUpperCase() });
  return c;
};

describe("auction over real WebSockets", () => {
  it("rejects upgrades without a valid token", async () => {
    await expect(connect(url)).rejects.toThrow();
  });

  it("fans out bids to the room only", async () => {
    const a = await join("a");
    const b = await join("b");
    const other = await connect(url.replace("r1", "r2"), { authorization: "Bearer test-z" });
    clients.push(other);

    a.send({ t: "bid", amount: 10, clientSeq: 1 });
    await b.waitFor((m) => m.t === "state" && m.state.highBid?.amount === 10);
    await new Promise((r) => setTimeout(r, 100));                       // short negative window
    expect(other.received.some((m: any) => m.state?.highBid)).toBe(false);
  });

  it("two simultaneous bids: exactly one wins, the other is told why", async () => {
    const a = await join("a");
    const b = await join("b");
    a.send({ t: "bid", amount: 50, clientSeq: 1 });
    b.send({ t: "bid", amount: 50, clientSeq: 1 });
    const final = await a.waitFor((m) => m.t === "state" && m.state.highBid?.amount === 50);
    const loser = final.state.highBid.player === "a" ? b : a;
    await loser.waitFor((m) => m.t === "rejected" && m.reason === "too low");
  });

  it("a client that never reads is disconnected, not buffered forever", async () => {
    const slow = await join("slow");
    slow.ws.pause?.();                                   // ws 8: stop reading from the socket (verify API)
    const fast = await join("fast");
    for (let i = 1; i <= 5000; i++) fast.send({ t: "bid", amount: i, clientSeq: i });
    await new Promise<void>((res) => slow.ws.once("close", () => res()));
  }, 20_000);
});
```

The "negative window" (100 ms) is the one place a short wait is acceptable: you are asserting something did *not* happen. Keep it short and prefer a positive sync point first (wait until another client received the event, then check the outsider).

### Socket.IO specifics

Socket.IO adds acknowledgements, rooms, namespaces, automatic reconnection and (since 4.6) **connection state recovery** (missed events replayed after a short disconnect if enabled). Test that recovery path explicitly: disconnect the engine (`socket.io.engine.close()`), emit from another client while disconnected, reconnect, and assert the missed event arrived exactly once (`socket.recovered === true`). Exact option names (`connectionStateRecovery: { maxDisconnectionDuration }`) as known; verify for 4.8.4.

## 5. Reconnect and resume

Every realtime protocol needs a tested answer to "what happens if the connection drops for N seconds?"

| Design | Test |
|---|---|
| Client sends `resume { sessionId, lastSeenSeq }`; server replays from a buffer or sends a full snapshot | Drop the socket after event 10, emit 5 events, reconnect with `lastSeenSeq=10`, assert events 11-15 arrive once, in order |
| Client actions carry `clientSeq`; server ignores duplicates | Send action, kill socket before ack, reconnect, resend same `clientSeq`, assert one effect |
| Server sends periodic heartbeats; client reconnects on missed heartbeat | Fake clock: stop heartbeats, advance time, assert reconnect attempt with backoff (1 s, 2 s, 4 s, capped, jittered) |
| Token expired while disconnected | Reconnect with expired token, assert `4001`-style close code and client refreshes token |
| Server restart (deploy) | Restart the server in the test; clients reconnect and rebuild state from snapshot |

Use close codes deliberately (WebSocket application range 4000-4999) and test that the client reacts to each (e.g. 4001 auth expired → refresh; 4003 forbidden → don't retry).

## 6. Browser clients: Playwright

Playwright (1.48+) can intercept WebSockets with `page.routeWebSocket(url, handler)`: either mock the server entirely or connect to the real server and modify/drop messages. Useful for UI states that are hard to reach: "connection lost" banners, out-of-order updates, very slow servers.

Not run — check before use. Playwright 1.65.

```typescript
import { test, expect } from "@playwright/test";

test("shows reconnecting banner and recovers", async ({ page }) => {
  let serverSide: import("@playwright/test").WebSocketRoute | undefined;
  await page.routeWebSocket(/\/rooms\//, (ws) => {
    serverSide = ws;
    ws.onMessage((msg) => {
      const m = JSON.parse(String(msg));
      if (m.t === "join") ws.send(JSON.stringify({ t: "state", state: { phase: "bidding", players: [{ id: "me", name: "Me" }], highBid: null, endsAt: Date.now() + 30_000 } }));
    });
  });

  await page.goto("/auction/r1");
  await expect(page.getByText("Bidding open")).toBeVisible();

  await serverSide!.close({ code: 1006 as any, reason: "network" });   // abnormal close (code handling verify)
  await expect(page.getByRole("status")).toHaveText(/Reconnecting/);
  // The page reconnects; the route handler is called again for the new socket.
  await expect(page.getByText("Bidding open")).toBeVisible({ timeout: 10_000 });
});
```

Chrome DevTools network throttling (and Playwright's CDP `Network.emulateNetworkConditions`) historically did not throttle WebSocket frames reliably; for real latency use a proxy (below). Offline mode (`context.setOffline(true)`) does affect new connections; behaviour for existing WebSockets varies by browser (**unverified**) — test reconnection by closing the route instead.

## 7. Real latency and loss

| Tool | Platform | Use |
|---|---|---|
| **Toxiproxy** 2.13.0 (Shopify) | Any (TCP proxy, Docker) | Add latency, jitter, bandwidth limits, timeouts, connection resets between client and server in CI; controlled via HTTP API |
| **tc netem** | Linux | Kernel-level delay/loss/reorder/duplicate on an interface (`tc qdisc add dev lo root netem delay 120ms 40ms loss 2%`); affects everything on that interface |
| **clumsy** 0.3 | Windows (WinDivert) | Interactive lag/drop/throttle/out-of-order for manual game testing |
| macOS Network Link Conditioner | macOS/iOS (Xcode additional tools) | Manual testing with presets (3G, Edge, Very Bad Network) |
| Engine tools | Unity Transport network simulator; Godot (no built-in, use OS tools); Unreal `Net PktLag`, `PktLoss` console variables; Roblox Studio "Incoming Replication Lag" setting | In-engine latency for multiplayer testing |

Toxiproxy example for a CI job (not run — check before use):

```bash
docker run -d --name toxiproxy -p 8474:8474 -p 18080:18080 ghcr.io/shopify/toxiproxy:2.13.0
curl -s -X POST localhost:8474/proxies -d '{"name":"ws","listen":"0.0.0.0:18080","upstream":"host.docker.internal:8080"}'
curl -s -X POST localhost:8474/proxies/ws/toxics -d '{"type":"latency","attributes":{"latency":150,"jitter":60}}'
# Clients connect to ws://localhost:18080; later simulate a drop:
curl -s -X POST localhost:8474/proxies/ws/toxics -d '{"name":"cut","type":"timeout","attributes":{"timeout":0}}'
```

Run the Layer 3 suite twice in CI: direct, and through Toxiproxy with 150 ms ± 60 ms latency. Tests that only pass on localhost speed were relying on timing.

## 8. Load and soak for WebSockets

Realtime servers fail under connection count and fan-out, not request rate. Measure: connections held, messages/s fan-out, p95 delivery latency (server timestamp in message vs client receive time), memory per connection, reconnect storms after a restart.

- **k6** has a WebSocket module (module path in k6 2.x **unverified**: `k6/websockets` vs legacy `k6/ws`); see [[Load and Soak Testing for Backends]].
- **Artillery** supports Socket.IO and WebSocket engines.
- A **reconnect storm** test: connect 5,000 clients, restart the server, measure time until all reconnected and whether backoff jitter prevents a thundering herd.

## 9. Game engines and Roblox

| Engine | Multi-client manual testing | Automated testing |
|---|---|---|
| **Godot 4.x** | Debug > Customize Run Instances (run several instances, one as server, with per-instance arguments) | Unit-test game rules (GUT/gdUnit4); headless server + scripted client instances using `--headless` and command-line flags; ENet/WebSocket peers in one SceneTree for in-process tests |
| **Unity** | Multiplayer Play Mode (virtual players in the editor, Unity 6) | Netcode for GameObjects integration test helpers (`NetcodeIntegrationTest` base class in the package's test utilities; availability for your version **unverified**); Unity Transport simulator for latency |
| **Unreal** | PIE with "Number of Players" and "Net Mode: Play As Listen Server/Client" | CQTest `PIENetworkComponent`; Gauntlet client+server; see [[Unreal Engine Automation Testing]] |
| **Roblox** | Studio Test tab > Clients and Servers: start a local server with N players; Incoming Replication Lag setting | Jest-Lua on server modules with fake players and fake remotes; Lune for pure logic; see [[Testing Roblox Games]] |
| **Discord bots** | Two test accounts in a test guild | Fake interactions and gateway events; see [[Testing Discord Bots]] |

Determinism matters most for lockstep and rollback games: run the simulation twice with the same inputs and compare a state hash every tick; any mismatch is a desync bug (floating-point order, unordered dictionary iteration, uninitialised values, frame-rate-dependent logic). See [[Multiplayer Netcode]].

## What great looks like

- [ ] Server logic is a pure reducer with time as a parameter; unit and property tests cover ordering, duplicates and boundaries.
- [ ] A seeded fake network runs hundreds of sessions per CI run with loss, jitter, duplication and partitions; failures print the seed.
- [ ] Real-socket tests run the actual server on port 0 with several clients and assert what each client did and did not receive.
- [ ] Reconnect/resume has explicit tests: drop mid-action, resend, no lost or duplicated effects.
- [ ] Upgrade authentication and origin checks are tested; malicious messages (wrong room, huge payloads, bad types, cheating values) are rejected.
- [ ] Slow consumers are disconnected or dropped, not buffered without limit.
- [ ] The suite also runs through a latency proxy in CI.
- [ ] Load tests measure connections, fan-out latency and reconnect storms.
- [ ] Waits are condition-based with timeouts; the only fixed waits are short negative windows.

## Worked example A: collaborative task board with presence (web/SaaS)

**Situation:** A SaaS task board (React + Node + Socket.IO 4.8) shows live card moves and who is viewing a board. Bug reports: cards occasionally "jump back" after moving; presence shows users who left an hour ago; a deploy caused every client to reconnect at once and the server fell over.

1. **Core:** card moves become operations `{ cardId, toColumn, toIndex, baseVersion, opId }`. The server reducer applies an op only if `baseVersion` matches or a transform rule resolves it, and records `opId` for idempotency. Unit tests reproduce "jump back": client A moves card X; client B's older move of X arrives later and is applied blindly. Fix: last-writer-wins by server sequence with per-card versions; stale ops are rejected and the client rebases.
2. **Simulation:** 1,000 seeds, 4 clients, 200 random moves each, 15 % loss with client retries, jitter 0-300 ms. Property: all clients converge to the server's board; no card duplicated or lost. The first run found a bug where a retried move with a new `opId` (regenerated on retry) was applied twice; fix: keep `opId` stable across retries.
3. **Presence:** server keeps presence with a TTL refreshed by heartbeats (every 15 s, TTL 45 s). Fake-clock test: stop heartbeats from one client, advance 46 s, assert presence removed and a `presence` event sent to others. Real-socket test: kill a client's TCP connection (not a clean close) and assert presence clears within the TTL.
4. **Recovery:** Socket.IO connection state recovery enabled with a 2-minute window. Test: disconnect, move cards from another client, reconnect, assert missed moves arrive once and `socket.recovered` is true; after 3 minutes, assert the client does a full board fetch instead.
5. **Reconnect storm:** k6/Artillery test with 3,000 connections, restart the server; with immediate reconnects, CPU pegged for 40 s. Add exponential backoff with full jitter (0-2 s first retry) on the client and a connection-rate limiter on the server; storm recovers in 9 s with no errors.
6. **Browser UI:** Playwright `routeWebSocket` test for the "Reconnecting…" banner and for a card move rejected by the server (card animates back with a toast).

## Worked example B: Roblox round-based game with a trading window

**Situation:** A Roblox game has rounds (lobby → intermission → round → results) and a player-to-player trading window. Exploiters duplicated items by spamming the "accept" remote while the other player changed the offer; rounds sometimes started with players stuck in the lobby.

1. **Pure modules:** `TradeSession` (offers, accept flags, version number) and `RoundStateMachine` (phases, timers with injected `now`) are ModuleScripts with no `Players` or `RemoteEvent` dependencies.
2. **Jest-Lua specs (server side):**
   - Accept is tied to an offer version: `accept(player, version)`; if the offer changed since, accept is rejected and both accept flags reset.
   - 200 random sequences of `offer`, `accept`, `cancel` from two fake players (seeded `Random.new(seed)`): invariant "items are only transferred when both players accepted the same version, exactly once".
   - Spam: 50 `accept` calls in one frame result in at most one transfer (the commit step locks the session and is idempotent by session id).
   - Round machine: player joining during intermission is placed in the next round; player leaving mid-round doesn't stall the "all players finished" check.
3. **Remote layer tests:** a fake remote wrapper calls server handlers with malformed payloads (string instead of number, negative quantities, other players' item ids) and asserts rejection without errors thrown (an error in a handler can be used to probe state).
4. **Studio multi-client:** Test > Clients and Servers with 3 players and Incoming Replication Lag set to 0.25 s: run the manual trade charter (change offer while the other clicks accept; leave the game mid-trade; trade while the round starts). The lag setting surfaced a UI bug where the client showed "accepted" for an outdated offer; the server was already correct.
5. **Data safety:** the transfer writes both players' profiles through the session-locked data layer; tests use a fake DataStore with injected failures (see [[Fault Injection and Resilience Testing]] and [[Testing Roblox Games]]).

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| `await sleep(500)` before asserting a message | Slow and flaky under load | `waitFor(predicate, timeout)` |
| Testing only one client | Misses fan-out, races and "didn't receive" bugs | 2-5 clients, assert each |
| Hard-coding port 8080 in tests | Collisions in parallel runs | Port 0 + read the assigned port |
| Trusting client-sent state ("my score is 9999") | Cheating | Server-authoritative validation tests |
| Retrying with a new idempotency key | Duplicate effects | Stable `clientSeq`/`opId` across retries |
| Using DevTools throttling for WebSocket latency | Often not applied to WS frames | Toxiproxy / netem / clumsy |
| Ignoring backpressure | Memory blow-up from slow clients | `bufferedAmount` limits, disconnect slow consumers, test it |
| Random seeds not logged | Unreproducible failures | Print seed on failure; allow `SEED=` env override |
| Testing reconnect only with clean `close()` | Real drops are half-open TCP | Kill sockets abruptly, block traffic via proxy |

## FAQ

**How many simulated seeds per CI run?** Enough to run in under a minute (often 200-2,000). Run a nightly job with 50,000 seeds and keep any failing seed as a permanent regression test.

**Should realtime tests share one server across tests?** Prefer a fresh server per test (cheap with port 0 and in-memory state). If startup is expensive, share the server but give each test its own room id.

**Can I test WebRTC this way?** The signalling server, yes. Media and data channels need browsers (Playwright with fake media devices: `--use-fake-device-for-media-stream`) and are better covered by a few E2E tests plus manual calls.

**What about server-sent events (SSE)?** Same layers: pure core, real HTTP stream client in tests (`fetch` with a reader), reconnect with `Last-Event-ID`.

**How do I test with real phones on bad networks?** Use the OS tools (Network Link Conditioner on iOS, Android emulator network settings) during manual QA; add one beta charter: "walk out of Wi-Fi range mid-action".

## Pitfalls

- **Timers in the reducer** (setTimeout inside game logic) make tests nondeterministic; inject ticks instead.
- **Message size limits**: proxies and platforms (Cloudflare, load balancers) cap frame sizes and idle times; test large messages and long idle periods through the real proxy in staging.
- **Idle timeouts** on load balancers (often 60 s) drop quiet WebSockets; heartbeats must be shorter; test with a fake clock *and* once in staging.
- **Sticky sessions**: Socket.IO long-polling fallback requires sticky sessions with multiple nodes; test with two server instances behind a proxy.
- **Clock skew** between clients and server: never trust client timestamps for ordering; test with skewed client clocks.

## Unverified / changes fast

- `ws` `pause()` API for simulating slow readers; Socket.IO connection-state-recovery option names in 4.8.4.
- Playwright `WebSocketRoute.close()` code handling and offline mode effect on existing WebSockets.
- k6 2.x WebSocket module path; Unity NGO integration test helper availability; Godot run-instances menu naming in 4.7.
- Code in this note was not run.
- Versions seen 2026-12-01: `ws` 8.23.1, `socket.io` 4.8.4, `colyseus` 0.18.12, `vitest` 5.1.2, `@playwright/test` 1.65.2 (npm); Toxiproxy v2.13.0 (2026-10-14), clumsy 0.3 (2023-10-21) (GitHub).

## Real-world references

- Socket.IO's own test suite and the `ws` test suite show helper patterns for multi-client tests.
- Colyseus (room-based game server, 0.18.12 on npm) ships testing utilities for rooms (`@colyseus/testing`; check current package name).
- Jepsen-style thinking (partition, then check invariants) applies at small scale to any realtime system.
- Repos: [[Reference Repos - Backends and APIs]], [[Reference Repos - Godot, Unity and Indie Games]], [[Reference Repos - Roblox and Luau]]; case studies: [[Architecture Case Studies - Games and Roblox]].

## Sources

- npm registry `latest` for ws, socket.io, colyseus, vitest, @playwright/test, checked 2026-12-01.
- GitHub releases for Shopify/toxiproxy (v2.13.0, 2026-10-14) and jagt/clumsy (0.3), checked 2026-12-01.
- Playwright docs for `page.routeWebSocket` and `WebSocketRoute`, as known; not re-fetched: https://playwright.dev/docs/api/class-websocketroute
- Socket.IO docs "Connection state recovery", as known; not re-fetched: https://socket.io/docs/v4/connection-state-recovery
- Linux `tc-netem(8)` man page, as known: https://man7.org/linux/man-pages/man8/tc-netem.8.html

## Related

- [[Multiplayer Netcode]] · [[API Styles and Realtime]] · [[Sync Engines for Local-First Apps - Server Side]]
- [[Fault Injection and Resilience Testing]] · [[Property-Based Testing and Fuzzing]] · [[Load and Soak Testing for Backends]]
- [[Testing Discord Bots]] · [[Testing Roblox Games]] · [[Testing in Game Engines]] · [[Unreal Engine Automation Testing]]
- [[End-to-End Web Testing with Playwright]] · [[Integration Tests with SQLite and Testcontainers]] (concurrency races)
- [[Testing & Quality MOC]]
