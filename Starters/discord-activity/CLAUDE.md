# Tap Race — Discord Activity

## Commands
- `npm test` (Vitest, no Discord needed) · `npm run typecheck` · `npm run build`
- Dev: `npm run dev:server` + `npm run dev:client`, tunnel to :5173, URL Mapping "/" -> tunnel host

## Rules
- Secrets (`DISCORD_CLIENT_SECRET`, `DISCORD_BOT_TOKEN`) are server-only. Never add a `VITE_` prefix to them.
- Never trust data from the Discord SDK or the iframe. The server verifies the user (`/users/@me`) and
  instance membership (activity-instances endpoint) before joining a room.
- All client->server messages are defined in `shared/protocol.ts` with zod. Add new messages there first.
- Room/game rules go in `server/src/rooms.ts` as pure functions with tests. No I/O there.
- Client network calls use relative URLs (`/api/...`); third-party hosts need a URL Mapping (+ `patchUrlMappings`).
- Render user-supplied text with `esc()` or `textContent`, never raw `innerHTML`.
- Server imports use `.js` extensions (NodeNext). Keep exact version pins; upgrade deliberately.
- Don't add WebRTC or WebTransport (blocked in Activities). WebSockets only.
