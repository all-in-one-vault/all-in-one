---
created: 2026-11-30
updated: 2026-12-02
tags: [software, app-types, discord, bots, ux, components-v2, ui-reference]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "UX rules and code for Discord bot interfaces: command naming and grouping, autocomplete, ephemeral vs public replies, error messages, Components V2 layouts (container, section, text display, media gallery, separator, file), buttons, selects, modals with labels/file upload/radio/checkbox, embed design, pagination, confirmations, accessibility and command localisation, with spec'd reference images and discord.js and discord.py examples."
use-when: ["designing slash commands and their options for a Discord bot", "laying out bot messages with Components V2 instead of embeds", "building modals, selects, pagination or confirm dialogs in discord.js or discord.py", "writing bot error messages and choosing ephemeral or public replies", "localising command names and making bot messages accessible"]
stack: [discord, discordjs, discord-py, typescript, python]
level: intermediate
verified: 2026-11-30
---

# Discord Bot UX - Commands, Components V2, Modals and Embeds

> [!summary] TL;DR
> - **Commands:** one top-level command per feature noun (`/ticket`, `/event`, `/level`), verbs as subcommands (`/ticket open`, `/ticket close`). Lowercase, 1–32 characters, descriptions ≤ 100 characters that say what happens. Use autocomplete for anything users would otherwise have to remember.
> - **Replies:** private, personal or error output is **ephemeral**; things the channel should see are public. Reply or **defer within 3 seconds**; every error says what went wrong and what to do next.
> - **Components V2** (flag `IS_COMPONENTS_V2` = `1 << 15` = 32768) replaces `content` and `embeds` with layout components: **Container** (accent bar, like an embed), **Section** (1–3 text displays + a button or thumbnail accessory), **Text Display** (markdown), **Media Gallery** (1–10 items), **Separator**, **File**, plus action rows. Up to **40 components** and **4,000 characters of text** per message (checked 2026-11-30).
> - **Modals** now take **Label** wrappers around text inputs, selects (string/user/role/mentionable/channel), **File Upload**, **Radio Group**, **Checkbox Group** and **Checkbox**, plus Text Display for instructions.
> - **Embeds still work** (legacy messages aren't deprecated); use them for simple cards and logs. Use CV2 when you need buttons inside the card, galleries, or more structure.
> - **Accessibility and localisation:** text labels on every button (emoji alone is not enough), alt text on media, no information by colour alone, `name_localizations` for commands and `interaction.locale` for replies.

## Use this note when
- You're designing the command list, message layouts or forms of a bot.
- You're moving from embeds to Components V2 or adding the new modal components.
- You need copy-paste patterns: pagination, confirm dialog, error reply, autocomplete, localised commands.
- Wrong note?
  - What features to build: [[Discord Bot Features That Make a Great Bot]].
  - Real bots' screens and patterns: [[Discord Bot Teardowns - What the Top Bots Do Right]].
  - Project scaffold, deploy script, handler folders: [[Template - Discord Bot]] and [[Discord Bots Build Guide]].
  - Premium buttons and store embeds: [[Discord Bot Monetisation and Growth]].

Part of [[App Types Playbook MOC]]. General UI rules: [[Laws of UX]], [[Forms and Validation UX]], [[Accessibility Checklist]].

---

## 1. Command design

### Command types and where users find them

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-01-discord-command-types-slash-user-and-message-comma.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/F-7joMWagXLYlI0g/images/command-types.png -->

> [!example]- Spec: Discord command types overview
> **What:** Discord docs image showing the three entry points: slash command picker, user context menu, message context menu.
> **Layout:** Three panels side by side (each ~1/3 width): left, the chat with the slash picker open listing app commands with options; centre, a message's right-click menu with "Apps" expanded; right, a user's right-click menu with "Apps" expanded.
> **Palette:** Discord dark `#313338` chat, `#2B2D31` menus, `#5865F2` highlight (est.).
> **Type:** Discord UI (gg sans).
> **Components:** Slash picker, context menus with Apps submenu.
> **Why it works:** Shows that bots have three surfaces; context menus need no typing.
> **Rebuild:** Register `ApplicationCommandType.ChatInput`, `.User` and `.Message` commands; limits are 100 / 15 / 15 global commands per type.

Source: [Discord docs: Application commands](https://docs.discord.com/developers/interactions/application-commands)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-02-slash-command-picker-showing-a-single-command.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/command.png -->

> [!example]- Spec: Slash command in the picker
> **What:** Typing `/per` shows "COMMANDS MATCHING /per" with one command `/permissions` "Get or edit permissions for a user or a role".
> **Layout:** Popup above the input: header line, one row with app avatar, bold command name, grey description; input box below with `/per`.
> **Palette:** `#2B2D31` popup, `#B5BAC1` description (est.).
> **Type:** Discord UI; command bold.
> **Components:** Command list row.
> **Why it works:** The description is the help text users read at the moment of choice.
> **Rebuild:** Descriptions start with a verb and state the result ("Get or edit permissions for a user or role").

Source: [Discord docs: Application commands](https://docs.discord.com/developers/interactions/application-commands)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-03-command-with-subcommand-groups-and-subcommands.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/command-with-groups-subcommands.png -->

> [!example]- Spec: Subcommand groups in the picker
> **What:** `/permissions user get`, `/permissions user edit`, `/permissions role get`, `/permissions role edit` listed as separate rows.
> **Layout:** Four rows under "COMMANDS MATCHING /per", each "group subcommand" path + description.
> **Palette:** As above.
> **Type:** Discord UI.
> **Components:** Group → subcommand tree flattened into rows.
> **Why it works:** One top-level command keeps the bot's footprint small; users still see each action.
> **Rebuild:** `new SlashCommandBuilder().setName("permissions").addSubcommandGroup(g => g.setName("user").addSubcommand(s => s.setName("get")…))`. Max depth: command → group → subcommand.

Source: [Discord docs: Application commands](https://docs.discord.com/developers/interactions/application-commands)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-04-subcommands-with-option-chips.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/F-7joMWagXLYlI0g/images/command-with-groups-subcommands-parameters.png -->

> [!example]- Spec: Subcommands showing options
> **What:** Same list with option chips: `/permissions user get` followed by `user` chip and "OPTIONAL channel" chip.
> **Layout:** Option chips inline after the command path; required first, optional labelled.
> **Palette:** Chips `#4E5058` (est.).
> **Type:** Discord UI, small chips.
> **Components:** Required and optional option chips.
> **Why it works:** Users see what they must supply before choosing.
> **Rebuild:** Required options must come before optional ones; keep ≤ 3 required options per command.

Source: [Discord docs: Application commands](https://docs.discord.com/developers/interactions/application-commands)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-05-message-context-menu-with-app-command.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/miqoULNJDV9dOy1d/images/message-command.webp -->

> [!example]- Spec: Message context-menu command
> **What:** Right-click on a message → Apps → "Dungeon Delver" → "Challenge".
> **Layout:** Message menu (Copy Text, Apps ▸, Mark Unread, Copy Message Link, Speak Message, Report Message (red), Copy Message ID); Apps submenu with search box and app list; app submenu with command.
> **Palette:** `#111214` menus (est.), red `#F23F43` destructive item.
> **Type:** Discord UI.
> **Components:** Nested context menus with search.
> **Why it works:** Acting on a specific message (report, translate, challenge) needs no copying IDs; the bot receives the full message even without Message Content intent.
> **Rebuild:** `new ContextMenuCommandBuilder().setName("Report message").setType(ApplicationCommandType.Message)`; names can be Title Case with spaces.

Source: [Discord docs: Application commands](https://docs.discord.com/developers/interactions/application-commands)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-06-user-context-menu-with-app-command.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/miqoULNJDV9dOy1d/images/user-command.webp -->

> [!example]- Spec: User context-menu command
> **What:** Right-click on a user → Apps → "Dungeon Delver" → "View Stats".
> **Layout:** User menu (Apps ▸, Invite to Server ▸, Remove Friend, Ignore, Block (red), Roles ▸, Copy User ID) → Apps submenu → command.
> **Palette:** As above.
> **Type:** Discord UI.
> **Components:** User command.
> **Why it works:** "Profile", "Warn", "Add note" belong on the person, not in a typed command.
> **Rebuild:** `.setType(ApplicationCommandType.User)`; reply ephemeral for moderation actions.

Source: [Discord docs: Application commands](https://docs.discord.com/developers/interactions/application-commands)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-07-activity-entry-point-launch-card.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/F-7joMWagXLYlI0g/images/command-entry-point.png -->

> [!example]- Spec: Entry point command (Activity launch)
> **What:** App launcher card "Realms of Wumps" with player count "1–5" and a blurple "Launch" button.
> **Layout:** Small card: banner colour, app icon overlapping, title, player-count chip, full-width Launch button.
> **Palette:** `#A0616A` banner (est.), `#5865F2` button.
> **Type:** Discord UI.
> **Components:** Primary entry point command (type 4).
> **Why it works:** Apps with Activities get one-click launch from the App Launcher.
> **Rebuild:** Enabling Activities creates a default "Launch" command with `DISCORD_LAUNCH_ACTIVITY` handler; only 1 per app.

Source: [Discord docs: Application commands](https://docs.discord.com/developers/interactions/application-commands)

### Naming and grouping rules

| Rule | Good | Bad |
|---|---|---|
| Noun first, verb as subcommand | `/ticket open`, `/ticket close` | `/openticket`, `/close-ticket` |
| One top-level command per feature | `/event create|edit|list|delete` | 4 separate top-level commands |
| Lowercase, hyphen only if needed | `/level-roles` | `/LevelRoles`, `/level_roles` (allowed but inconsistent) |
| Descriptions start with a verb, ≤ 100 chars | "Open a private support ticket" | "Ticket command" |
| Options named by meaning | `user`, `duration`, `reason` | `arg1`, `target_user_id` |
| Required options ≤ 3; defaults for the rest | `/remind when:"in 2h" text:"…"` | 6 required options |
| Admin commands hidden by default | `setDefaultMemberPermissions(ManageGuild)` | Everyone sees `/config` |
| Context menus for "act on this" | "Report message", "Add note" | `/report message_id:` |
| Contexts set explicitly | `setContexts(Guild)` for server-only | Commands that fail in DMs |

**Limits (checked 2026-11-30):** 100 global chat-input, 15 user and 15 message commands; 25 options per command; 25 choices per option; names 1–32 characters; descriptions 1–100; string options `max_length` up to 6,000; 8,000 characters total per command across names, descriptions and choices (only the longest localisation counts); 200 command creations per day per guild.

**Option types to prefer:** `User`, `Channel` (with `channel_types` filter), `Role`, `Mentionable`, `Attachment`, `Integer`/`Number` with min/max, `String` with choices or autocomplete. Typed options give users a native picker and give you validated IDs.

### Autocomplete

Use when the set is large or dynamic (items, tags, timezones, open tickets). Rules:
- Respond within 3 seconds with ≤ 25 choices; return the best matches first.
- Choice `name` is what users see (up to 100 chars, can include context: "Iron Sword — 120 coins"), `value` is your ID.
- Autocomplete input is **not validated** by Discord: re-check the value in the command handler.
- Empty query: show recent or popular items, not nothing.

Not run — check before use.
```ts
// discord.js v14: /item with autocomplete
import { SlashCommandBuilder, type AutocompleteInteraction, type ChatInputCommandInteraction, MessageFlags } from "discord.js";

const ITEMS = [{ id: "sword_iron", name: "Iron Sword", price: 120 }, { id: "potion_small", name: "Small Potion", price: 15 }];

export const data = new SlashCommandBuilder()
  .setName("item").setDescription("Look up an item")
  .addStringOption(o => o.setName("name").setDescription("Item name").setRequired(true).setAutocomplete(true));

export async function autocomplete(i: AutocompleteInteraction) {
  const q = i.options.getFocused().toLowerCase();
  const hits = ITEMS.filter(x => x.name.toLowerCase().includes(q)).slice(0, 25);
  await i.respond(hits.map(x => ({ name: `${x.name} — ${x.price} coins`, value: x.id })));
}

export async function execute(i: ChatInputCommandInteraction) {
  const id = i.options.getString("name", true);
  const item = ITEMS.find(x => x.id === id);                       // autocomplete is not validated by Discord
  if (!item) return i.reply({ content: "I don't know that item. Pick one from the list.", flags: MessageFlags.Ephemeral });
  await i.reply({ content: `**${item.name}** costs ${item.price} coins.`, flags: MessageFlags.Ephemeral });
}
```

---

## 2. Replies: timing, visibility and errors

### Ephemeral vs public

| Reply is... | Visibility | Examples |
|---|---|---|
| About one user only | **Ephemeral** | Balance, inventory, settings, warnings shown to the mod, "you joined" confirmations |
| An error or validation message | **Ephemeral** | "You need Manage Server", "That time is in the past" |
| A setup step or wizard | **Ephemeral** | `/setup` multi-step |
| Something the channel should act on | Public | Event card, poll, giveaway, ticket panel, game spawn |
| A result others benefit from | Public | `/roll`, trivia answer, level-up (in its channel) |
| Moderation outcome | Public only if the server wants it; log channel always | "User was timed out" |

### Timing
- First response within **3 seconds**: `reply`, `deferReply`, `update` or `deferUpdate` (for components), or `showModal`.
- After deferring you have **15 minutes** to `editReply`/`followUp` with the interaction token.
- Defer **before** any database, HTTP or AI call. Defer ephemeral if the final answer will be ephemeral (visibility is fixed at defer time).
- For long jobs, edit the reply with progress ("Processing 120/500…") no more than once every ~2 seconds.

### Error messages

Every error reply answers: **what happened**, **why** (if known), **what to do next**. Ephemeral. No stack traces.

| Situation | Bad | Good |
|---|---|---|
| Missing user permission | "Error 403" | "You need **Manage Server** to change settings." |
| Bot missing permission | "Missing Permissions" | "I can't post in #announcements. Give my role **Send Messages** and **Embed Links** there, or pick another channel." |
| Role hierarchy | "Failed" | "I can't give **Moderator** because it's above my highest role. Drag my role above it in Server Settings > Roles." |
| Bad input | "Invalid" | "I couldn't read `tomorow 9`. Try `tomorrow 9am` or `in 2h`." |
| Cooldown | "Wait" | "You can claim again <t:1764543600:R>." |
| Upstream down | "Something went wrong" | "The game API didn't answer. Nothing was charged. Try again in a minute." |
| Bug | Silence / "The application did not respond" | "Something broke on our side (code `E-7F3A`). It's logged; support: /help." |

Pattern: a central handler that catches every error, logs it with an ID and replies (or follows up) ephemerally. Ticket Tool's error codes that map to docs pages are a good model ([[Discord Bot Teardowns - What the Top Bots Do Right]]).

Not run — check before use.
```ts
// Central safe reply (discord.js v14)
import { type Interaction, MessageFlags } from "discord.js";
import { randomBytes } from "node:crypto";

export async function safeError(i: Interaction, userText: string, err?: unknown) {
  const code = randomBytes(2).toString("hex").toUpperCase();
  if (err) console.error(`[E-${code}]`, err);
  if (!i.isRepliable()) return;
  const payload = { content: `${userText}${err ? ` (code \`E-${code}\`)` : ""}`, flags: MessageFlags.Ephemeral } as const;
  try {
    if (i.deferred || i.replied) await i.followUp(payload);
    else await i.reply(payload);
  } catch { /* token expired or channel gone */ }
}
```

---

## 3. Components V2 (layout components)

Send a message with the `IS_COMPONENTS_V2` flag (`1 << 15`). Then `content`, `embeds` (and polls/stickers) can't be used; all content is components. Legacy messages (content + embeds + action rows) keep working message by message. Mentions inside Text Display **do ping**: always set `allowedMentions`.

### Component reference (checked 2026-11-30)

| Type | ID | Use in | Notes |
|---|---|---|---|
| Action Row | 1 | Message | Up to 5 buttons or 1 select |
| Button | 2 | Message (and Section accessory) | Styles: 1 Primary, 2 Secondary, 3 Success, 4 Danger, 5 Link (url), 6 Premium (sku_id); label ≤ 80 chars |
| String Select | 3 | Message, Modal | ≤ 25 options; placeholder ≤ 150 chars |
| Text Input | 4 | Modal | Short or paragraph; length 0–4,000; its own `label` field is deprecated in favour of Label |
| User / Role / Mentionable / Channel Select | 5 / 6 / 7 / 8 | Message, Modal | Native pickers; channel select can filter types |
| Section | 9 | Message | 1–3 Text Displays + accessory (Button or Thumbnail) |
| Text Display | 10 | Message, Modal | Markdown; 4,000 chars total across a message/modal |
| Thumbnail | 11 | Message (Section accessory) | Image with description (alt text), spoiler |
| Media Gallery | 12 | Message | 1–10 images/videos |
| File | 13 | Message | Shows one attached file (`attachment://name`) |
| Separator | 14 | Message | `divider` true/false; spacing 1 small, 2 large |
| Container | 17 | Message | Groups components; optional `accent_color` 0x000000–0xFFFFFF; spoiler |
| Label | 18 | Modal | Wraps one modal component; label ≤ 45 chars, description ≤ 100 |
| File Upload | 19 | Modal (in Label) | 0–10 files |
| Radio Group | 21 | Modal (in Label) | 2–10 options, single choice |
| Checkbox Group | 22 | Modal (in Label) | 1–10 options, multi choice |
| Checkbox | 23 | Modal | Single yes/no; can't be required (use a 1-option Checkbox Group) |

Max **40 components** per message (nested ones count).

### Layout components, visually

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-08-container-component-with-image-and-buttons.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/container.webp -->

> [!example]- Spec: Container
> **What:** "You have encountered a wild coyote!" card with a photo and three buttons.
> **Layout:** Bot message; container with blue left accent bar and darker background: H1-style heading, large image (media gallery item), text "What would you like to do?", action row: blurple "Pet it!", grey "Attempt to feed it", red "Run away!".
> **Palette:** `#2B2D31` container (est.), `#3498DB` accent (est.), `#5865F2` primary, `#4E5058` secondary, `#DA373C` danger.
> **Type:** Markdown heading `#` inside Text Display.
> **Components:** Container > Text Display, Media Gallery, Text Display, Action Row.
> **Why it works:** Behaves like an embed but the buttons sit inside the card, so the action is part of the content.
> **Rebuild:** See the discord.js and discord.py code below; `accent_color` 0x3498DB.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-09-section-component-with-thumbnail-accessory.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/section.webp -->

> [!example]- Spec: Section with thumbnail
> **What:** "Real Game v7.3" patch notes with a thumbnail on the right.
> **Layout:** Bold heading, intro line, 4-item bullet list, small grey footnote; square pixel-art thumbnail top-right.
> **Palette:** Discord dark; muted footnote `#949BA4`.
> **Type:** Markdown `##` heading, bullets, `-#` subtext.
> **Components:** Section [Text Display ×1–3] + Thumbnail accessory.
> **Why it works:** The embed-like "text + thumbnail" layout without an embed.
> **Rebuild:** `SectionBuilder().addTextDisplayComponents(...).setThumbnailAccessory(t => t.setURL(url).setDescription("alt text"))`.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-10-text-display-with-markdown.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/text-display.webp -->

> [!example]- Spec: Text Display
> **What:** "This is a Text Display" heading with a bullet list showing markdown features (lists, code, links, emoji, spoiler).
> **Layout:** Bot header line; large bold heading; body line; five bullets with inline code chip, link, emoji, spoiler block.
> **Palette:** Discord dark; link `#00A8FC`; spoiler grey `#4E5058`.
> **Type:** Discord markdown (headings `#`, `##`, `###`, subtext `-#`).
> **Components:** Text Display.
> **Why it works:** Full markdown, no 256-char title limit like embeds.
> **Rebuild:** `new TextDisplayBuilder().setContent("# Title\nBody")`.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-11-separator-between-two-text-displays.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/separator.webp -->

> [!example]- Spec: Separator
> **What:** "It's dangerous to go alone!" / divider line / "Take this."
> **Layout:** Two text lines separated by a thin horizontal rule with padding.
> **Palette:** Divider `#3F4147` (est.).
> **Type:** Discord UI.
> **Components:** Text Display, Separator (divider true, spacing small), Text Display.
> **Why it works:** Groups content without extra containers.
> **Rebuild:** `new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)`.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-12-media-gallery-of-webcam-shots.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/media-gallery.webp -->

> [!example]- Spec: Media Gallery
> **What:** "Live webcam shots as of 18-04-2025 at 12:00 UTC" with three photos.
> **Layout:** One large image left (~2/3), two stacked on the right.
> **Palette:** Photos; Discord dark frame.
> **Type:** Discord UI.
> **Components:** Text Display + Media Gallery (3 items).
> **Why it works:** Discord picks the grid layout from the item count; up to 10 items.
> **Rebuild:** `new MediaGalleryBuilder().addItems(i => i.setURL(url).setDescription("alt"))`.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-13-file-component-showing-two-attachments.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/file.webp -->

> [!example]- Spec: File component
> **What:** "New game version released for testing!" with `game.zip` and `manual.pdf` file cards between text.
> **Layout:** Heading; "Grab the game here:"; file card (icon, name link, size); "Latest manual artwork here:"; second file card.
> **Palette:** File cards `#2B2D31` with border (est.).
> **Type:** Discord UI.
> **Components:** Text Display, File, Text Display, File.
> **Why it works:** Files placed in context, not all at the bottom.
> **Rebuild:** Attach files and reference them: `new FileBuilder().setURL("attachment://game.zip")`.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

### Interactive components in messages

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-14-action-row-with-three-buttons.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/action-row.webp -->

> [!example]- Spec: Action row buttons
> **What:** "Helper" app message with Accept (blurple), Learn More ↗ (grey link), Decline (red).
> **Layout:** One row, buttons sized to labels.
> **Palette:** `#5865F2`, `#4E5058`, `#DA373C`.
> **Type:** Discord UI, 14–16 px labels.
> **Components:** Primary, Link, Danger buttons.
> **Why it works:** One primary action, one escape, one info link; colours match meaning.
> **Rebuild:** Max 5 buttons per row; one Primary per row.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-15-buttons-acting-on-an-item.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/multiple-buttons-example-1.webp -->

> [!example]- Spec: Item card with action buttons
> **What:** "Pikachu Info" stats card from `/stats` with Evolve, Trade, Release buttons.
> **Layout:** Reply header "muffins used /stats with Nelly"; embed-style card with title, stats line, thumbnail; buttons below: Evolve (blurple), Trade (grey), Release (red).
> **Palette:** As standard.
> **Type:** Discord UI.
> **Components:** Card + Primary/Secondary/Danger.
> **Why it works:** Actions live next to the thing they act on; destructive action is red and last.
> **Rebuild:** `customId: "pet:evolve:<petId>"`; Release opens a confirm.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-16-row-of-secondary-buttons-as-choices.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/multiple-buttons-example-2.webp -->

> [!example]- Spec: Choice buttons
> **What:** "What is your favorite ice cream flavor?" with five grey buttons.
> **Layout:** One row of five equal-style secondary buttons.
> **Palette:** `#4E5058`.
> **Type:** Discord UI.
> **Components:** 5 Secondary buttons.
> **Why it works:** Equal options get equal styling; no false "recommended" choice.
> **Rebuild:** More than 5 options → string select.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-17-string-select-with-emoji-and-descriptions.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/string-select.webp -->

> [!example]- Spec: String select
> **What:** "Favorite bug?" dropdown open: Ant "(best option)", Butterfly, Catarpillar, each with an emoji.
> **Layout:** Select box with chevron; option list below; option = emoji + bold label + optional description.
> **Palette:** `#2B2D31` list (est.).
> **Type:** Discord UI.
> **Components:** String select with emoji and descriptions.
> **Why it works:** Descriptions explain options without extra messages.
> **Rebuild:** `new StringSelectMenuBuilder().addOptions({ label, value, description, emoji })`.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-18-user-select.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/user-select.webp -->

> [!example]- Spec: User select
> **What:** "Select a user" picker listing Ant, Helper (APP), Colin with avatars and status.
> **Layout:** Native member list in a dropdown above the select.
> **Palette:** Discord dark; APP tag `#5865F2`.
> **Type:** Discord UI.
> **Components:** User select (auto-populated, searchable).
> **Why it works:** No typing names or IDs; Discord handles search.
> **Rebuild:** `new UserSelectMenuBuilder().setCustomId("pick:user").setMaxValues(1)`.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-19-role-select-with-multiple-selections.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/role-select.webp -->

> [!example]- Spec: Role select (multi)
> **What:** Roles list (Bot 1, Developer 0, Mod 0, Player 2) with checkboxes; chips "Player ×", "Mod ×", "Developer ×" in the input.
> **Layout:** List with role icon, name, member count, checkbox; selected chips in the field.
> **Palette:** Checkbox `#5865F2`.
> **Type:** Discord UI.
> **Components:** Role select with `max_values` > 1.
> **Why it works:** Multi-select with visible chips; counts help admins pick.
> **Rebuild:** `RoleSelectMenuBuilder().setMinValues(0).setMaxValues(5)`; for self-roles prefer a string select limited to allowed roles.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-20-channel-select.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/channel-select.webp -->

> [!example]- Spec: Channel select
> **What:** "Which text channel?" with dev-chat, moderators (locked icons), general, playtesting.
> **Layout:** Dropdown list of channels with type icons.
> **Palette:** Discord dark.
> **Type:** Discord UI, large in the image.
> **Components:** Channel select filtered to text channels.
> **Why it works:** Users can't pick a voice channel for a log destination.
> **Rebuild:** `ChannelSelectMenuBuilder().setChannelTypes(ChannelType.GuildText)`.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-21-mentionable-select.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/mentionable-select.webp -->

> [!example]- Spec: Mentionable select
> **What:** "Who?" picker mixing users (Ant, Helper, Colin) and roles (Bot 1, Developer 0).
> **Layout:** Users first, then roles with member counts.
> **Palette:** Discord dark.
> **Type:** Discord UI.
> **Components:** Mentionable select.
> **Why it works:** One picker for "who should be notified" whether a person or a role.
> **Rebuild:** `MentionableSelectMenuBuilder()`.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

### discord.js: a Components V2 card

Not run — check before use. (Builder names match discord.js 14.19+ docs; check your installed version.)
Type-checked on discord.js 14.28.1 (2026-12-02) in the Orbit Helper bot from [[Examples Gallery]]: `ContainerBuilder`, `SectionBuilder.setButtonAccessory`/`setThumbnailAccessory`, `SeparatorSpacingSize`, and `flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral` on `reply`; the same flag works on `interaction.update` and `channel.send`. Not run against Discord.
```ts
import {
  ContainerBuilder, TextDisplayBuilder, SectionBuilder, SeparatorBuilder, SeparatorSpacingSize,
  MediaGalleryBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, MessageFlags,
  type ChatInputCommandInteraction,
} from "discord.js";

export async function sendEventCard(i: ChatInputCommandInteraction, ev: {
  id: string; title: string; description: string; startUnix: number; banner?: string; going: string[]; cap: number;
}) {
  const card = new ContainerBuilder()
    .setAccentColor(0xF0B232)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`## ${ev.title}`),
          new TextDisplayBuilder().setContent(ev.description),
          new TextDisplayBuilder().setContent(`<t:${ev.startUnix}:F> · <t:${ev.startUnix}:R>`),
        )
        .setButtonAccessory(b => b.setCustomId(`ev:details:${ev.id}`).setLabel("Details").setStyle(ButtonStyle.Secondary)),
    );

  if (ev.banner) {
    card.addMediaGalleryComponents(new MediaGalleryBuilder()
      .addItems(item => item.setURL(ev.banner!).setDescription(`Banner for ${ev.title}`)));
  }

  card
    .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `**Going (${ev.going.length}/${ev.cap})**\n${ev.going.map(id => `<@${id}>`).join(" ") || "-# Nobody yet"}`))
    .addActionRowComponents(new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId(`ev:yes:${ev.id}`).setLabel("Going").setEmoji("✅").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId(`ev:maybe:${ev.id}`).setLabel("Maybe").setEmoji("❔").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId(`ev:no:${ev.id}`).setLabel("Can't go").setEmoji("✖️").setStyle(ButtonStyle.Danger),
    ));

  await i.reply({
    components: [card],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },          // names render as mentions but nobody gets pinged
  });
}
```

### discord.py: the same card with `LayoutView`

Not run — check before use. (discord.py 2.6+ added `LayoutView`, `Container`, `Section`, `TextDisplay`, `MediaGallery`, `Separator`; pattern from the official `embed_like.py` example.)
```python
import discord
from discord import ui

class EventCard(ui.LayoutView):
    def __init__(self, ev: dict):
        super().__init__(timeout=None)   # persistent: also register with bot.add_view on startup
        self.ev = ev
        header = ui.Section(
            ui.TextDisplay(f"## {ev['title']}"),
            ui.TextDisplay(ev["description"]),
            ui.TextDisplay(f"<t:{ev['start']}:F> · <t:{ev['start']}:R>"),
            accessory=ui.Button(label="Details", style=discord.ButtonStyle.secondary, custom_id=f"ev:details:{ev['id']}"),
        )
        going = " ".join(f"<@{u}>" for u in ev["going"]) or "-# Nobody yet"
        row = ui.ActionRow()
        row.add_item(ui.Button(label="Going", emoji="✅", style=discord.ButtonStyle.success, custom_id=f"ev:yes:{ev['id']}"))
        row.add_item(ui.Button(label="Maybe", emoji="❔", style=discord.ButtonStyle.secondary, custom_id=f"ev:maybe:{ev['id']}"))
        row.add_item(ui.Button(label="Can't go", emoji="✖️", style=discord.ButtonStyle.danger, custom_id=f"ev:no:{ev['id']}"))
        items = [header]
        if ev.get("banner"):
            items.append(ui.MediaGallery(discord.MediaGalleryItem(ev["banner"], description=f"Banner for {ev['title']}")))
        items += [ui.Separator(), ui.TextDisplay(f"**Going ({len(ev['going'])}/{ev['cap']})**\n{going}"), row]
        self.add_item(ui.Container(*items, accent_color=discord.Color(0xF0B232)))

# In a slash command:
# await interaction.response.send_message(view=EventCard(ev), allowed_mentions=discord.AllowedMentions.none())
```
Button clicks: either subclass items with callbacks, or handle `custom_id` prefixes in `on_interaction`. For buttons that must survive restarts, use stable `custom_id`s and `timeout=None`, and re-register views on startup.

---

## 4. Modals (forms)

Modals open only as the **first response** to a command or component interaction (not after a defer). Up to 5 top-level components; use **Label** to wrap each input with a label (≤ 45 chars) and description (≤ 100 chars). A **Text Display** can explain the form. Modal submissions have their own 3-second rule.

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-22-modal-with-label-and-paragraph-input.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/modal-label.webp -->

> [!example]- Spec: Modal with Label + Text Input
> **What:** "Game Feedback" modal.
> **Layout:** App icon + title, close ×; orange-bordered warning "This form will be submitted to Modal Mogul. Do not share passwords or other sensitive information." (added by Discord); label "What did you find interesting about the game?*", description line, paragraph input with placeholder and remaining counter "4000"; Cancel / Submit.
> **Palette:** `#2B2D31` modal (est.), `#F0B232`-bordered notice, `#1E1F22` input, `#5865F2` submit.
> **Type:** Discord UI; bold label, regular description.
> **Components:** Label(Text Input, paragraph).
> **Why it works:** Label + description replaces guesswork; the counter shows the limit.
> **Rebuild:** See code below; set `max_length` to what you actually store.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-23-modal-with-text-display-explaining-an-action.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/modal-text-display.webp -->

> [!example]- Spec: Modal with Text Display and selects ("Jail")
> **What:** Moderation modal explaining the action before choosing a user and a voice channel.
> **Layout:** Title; Discord notice; paragraph "This action will move the selected user to the selected voice channel and take away all their permissions for **1 hour**."; "Choose a user*" select; "Where should they be sent?*" channel select open (General, jail).
> **Palette:** As above.
> **Type:** Bold duration in the text.
> **Components:** Text Display, Label(User Select), Label(Channel Select filtered to voice).
> **Why it works:** Consequences are stated before the submit, which reduces mistakes.
> **Rebuild:** Put a Text Display first with the effect of submitting.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-24-modal-with-string-select.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/modal-string-select.webp -->

> [!example]- Spec: Modal string select
> **What:** "Bug Survey" with "Favorite bug?*" select showing "Ants are the best".
> **Layout:** One labelled select; Cancel / Submit.
> **Palette:** Standard modal.
> **Type:** Discord UI.
> **Components:** Label(String Select).
> **Why it works:** Constrained answers in a form; no free-text cleanup.
> **Rebuild:** `LabelBuilder().setLabel("Favorite bug?").setStringSelectMenuComponent(...)` (**unverified** exact method name for your discord.js version).

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-25-modal-with-user-select-multi.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/modal-user-select.webp -->

> [!example]- Spec: Modal user select (multi)
> **What:** "User Chooser" with "Choose your users*", chip "Ant ×" and a list with checkboxes (Ant checked, Not A Bot APP, Colin, ExampleBot APP).
> **Layout:** Label + multi user select open.
> **Palette:** Checkboxes `#5865F2`.
> **Type:** Discord UI.
> **Components:** Label(User Select, max_values > 1).
> **Why it works:** Native people-picker inside a form (e.g. "who is involved?" for a report).
> **Rebuild:** Filter out bots in your handler if needed.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-26-modal-role-select.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/modal-role-select.webp -->

> [!example]- Spec: Modal role select
> **What:** "Role Select" with "Select which roles to assign*", chips Mod × and Player ×, list with checkboxes.
> **Layout:** Label + multi role select.
> **Palette:** Standard.
> **Type:** Discord UI.
> **Components:** Label(Role Select).
> **Why it works:** Admin config forms (which roles get access) without IDs.
> **Rebuild:** Validate that the bot can manage each chosen role (hierarchy).

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-27-modal-mentionable-select.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/modal-mentionable-select.webp -->

> [!example]- Spec: Modal mentionable select
> **What:** "Unmentionables" with "Who gets mentioned?*" listing a bot user and roles with counts.
> **Layout:** Label + mentionable select open.
> **Palette:** Standard.
> **Type:** Discord UI.
> **Components:** Label(Mentionable Select).
> **Why it works:** "Ping who when a ticket opens?" in one field.
> **Rebuild:** Store as `{type:"user"|"role", id}`.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-28-modal-channel-select.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/modal-channel-select.webp -->

> [!example]- Spec: Modal channel select
> **What:** "Lockdown" with "Which channel should be locked?*" listing text channels and categories.
> **Layout:** Label + channel select open, with category rows (Gaming, Voice Channels).
> **Palette:** Standard.
> **Type:** Discord UI.
> **Components:** Label(Channel Select).
> **Why it works:** Picking categories or channels by name, with type icons.
> **Rebuild:** `channel_types` filter to what your action supports.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-29-modal-file-upload.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/z4DGSUUgOUjp9uQh/images/components/file-upload-modal-example.webp -->

> [!example]- Spec: Modal file upload
> **What:** "Bug Submission" with "File Upload*", description, a dashed drop zone "Drop files here or browse", "Upload up to 10 files under 500 MB."
> **Layout:** Label + File Upload drop zone; Cancel / Submit.
> **Palette:** Dashed border `#4E5058` (est.), link `#00A8FC`.
> **Type:** Discord UI.
> **Components:** Label(File Upload, max_values up to 10).
> **Why it works:** Screenshots and logs arrive with the report, not in a separate message.
> **Rebuild:** Read attachments from the submit payload's resolved data; scan size/type before storing. (The 500 MB figure in the image depends on the user's upload limit.)

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-30-modal-radio-group.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/UBWk_VuhqVLZ-Wxx/images/components/modal-radio-group.webp -->

