# Focus Timer — Stream Deck plugin (SDK 3)

## Commands
- Install: `npm ci`
- Check everything: `npm run check` (tsc, vitest, rollup build, streamdeck validate)
- Package: `npm run pack` -> dist/*.streamDeckPlugin
- Dev (needs the Stream Deck app): `npx streamdeck link com.example.focustimer.sdPlugin` then `npm run watch`

## Rules
- @elgato/streamdeck 3.x. Action references are unions: call `ev.action.isKey()` / `isDial()` before key- or dial-only methods.
- State per key instance in a Map keyed by `ev.action.id`. Never store per-key state in class fields directly.
- Every interval/timeout/socket opened in onWillAppear is closed in onWillDisappear.
- Logic that can be pure (state machines, formatting, parsing) lives outside `actions/` and has Vitest tests.
- Manifest: UUIDs are reverse-DNS and permanent; action UUIDs start with the plugin UUID; image paths have no extension; bump the 4-part Version every release.
- Secrets (API keys) in global settings entered by the user; never hard-coded or logged.
- No input automation into games unless the user's game allows it.
