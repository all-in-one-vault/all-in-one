---
created: 2026-12-01
updated: 2026-12-01
tags: [security, e2ee, messaging, signal-protocol, mls, double-ratchet, chat, privacy]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How to add end-to-end encrypted chat to an app without inventing a protocol: Signal Protocol (X3DH/PQXDH, Double Ratchet, SPQR Triple Ratchet) vs MLS (RFC 9420) vs Matrix Olm/Megolm, which library to use and its licence, the server you still have to build (prekeys, delivery queues, commit ordering), multi-device, safety numbers, encrypted attachments, content-free push, backups, abuse reporting and the law in the UK, EU and US."
use-when: ["adding private 1:1 or group chat to a mobile app, web/SaaS product, game or community app", "choosing between Signal Protocol, MLS and Matrix Olm/Megolm", "designing the prekey server, message queue or MLS delivery service", "encrypting chat attachments and push notifications", "reviewing an AI-written 'encrypted chat' that rolls its own crypto"]
stack: [typescript, nodejs, postgres, rust, openmls, libsignal, vodozemac, webcrypto, kotlin, swift]
level: advanced
verified: 2026-12-01
---

# End-to-End Encrypted Messaging Build Guide

End-to-end encrypted (E2EE) messaging means the server relays and stores ciphertext it cannot read. It is the hardest common security feature to get right, because the protocol has to survive lost phones, many devices per person, offline recipients, groups that change, and a server that may one day be hostile. The good news for small teams: the protocols are standardised and there are maintained libraries. The work left for you is the server, the device and key lifecycle, the UX of verification and recovery, and not breaking the guarantees with push notifications, backups, logs or link previews.

> [!summary] TL;DR
> - **Never write your own ratchet.** Pick a protocol and a maintained library: **MLS (RFC 9420)** via **OpenMLS 0.9.2** (Rust, MIT, checked on crates.io 2026-12-01) for groups and new products; **Signal Protocol** via **libsignal v0.108.7** (2026-11-24) only if you accept **AGPL-3.0** and that Signal does not support outside use; **Matrix Olm/Megolm** via **vodozemac** (Rust, Apache-2.0) if you federate with Matrix.
> - Signal Protocol today = **PQXDH** handshake + **Double Ratchet** + **SPQR** post-quantum ratchet (announced 2025-10-02; the combination is the "Triple Ratchet"). MLS gives groups of thousands with log-size updates, but **commits must be totally ordered per group**, which your server has to enforce.
> - The server still matters: it stores **prekey bundles** (claim one-time prekeys atomically), queues ciphertext **per device**, deletes after acknowledgement, orders MLS commits, rate-limits, and sees metadata (who talks to whom, when, sizes). Minimise and age out that metadata.
> - **Attachments:** encrypt on the client with a fresh random key, upload ciphertext under a random id, send `{id, key, digest, size}` inside the E2EE message. **Push payloads carry no content**: wake the app, fetch, decrypt locally.
> - **Verification UX** (safety numbers or QR) and **key-change warnings** are part of the protocol. Without them a malicious server can add a device and read everything.
> - Plan **backups, abuse reporting and legal requests** before launch: E2EE changes what you can restore, moderate and disclose (UK Online Safety Act, EU DSA/CSAM debates, US CSAM reporting duties).

## Use this note when

- You are adding private chat, DMs, comments or group rooms to a mobile app, a web/SaaS product, a community or game companion app, or a desktop tool, and want the server unable to read them.
- You need to choose between Signal Protocol, MLS and Matrix, or check an AI-written design.
- You are designing the backend pieces: prekey storage, device lists, delivery queues, MLS delivery service.
- **Read instead:** encrypted sync of the user's own data across their devices (notes, vault items, no other people) → [[Server Sync Design for End-to-End Encrypted Apps]]; sharing a collection or item with another user → [[Secure Sharing and Emergency Access]]; ordinary (not E2EE) realtime chat transport → [[API Styles and Realtime]]; post-quantum background → [[Post-Quantum Crypto for App Developers]]; push plumbing → [[Push Notifications and Deep Links]].

## 1. What E2EE messaging must guarantee

| Property | Plain meaning | Which mechanism gives it |
|---|---|---|
| Confidentiality | Only the intended devices can read a message | AEAD with keys only clients hold |
| Integrity and authenticity | Nobody can alter or forge a message from Alice | AEAD + identity keys + signatures |
| Forward secrecy (FS) | Stealing today's keys does not reveal yesterday's messages | Ratcheting: old keys deleted |
| Post-compromise security (PCS) | After a device is compromised then cleaned, future messages become safe again | Fresh DH/KEM in each ratchet step (Double Ratchet DH step, MLS update/commit) |
| Deniability (optional) | A transcript does not prove to a third party who wrote it | Signal's X3DH design (MLS signs messages, so it is not deniable) |
| Membership integrity | The server cannot silently add a device or member | Signed device lists, MLS tree with signed credentials, safety-number checks |
| Metadata minimisation | Server learns little beyond "a device receives ciphertext" | Sealed sender, padding, short retention (this is the weakest area in most apps) |

What E2EE does **not** give you: protection from a compromised endpoint (malware, someone holding the unlocked phone), protection from a recipient screenshotting, or hiding who talks to whom unless you do extra work.