> [!example]- Spec: Modal radio group
> **What:** "Class Selection" with "Choose your class*" and five radio options each with a one-line description (Warrior "Strong and brave", Rogue, Wizard, Bard, Witch Doctor).
> **Layout:** Label + description + vertical radio list.
> **Palette:** Selected radio `#5865F2`.
> **Type:** Bold option labels, grey descriptions.
> **Components:** Label(Radio Group, 2–10 options).
> **Why it works:** All options visible at once (unlike a select); best for 2–6 mutually exclusive choices.
> **Rebuild:** Use for onboarding questions and game choices.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-31-modal-checkbox-group.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/UBWk_VuhqVLZ-Wxx/images/components/modal-checkbox-group.webp -->

> [!example]- Spec: Modal checkbox group
> **What:** "Study Days" with "Which days are you free?*" and five dates, three checked, one with a description.
> **Layout:** Label + description + checkbox list.
> **Palette:** Checked `#5865F2`.
> **Type:** Discord UI.
> **Components:** Label(Checkbox Group, 1–10 options).
> **Why it works:** Availability polls and multi-choice surveys inside one form.
> **Rebuild:** `min_values`/`max_values` 0–10.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

*(Screenshot `discord-bot-ux-commands-components-v2-modals-and-e-32-modal-single-checkbox.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mintcdn.com/discord/UBWk_VuhqVLZ-Wxx/images/components/modal-checkbox.webp -->

> [!example]- Spec: Modal single checkbox
> **What:** "Secret Note" with one checkbox "Do you like me?" and emoji.
> **Layout:** Checkbox row; Cancel / Submit.
> **Palette:** Standard.
> **Type:** Discord UI.
> **Components:** Checkbox (cannot be required).
> **Why it works:** Simple opt-ins ("Notify me", "I agree").
> **Rebuild:** For a required "I agree", use a Checkbox Group with one option and `required: true`.

Source: [Discord docs: Component reference](https://docs.discord.com/developers/components/reference)

### discord.js: a ticket form modal

Not run — check before use. (`LabelBuilder` and modal select support arrived in later discord.js 14 minors; method names **unverified** for your version. The raw JSON shape below is from the Discord docs and works with any library that lets you send raw components.)
```ts
import { MessageFlags, type ButtonInteraction, type ModalSubmitInteraction } from "discord.js";

// Raw API shape: type 9 = MODAL response; Label = 18, Text Input = 4, String Select = 3, File Upload = 19, Text Display = 10
export async function openTicketForm(i: ButtonInteraction) {
  await i.showModal({
    custom_id: "ticket:form",
    title: "Open a support ticket",
    components: [
      { type: 10, content: "Staff usually reply within **2 hours** (09:00–17:00 UTC)." },
      { type: 18, label: "Topic", component: {
          type: 3, custom_id: "topic", required: true, options: [
            { label: "Billing", value: "billing", emoji: { name: "💳" } },
            { label: "Bug report", value: "bug", emoji: { name: "🐞" } },
            { label: "Other", value: "other", emoji: { name: "❓" } },
          ] } },
      { type: 18, label: "What happened?", description: "Steps, what you expected, what you saw",
        component: { type: 4, custom_id: "details", style: 2, min_length: 20, max_length: 1500, required: true } },
      { type: 18, label: "Screenshots (optional)",
        component: { type: 19, custom_id: "files", min_values: 0, max_values: 3, required: false } },
    ],
  } as never); // cast: older typings may not know the new component types
}

export async function onTicketForm(i: ModalSubmitInteraction) {
  await i.deferReply({ flags: MessageFlags.Ephemeral });
  // Read values from i.fields / raw i.components depending on library version.
  // Create a private thread, post the answers as a CV2 container, add support role, then:
  await i.editReply("Ticket opened: check the new thread. You'll be pinged when staff reply.");
}
```

### discord.py: modal with labels

Not run — check before use. (discord.py 2.6 adds `ui.Label` and modal selects; check the docs for your version.)
```python
import discord
from discord import ui

class TicketForm(ui.Modal, title="Open a support ticket"):
    intro = ui.TextDisplay("Staff usually reply within **2 hours** (09:00–17:00 UTC).")
    topic = ui.Label(text="Topic", component=ui.Select(options=[
        discord.SelectOption(label="Billing", value="billing", emoji="💳"),
        discord.SelectOption(label="Bug report", value="bug", emoji="🐞"),
        discord.SelectOption(label="Other", value="other", emoji="❓"),
    ]))
    details = ui.Label(text="What happened?", description="Steps, what you expected, what you saw",
                       component=ui.TextInput(style=discord.TextStyle.paragraph, min_length=20, max_length=1500))

    async def on_submit(self, interaction: discord.Interaction):
        topic = self.topic.component.values[0]          # type: ignore[attr-defined]
        text = self.details.component.value             # type: ignore[attr-defined]
        await interaction.response.send_message(f"Ticket opened ({topic}). Check the new thread.", ephemeral=True)
```

---

## 5. Embeds (legacy, still useful)

Embeds remain fine for logs, feed posts and simple cards. Limits (from Discord's embed docs, widely used; re-check): title 256, description 4,096, up to 25 fields (name 256, value 1,024), footer 2,048, author name 256, **6,000 characters total** per embed set, up to **10 embeds** per message; message `content` 2,000 characters.

**Embed design rules**
1. **One purpose per embed**: a log entry, a profile, a result. Don't stack 5 embeds for one answer.
2. **Colour = meaning**, consistent across the bot: green success, red destructive/error, yellow warning/pending, brand colour for neutral. Never rely on colour alone; include a word or emoji.
3. **Title = the answer** ("Ticket #142 closed"), description = details, fields for 2–6 key/value pairs (inline fields make 2–3 columns on desktop but stack on mobile).
4. **Timestamps** via `<t:UNIX:f>` / `<t:UNIX:R>` (render in each reader's timezone and language), or the embed `timestamp` field.
5. **Footer** for metadata (IDs, "Requested by"), not for important text (it's small and grey).
6. **Images:** `thumbnail` for identity (avatar, item icon), `image` for the content itself. Provide meaningful file names.
7. **Mobile first:** about 50% of Discord use is mobile (estimate); test on a phone. Long inline field rows wrap badly.
8. **Links:** masked links `[text](url)` in descriptions; avoid raw long URLs.
9. **Don't fake buttons** with emoji in text; use components.
10. **Escape user input** (markdown and mentions) and set `allowedMentions`.

**Embeds vs Components V2**

| Need | Use |
|---|---|
| Simple log/feed card, webhooks | Embed |
| Buttons inside the card, multiple images, files in context, more than 25 key/values | CV2 |
| Mixed text + embed in one message | Embed (CV2 removes `content`) |
| Very long formatted text (> 4,096) | Split across messages or use a file |

---

## 6. Pagination

Rules: ephemeral for personal lists; buttons `⏮ ◀ page x/y ▶ ⏭` or a select for jumping; disable buttons at the ends; only the invoker can page (check `interaction.user.id`); stop listening after a timeout and disable buttons; encode state in the `customId` so it survives restarts.

Not run — check before use.
```ts
// Stateless pagination: state lives in customId "pg:<listKey>:<page>:<ownerId>"
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags, type ButtonInteraction } from "discord.js";

