---
created: 2026-12-01
updated: 2026-12-01
tags: [app-dev, mobile, chat, messaging, realtime, websocket, supabase, moderation]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "How to add 1:1 and group chat to a mobile app in 2026: build vs buy (Stream, Sendbird, CometChat, Ably, Supabase, own WebSocket), a message data model with client IDs and per-conversation sequence numbers, optimistic sending, gap-free reconnects, read receipts, typing indicators, push for offline users, report/block moderation required by the stores, and complete Expo SDK 58 + Supabase and Flutter code."
use-when: ["adding direct messages or group chat to a mobile app", "choosing between a chat SDK (Stream, Sendbird) and building chat on Supabase or your own WebSocket server", "fixing duplicated, missing or out-of-order messages after reconnects", "adding read receipts, unread badges, typing indicators or presence", "meeting App Store and Play rules for user-generated content (report, block, filter)", "sending push notifications for new messages without spamming users"]
stack: [expo, react-native, flutter, supabase, postgres, websocket, react-native-keyboard-controller, flashlist]
level: intermediate
verified: 2026-12-01
---

# In-app Chat and Real-time Messaging in Mobile Apps

> [!summary] TL;DR
> - **Buy if chat is a feature, build if chat is the product's core or the data must stay in your database.** A chat SDK (Stream, Sendbird, CometChat) gives you UI kits, moderation and push in days, but charges per monthly active user and owns your message store. Building on Supabase (Postgres + Realtime) or your own WebSocket server is cheap at small scale and fully yours, but you must build ordering, receipts, push and moderation yourself.
> - **The three rules that prevent 90% of chat bugs:** (1) the client generates a **`client_id` (UUID)** for every message so retries never duplicate; (2) the server assigns a **per-conversation sequence number (`seq`)** so order is unambiguous; (3) on reconnect the client asks **"give me everything after `seq` N"** instead of trusting the live stream.
> - **The socket is not your delivery guarantee.** iOS suspends background apps within seconds and Android Doze cuts the network, so offline users get messages through **push notifications** and a catch-up fetch when the app opens. The live socket is only for "the user is looking at the screen right now".
> - **Stores require safety tools for user-generated content:** a way to **report** messages, **block** users, filter objectionable content, and a published contact for complaints (Apple guideline 1.2; Play's UGC policy). Plan these before submission, not after a rejection.
> - **End-to-end encryption is a separate project.** Use a proven protocol (Signal protocol libraries, or MLS, RFC 9420) and an audited implementation; never invent your own. Most apps (marketplaces, team tools, games) ship server-side encryption at rest plus TLS instead.
> - **Keyboard and list handling make or break the feel:** an inverted list, `react-native-keyboard-controller` (1.24.0, checked 2026-12-01) for the composer, and stable keys from `client_id` so optimistic rows don't flicker when the server confirms them.

## Use this note when
- A product needs buyers and sellers, coaches and clients, teammates, guild members or friends to message each other inside the app.
- Users report "my message sent twice", "messages arrive in the wrong order", "I missed messages while on the train", or "the badge says 3 but nothing is unread".
- An App Review or Play rejection cites missing report/block tools for user content.
- **Read instead:**
  - Server-side realtime transports (WebSocket vs SSE vs long polling, scaling fan-out) → [[API Styles and Realtime]].
  - Push setup (tokens, FCM v1, APNs, channels, deep links into a conversation) → [[Push Notifications and Deep Links]].
  - In-app notification inbox and preference centre on the server → [[Notification System Backend - Inbox, Preferences and Fan-out]].
  - Photo and file attachments (resize, EXIF stripping, presigned uploads) → [[Camera, Photos and Media Uploads in Mobile Apps]].
  - Local cache and outbox patterns in general → [[Offline-first and Sync]].
  - AI chatbots (talking to a model, not to people) → [[Building with AI]].
  - Discord-style community chat on Discord itself → [[Discord Bots Build Guide]].

## Build vs buy

| Option | What you get | What it costs you | Pick when |
|---|---|---|---|
| **Stream Chat** (`stream-chat-expo` 10.3.0, `stream_chat_flutter`) | Full UI kit (lists, composer, reactions, threads), offline cache, push, moderation dashboard | Per-MAU pricing after a free tier (**unverified**, check the pricing page); proprietary licence; data lives on Stream | Chat is a feature in a marketplace, coaching or social app and you want it in a week |
| **Sendbird / CometChat** | Similar: UI kits, moderation, calls add-ons | Per-MAU pricing (**unverified**); vendor lock-in | Same as Stream; compare UI kits for your framework |
| **Ably / Pusher / PubNub** | Managed pub/sub, presence, history; no chat UI | Per-message or per-connection pricing (**unverified**) | You want to own the chat logic and DB but not run sockets |
| **Firebase (Firestore listeners)** | Realtime document listeners, offline cache built in | Read-heavy pricing grows with group size and scroll-back | Already on Firebase, small groups |
| **Supabase (Postgres + Realtime)** | Postgres tables with RLS, Realtime `postgres_changes` and Broadcast/Presence channels | You build ordering, receipts, push, moderation | Already on Supabase; want SQL access to messages |
| **Own WebSocket server** (Node `ws`, ASP.NET Core SignalR, Go, Elixir Phoenix) | Total control, lowest unit cost at scale | You run and scale stateful servers, reconnect logic, fan-out | Chat is the product, or you have unusual needs (game lobbies, very large rooms) |
| **Matrix (self-hosted homeserver)** | Federated open protocol, E2EE via Olm/Megolm, SDKs | Operational weight; protocol complexity | Privacy-first or federated product |

### Decision guide

| If… | Then… |
|---|---|
| Chat is a support feature and the team is 1–3 people | Buy (Stream/Sendbird/CometChat). Budget the per-MAU bill in your LTV maths ([[Monetisation and Payments]]) |
| You must keep messages in your own database (B2B, compliance, data residency) | Build on Supabase/Postgres or your own server |
| Messages must be unreadable to you (E2EE) | Matrix or a Signal-protocol library; budget a security review |
| Groups are huge (1,000+ members, live events) | Treat as broadcast: separate "announcement" channels, sampled typing indicators, no per-member read receipts |
| Users are children or the app is a game | Prefer preset/quick-chat phrases and strong filtering; see [[Designing for Children and Teens - Developmental Psychology]] and the age-rating section of [[Shipping to the App Stores]] |
| You only need "contact the seller" once | Consider email relay or an in-app ticket instead of a full chat system |

## The data model

Four tables cover 1:1 and group chat. The important columns are the ones that make retries safe and order unambiguous.

| Table | Key columns | Why |
|---|---|---|
| `conversations` | `id`, `kind` (`direct`/`group`), `title`, `last_seq`, `last_message_at` | `last_seq` is the per-conversation counter; `last_message_at` sorts the inbox |
| `conversation_members` | `conversation_id`, `user_id`, `role`, `last_read_seq`, `muted_until`, `joined_at` | Read state is one number per member, not one row per message |
| `messages` | `id`, `conversation_id`, `seq`, `client_id`, `sender_id`, `body`, `kind`, `attachment_path`, `created_at`, `edited_at`, `deleted_at` | `(conversation_id, seq)` unique gives order; `(sender_id, client_id)` unique gives idempotency |
| `blocks` / `reports` | `blocker_id`, `blocked_id`; `reporter_id`, `message_id`, `reason`, `status` | Required by store UGC rules |

**Why a sequence number and not `created_at`?** Device clocks are wrong, two messages can share a millisecond, and server timestamps from different instances can interleave. A per-conversation integer assigned inside one transaction is strictly ordered and makes "what did I miss?" a single query: `where seq > :last_seen`.

**Why `last_read_seq` instead of a `read` flag per message?** A group of 50 people reading 1,000 messages would be 50,000 rows. One integer per member gives unread counts (`last_seq - last_read_seq`) and "seen by" lists (members with `last_read_seq >= message.seq`).

### Supabase schema with RLS (Postgres 15+)

Not run — check before use.

```sql
-- conversations and membership
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct','group')),
  title text,
  last_seq bigint not null default 0,
  last_message_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('member','admin')),
  last_read_seq bigint not null default 0,
  muted_until timestamptz,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  seq bigint not null,
  client_id uuid not null,
  sender_id uuid not null references auth.users(id),
  kind text not null default 'text' check (kind in ('text','image','system')),
  body text check (char_length(body) <= 4000),
  attachment_path text,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  unique (conversation_id, seq),
  unique (sender_id, client_id)
);
create index messages_conv_seq on public.messages (conversation_id, seq desc);

create table public.blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id),
  message_id uuid not null references public.messages(id),
  reason text not null check (reason in ('spam','harassment','sexual','violence','self_harm','other')),
  note text check (char_length(note) <= 1000),
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  created_at timestamptz not null default now()
);

-- helper: is the current user a member? security definer avoids RLS recursion
create or replace function public.is_member(conv uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from conversation_members
                 where conversation_id = conv and user_id = auth.uid());
$$;

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

create policy "members read conversations" on public.conversations
  for select using (public.is_member(id));
create policy "members read membership" on public.conversation_members
  for select using (public.is_member(conversation_id));
create policy "member updates own read state" on public.conversation_members
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "members read messages" on public.messages
  for select using (public.is_member(conversation_id));
-- no insert policy on messages: inserts go through send_message() below
create policy "own blocks" on public.blocks
  for all using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());
create policy "file reports" on public.reports
  for insert with check (reporter_id = auth.uid());
```

### Sending through one function (idempotent, ordered, block-aware)

Not run — check before use.

```sql
create or replace function public.send_message(
  p_conversation_id uuid, p_client_id uuid, p_body text,
  p_kind text default 'text', p_attachment_path text default null)
returns public.messages
language plpgsql security definer set search_path = public as $$
declare
  v_existing public.messages;
  v_seq bigint;
  v_msg public.messages;
begin
  if not public.is_member(p_conversation_id) then
    raise exception 'not a member' using errcode = '42501';
  end if;

  -- idempotency: a retry with the same client_id returns the original row
  select * into v_existing from messages
   where sender_id = auth.uid() and client_id = p_client_id;
  if found then return v_existing; end if;

  -- in a direct chat, refuse if either side blocked the other
  if exists (
    select 1 from conversations c
    join conversation_members m on m.conversation_id = c.id and m.user_id <> auth.uid()
    join blocks b on (b.blocker_id = m.user_id and b.blocked_id = auth.uid())
                  or (b.blocker_id = auth.uid() and b.blocked_id = m.user_id)
    where c.id = p_conversation_id and c.kind = 'direct') then
    raise exception 'blocked' using errcode = 'P0001';
  end if;

  -- row lock on the conversation serialises seq assignment
  update conversations
     set last_seq = last_seq + 1, last_message_at = now()
   where id = p_conversation_id
  returning last_seq into v_seq;

  insert into messages (conversation_id, seq, client_id, sender_id, kind, body, attachment_path)
  values (p_conversation_id, v_seq, p_client_id, auth.uid(), p_kind, p_body, p_attachment_path)
  returning * into v_msg;

  -- the sender has read their own message
  update conversation_members set last_read_seq = v_seq
   where conversation_id = p_conversation_id and user_id = auth.uid();

  return v_msg;
end $$;

grant execute on function public.send_message to authenticated;
```

The `update ... returning` takes a row lock on the conversation, so two concurrent senders get `seq` 41 and 42, never both 41. For very busy rooms (hundreds of messages per second) that lock becomes a hotspot; at that scale move to a dedicated chat server or a per-room actor (Elixir/Orleans/Durable Objects).

## The delivery pipeline

```mermaid
sequenceDiagram
    participant A as Sender app
    participant S as Server (send_message)
    participant R as Realtime channel
    participant B as Recipient app (open)
    participant P as Push (APNs/FCM)
    participant C as Recipient app (closed)
    A->>A: insert row locally, status=sending, client_id=uuid
    A->>S: send_message(conv, client_id, body)
    S->>S: assign seq, store
    S-->>A: row with seq (status=sent)
    S->>R: new message event
    R-->>B: event (dedupe by id / client_id)
    S->>P: notify members not active in this chat
    P-->>C: notification
    C->>S: on open: fetch messages where seq > last_seen
```

### Message states on the client

| State | Shown as | Moves to |
|---|---|---|
| `sending` | Grey, clock icon | `sent` on server reply; `failed` after retries |
| `sent` | One tick / normal colour | `delivered`/`read` (optional) |
| `failed` | Red "Not sent. Tap to retry" | `sending` on tap (same `client_id`) |
| `read` | "Seen" under the last message, or avatars | — |

Keep `failed` messages in the outbox across app restarts. A user who wrote a long message on a train expects it to still be there.

## Realtime: connect, catch up, stay correct

1. **On screen focus:** load the newest page from the local cache instantly, then fetch from the server `where seq > max_local_seq` (catch-up), then subscribe to live events.
2. **On each live event:** if `event.seq == max_local_seq + 1`, append. If it is larger, there is a gap: fetch the missing range. If it is smaller or equal, it is a duplicate: ignore (or update an edited row).
3. **On reconnect** (network change, app foregrounded): run the catch-up fetch again before trusting live events.
4. **On background:** unsubscribe or let the OS drop the socket. Do not try to keep sockets alive in the background on iOS; rely on push.

### Expo SDK 58 + supabase-js: the conversation hook

Not run — check before use. Assumes a configured `supabase` client ([[Backend Services and Auth]]) and a local cache module.

```tsx
// src/chat/useConversation.ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Crypto from 'expo-crypto';
import { supabase } from '../lib/supabase';

export type ChatMessage = {
  id?: string;
  client_id: string;
  conversation_id: string;
  seq?: number;
  sender_id: string;
  body: string;
  kind: 'text' | 'image' | 'system';
  created_at: string;
  status: 'sending' | 'sent' | 'failed';
};

const PAGE = 50;

export function useConversation(conversationId: string, myUserId: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]); // newest first (inverted list)
  const maxSeq = useRef(0);

  const merge = useCallback((incoming: ChatMessage[]) => {
    setMessages(prev => {
      const byKey = new Map(prev.map(m => [m.client_id, m]));
      for (const m of incoming) {
        byKey.set(m.client_id, { ...byKey.get(m.client_id), ...m, status: m.status ?? 'sent' });
        if (m.seq && m.seq > maxSeq.current) maxSeq.current = m.seq;
      }
      // sent messages by seq desc, then pending ones on top in creation order
      return [...byKey.values()].sort((a, b) => {
        if (!a.seq && !b.seq) return b.created_at.localeCompare(a.created_at);
        if (!a.seq) return -1;
        if (!b.seq) return 1;
        return b.seq - a.seq;
      });
    });
  }, []);

  const catchUp = useCallback(async () => {
    const { data, error } = await supabase
      .from('messages')
      .select('id, client_id, conversation_id, seq, sender_id, body, kind, created_at')
      .eq('conversation_id', conversationId)
      .gt('seq', maxSeq.current)
      .order('seq', { ascending: true })
      .limit(500);
    if (!error && data) merge(data.map(d => ({ ...d, status: 'sent' as const })));
  }, [conversationId, merge]);

  const loadOlder = useCallback(async () => {
    const oldest = messages.filter(m => m.seq).at(-1)?.seq;
    if (oldest === 1) return;
    let q = supabase
      .from('messages')
      .select('id, client_id, conversation_id, seq, sender_id, body, kind, created_at')
      .eq('conversation_id', conversationId)
      .order('seq', { ascending: false })
      .limit(PAGE);
    if (oldest) q = q.lt('seq', oldest);
    const { data } = await q;
    if (data) merge(data.map(d => ({ ...d, status: 'sent' as const })));
  }, [conversationId, messages, merge]);

  useEffect(() => {
    let channel = subscribe();
    loadOlder().then(catchUp);

    function subscribe() {
      return supabase
        .channel(`conv:${conversationId}`)
        .on('postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
          payload => {
            const m = payload.new as ChatMessage;
            if (m.seq! > maxSeq.current + 1) catchUp(); // gap: fetch the range
            merge([{ ...m, status: 'sent' }]);
          })
        .subscribe(status => {
          if (status === 'SUBSCRIBED') catchUp(); // events may have been missed while joining
        });
    }

    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        supabase.removeChannel(channel);
        channel = subscribe();
      } else if (state === 'background') {
        supabase.removeChannel(channel);
      }
    });
    return () => { sub.remove(); supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  const send = useCallback(async (body: string, retryOf?: ChatMessage) => {
    const draft: ChatMessage = retryOf ?? {
      client_id: Crypto.randomUUID(),
      conversation_id: conversationId,
      sender_id: myUserId,
      body: body.trim(),
      kind: 'text',
      created_at: new Date().toISOString(),
      status: 'sending',
    };
    merge([{ ...draft, status: 'sending' }]);
    // persist draft to the local outbox here so it survives restarts
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data, error } = await supabase.rpc('send_message', {
        p_conversation_id: conversationId,
        p_client_id: draft.client_id,
        p_body: draft.body,
      });
      if (!error && data) { merge([{ ...(data as ChatMessage), status: 'sent' }]); return; }
      if (error?.code === '42501' || error?.message === 'blocked') break; // don't retry permission errors
      await new Promise(r => setTimeout(r, 500 * 2 ** attempt));
    }
    merge([{ ...draft, status: 'failed' }]);
  }, [conversationId, myUserId, merge]);

  const markRead = useCallback(async () => {
    if (!maxSeq.current) return;
    await supabase.from('conversation_members')
      .update({ last_read_seq: maxSeq.current })
      .eq('conversation_id', conversationId)
      .eq('user_id', myUserId)
      .lt('last_read_seq', maxSeq.current);
  }, [conversationId, myUserId]);

  return { messages, send, loadOlder, markRead };
}
```

Notes on this hook:
- The list key is `client_id`, so the optimistic row and the confirmed row are the same React element; no flicker, no duplicate.
- `postgres_changes` respects RLS but each change is checked per subscriber, which Supabase documents as a scaling limit for large audiences. For big rooms, Supabase suggests Broadcast (including database-triggered broadcast) instead; check the current Realtime docs (**unverified** wording, checked from memory, 2026-12).
- Mark read only when the newest message is actually visible (list `onViewableItemsChanged`), and debounce to one write every few seconds.

### The chat screen: inverted list and keyboard

Not run — check before use. `react-native-keyboard-controller` needs a development build (not Expo Go) and `KeyboardProvider` at the app root.

```tsx
// src/chat/ChatScreen.tsx
import { useState } from 'react';
import { Pressable, Text, TextInput, View, StyleSheet } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useConversation, ChatMessage } from './useConversation';

export function ChatScreen({ conversationId, me }: { conversationId: string; me: string }) {
  const { messages, send, loadOlder, markRead } = useConversation(conversationId, me);
  const [text, setText] = useState('');
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1 }}>
      <FlashList
        data={messages}
        inverted
        keyExtractor={m => m.client_id}
        renderItem={({ item }) => <Bubble m={item} mine={item.sender_id === me} onRetry={() => send(item.body, item)} />}
        onEndReached={loadOlder}
        onEndReachedThreshold={0.5}
        onViewableItemsChanged={({ viewableItems }) => {
          if (viewableItems.some(v => v.index === 0)) markRead();
        }}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingVertical: 8 }}
      />
      <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }}>
        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 8) }]}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Message"
            multiline
            maxLength={4000}
            accessibilityLabel="Message"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send"
            disabled={!text.trim()}
            onPress={() => { send(text); setText(''); }}
            style={styles.send}
          >
            <Text style={{ color: text.trim() ? '#1D4ED8' : '#9CA3AF', fontWeight: '600' }}>Send</Text>
          </Pressable>
        </View>
      </KeyboardStickyView>
    </View>
  );
}

function Bubble({ m, mine, onRetry }: { m: ChatMessage; mine: boolean; onRetry: () => void }) {
  return (
    <View style={[styles.bubble, mine ? styles.mine : styles.theirs, m.status === 'sending' && { opacity: 0.6 }]}>
      <Text selectable>{m.body}</Text>
      {m.status === 'failed' && (
        <Pressable onPress={onRetry} accessibilityRole="button">
          <Text style={{ color: '#B91C1C', marginTop: 4 }}>Not sent. Tap to retry</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  composer: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 8, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#D1D5DB', backgroundColor: 'white' },
  input: { flex: 1, maxHeight: 120, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: '#F3F4F6' },
  send: { paddingHorizontal: 12, paddingVertical: 10 },
  bubble: { maxWidth: '80%', marginHorizontal: 12, marginVertical: 3, padding: 10, borderRadius: 16 },
  mine: { alignSelf: 'flex-end', backgroundColor: '#DBEAFE' },
  theirs: { alignSelf: 'flex-start', backgroundColor: '#F3F4F6' },
});
```

For keyboard details (sticky composer vs scroll view, Android `adjustResize`, edge-to-edge) see [[Mobile Forms, Keyboard Handling and Autofill]].

### Flutter equivalent (supabase_flutter + flutter_chat_ui)

Not run — check before use. `flutter_chat_ui` 2.12.0 (2026-09-12) provides the list and composer; the data layer is yours.

```dart
// lib/chat/conversation_controller.dart
import 'dart:async';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:uuid/uuid.dart';

class Msg {
  Msg({required this.clientId, required this.body, required this.senderId, this.seq, this.status = 'sent'});
  final String clientId; final String body; final String senderId; final int? seq; final String status;
  factory Msg.fromRow(Map<String, dynamic> r) =>
      Msg(clientId: r['client_id'], body: r['body'] ?? '', senderId: r['sender_id'], seq: r['seq']);
}

class ConversationController {
  ConversationController(this.conversationId);
  final String conversationId;
  final _db = Supabase.instance.client;
  final _byClientId = <String, Msg>{};
  final _out = StreamController<List<Msg>>.broadcast();
  RealtimeChannel? _channel;
  int _maxSeq = 0;

  Stream<List<Msg>> get messages => _out.stream;

  void _merge(Iterable<Msg> list) {
    for (final m in list) {
      _byClientId[m.clientId] = m;
      if ((m.seq ?? 0) > _maxSeq) _maxSeq = m.seq!;
    }
    final sorted = _byClientId.values.toList()
      ..sort((a, b) => (b.seq ?? 1 << 62).compareTo(a.seq ?? 1 << 62));
    _out.add(sorted);
  }

  Future<void> catchUp() async {
    final rows = await _db.from('messages').select()
        .eq('conversation_id', conversationId).gt('seq', _maxSeq)
        .order('seq', ascending: true).limit(500);
    _merge(rows.map(Msg.fromRow));
  }

  void start() {
    _channel = _db.channel('conv:$conversationId')
      .onPostgresChanges(
        event: PostgresChangeEvent.insert, schema: 'public', table: 'messages',
        filter: PostgresChangeFilter(type: PostgresChangeFilterType.eq, column: 'conversation_id', value: conversationId),
        callback: (p) {
          final m = Msg.fromRow(p.newRecord);
          if ((m.seq ?? 0) > _maxSeq + 1) catchUp();
          _merge([m]);
        })
      .subscribe((status, _) { if (status == RealtimeSubscribeStatus.subscribed) catchUp(); });
  }

  Future<void> send(String body, String me, {String? clientId}) async {
    final id = clientId ?? const Uuid().v4();
    _merge([Msg(clientId: id, body: body, senderId: me, status: 'sending')]);
    try {
      final row = await _db.rpc('send_message', params: {
        'p_conversation_id': conversationId, 'p_client_id': id, 'p_body': body});
      _merge([Msg.fromRow(row as Map<String, dynamic>)]);
    } catch (_) {
      _merge([Msg(clientId: id, body: body, senderId: me, status: 'failed')]);
    }
  }

  Future<void> dispose() async { if (_channel != null) await _db.removeChannel(_channel!); await _out.close(); }
}
```

Call `start()` in `initState`, restart on `AppLifecycleState.resumed`, and remove the channel on `paused`.

## Typing indicators and presence

- **Typing** is ephemeral: never store it. Send a broadcast event (`{ userId, typing: true }`) at most every 3 seconds while the user types, and expire it on the receiver after 5 seconds without a refresh. In Supabase use a Broadcast channel (`channel.send({ type: 'broadcast', event: 'typing', payload })`); with your own server, a non-persisted socket message.
- **Presence** ("online now", "last seen") is privacy-sensitive. Make it opt-out at least, and show coarse values ("active today") rather than exact times. Supabase Presence and Ably presence track who is subscribed.
- **Large groups:** show "Several people are typing" and stop sending typing events above ~50 members.

Not run — check before use.

```ts
// typing indicator with Supabase Broadcast
const typingChannel = supabase.channel(`typing:${conversationId}`, { config: { broadcast: { self: false } } });
const typers = new Map<string, number>(); // userId -> expiry ms

typingChannel
  .on('broadcast', { event: 'typing' }, ({ payload }) => {
    typers.set(payload.userId, Date.now() + 5000);
  })
  .subscribe();

let lastSent = 0;
export function onComposerChange(myUserId: string) {
  const now = Date.now();
  if (now - lastSent > 3000) {
    lastSent = now;
    typingChannel.send({ type: 'broadcast', event: 'typing', payload: { userId: myUserId } });
  }
}

export function currentTypers(): string[] {
  const now = Date.now();
  return [...typers].filter(([, exp]) => exp > now).map(([id]) => id);
}
```

## Unread counts and the inbox

- Inbox query: conversations the user belongs to, ordered by `last_message_at desc`, with `unread = last_seq - last_read_seq` (cap the display at "99+").
- App icon badge = number of conversations with unread messages (or total unread). Set it from the push payload (`badge` on iOS) and recompute on app open.
- Muted conversations: count separately or not at all; never push.
- Not run — check before use:

```sql
create or replace view public.my_inbox with (security_invoker = true) as
select c.id, c.kind, c.title, c.last_message_at,
       greatest(c.last_seq - m.last_read_seq, 0) as unread,
       (m.muted_until is not null and m.muted_until > now()) as muted
from conversations c
join conversation_members m on m.conversation_id = c.id and m.user_id = auth.uid();
```

## Push notifications for messages

| Rule | Why |
|---|---|
| Only push members who are **not currently viewing** that conversation | Track "active conversation" via presence or a short-lived `viewing_until` column |
| **Collapse** per conversation (`apns-collapse-id`, Android notification `tag`) | Ten messages become one updating notification, not ten |
| Respect **mute** and **quiet hours** | The fastest route to "notifications off" is a noisy group |
| Put **no message text** in the push for sensitive apps | Lock screens are public; offer "Show previews" as a setting |
| Deep link to the conversation and catch up on open | Push payloads can be dropped or arrive out of order |
| Group notifications by conversation (Android `setGroup`, iOS `thread-id`) | Readable notification shade |
| Consider iOS **communication notifications** (sender avatar, Focus breakthrough) | Requires an `INSendMessageIntent` donation and a Notification Service Extension (**unverified** current requirements; check Apple's "Communication notifications" docs) |

Send pushes from a database trigger → queue → worker (Edge Function or your backend), never from the client. Fan-out details and preference storage: [[Notification System Backend - Inbox, Preferences and Fan-out]]. Token handling: [[Push Notifications and Deep Links]].

## Safety, moderation and store rules

Chat is user-generated content. Both stores expect:

| Requirement | Apple (guideline 1.2, checked from memory 2026-12) | Google Play (UGC policy) | How to build it |
|---|---|---|---|
| Filter objectionable content | "A method for filtering objectionable material" | Moderation required, in-app | Server-side word/URL filter + optional ML moderation on send |
| Report | "A mechanism to report offensive content and timely responses" | In-app reporting | Long-press → Report → reason → `reports` row → admin queue |
| Block | "The ability to block abusive users" | In-app blocking | `blocks` table enforced in `send_message` and in inbox queries |
| Contact info | Published contact for users | Terms that define objectionable content | Support email in app and listing |
| Age gating for adult content | Restricted | Restricted | Don't allow adult chat in general-audience apps |

Treat the table as a summary; re-read the current guideline text before submission ([[Shipping to the App Stores]], [[Platform Policies and Guidelines Directory]]).

### Law by region (summary, not legal advice)

| Region | What applies to in-app chat |
|---|---|
| **UK** | Online Safety Act 2023: user-to-user services must assess and mitigate illegal-content risks, with stronger duties where children are likely users; Ofcom codes set expectations (**check current Ofcom codes and deadlines**) |
| **EU** | Digital Services Act: hosting services need notice-and-action (report) mechanisms and statements of reasons when removing content; GDPR applies to messages as personal data |
| **US** | Section 230 broadly shields platforms for third-party content; COPPA applies if you knowingly collect data from under-13s; state age-verification laws are changing quickly |

Retention: decide how long messages are kept, how account deletion removes or anonymises them ([[Backend Services and Auth]] covers in-app deletion), and how you answer data-access requests ([[GDPR and Data Protection for Small Apps]]).

### Practical moderation pipeline

1. **On send:** length limits, rate limit per user (for example 20 messages/minute, 3 new conversations/hour for new accounts), link and invite-spam checks, a block-list filter.
2. **Optional ML check:** a moderation model or API on text and images; hold flagged messages as `pending` rather than silently dropping.
3. **Report queue:** an admin page listing reports with context (the reported message plus a few before and after). See [[Admin Back-Office]].
4. **Actions:** hide message, mute user, ban user, all logged ([[Audit Logs and Activity Feeds for B2B Apps]] for the pattern).
5. **New-account limits:** no links or images for the first 24 hours stops most spam waves.

## End-to-end encryption: when and how

| Question | If yes |
|---|---|
| Is the selling point "we cannot read your messages"? | E2EE is required |
| Do you need server-side search, moderation of content, or AI summaries? | E2EE makes these hard or impossible; choose deliberately |
| Is it a marketplace, support or team tool? | Usually TLS + encryption at rest is enough |

If you go E2EE: use the Signal protocol (libsignal) or MLS (RFC 9420, for groups) through a maintained library, handle multi-device key management, key verification (safety numbers), and backups that don't leak keys. Reporting still works if the reporter's client uploads the reported messages. Design guidance: [[Server Sync Design for End-to-End Encrypted Apps]].

## Testing chat

| Test | How |
|---|---|
| Idempotency | Call `send_message` twice with the same `client_id`; expect one row |
| Ordering under concurrency | 20 parallel sends; expect `seq` 1..20 with no gaps or duplicates (pgTAP or an integration test) |
| Gap recovery | Drop the socket, insert 5 messages from another user, reconnect; expect all 5 in order |
| Offline send | Airplane mode, send 3 messages, restart app, go online; expect 3 delivered once each |
| Block | Blocked user's `send_message` fails; inbox hides blocked user |
| RLS | A non-member cannot select messages (see pgTAP examples in [[Backend Services and Auth]]) |
| UI | Maestro flow: open chat, send, see "sent" state; screen reader labels on bubbles and Send ([[Mobile Testing in Depth]]) |
| Load | Simulate a busy room before launch day if you expect large groups |

## Checklist
- [ ] `client_id` on every message; unique `(sender_id, client_id)`.
- [ ] Server-assigned per-conversation `seq`; catch-up fetch on focus, subscribe, gap and reconnect.
- [ ] Outbox survives app restart; failed messages show retry.
- [ ] Read state as `last_read_seq`; unread badge matches the inbox.
- [ ] Push only to members not viewing; collapsed per conversation; mute respected; previews optional.
- [ ] Report, block and a filter exist before store submission; admin queue reviewed daily.
- [ ] Rate limits and new-account restrictions.
- [ ] Retention and deletion rules written down; account deletion handles messages.
- [ ] Accessibility: bubbles readable by VoiceOver/TalkBack with sender and time; composer labelled; dynamic type.
- [ ] Load-tested the busiest room size you expect.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Correctness | No duplicates or reorders after 100 forced disconnects in a soak test |
| Speed | Own message appears instantly (optimistic); others' messages appear in under 1 s on a good connection |
| Offline | Messages typed offline send automatically when back online, once |
| Notifications | One updating notification per conversation; tapping opens the right chat at the newest message |
| Safety | Report and block reachable in two taps from any message or profile |
| Feel | Keyboard never covers the composer; list doesn't jump when older pages load; long messages wrap and are selectable |
| Accessibility | Each bubble announces sender, message and time; new incoming messages are not auto-announced while the user types |

## Worked example: buyer–seller chat in a marketplace app (Expo + Supabase)

**Context:** a second-hand gear marketplace built with Expo SDK 58 and Supabase. Buyers message sellers about a listing. Volume is modest (thousands of conversations, rarely more than two members).

1. **Decision:** build on Supabase. Messages must link to listings and orders in the same database, and a per-MAU chat bill would exceed the app's margin.
2. **Schema:** the tables above plus `conversations.listing_id`. A unique index on `(listing_id, buyer_id)` stops duplicate threads: "Message seller" opens the existing conversation if there is one.
3. **Create conversation:** an RPC `start_listing_chat(listing_id)` creates the conversation and both memberships in one transaction, and refuses if the seller blocked the buyer.
4. **Client:** `useConversation` + `ChatScreen` from this note. The listing card is pinned above the list; a "Make offer" button sends a `kind = 'system'` message created server-side, so offers can't be forged.
5. **Safety:** links blocked in the first 24 hours of an account; messages containing phone numbers or "pay outside the app" phrases get a warning banner (common scam vector), not a block. Report reasons include "scam".
6. **Push:** trigger on `messages` insert → queue table → Edge Function sends via Expo push to members not viewing; collapse ID = conversation ID; title "New message about *Listing title*"; no body preview by default.
7. **Results to check:** time to first reply, percentage of conversations reported, and spam accounts per day in the admin dashboard.

**What went wrong in testing:** messages appeared twice on Android after unlocking the phone. Cause: the hook subscribed again on `active` without removing the old channel. Fix: remove the channel on `background` and before resubscribing (as in the hook above).

## Worked example 2: guild chat in a Flutter mobile game with strong safety defaults

**Context:** a Flutter strategy game for ages 13+ wants guild chat (up to 50 members) and quick-chat phrases in matches.

1. **Two channels of communication:** in matches, only **preset quick-chat phrases** ("Attack left", "Well played") sent as phrase IDs. No free text means no moderation load and no harassment between strangers. Free text exists only in guilds, which players choose to join.
2. **Backend:** the game already uses its own Go backend with WebSockets for lobbies ([[Game Backends beyond Roblox]]), so guild chat reuses the same socket service: messages stored in Postgres with `seq` per guild, same idempotency rule.
3. **Filtering:** server-side profanity filter with per-language lists, a "family-friendly" toggle that is on by default, and an ML moderation check for messages from accounts younger than 7 days. Usernames are filtered too.
4. **Controls:** block (hides their messages everywhere), report (with the last 20 messages attached for context), guild officers can mute members for 1 hour/24 hours.
5. **Rate limits:** 1 message per second, 30 per minute; repeated identical messages collapse.
6. **Push:** guild chat never pushes by default (only @mentions and "guild war starting"). Players can opt in.
7. **Regional notes:** for UK users the team documents an Online Safety Act risk assessment; for EU users report handling includes a statement of reasons when content is removed; US COPPA is avoided by not allowing under-13 accounts (age gate at sign-up). See [[Shipping to the App Stores]] for store age-rating questionnaires (chat raises the rating).
8. **Client:** `flutter_chat_ui` for the list; the composer disabled with "Chat available after level 5" for brand-new players to reduce throwaway-account spam.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Ordering messages by client `created_at` | Order by server-assigned `seq` (or server timestamp + id tie-break) |
| Inserting directly into `messages` from the client with no idempotency key | Send through an RPC with `client_id` and a unique constraint |
| Trusting the realtime stream alone | Catch-up fetch on subscribe, on gaps and on reconnect |
| Keeping a socket open in the background "to receive messages" | Push for offline users; reconnect on foreground |
| A `read` boolean per message per user | `last_read_seq` per member |
| Using array index as list key | Use `client_id` so optimistic and confirmed rows match |
| Re-subscribing on every render | Subscribe in an effect keyed by conversation ID; clean up |
| Sending a push for every message in an active group | Skip active viewers, collapse per conversation, respect mute |
| Forgetting report/block until App Review rejects | Build them in v1 |
| Rolling a custom encryption scheme and calling it E2EE | Use libsignal or MLS via a maintained library, or don't claim E2EE |
| Typing events stored in the database | Ephemeral broadcast only, throttled |

## FAQ

**Can I use Firestore for chat?** Yes, for small groups. Watch read costs: each listener re-read and each scroll-back page is billed per document. Use a per-conversation subcollection, a server-set `seq`, and limit queries.

**How many messages should I load at once?** 30–50 per page, newest first, with an inverted list. Prefetch the next page when the user is halfway up.

**Should I show "delivered" ticks?** Only if you can measure delivery honestly (the recipient's app acknowledged). Many apps show just "sent" and "seen".

**How do I handle edits and deletes?** Keep the row; set `edited_at` or `deleted_at` and send an update event. Show "Message deleted" to keep the thread readable. Keep the original for moderation for a defined period if your policy says so.

**What about voice and video calls?** Separate stack (WebRTC via LiveKit, Agora, Daily, Twilio). Signal calls through the chat channel; don't route media through your chat server.

**Do I need a separate chat server once I'm big?** When one Postgres row lock per message becomes a bottleneck, or you need tens of thousands of concurrent sockets, move send/fan-out to a dedicated service and keep Postgres as the store.

**How do I search messages?** Postgres full-text search on `body` for small apps; a search engine for large ones ([[Search and Analytics at Scale]]). Not possible server-side with E2EE.

## Pitfalls
- **Clock skew sorting.** A phone set to the wrong year puts its messages at the top. Never sort by client time.
- **Join race.** Messages sent between your initial fetch and the subscription becoming live are lost. Always catch up after `SUBSCRIBED`.
- **Ghost unread badges.** Marking read on screen open rather than when the newest message is visible, or forgetting to mark your own sent messages as read.
- **Notification storms.** A 200-member group with push per message. Default large groups to mentions only.
- **Blocked users still visible.** Enforce blocks on the server (send) and in queries (inbox, member lists), not only by hiding in the UI.
- **Attachments bypassing moderation.** Images need the same filter and report path as text ([[Camera, Photos and Media Uploads in Mobile Apps]]).
- **Leaking previews.** Message text in push payloads for health, finance or dating apps; make previews opt-in.

## Unverified / changes fast
- Chat SDK pricing (Stream, Sendbird, CometChat, Ably, PubNub) was **not checked**; all are per-MAU or per-message and change often.
- `stream-chat-expo` 10.3.0, `react-native-keyboard-controller` 1.24.0, `flutter_chat_ui` 2.12.0, `@legendapp/list` 3.9.2 are from the npm/pub registries on 2026-12-01.
- Supabase's guidance on `postgres_changes` scaling vs Broadcast-from-database: from memory, **verify** in current Realtime docs.
- Apple guideline 1.2 wording and Play UGC policy wording: summarised from memory; re-read before submission.
- iOS communication-notification requirements: **unverified** for iOS 26.
- UK Ofcom code deadlines and EU DSA obligations for small services: check current guidance; obligations scale with service size.

## Real-world references
- [[Reference Repos - Mobile Apps]] — open-source mobile apps, including messaging clients.
- [[Reference Repos - Backends and APIs]] — realtime servers and chat backends.
- [[Architecture Case Studies - Web, Backend and SaaS]] — how larger products structure messaging.
- [[Standards, RFCs and Specs Every App Developer Meets]] — WebSocket (RFC 6455) and related specs.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — why sessions and tokens in realtime channels need care.
- Signal protocol overview: https://signal.org/docs/
- MLS (RFC 9420): https://www.rfc-editor.org/rfc/rfc9420
- Supabase Realtime docs: https://supabase.com/docs/guides/realtime

## Sources
- https://registry.npmjs.org/react-native-keyboard-controller/latest — version 1.24.0, MIT (checked 2026-12-01)
- https://registry.npmjs.org/stream-chat-expo/latest — version 10.3.0, proprietary licence, Expo peer `>=53.0.0` (checked 2026-12-01)
- https://pub.dev/api/packages/flutter_chat_ui — 2.12.0 published 2026-09-12 (checked 2026-12-01)
- https://supabase.com/docs/guides/realtime — Broadcast, Presence and Postgres Changes concepts (general knowledge; not re-fetched 2026-12)
- https://developer.apple.com/app-store/review/guidelines/ — guideline 1.2 user-generated content (general knowledge; not re-fetched 2026-12)
- https://support.google.com/googleplay/android-developer/answer/9876937 — Play UGC policy (general knowledge; not re-fetched 2026-12)
- https://www.rfc-editor.org/rfc/rfc9420 — MLS protocol (general knowledge)

## Related
- [[App Development MOC]]
- [[API Styles and Realtime]] · [[Notification System Backend - Inbox, Preferences and Fan-out]] · [[Backend Services and Auth]]
- [[Push Notifications and Deep Links]] · [[Offline-first and Sync]] · [[Camera, Photos and Media Uploads in Mobile Apps]]
- [[Mobile Forms, Keyboard Handling and Autofill]] · [[App Security Basics]] · [[Shipping to the App Stores]]
- [[Server Sync Design for End-to-End Encrypted Apps]] · [[Admin Back-Office]] · [[GDPR and Data Protection for Small Apps]]