### Threat model starter

| Attacker | Can do | Your defence |
|---|---|---|
| Curious or breached server | Read stored data, logs, push payloads, attachment bucket | Ciphertext only, content-free push, encrypted attachments, short retention |
| Malicious server (insider, legal compulsion, takeover) | Add a ghost device, swap a prekey, reorder or drop messages, fork an MLS group | Signed device lists, key-change warnings, safety numbers, MLS epoch authentication, transcript consistency checks |
| Network attacker | Observe sizes and timing, block traffic | TLS 1.3 to the server, padding to buckets, retries |
| Stolen unlocked device | Read history | App lock, OS keystore, disappearing messages, remote device removal |
| Stolen locked device | Brute-force local storage | Database key wrapped by Keychain/Keystore, see [[Mobile and macOS Client Hardening]] |
| Malicious group member | Spam, abuse, forge reports | Message franking (if you need verifiable reports), member removal, rate limits |

Write this table for your own app before choosing a protocol. See [[Security Mistakes, Incidents and Threat Model]] for STRIDE and LINDDUN.

## 2. The three protocol families

### Signal Protocol

- **Handshake:** X3DH (2016) combined the recipient's identity key, signed prekey and an optional one-time prekey so you can start a session with someone who is offline. **PQXDH** (2023) adds a post-quantum KEM so a recorded handshake cannot be decrypted later by a quantum computer.
- **Ratchet:** the **Double Ratchet** derives a new key for every message (symmetric chain) and mixes in a fresh Diffie-Hellman each time the conversation changes direction (DH ratchet). Out-of-order messages are handled by storing a bounded number of skipped message keys.
- **SPQR / Triple Ratchet:** on 2025-10-02 Signal announced the Sparse Post-Quantum Ratchet, which runs ML-KEM-768 alongside the Double Ratchet and mixes both outputs into the message keys. Because ML-KEM keys and ciphertexts are over 1,000 bytes each (versus 32 for X25519), it sends them in fragments over several messages ("ML-KEM Braid").
- **Groups:** Signal uses sender keys plus server-side group credentials (zkgroup). Each sender has a chain key distributed pairwise; efficient for sending but PCS is weaker than per-message pairwise sessions.
- **Library:** `libsignal` (Rust core with Java, Swift and TypeScript bindings), npm `@signalapp/libsignal-client` 0.108.7, **AGPL-3.0**. The README states use outside Signal is unsupported. AGPL means a network service using it may need to publish source; get advice before building a closed product on it.

### MLS (Messaging Layer Security)

- **RFC 9420** (July 2023) defines the protocol; the architecture document is **RFC 9750** (**unverified** number and date; check the RFC index).
- Members are leaves in a **ratchet tree**. Adding, removing or updating a member is a **Commit** that moves the group to a new **epoch**. Cost per change grows with log(group size), so groups of thousands are practical.
- Every member signs with a credential (basic or X.509). The group state includes a confirmed transcript hash, so members who process different commits end up in different, detectably incompatible epochs.
- **The catch:** commits must be applied in one agreed order. The **Delivery Service** (your server) must accept exactly one commit per epoch and reject the rest. The **Authentication Service** (your identity system) decides which credential belongs to which user.
- **Libraries:** **OpenMLS** (Rust, MIT, 0.9.2 on crates.io 2026-12-01; GitHub release openmls-v0.9.0 on 2026-08-25), **mls-rs** (AWS Labs, Rust, Apache-2.0/MIT; version **unverified**), **MLS++** (Cisco, C++). For mobile and web, compile the Rust core to a native library (UniFFI) or WebAssembly.
- **Where it runs (unverified details):** Discord's DAVE protocol for E2EE audio and video calls is built on MLS; Google Messages RCS and the GSMA RCS Universal Profile 3.0 use MLS for cross-platform E2EE; Wire uses MLS.

### Matrix Olm / Megolm

- **Olm** is a Double Ratchet for device-to-device sessions; **Megolm** is a sender-ratchet for rooms (fast, but a leaked Megolm session key exposes later messages in that session until rotation).
- **vodozemac** is the maintained Rust implementation (Apache-2.0). The older C `libolm` is deprecated.
- Choose this only if you want to interoperate with Matrix servers and clients; otherwise MLS is the modern group choice.

### Decision guide

| Your situation | Choose | Why |
|---|---|---|
| New product, groups matter (community app, team chat, game guild chat) | **MLS + OpenMLS** | Standard, scales, permissive licence, PCS for groups |
| 1:1 only, open-source product happy with AGPL | Signal Protocol via libsignal | Most battle-tested 1:1 design, PQ ratchet built in |
| Closed-source product, 1:1 only | MLS with two-member groups | Avoids AGPL; one code path for DMs and groups |
| Must federate with Matrix | vodozemac + a Matrix SDK | Interop |
| You only need the user's own devices to sync private data | Not a messaging protocol: [[Server Sync Design for End-to-End Encrypted Apps]] | Much simpler |
| Encrypted "messages" to a support team inside a SaaS | Often public-key sealing per message ([[Secure Sharing and Emergency Access]]) with honest limits (no FS) | A ratchet adds little when one side is a shared inbox |
| Roblox game chat | **Do not.** Roblox requires its own TextChatService filtering; E2EE chat inside an experience is against the platform's model | Platform rules (see [[Platform Policies and Guidelines Directory]]) |
| Discord bot "secure DMs" | Do not promise E2EE: Discord can read bot messages | Be honest in copy |