const PER_PAGE = 10;

export function pageRow(listKey: string, page: number, pages: number, owner: string) {
  const btn = (id: string, label: string, target: number, disabled: boolean) =>
    new ButtonBuilder().setCustomId(`pg:${listKey}:${target}:${owner}:${id}`).setLabel(label)
      .setStyle(ButtonStyle.Secondary).setDisabled(disabled);
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    btn("first", "⏮ First", 0, page === 0),
    btn("prev", "◀ Prev", page - 1, page === 0),
    new ButtonBuilder().setCustomId("pg:noop").setLabel(`${page + 1} / ${pages}`).setStyle(ButtonStyle.Secondary).setDisabled(true),
    btn("next", "Next ▶", page + 1, page >= pages - 1),
    btn("last", "Last ⏭", pages - 1, page >= pages - 1),
  );
}

export async function onPageButton(i: ButtonInteraction, loadPage: (key: string, page: number) => Promise<{ text: string; pages: number }>) {
  const [, key, pageStr, owner] = i.customId.split(":");
  if (i.user.id !== owner) return i.reply({ content: "Run the command yourself to browse this list.", flags: MessageFlags.Ephemeral });
  const page = Number(pageStr);
  const { text, pages } = await loadPage(key!, page);
  await i.update({ content: text, components: [pageRow(key!, page, pages, owner!)] });
}
```
Labels include text ("Prev", "Next"), not arrows alone, so screen readers announce them sensibly. Add a unique suffix so two buttons with the same target page don't share a `customId` (IDs must be unique per message).

---

## 7. Confirmations

Confirm destructive or expensive actions (ban, delete panel, reset economy, spend premium currency) with an **ephemeral** prompt that states the consequence, uses a red button for the destructive choice, and times out.

Not run — check before use.
```ts
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, MessageFlags, type ChatInputCommandInteraction } from "discord.js";

export async function confirm(i: ChatInputCommandInteraction, question: string, yesLabel: string): Promise<boolean> {
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("confirm:yes").setLabel(yesLabel).setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId("confirm:no").setLabel("Cancel").setStyle(ButtonStyle.Secondary),
  );
  const res = await i.reply({ content: question, components: [row], flags: MessageFlags.Ephemeral, withResponse: true });
  try {
    const click = await res.resource!.message!.awaitMessageComponent({
      componentType: ComponentType.Button, time: 30_000, filter: b => b.user.id === i.user.id,
    });
    const yes = click.customId === "confirm:yes";
    await click.update({ content: yes ? "Done." : "Cancelled. Nothing changed.", components: [] });
    return yes;
  } catch {
    await i.editReply({ content: "Timed out. Nothing changed.", components: [] });
    return false;
  }
}
// Usage: if (await confirm(i, "Reset **all** levels in this server? This can't be undone.", "Reset levels")) { ... }
```
Collectors live in memory; for confirmations that must survive restarts, use the stateless `customId` pattern from pagination.

---

## 8. Accessibility

- **Every button has a text label.** Emoji-only buttons (✓ ✗ ?) are fast for sighted users but screen readers read emoji names inconsistently. Use emoji + short label ("✅ Going").
- **Alt text:** set `description` on Thumbnail and Media Gallery items; it's read by screen readers.
- **Don't encode meaning in colour alone** (accent bars, button colours). Add words: "⚠️ Warning", "Closed".
- **Avoid ASCII art and box-drawing tables** in messages; screen readers read every character. Use lists and bold labels.
- **Headings and structure:** use markdown headings in Text Display for long messages so content is scannable.
- **Time:** use Discord timestamps (`<t:…>`), which are localised and readable.
- **Motion:** avoid flashing GIF banners; respect that users may have "reduce motion" on.
- **Timeouts:** give at least 30–60 s for confirmations and games; say when something expires.
- **Spoilers:** content warnings before spoilered media.
- See [[Accessibility Checklist]] and [[Web Accessibility WCAG 2.2 AA]] for the web dashboard side.

---

## 9. Localisation

**Commands:** set `name_localizations` and `description_localizations` per locale (e.g. `de`, `fr`, `es-ES`, `pt-BR`, `ja`, `ko`, `zh-CN`, `en-GB`, `en-US`). Discord shows the user's client language. Fallbacks: en-US ↔ en-GB, es-419 → es-ES, then the default. Interaction payloads always use the **default** names, so your handler code doesn't change.

**Replies:** use `interaction.locale` (the user's language) for personal replies and `interaction.guildLocale` (the server's community language) for public posts.

Not run — check before use.
```ts
import { SlashCommandBuilder, Locale } from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("remind").setDescription("Set a reminder")
  .setNameLocalizations({ [Locale.German]: "erinnern", [Locale.French]: "rappel", [Locale.SpanishES]: "recordar" })
  .setDescriptionLocalizations({
    [Locale.German]: "Eine Erinnerung setzen", [Locale.French]: "Créer un rappel", [Locale.SpanishES]: "Crear un recordatorio",
  })
  .addStringOption(o => o.setName("when").setDescription("When, e.g. in 2h")
    .setNameLocalizations({ [Locale.German]: "wann", [Locale.French]: "quand" })
    .setDescriptionLocalizations({ [Locale.German]: "Wann, z. B. in 2h", [Locale.French]: "Quand, ex. dans 2h" })
    .setRequired(true));