## 3. The server you still have to build

E2EE moves trust out of the server, but the server is still a large piece of software.

### 3.1 Signal-style key server

| Endpoint | Stores / returns | Rules |
|---|---|---|
| `PUT /devices/{id}/keys` | Identity public key, signed prekey (+ signature), batch of one-time prekeys (and PQ prekeys) | Verify the signature against the identity key on upload; cap batch size (e.g. 100) |
| `GET /users/{id}/devices` | Signed device list | List signed by the user's account key or an existing device |
| `POST /users/{id}/devices/{dev}/prekey-bundle` | One bundle, **consuming** one one-time prekey | Atomic claim; fall back to a last-resort key; rate-limit per requester |
| `GET /devices/{id}/prekeys/count` | Remaining one-time prekeys | Client tops up below a threshold (e.g. 20) |
| `POST /messages` | Ciphertext per recipient device | Must address every current device; reject if the device list version is stale (409) |
| `GET /messages` + `DELETE /messages/{id}` | Queue for this device | Delete on ack; expire unacked after N days (e.g. 30) |

### 3.2 MLS delivery service

| Endpoint | Purpose | Rules |
|---|---|---|
| `POST /key-packages` | Upload KeyPackages (MLS's prekeys) | One-use; atomic claim; expiry per the KeyPackage lifetime extension |
| `POST /groups/{id}/commits` | Submit a Commit for epoch N | **Accept the first valid commit for epoch N, reject later ones with 409**; store in order |
| `POST /groups/{id}/messages` | Application messages tagged with epoch | Fan out to members' queues |
| `GET /groups/{id}/since/{seq}` | Ordered log of handshake + application messages | Clients apply in order |
| `POST /groups/{id}/welcome` | Welcome messages for new members | Delivered to the new member's device only |

The server cannot validate a commit's cryptography without the group secrets, but it can check the public epoch number, the sender's leaf index against its membership view, and size limits.

### 3.3 Server-side checklist

- [ ] Logs never contain ciphertext bodies, prekeys or attachment keys. Log ids, sizes bucketed, status codes.
- [ ] Message queues have a maximum age and maximum size per device.
- [ ] Rate limits on prekey bundle fetches (an attacker draining one-time prekeys forces last-resort keys and weakens FS).
- [ ] Device registration requires proof from an existing device or a recovery flow with a visible warning to contacts.
- [ ] Every response that changes keys (new device, new identity key) also notifies contacts so their clients can warn.
- [ ] Metadata retention policy written down and enforced by a job.

## 4. Devices, identity and verification

### 4.1 Multi-device

Two models:

1. **Per-device identity** (Signal, Matrix): each device has its own identity key; senders encrypt to every device of every recipient. Adding a device changes what contacts see.
2. **Per-user identity with device certificates:** a user-level signing key signs each device key. Contacts verify the user key once; new devices are trusted if signed. Needs a safe way to move the user key to new devices (QR code from an old device).

For MLS, each device is a separate leaf (member). A "user" is a set of leaves sharing a credential identity. Removing a lost phone is a Remove commit.

### 4.2 Safety numbers and key-change warnings

The client shows a code derived from both parties' identity keys. Users compare it in person or scan a QR code. When a contact's key changes, show a non-blocking banner ("Sam's safety number changed. This can happen if they reinstalled. Verify"). Block sending only if the user previously marked the contact verified.

The code below is **not Signal-compatible**. It is a simple, symmetric design for your own app: sort the two `(userId, identityKey)` pairs, hash, and render 60 digits.

Ran on 2026-12-01 under Node 26.13 (`--experimental-strip-types`): both argument orders gave the same 60-digit string for two fixed keys.

```ts
// safety-number.ts — WebCrypto, works in browsers, Deno, Node 20+ and React Native with a WebCrypto polyfill
const enc = new TextEncoder();

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function u32be(n: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n);
  return b;
}

/** Each party: stable user id + 32-byte identity public key. */
export async function safetyNumber(
  a: { userId: string; identityKey: Uint8Array },
  b: { userId: string; identityKey: Uint8Array },
): Promise<string> {
  const encode = (p: { userId: string; identityKey: Uint8Array }) => {
    const id = enc.encode(p.userId);
    return concat(u32be(id.length), id, u32be(p.identityKey.length), p.identityKey);
  };
  const ea = encode(a), eb = encode(b);
  // Sort so both sides compute the same value.
  const [first, second] = compareBytes(ea, eb) <= 0 ? [ea, eb] : [eb, ea];
  let h = concat(enc.encode("myapp-safety-v1"), first, second);
  // Iterate to make grinding a matching number slower (Signal uses many SHA-512 iterations).
  for (let i = 0; i < 5000; i++) {
    h = new Uint8Array(await crypto.subtle.digest("SHA-512", h));
  }
  // 12 groups of 5 digits = 60 digits, each from 5 bytes mod 100000.
  const groups: string[] = [];
  for (let g = 0; g < 12; g++) {
    const chunk = h.subarray(g * 5, g * 5 + 5);
    let v = 0;
    for (const byte of chunk) v = v * 256 + byte; // < 2^40, safe in a JS number
    groups.push(String(v % 100000).padStart(5, "0"));
  }
  return groups.join(" ");
}

function compareBytes(x: Uint8Array, y: Uint8Array): number {
  const n = Math.min(x.length, y.length);
  for (let i = 0; i < n; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return x.length - y.length;
}
```

Test it with two fixed key pairs and assert both orderings give the same string.

## 5. Encrypted attachments

Never send attachments through the ratchet itself (too large, and the server would need to store them per device). Pattern:

1. Client generates a random 256-bit key.
2. Encrypts the file in chunks (so large videos do not need to fit in memory).
3. Uploads the ciphertext to object storage under a random id with a pre-signed URL. The bucket sees only ciphertext and size.
4. Sends an E2EE message containing `{ id, key, digest(ciphertext), plaintextSize, mime, fileName, thumbnail? }`.
5. Recipient downloads, checks the digest **before** decrypting, decrypts chunk by chunk, verifies the final chunk flag.

Pad the ciphertext size to a bucket (for example the next power of 1.05) if file size itself is sensitive. Strip metadata before encrypting: see [[Metadata Stripping and Privacy Scrubber Build Guide]].

Ran on 2026-12-01 under Node 26.13: round trip for 0 B, 1 B, 64 KiB, 64 KiB + 1 and 300,000 B inputs, and a flipped ciphertext byte was rejected (by the digest check).

```ts
// attachment-crypto.ts — chunked AES-256-GCM with WebCrypto.
// Format: [chunk0][chunk1]...; each chunk = ciphertext||16-byte tag of up to CHUNK plaintext bytes.
// Nonce = 4 zero bytes || 8-byte big-endian chunk index; key is single-use, so counter nonces are safe.
// AAD = "att-v1" || index || isFinal byte, so truncation and reordering fail.
const CHUNK = 64 * 1024;
const TAG = 16;

function nonce(i: number): Uint8Array {
  const n = new Uint8Array(12);
  new DataView(n.buffer).setBigUint64(4, BigInt(i));
  return n;
}
function aad(i: number, final: boolean): Uint8Array {
  const a = new Uint8Array(6 + 8 + 1);
  a.set(new TextEncoder().encode("att-v1"), 0);
  new DataView(a.buffer).setBigUint64(6, BigInt(i));
  a[14] = final ? 1 : 0;
  return a;
}

export async function encryptAttachment(plain: Uint8Array) {
  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["encrypt"]);
  const chunks: Uint8Array[] = [];
  const count = Math.max(1, Math.ceil(plain.length / CHUNK));
  for (let i = 0; i < count; i++) {
    const part = plain.subarray(i * CHUNK, Math.min((i + 1) * CHUNK, plain.length));
    const ct = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce(i), additionalData: aad(i, i === count - 1) }, key, part);
    chunks.push(new Uint8Array(ct));
  }
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const blob = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) { blob.set(c, o); o += c.length; }
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", blob));
  return { blob, key: rawKey, digest, plaintextSize: plain.length };
}

export async function decryptAttachment(
  blob: Uint8Array, rawKey: Uint8Array, expectedDigest: Uint8Array, plaintextSize: number,
): Promise<Uint8Array> {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", blob));
  if (d.length !== expectedDigest.length || d.some((b, i) => b !== expectedDigest[i])) {
    throw new Error("attachment digest mismatch");
  }
  const count = Math.max(1, Math.ceil(plaintextSize / CHUNK));
  const expectedLen = plaintextSize + count * TAG;
  if (blob.length !== expectedLen) throw new Error("attachment length mismatch");
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["decrypt"]);
  const out = new Uint8Array(plaintextSize);
  let inOff = 0, outOff = 0;
  for (let i = 0; i < count; i++) {
    const plainLen = Math.min(CHUNK, plaintextSize - i * CHUNK);
    const ct = blob.subarray(inOff, inOff + plainLen + TAG);
    const pt = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: nonce(i), additionalData: aad(i, i === count - 1) }, key, ct);
    out.set(new Uint8Array(pt), outOff);
    inOff += ct.length; outOff += plainLen;
  }
  return out;
}
```

The digest is sent inside the E2EE message, so the storage provider cannot swap the file. For files larger than memory, apply the same chunk format with streams; the libsodium `secretstream` API is the ready-made alternative in C#, Rust, Go and Python ([[Crypto Libraries - Don't Roll Your Own]]).

## 6. Push notifications without leaking content

| Platform | Pattern |
|---|---|
| iOS (APNs) | Send `mutable-content: 1` with a generic alert ("New message"). A **Notification Service Extension** fetches and decrypts, then rewrites the text. The extension has tight memory and time limits (**unverified**: about 24 MB and 30 s), so keep the crypto store small and shared via an App Group. |
| Android (FCM) | Send a **data-only** high-priority message with no content. The app fetches and decrypts, then shows a local notification. Respect Android's limits on high-priority messages that do not produce a visible notification. |
| Web Push | Payload is encrypted to the browser (RFC 8291), but the push service still sees timing. Send only "sync now". |
| Desktop | Keep a websocket open while running; no third-party push needed. |

Never put the sender name, group name or message preview in the push payload. Apple and Google see it, and push logs are a common subpoena target. See [[Push Notifications and Deep Links]].

## 7. History, backups and new devices

- **No history on new devices** is the honest default (Signal's long-standing behaviour). Offer device-to-device transfer by QR code over a local or relayed encrypted channel.
- **Encrypted cloud backup** of the message database: derive the backup key from a high-entropy recovery code (not the account password), show it once, and test restore. See [[Encrypted Backup Tool Build Guide]] for repository design and [[Password Manager Architecture]] for recovery-key patterns.
- **OS cloud backups** (iCloud device backup, Android Auto Backup) can copy your plaintext database. Exclude the database or keep it encrypted with a key that stays in the Keychain/Keystore with "this device only" access.
- **Disappearing messages:** delete locally on both sides on a timer; the server deletes queued copies at the same horizon. It cannot stop screenshots; say so.

## 8. Abuse, moderation and law

E2EE removes your ability to scan content on the server. Plan:

- **User reporting** that sends the reported messages (decrypted by the reporter's client) to moderators. To stop fake reports, use **message franking**: the sender commits to the plaintext with a key inside the encrypted message; the server stores the commitment; a report reveals the key so the server can verify the plaintext was really sent. Facebook Messenger's secret conversations used this (**unverified** current details).
- **Rate limits and spam signals** on metadata: new accounts messaging many strangers, attachment upload volume, report counts.
- **Blocking** on the client and server.

Law and policy (not legal advice; check current status):

| Region | What applies | Practical effect |
|---|---|---|
| UK | Online Safety Act 2023: Ofcom codes for user-to-user services; s.121 lets Ofcom require "accredited technology" for CSEA content, with the government saying it will not be used until technically feasible (**unverified** current position) | Risk assessments, reporting tools, children's safety duties apply even with E2EE |
| EU | DSA notice-and-action duties; the proposed CSA Regulation ("chat control") was still under negotiation in 2025-2026 (**unverified** status on 2026-12-01); GDPR for metadata | Keep reporting tools; minimise metadata; watch the CSA Regulation |
| US | 18 U.S.C. § 2258A requires providers to report apparent CSAM they become aware of to NCMEC; no general duty to scan; CALEA does not apply to most apps; state laws vary | Reports from users must be handled; preserve metadata on lawful request |
| Everywhere | App store rules on user-generated content (block, report, filter) | Apple 1.2 and Google Play UGC policy require reporting and blocking |

See [[Legal and Ops for Indie Software]] and [[GDPR and Data Protection for Small Apps]].

## 9. Build order

1. Threat model table (section 1) and the protocol choice (section 2).
2. Identity: account keys, device registration, signed device lists, recovery.
3. Key server or MLS delivery service with atomic claims and ordered commits.
4. Client crypto store (SQLite encrypted with a keystore-wrapped key).
5. 1:1 messaging over the library; then groups.
6. Attachments (section 5), then content-free push (section 6).
7. Safety numbers, key-change banners, device list UI.
8. Reporting and blocking; disappearing messages.
9. Backups or device transfer.
10. External review: [[Security Code Review Checklist - Apps That Hold Secrets]] and [[Security Audit Worked Example]].

## What great looks like

- [ ] Protocol comes from a maintained library; no hand-written ratchet, KDF chain or group key agreement.
- [ ] Licence of the library checked against the business model (AGPL vs MIT/Apache).
- [ ] One-time prekeys or KeyPackages claimed atomically; low-stock top-up; last-resort fallback logged.
- [ ] MLS commits ordered per group by the server; clients reject commits for the wrong epoch.
- [ ] Senders encrypt to the **current** device list; stale lists get a 409 and retry.
- [ ] Key changes and new devices are visible to contacts; safety numbers or QR verification exist.
- [ ] Attachments encrypted client-side with fresh keys; digest checked before decrypting.
- [ ] Push payloads contain no names, previews or group titles.
- [ ] Server logs, analytics and crash reports contain no plaintext, keys or ciphertext bodies.
- [ ] Link previews generated by the **sender's** client (or disabled), never by the server.
- [ ] Message queues and metadata have written retention limits enforced by a job.
- [ ] Reporting and blocking work without breaking E2EE.
- [ ] OS backups cannot copy a plaintext message database.
- [ ] Marketing copy matches reality (say what metadata the server sees).

## Worked example 1: 1:1 chat in a mobile app (prekey server in TypeScript + Postgres)

A fitness or study-group mobile app adds private DMs. The team chooses MLS two-member groups on the client (OpenMLS compiled through UniFFI for Kotlin and Swift) so DMs and later group chats share one code path. The server needs KeyPackage storage with an **atomic one-use claim**, per-device queues, and device lists.

### Schema

Not run — check before use.

```sql
-- PostgreSQL 16+
CREATE TABLE devices (
  device_id      uuid PRIMARY KEY,
  user_id        uuid NOT NULL,
  signing_key    bytea NOT NULL,          -- device's MLS signature public key
  added_at       timestamptz NOT NULL DEFAULT now(),
  revoked_at     timestamptz
);
CREATE INDEX ON devices (user_id) WHERE revoked_at IS NULL;

CREATE TABLE key_packages (
  id             bigserial PRIMARY KEY,
  device_id      uuid NOT NULL REFERENCES devices(device_id),
  key_package    bytea NOT NULL,          -- serialized MLS KeyPackage (opaque to server)
  last_resort    boolean NOT NULL DEFAULT false,
  expires_at     timestamptz NOT NULL,
  uploaded_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON key_packages (device_id, last_resort, id);

CREATE TABLE inbox (
  id             bigserial PRIMARY KEY,
  device_id      uuid NOT NULL REFERENCES devices(device_id),
  payload        bytea NOT NULL,          -- ciphertext only
  enqueued_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON inbox (device_id, id);
```

### Atomic claim and enqueue (Hono on Node 22)

Not run — check before use.

```ts
// server.ts — Hono 4 + postgres.js. Auth middleware (not shown) sets c.var.deviceId and c.var.userId.
import { Hono } from "hono";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL!, { max: 10 });
const app = new Hono<{ Variables: { deviceId: string; userId: string } }>();

const MAX_PAYLOAD = 256 * 1024;   // per message; attachments go to object storage
const MAX_BATCH = 100;

// Claim one KeyPackage for each active device of a user. One-use packages are deleted
// atomically; if none are left, the last-resort package is returned but kept.
app.post("/users/:userId/key-packages/claim", async (c) => {
  const target = c.req.param("userId");
  const rows = await sql.begin(async (tx) => {
    const devices = await tx`
      SELECT device_id FROM devices WHERE user_id = ${target} AND revoked_at IS NULL`;
    const out: { deviceId: string; keyPackage: string; lastResort: boolean }[] = [];
    for (const d of devices) {
      const [kp] = await tx`
        DELETE FROM key_packages
        WHERE id = (
          SELECT id FROM key_packages
          WHERE device_id = ${d.device_id} AND last_resort = false AND expires_at > now()
          ORDER BY id
          FOR UPDATE SKIP LOCKED
          LIMIT 1)
        RETURNING key_package, false AS last_resort`;
      const chosen = kp ?? (await tx`
        SELECT key_package, true AS last_resort FROM key_packages
        WHERE device_id = ${d.device_id} AND last_resort = true AND expires_at > now()
        ORDER BY id DESC LIMIT 1`)[0];
      if (chosen) {
        out.push({
          deviceId: d.device_id,
          keyPackage: Buffer.from(chosen.key_package).toString("base64"),
          lastResort: chosen.last_resort,
        });
      }
    }
    return out;
  });
  // Count last-resort use as a signal: someone may be draining packages.
  return c.json({ devices: rows });
});

// Deliver one ciphertext per recipient device. The client must address every active device.
app.post("/messages", async (c) => {
  const body = await c.req.json<{ recipientUserId: string; perDevice: Record<string, string> }>();
  const active = await sql`
    SELECT device_id FROM devices WHERE user_id = ${body.recipientUserId} AND revoked_at IS NULL`;
  const want = new Set(active.map((r) => r.device_id as string));
  const got = new Set(Object.keys(body.perDevice));
  const stale = want.size !== got.size || [...want].some((d) => !got.has(d));
  if (stale) {
    return c.json({ error: "device_list_changed", devices: [...want] }, 409);
  }
  if (got.size > MAX_BATCH) return c.json({ error: "too_many_devices" }, 400);
  const rows = Object.entries(body.perDevice).map(([deviceId, b64]) => {
    const payload = Buffer.from(b64, "base64");
    if (payload.length > MAX_PAYLOAD) throw new Error("payload too large");
    return { device_id: deviceId, payload };
  });
  await sql`INSERT INTO inbox ${sql(rows, "device_id", "payload")}`;
  // Then send a content-free push to each device (not shown).
  return c.body(null, 204);
});

app.get("/inbox", async (c) => {
  const after = Number(c.req.query("after") ?? 0);
  const rows = await sql`
    SELECT id, payload FROM inbox WHERE device_id = ${c.var.deviceId} AND id > ${after}
    ORDER BY id LIMIT 200`;
  return c.json(rows.map((r) => ({ id: Number(r.id), payload: Buffer.from(r.payload).toString("base64") })));
});

app.post("/inbox/ack", async (c) => {
  const { upTo } = await c.req.json<{ upTo: number }>();
  await sql`DELETE FROM inbox WHERE device_id = ${c.var.deviceId} AND id <= ${upTo}`;
  return c.body(null, 204);
});

// Retention job (run hourly): drop unacked messages older than 30 days.
export async function purgeOld() {
  await sql`DELETE FROM inbox WHERE enqueued_at < now() - interval '30 days'`;
}

export default app;
```

What this shows:

- `FOR UPDATE SKIP LOCKED` + `DELETE ... RETURNING` means two senders racing for the last package never get the same one.
- A 409 on a changed device list forces the sender to refresh and re-encrypt, so a newly added device either gets the message or the sender sees the new device (and the UI shows "Sam added a new device").
- The server stores and returns only opaque bytes.

Tests to write ([[Integration Tests with SQLite and Testcontainers]]): 50 concurrent claims against 10 packages give 10 unique packages and 40 last-resort responses; a message to a stale device list returns 409; ack deletes only the caller's rows.

## Worked example 2: group chat for a community or game companion app (MLS commit ordering)

A guild or clan companion app (web + mobile) wants E2EE group chat for up to 500 members. Members join and leave often. With MLS, two admins can create commits for the same epoch at the same time (one adds Alex, one removes Jo). If both are applied by different members, the group forks. The delivery service must pick one.

### Server rule

Accept a commit only if its `epoch` equals the group's current epoch; then increment. Return 409 with the current epoch otherwise. The losing client discards its pending commit, processes the winning one, and retries its change in the new epoch.

Not run — check before use.

```ts
// mls-ds.ts — ordered commit acceptance. The server reads only public framing fields
// that the client also sends in clear: groupId, epoch, senderLeaf, contentType.
import postgres from "postgres";
const sql = postgres(process.env.DATABASE_URL!);

/*
CREATE TABLE mls_groups (group_id bytea PRIMARY KEY, epoch bigint NOT NULL);
CREATE TABLE mls_log (
  group_id bytea NOT NULL, seq bigserial, epoch bigint NOT NULL,
  kind text NOT NULL CHECK (kind IN ('commit','application','proposal')),
  sender_device uuid NOT NULL, body bytea NOT NULL,
  PRIMARY KEY (group_id, seq));
CREATE TABLE mls_members (group_id bytea, device_id uuid, PRIMARY KEY (group_id, device_id));
*/

export type Submit = {
  groupId: Uint8Array; epoch: bigint; kind: "commit" | "application" | "proposal";
  body: Uint8Array; senderDevice: string;
};

export async function submit(m: Submit): Promise<{ ok: true; seq: bigint } | { ok: false; currentEpoch: bigint }> {
  return sql.begin(async (tx) => {
    const [g] = await tx`SELECT epoch FROM mls_groups WHERE group_id = ${m.groupId} FOR UPDATE`;
    if (!g) throw new Error("unknown group");
    const [member] = await tx`
      SELECT 1 FROM mls_members WHERE group_id = ${m.groupId} AND device_id = ${m.senderDevice}`;
    if (!member) throw new Error("not a member");          // server-side membership view
    const current = BigInt(g.epoch);
    if (m.epoch !== current) return { ok: false as const, currentEpoch: current };
    const [row] = await tx`
      INSERT INTO mls_log (group_id, epoch, kind, sender_device, body)
      VALUES (${m.groupId}, ${m.epoch.toString()}, ${m.kind}, ${m.senderDevice}, ${m.body})
      RETURNING seq`;
    if (m.kind === "commit") {
      await tx`UPDATE mls_groups SET epoch = epoch + 1 WHERE group_id = ${m.groupId}`;
      // Membership changes are applied when the client also posts the public add/remove list
      // (signed by the committer) — omitted here; the server's view is advisory only.
    }
    return { ok: true as const, seq: BigInt(row.seq) };
  });
}
```

Client loop (pseudo-steps, library calls vary by OpenMLS version, **unverified** names):

1. `group.add_members(...)` or `group.remove_members(...)` → produces `(commit, welcome?)`; keep as pending.
2. `POST /groups/{id}/commits` with the current epoch.
3. On 201: `group.merge_pending_commit()`, send Welcome to new members.
4. On 409: `group.clear_pending_commit()`, fetch `/since/{seq}`, process the winning commit, decide whether the change is still needed, retry.

Extra rules for this app type:

- **Roles are application data**, not MLS: store "admin" flags in a signed group-info message, and have clients reject commits from non-admins for add/remove (the server checks too, but clients must not trust it).
- **Large groups**: post application messages once per group, not per member; each member's client pulls from the group log. This is why MLS scales better than pairwise Signal sessions for guild chat.
- **Leaving members** must be removed by a commit, otherwise they can still decrypt. Process "left the guild" events by queuing a Remove commit from any online admin.

## Common AI mistakes

| AI-generated mistake | Why it is wrong | Fix |
|---|---|---|
| "Encrypt each message with AES-GCM using a shared group key stored on the server" | Server holds the key: not E2EE; no FS or PCS | Use MLS or Signal Protocol via a library |
| Hand-written Double Ratchet in 200 lines | Subtle bugs (skipped keys, header encryption, DoS via huge skip counts) | Use libsignal, vodozemac or MLS |
| Generates an RSA key per user and encrypts messages to it | No FS; RSA padding errors; no authentication of sender | Use a ratchet protocol |
| Uses one-time prekeys with `SELECT` then `DELETE` in two statements | Race hands the same prekey to two senders | `DELETE ... RETURNING` with `SKIP LOCKED` |
| Puts the message preview in the APNs/FCM payload | Apple/Google and push logs see content | Generic push + client-side decrypt |
| Server generates link previews | Server fetches URLs from "private" messages, leaking them | Sender-side previews or none |
| Ignores device list changes | A malicious server can add a ghost device silently | Signed device lists + visible warnings |
| Stores the decrypted message cache in plain SQLite | Stolen device or OS backup leaks history | SQLCipher or app-level encryption with keystore-wrapped key |
| Applies MLS commits in arrival order on each client | Group forks when two commits race | Server orders commits per epoch |
| Claims "military-grade, zero-knowledge" in marketing | Misleading; metadata is still visible | Precise claims (see [[Selling a Security App]]) |

## FAQ

**Can a small team really ship E2EE chat?** Yes, if the cryptographic protocol comes from a library and the team spends its effort on the server, key lifecycle and UX. Budget an external review before launch.

**Is TLS to my server not enough?** TLS protects the network hop only. With E2EE, a breach of your database or a legal order to your company does not reveal message content.

**Do I need post-quantum protection now?** For long-lived private messages, "harvest now, decrypt later" is the reason Signal and Apple added PQ handshakes. Libraries that support PQ ciphersuites (libsignal does; MLS PQ ciphersuites are being standardised, **unverified** status) let you add it without design changes. See [[Post-Quantum Crypto for App Developers]].

**How do I search encrypted messages?** On the client, over the local decrypted database. Server-side search over E2EE data leaks content.

**What about the web?** Browser clients are harder: the server delivers the JavaScript, so a malicious server can ship code that steals keys. Mitigations: a desktop or mobile app, a browser extension, code transparency or subresource integrity. Say so in your security page.

**Can moderators read reported messages?** Only what the reporting client sends. Message franking lets the server verify a report is genuine.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Prekeys drained by an attacker so every session uses the last-resort key | Rate-limit bundle fetches per requester and per target; alert on last-resort use |
| Out-of-order delivery breaks decryption | Libraries keep bounded skipped keys; keep the server's per-device order stable |
| Client clock used for message order in UI | Use server sequence numbers for order, sender timestamps for display only |
| Reinstall creates a new identity and users ignore the warning | Make the banner calm and specific; offer verification by QR |
| Group members removed in the UI but not by commit | Always issue a Remove commit; test that a removed member cannot decrypt new messages |
| Attachments stored without the digest check | Verify ciphertext digest before decrypting; reject length mismatch |
| Logging middleware captures request bodies | Turn off body logging on message routes |
| Crash reports include decrypted text | Scrub before send; see [[Bug Triage Repro and Crash Dumps]] |
| Notification Service Extension cannot open the crypto store | Shared App Group container and a small, separate session store |
| AGPL library inside a closed SaaS | Check licence before the first line of code |

## Unverified / changes fast

- MLS architecture RFC number (9750) and date; MLS post-quantum ciphersuite status.
- OpenMLS API method names in worked example 2 (they change between minor versions; check the 0.9 book).
- mls-rs current version; MLS adoption details for Discord DAVE, Google Messages, Apple RCS and Wire.
- iOS Notification Service Extension memory and time limits.
- UK Online Safety Act s.121 implementation status; EU CSA Regulation status on 2026-12-01; US state laws on encryption.
- Facebook Messenger message franking current design.
- The SQL, Hono server and MLS delivery-service code were not run. Versions: OpenMLS 0.9.2 and libsignal 0.108.7 / `@signalapp/libsignal-client` 0.108.7 were read from crates.io, GitHub and npm on 2026-12-01.

## Real-world references

- Signal architecture and the PQ ratchet: [[Architecture Case Studies - Desktop, Editors and Security Apps]].
- Open-source messengers to study (Signal clients, Element, Briar; licences first): [[Reference Repos - Mobile Apps]] and [[Reference Repos - Security and Password Apps]].
- RFCs and NIST standards (RFC 9420, FIPS 203): [[Standards, RFCs and Specs Every App Developer Meets]].
- Breaches and their lessons: [[Postmortems - Security Breaches in Password Managers and Auth]].

## Sources

- Signal, "Signal Protocol and Post-Quantum Ratchets" (SPQR, Triple Ratchet, ML-KEM Braid, 2025-10-02): https://signal.org/blog/spqr/ — checked 2026-12-01 via search summary.
- Signal protocol specifications (X3DH, PQXDH, Double Ratchet, Sesame): https://signal.org/docs/ — not re-fetched.
- libsignal releases (v0.108.7, 2026-11-24): https://github.com/signalapp/libsignal/releases — checked 2026-12-01.
- RFC 9420, The Messaging Layer Security (MLS) Protocol: https://www.rfc-editor.org/rfc/rfc9420 — not re-fetched.
- OpenMLS (crates.io 0.9.2; GitHub release openmls-v0.9.0 2026-08-25): https://github.com/openmls/openmls — checked 2026-12-01.
- vodozemac: https://github.com/matrix-org/vodozemac — not re-fetched.
- RFC 8291 Message Encryption for Web Push: https://www.rfc-editor.org/rfc/rfc8291 — not re-fetched.

## Related

- [[Server Sync Design for End-to-End Encrypted Apps]] — E2EE for one user's devices
- [[Secure Sharing and Emergency Access]] — sealing keys to other users
- [[Post-Quantum Crypto for App Developers]]
- [[Crypto Libraries - Don't Roll Your Own]]
- [[Mobile and macOS Client Hardening]] — keystores for the local message database
- [[Encrypted Backup Tool Build Guide]] — encrypted history backups
- [[Metadata Stripping and Privacy Scrubber Build Guide]] — strip photos before sending
- [[Push Notifications and Deep Links]] · [[API Styles and Realtime]]
- [[Security Mistakes, Incidents and Threat Model]] · [[Security Code Review Checklist - Apps That Hold Secrets]]
- [[Selling a Security App]] · [[Security Apps MOC]]