const strings = {
  "en-US": { saved: (t: number) => `Got it, I'll remind you <t:${t}:R>.` },
  de: { saved: (t: number) => `Alles klar, ich erinnere dich <t:${t}:R>.` },
  fr: { saved: (t: number) => `C'est noté, je te rappelle <t:${t}:R>.` },
} as const;
export const t = (locale: string) => strings[locale as keyof typeof strings] ?? strings["en-US"];
```
Plan text expansion (German/French run 20–35% longer; button labels ≤ 80 chars). Translate the App Directory listing too. See [[Localisation and Translation Tools]] and [[Localisation Layout - RTL and Text Expansion]].

---

## Worked example: redesigning a `/balance` command

**Before:** prefix `!bal`, public embed with 8 inline fields (wallet, bank, net worth, items, daily, weekly, streak, rank), red/green colours only, no buttons. Users spam it in `#general`.

**After:**
1. `/balance [user]`: own balance is **ephemeral**; viewing someone else's is public only if they opted into a public profile.
2. CV2 container, accent = brand colour: Section with `## 💰 1,240 coins` + "Bank 5,000 · Net worth 9,830" and the user's avatar as Thumbnail (alt "Avatar of Name").
3. Separator, then Text Display: "Daily ready <t:…:R> · Streak 🔥 12 days".
4. Action row: "🎁 Claim daily" (Success, disabled until ready), "🎒 Inventory", "🛒 Shop".
5. Errors: if the economy is disabled in this server: "Economy is turned off here. A server admin can enable it in /config economy."
6. Localised command names for the top 5 locales of the bot's servers.
7. Result: fewer public messages, one-tap next actions, readable on mobile.

---

## FAQ

**Should I switch everything to Components V2?**
No. Use CV2 for interactive cards and rich layouts. Keep embeds for logs, webhooks and simple feeds. You can't mix `content`/`embeds` with CV2 in one message.

**Why does my CV2 message ping everyone mentioned?**
Mentions inside Text Display notify like normal content. Pass `allowedMentions: { parse: [] }` (or a precise users/roles list).

**Can I open a modal after deferring?**
No. A modal must be the first response. If you need slow work first, open the modal immediately and do the work on submit.

**How many buttons can a message have?**
Classic: 5 action rows × 5 buttons. With CV2 the total is 40 components, counting nested ones.

**Ephemeral or public for `/rank`?**
Public if the community enjoys it (rank cards are social), with a cooldown; ephemeral for balances and private stats.

**Do I need autocomplete or choices?**
Choices for fixed sets ≤ 25 (shown immediately). Autocomplete for large or dynamic sets. They can't be combined on one option.

## Pitfalls
- **Emoji-only buttons** with no labels (accessibility).
- **Not setting `allowedMentions`** on content that includes user text or mentions.
- **Assuming autocomplete values are valid**; Discord doesn't validate them.
- **Duplicate `customId`s** in one message (rejected by the API).
- **Collectors for long-lived buttons**: they die on restart; use stable `customId` handlers.
- **Huge inline-field embeds** that break on mobile.
- **Public error messages** that embarrass users; keep errors ephemeral.
- **Editing messages too often** (progress bars, live timers) and hitting rate limits; throttle to ~1 edit / 2 s.
- **Typings lag the API**: new modal components may need raw JSON or a library update.

## Checklist
- [ ] Commands grouped by noun; descriptions start with a verb; admin commands hidden by default
- [ ] Every interaction replies or defers within 3 s; errors are ephemeral with a next step
- [ ] Personal data replies are ephemeral
- [ ] Buttons have labels; media have alt text; meaning not by colour alone
- [ ] `allowedMentions` set wherever user text or mentions appear
- [ ] Pagination/confirm buttons check the invoker and expire cleanly
- [ ] Command names/descriptions localised for top locales; replies use `interaction.locale`
- [ ] Tested on desktop and mobile, light and dark themes

## Quick reference

| Task | discord.js | discord.py |
|---|---|---|
| Ephemeral reply | `reply({ content, flags: MessageFlags.Ephemeral })` | `response.send_message(content, ephemeral=True)` |
| Defer | `deferReply({ flags: MessageFlags.Ephemeral })` | `response.defer(ephemeral=True, thinking=True)` |
| CV2 message | `components: [container], flags: MessageFlags.IsComponentsV2` | `send(view=LayoutView(...))` |
| Container | `new ContainerBuilder().setAccentColor(0xHEX)` | `ui.Container(..., accent_color=...)` |
| Section | `new SectionBuilder().addTextDisplayComponents(...).setThumbnailAccessory(...)` | `ui.Section(ui.TextDisplay(...), accessory=ui.Thumbnail(url))` |
| Separator | `new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Large)` | `ui.Separator(spacing=discord.SeparatorSpacing.large)` |
| Gallery | `new MediaGalleryBuilder().addItems(i => i.setURL(u).setDescription(alt))` | `ui.MediaGallery(discord.MediaGalleryItem(u, description=alt))` |
| Modal | `showModal(modal)` | `response.send_modal(Modal())` |
| Autocomplete | `respond([{name, value}])` | `@cmd.autocomplete("opt")` returning `app_commands.Choice` list |
| Localised names | `setNameLocalizations({...})` | `app_commands.locale_str` + a `Translator` |
| Timestamp | `` `<t:${unix}:R>` `` | `discord.utils.format_dt(dt, "R")` |

---

## Unverified / changes fast
- discord.js builder method names for **modal Labels, File Upload, Radio/Checkbox** components (added in recent 14.x minors) were not checked against a specific version; the raw JSON shapes are from Discord's component reference (2026-11-30).
- discord.py `ui.Label` and modal select support: from 2.6 docs/examples via search; exact attribute names (e.g. `.component.values`) **unverified**.
- Embed limits (256/4,096/25/1,024/2,048/6,000/10) are from Discord's long-standing embed docs, not re-checked this session.
- Separator spacing enum names in discord.py (`SeparatorSpacing.large`) **unverified**.
- "About 50% of Discord use is mobile" is an estimate, not a published figure.

## Real-world references
- Discord component reference (with all images above): https://docs.discord.com/developers/components/reference
- Components overview and the `IS_COMPONENTS_V2` flag: https://docs.discord.com/developers/components/overview
- Application commands (types, limits, localisation): https://docs.discord.com/developers/interactions/application-commands
- discord.js guide, display components: https://www.discordjs.guide/legacy/popular-topics/display-components
- discord.py `embed_like.py` and `layout.py` examples (v2.6): https://github.com/Rapptz/discord.py/tree/master/examples/views
- Apollo and Pokétwo screens in [[Discord Bot Teardowns - What the Top Bots Do Right]].

## Sources
- https://docs.discord.com/developers/components/reference — component types/IDs, 40-component and 4,000-char limits, button styles, select/modal limits (checked 2026-11-30).
- https://docs.discord.com/developers/components/overview — `IS_COMPONENTS_V2` (`1<<15`), disables content/embeds, legacy not deprecated (checked 2026-11-30).
- https://docs.discord.com/developers/interactions/application-commands — command limits, 8,000-char total, localisation fallbacks, contexts, entry point (checked 2026-11-30).
- https://sources.debian.org/data/main/p/python-discord/2.6.4+dfsg-2/examples/views/embed_like.py — discord.py 2.6 LayoutView/Container/Section example (checked 2026-11-30).
- https://www.discordjs.guide/legacy/popular-topics/display-components — discord.js builders and `MessageFlags.IsComponentsV2` (checked 2026-11-30).

## Related
- [[Discord Bot Features That Make a Great Bot]] · [[Discord Bot Teardowns - What the Top Bots Do Right]] · [[Discord Bot Monetisation and Growth]]
- [[Discord Bots Build Guide]] · [[Template - Discord Bot]]
- [[Laws of UX]] · [[Forms and Validation UX]] · [[UI Component Behaviour Specs - Inputs and Selection]] · [[Component State Matrix]]
- [[Accessibility Checklist]] · [[Localisation and Translation Tools]] · [[Localisation Layout - RTL and Text Expansion]]
- [[App Types Playbook MOC]]
