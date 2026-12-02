---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-12-01
tags: [roblox, collaboration, team-create, hiring, contracts, groups]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Working on a Roblox game with other people: Team Create permissions, Live Scripting vs Drafts Mode, comments and script history, packages for shared assets, group-owned games and roles, hiring through Talent Hub and communities, fixed vs percentage pay with group payouts, what a contract should say, and how to protect the game from leaks and takeovers."
use-when: ["adding a scripter, builder or modeller to a Roblox game", "choosing between Live Scripting and Drafts Mode", "moving a game into a group", "deciding how to pay a Roblox developer", "writing a simple contract for Roblox work", "removing a collaborator safely"]
stack: [roblox, luau]
level: beginner
---

# Team Create, Collaboration and Hiring Roblox Devs

> [!summary] TL;DR
> - Put any game that more than one person works on in a **group**. Give people a **role** with the least permission they need; never share the owner account, never give out the group's owner rank.
> - **Team Create** turns on when you add collaborators. **Live Scripting** (default) edits scripts together in real time; **Drafts Mode** (File → Experience Settings) lets each person edit and test locally, then **Commit** and merge. File-first teams use Rojo + Git instead.
> - Share models, UI and modules between places with **packages** owned by the group. Use script history and place version history to recover from mistakes.
> - Pay: **fixed price per milestone** for most work; **percentage** (recurring group payouts) only for long-term core team members with a written agreement. Pay part up front for new contacts, the rest on delivery.
> - Every hire gets a short **written contract**: scope, milestones, price, deadlines, who owns the work (you do), confidentiality, how access ends.
> - Collaborating requires an **age check**, and age rules limit who can work with whom.

## Use this note when
- You're bringing someone onto your game, or joining someone else's.
- You need to choose a collaboration workflow.
- You're about to pay a developer and want to avoid being scammed (or scamming by accident).
- Read instead: [[Studio Workflow, Tooling and Testing]] for Rojo/Git workflows; [[Free Models, Plugins and Backdoors - Staying Safe]] for code you receive from others; [[Monetisation]] for DevEx and revenue; [[Git Conventions and Templates]] for branching and commit rules.

## Team Create basics

From the Creator Docs collaboration page (checked 2026-11-28):

| Item | Detail |
|---|---|
| Turn on | Adding collaborators (Manage Collaborators) enables Team Create; disable from the Live Collaborators window (*Disable Team Create*) |
| Age check | Required before you can collaborate; age-based rules limit which collaborators you can work with |
| Permissions | **Owner** (full control) · **Edit** (edit + play) · **Play** (play privately) · **No Access** |
| User-owned games | Edit access only for Roblox **friends** |
| Group games | Edit access comes from group roles (*Edit experiences* permission in the Creator Dashboard, applies to all group games). Individuals can be added to group games for Play only |
| Comments | Attach comments to objects in the viewport, tag `@username`, resolve/unresolve, email digests (Window → Collaboration) |
| Activity History | Chronological log of key changes |

### Live Scripting vs Drafts Mode

| | Live Scripting (default) | Drafts Mode |
|---|---|---|
| How | Everyone edits the same script live, coloured cursors | Each person edits a local draft, tests it, then commits |
| Saving | Auto-saves every 5 minutes; Ctrl+S to save | Drafts persist locally until committed |
| Conflicts | You see each other typing; easy to step on each other | *Compare With Server*, *Merge From Server* (choose Draft / Server / Other), *Merge All* |
| Deleted scripts | n/a | *Restore Script* (may need re-parenting) |
| Turn on | — | File → Experience Settings; collaborators must leave the session for it to apply |
| Best for | Pairing, small teams, builders tweaking scripts | Scripters who want to test before others see changes |

The Drafts window has to be added to a custom toolbar tab to show it.

### Script history and reverting
- Right-click a script → **View Script History**: committed versions, dates, authors, diffs against the previous version.
- **Only the owner** can revert changes made by other editors. Disable collaboration before reverting, or active sessions' auto-saves can overwrite the revert.
- Place **Version History** (Creator Hub → place → version history) restores whole-place versions — your last line of defence.

### When to move beyond Team Create
Once you have two or more scripters, a **file-first** setup (Rojo + Git + pull requests) gives real diffs, code review and CI. Builders keep working in Team Create; code is synced from Git. See [[Studio Workflow, Tooling and Testing]] and [[Template - Roblox Rojo Project]]. Roblox's roadmap mentions **Branch and Merge** for places (recorded as early 2027 in [[Studio Workflow, Tooling and Testing]]) — **unverified** delivery.

## Packages

A **package** is a reusable asset (model, UI, module) with versions. Change it once, update everywhere.

- Create: select a model/folder → right-click → *Convert to Package* (a single part must be grouped in a Model first). Set **Ownership** to the **group** in the dialog — the asset system does **not** support transferring a package's ownership later, so a package made under a personal account stays personal.
- Each copy gets a **PackageLink** child (chain icon). Deleting or moving the PackageLink silently turns the copy back into a plain model.
- Auto-update: select the PackageLink → **AutoUpdate** in Properties. Copies update when a place is opened in Studio; modified copies are skipped. For nested packages only the top-level setting counts.
- Modified copies show as changed; **Publish to Package** makes a new version, **Undo Changes to Package** reverts. **Package Details → Versions** restores old versions; **Compare Package Versions** diffs them (visual, properties, script).
- **Update All** (mass update) saves the places but does **not publish** them — you still publish each place.
- Attributes on the package root act as **configuration**: per-copy values survive updates (shown bold italic), so one door package can have different `KeyId`s per copy.
- Scripts inside an unmodified package are read-only; unlocking them marks the package modified.
- Sharing: Package Details → Permissions → **Use & View** (insert, can't edit) or **Edit** (publish new versions) for friends, games, groups or group roles. Revoking access stops updates and reinsertion but does not remove copies already in someone's place.
- Uses: shared lobby UI across places, door/portal prefabs, a shared `Shared` module set when not using Rojo.
- Package permissions follow the owner; group packages can be used by group members with the right permissions.
- Don't auto-update packages owned by **someone else** — their change ships into your game ([[Free Models, Plugins and Backdoors - Staying Safe]]).

## Group-owned games

Why a group:
- The game survives if one account is lost, banned or leaves.
- Roles give scoped permissions (edit, configure, manage ads, see analytics, spend group funds).
- Revenue goes to **group funds**, which can be paid out to members.
- Assets (animations, audio, meshes, packages) published to the group are usable by all group games — animations must be owned by the game's owner to play ([[Animation and VFX in Roblox]]).

Role design (example):

| Role | Permissions |
|---|---|
| Owner (one person, 2-step verification, never shared) | Everything |
| Lead dev | Edit experiences, manage places, view analytics; **not** spend group funds |
| Developer | Edit experiences |
| Contractor | Edit experiences, time-limited (remove role at contract end) |
| Moderator | In-game admin via your own system ([[Admin, Moderation and Reporting Tools]]); no Studio access |
| Tester | Play access to private test places |

Moving an existing user-owned game into a group: Roblox has a self-serve **experience ownership transfer** (checked 2026-12-01 on the Creator Docs "Game ownership transfer" page). Creations → the game → Configure → Settings → **Initiate ownership transfer**, pick a group where you can publish, type the game's name to confirm; the group then accepts. On acceptance Roblox makes the game **private and closes all its servers**, and removes stored card details. Search ranking is kept if the title stays the same, the new owner isn't moderated, and you make the game public again straight away. Funds earned before the transfer stay with the old owner. User-to-group is the documented path; group-to-group was "under investigation" in the beta thread — **unverified** whether it is live. Whether every pass, product, badge and DataStore keeps working unchanged is **unverified**; DevForum beta users reported game-pass issues. Plan a maintenance window, test purchases right after, and still set up the group **before** launch when you can.

### Using group ranks in-game
Dev tools and debug commands often key off group rank. Check on the server, cache, fail closed.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Security/TeamAccess.luau
local Players = game:GetService("Players")

local GROUP_ID = 0         -- your group id
local DEV_RANK = 200       -- rank number for "Developer" and above
local cache: { [Player]: number } = {}

local TeamAccess = {}

local function loadRank(player: Player): number
	for attempt = 1, 3 do
		local ok, rank = pcall(function()
			return player:GetRankInGroup(GROUP_ID)
		end)
		if ok and typeof(rank) == "number" then
			return rank
		end
		task.wait(attempt)
	end
	return 0 -- fail closed: treat as not a developer
end

function TeamAccess.isDev(player: Player): boolean
	local rank = cache[player]
	if rank == nil then
		rank = loadRank(player)
		cache[player] = rank
	end
	return rank >= DEV_RANK
end

Players.PlayerAdded:Connect(function(p) task.spawn(TeamAccess.isDev, p) end)
Players.PlayerRemoving:Connect(function(p) cache[p] = nil end)

return TeamAccess
```

Group rank is cached by Roblox per server session too; demoting someone takes effect for new servers (**unverified** how fast for existing ones). For instant removal, also keep a server-side denylist you can update via MessagingService.

## Hiring

### Where to find people
- **Talent Hub** (talent.roblox.com): Roblox's own job board for creators — post jobs, browse portfolios, chat. It has had verification features and team pages; a redesigned "new Talent Hub" has been discussed on the DevForum in 2026 — **unverified** current state and features. Restricted accounts can't access it.
- **Developer communities** (Discord servers, the DevForum) with hiring channels — check each community's rules and reputation systems.
- **Portfolios:** ask for games they worked on, with their exact role, and a short paid test task for big contracts.

### Pay models

| Model | Good for | Risks |
|---|---|---|
| **Fixed price per task/milestone** | Most work: a system, a map, a set of models, UI | Scope creep — write the scope down |
| **Hourly** | Ongoing maintenance, bug fixing | Hard to verify hours; set a weekly cap |
| **Percentage of revenue** | Long-term core team (co-founders, lead dev) | Most games earn little, so the dev may feel underpaid; disputes over "net" revenue; requires trust and a long-term group |
| **Fixed + small percentage** | Key hires on a game with traction | Same as above, smaller |
| **"Exposure" / unpaid** | Nobody | Don't |

Practical rules:
- New contact: **part up front** (e.g. 25–50%), rest on delivery; milestones for big jobs.
- **Robux** payments go through group payouts (one-time payouts from group funds; recurring percentage payouts to members). Group payout eligibility rules and holds apply — **unverified** current details; check the group's Revenue → Payouts page.
- **USD/other currencies** (PayPal, bank) are outside Roblox; you're dealing with real-money law (tax, contracts, possibly minors). If either party is under 18, get a parent/guardian involved for real-money deals.
- Market rates vary hugely by skill and system size; get several quotes. No reliable public rate table exists.
- Don't pay through "middlemen" you don't know.

## Contracts

A one-page written agreement beats a Discord message. Include:

1. **Parties** (Roblox usernames + contact, legal names if real money).
2. **Scope**: what exactly is delivered (e.g. "ProfileStore-based data module with session locking, receipts, migrations; strict Luau; tests for migrations").
3. **Acceptance criteria**: how you'll check it's done (runs in a test place, passes listed tests, no console errors) — see [[AI Task Brief and Acceptance Criteria Templates]].
4. **Milestones and payment**: amounts, currency, method, dates, what's paid up front.
5. **Revisions**: how many rounds of fixes are included; what counts as new work.
6. **Ownership (IP)**: all delivered work is owned by the game owner/group on full payment; dev may show it in a portfolio (or not, if confidential).
7. **Confidentiality**: no sharing of the place, code or unreleased content.
8. **Access**: what access is granted (role, places), and that it's removed at the end.
9. **Percentage deals**: what revenue counts (gross Robux into the group? after ads? after other payouts?), how often it's paid, what happens if the dev leaves, minimum commitment.
10. **Termination**: either side can end it; what's paid for partial work.

This isn't legal advice; for significant real-money deals, use a proper contract reviewed by someone qualified in your country.

## Protecting your game

| Risk | Protection |
|---|---|
| Collaborator takes over the game | Group ownership; nobody but you has owner rank; 2-step verification on the owner account |
| Phished collaborator account | Require 2-step verification for anyone with Edit; least privilege; remove inactive editors |
| Backdoor inserted by a collaborator | Code review (Git PRs), scan places before publish ([[Free Models, Plugins and Backdoors - Staying Safe]]) |
| Leaked place file / copied game | Keep places **not** copyable; share only what's needed; give contractors a **test place** with the relevant part instead of the full game |
| Leaked secrets | Keys in the experience Secrets Store, not scripts; rotate on team changes ([[Open Cloud and External Tools for Roblox]]) |
| Dispute over pay | Written contract; milestone payments; keep chat logs |
| Contractor disappears mid-task | Milestones; code in your Git repo from day one |
| Group funds drained | Only the owner can spend funds; no "spend group funds" permission for others |

Offboarding checklist: remove the group role, remove from Team Create collaborators, remove from test places, rotate any Open Cloud keys or webhooks they saw, remove from Discord staff channels, revoke Git access.

## Worked example

You're adding a contract scripter to build the boss raid from [[Places, Teleports and Server Management]].

1. **Group setup:** game is owned by the group; you're the only owner rank. Create role "Contractor" with *Edit experiences* only.
2. **Brief + contract:** scope = raid place gameplay (boss AI, hitboxes, reward grant via existing `PlayerData`), strict Luau, server-authoritative, uses existing `Net` and `Guard`; acceptance = 4-player test passes, fuzz harness shows no state change on junk ([[Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo]]); payment = 3 milestones (AI, combat, rewards), 30% up front.
3. **Access:** they get the Contractor role, Git access to the repo (branch protection on main), and a test universe copy. No access to the live universe's Open Cloud keys.
4. **Workflow:** they open PRs; you review remote handlers against [[Common Roblox Exploits and How to Stop Them]]; CI runs selene/luau-lsp.
5. **Payment:** each milestone paid via group one-time payout after acceptance.
6. **Offboard:** remove role, Git access, test place access; rotate the test universe's key.

## What great looks like

A team setup an AI (or a lead) can verify, item by item:

| Area | Quality bar |
|---|---|
| Ownership | Game, packages, animations, audio, passes and products all owned by **one group**; one owner account with 2-step verification and a recovery method only the owner controls |
| Access | Every person has a named role with the fewest permissions; a written list of who has what; no "Edit" for people who haven't touched the game in 30 days |
| Code flow | Scripts live in Git (Rojo) **or** Drafts Mode — never three scripters in Live Scripting on the same modules; `main` is protected; every remote handler is reviewed by someone other than its author |
| Places | Separate **test universe** (copy of the live game with its own DataStores and keys) for contractors and experiments; the live universe is only published from a reviewed branch |
| Live admin | Staff powers checked on the server against group rank **plus** a denylist that can revoke someone in seconds across all servers (code below) |
| Paperwork | One-page contract per hire with acceptance criteria; payments tied to milestones; chat logs kept |
| Exit | Offboarding checklist run the same day someone leaves; keys and webhooks they saw are rotated |

## Code: staff access with instant revoke

Group rank alone is slow to revoke (running servers may keep the old rank). This module combines rank, an allowlist for non-group helpers, and a **denylist** pushed to every server through MessagingService and stored in a DataStore so new servers see it too.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Security/StaffAccess.luau
-- Server-only. Decides who may use dev/admin commands. Fails closed.
local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local MessagingService = game:GetService("MessagingService")

local GROUP_ID = 0            -- your group id
local STAFF_RANK = 200        -- minimum rank for staff tools
local TOPIC = "StaffRevoke"
local store = DataStoreService:GetDataStore("StaffDenylist_v1")

local denied: { [number]: boolean } = {}
local rankCache: { [number]: number } = {}

local StaffAccess = {}

local function retry<T>(fn: () -> T, tries: number): (boolean, T?)
	for i = 1, tries do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		task.wait(2 ^ i)
	end
	return false, nil
end

local function loadDenylist()
	local ok, data = retry(function()
		return store:GetAsync("list")
	end, 3)
	if ok and typeof(data) == "table" then
		for _, id in data :: { any } do
			if typeof(id) == "number" then
				denied[id] = true
			end
		end
	end
end

local function rankOf(player: Player): number
	local cached = rankCache[player.UserId]
	if cached then
		return cached
	end
	local ok, rank = retry(function()
		return player:GetRankInGroup(GROUP_ID)
	end, 3)
	local value = if ok and typeof(rank) == "number" then rank else 0
	rankCache[player.UserId] = value
	return value
end

function StaffAccess.isStaff(player: Player): boolean
	if denied[player.UserId] then
		return false
	end
	return rankOf(player) >= STAFF_RANK
end

-- Call from a trusted path only (owner command, Open Cloud message, Studio command bar).
function StaffAccess.revoke(userId: number)
	denied[userId] = true
	retry(function()
		return store:UpdateAsync("list", function(old: any)
			local list: { number } = if typeof(old) == "table" then old else {}
			if not table.find(list, userId) then
				table.insert(list, userId)
			end
			return list
		end)
	end, 3)
	pcall(function()
		MessagingService:PublishAsync(TOPIC, userId)
	end)
end

task.spawn(function()
	loadDenylist()
	pcall(function()
		MessagingService:SubscribeAsync(TOPIC, function(message)
			local id = message.Data
			if typeof(id) == "number" then
				denied[id] = true
				rankCache[id] = nil
			end
		end)
	end)
end)

Players.PlayerRemoving:Connect(function(p)
	rankCache[p.UserId] = nil
end)

return StaffAccess
```

Notes: the denylist entry can also be written from outside the game with the Open Cloud DataStore API and a MessagingService publish (see [[Open Cloud and External Tools for Roblox]]), so an owner can revoke a rogue moderator from a phone. Every staff command handler must call `StaffAccess.isStaff` itself — never trust a client flag that says "I am staff".

## Code: team Git workflow files

For Rojo teams, three small files make review real. Not run — check before use.

`.github/CODEOWNERS` — remote handlers and data code need the lead's review:

```text
# Everything under the network and data layers needs the lead dev
/src/server/Net/        @your-org/lead-devs
/src/server/Data/       @your-org/lead-devs
/src/server/Receipts/   @your-org/lead-devs
```

`.github/workflows/luau.yml` — lint and type-check every pull request:

```yaml
name: luau
on: [pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: CompeyDev/setup-rokit@v0.1.2   # installs tools pinned in rokit.toml; check the current action name/version
      - run: rojo sourcemap default.project.json -o sourcemap.json
      - run: selene src
      - run: stylua --check src
      - run: luau-lsp analyze --sourcemap=sourcemap.json --definitions=globalTypes.d.luau src
```

The `globalTypes.d.luau` file comes from the luau-lsp releases; pin its version. Tool names and the setup action change — check [[Studio Workflow, Tooling and Testing]] before copying.

`PULL_REQUEST_TEMPLATE.md` (short):

```markdown
## What changed
## How I tested (place, number of players, devices)
## Remotes touched — validated on server? rate-limited? (yes/no per remote)
## Data schema changed? migration added?
```

## Decision guide

| Situation | Do this |
|---|---|
| Solo dev + one builder | Team Create, Live Scripting; builder never edits scripts |
| Two or more scripters | Rojo + Git with PR review; builders stay in Team Create on the same place |
| Non-coders must tweak numbers | Put tunables in Attributes or a `Config` ModuleScript owned by one person; others request changes |
| Shared props across 5+ places | Group-owned packages with AutoUpdate on, configured by root Attributes |
| Contractor on a sensitive system | Test universe, branch access only, no live keys; merge after your review |
| Game already earning, moving to a group | Ownership transfer during a low-traffic hour; re-publish immediately; test every pass and product |
| Long-term partner wants a share | Fixed salary-like milestones + small revenue share defined on **group Robux income after other payouts**, reviewed every 3 months |
| Anyone under 18 in a real-money deal | Parent/guardian signs; prefer Robux group payouts |

## Second worked example: outsourcing art for a tycoon

A solo scripter builds a tycoon ([[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]]) and hires a **modeller** and a **UI artist**.

1. **Briefs with references.** Modeller: 12 droppers/conveyors at three upgrade tiers, under 2,000 triangles each, one `MeshPart` per object plus a `Model` with named attachment points (`DropPoint`, `ConveyorStart`), textures 512×512, style matched to two reference images. UI artist: shop, rebirth and settings screens as layered PNG/SVG exported at 2× with a 9-slice guide, matching [[Sleek Game and Roblox UI References]].
2. **Delivery format.** Models uploaded **to the group** (Asset Manager, group as creator) so the game can use them; or delivered as `.fbx` and uploaded by the owner. UI images uploaded by the owner to the group so asset ownership is clean.
3. **Acceptance.** Meshes pass the triangle budget, pivot and scale are correct (1 stud ≈ 0.28 m), no hidden extra parts; UI images line up at 360×640 phone and 1920×1080 desktop with UIScale.
4. **Pay.** Two milestones each, 30% up front, group one-time payouts in Robux or an outside payment with a short invoice.
5. **No Studio access needed.** Neither artist joins Team Create; the scripter imports and wires the assets. This removes the main leak and backdoor risk.

For hiring outside Roblox (web, desktop, Discord bot work), the same scope → milestone → acceptance pattern is in [[Working with Collaborators and Freelancers]].

## Common AI mistakes
- **Suggesting the owner share their password "for Team Create".** Never; add a collaborator or role instead.
- **Treating a client remote as proof of staff status** (e.g. `if args.isAdmin`). Staff checks are server-side by UserId/rank.
- **Assuming `GetRankInGroup` updates live.** It is cached; pair it with a denylist for revokes.
- **Telling users to "just transfer the game" without warning** that the game goes private and servers close.
- **Recommending packages from a contractor's personal account.** Ownership can't be moved; re-create under the group.
- **Writing contracts with "10% of profits"** and no definition of revenue, period or exit.
- **Putting Open Cloud keys or webhook URLs in a ModuleScript** that every editor and any leak can read; use the Secrets Store.

## Checklist
- [ ] Game, assets and packages owned by a group; single owner with 2-step verification.
- [ ] Roles follow least privilege; nobody else can spend group funds.
- [ ] Workflow chosen: Live Scripting, Drafts Mode, or Rojo + Git.
- [ ] Every hire has a written scope, milestones, payment terms, IP and confidentiality.
- [ ] Contractors work in test places/branches; code reviewed before merge.
- [ ] Secrets not in scripts; rotated when people leave.
- [ ] Offboarding checklist done on every exit.

## Pitfalls
- **User-owned game with many editors** → owner account is a single point of failure; friend-only Edit limits hiring. Use a group.
- **Giving a high rank "to make permissions easier"** → they can change roles or remove you. Precise permissions only.
- **Paying 100% up front to a stranger** → classic scam. Milestones.
- **"10% of the game" with no definition** → disputes. Define revenue, period, payout method.
- **Live Scripting with three scripters on one module** → constant collisions. Split modules, use Drafts, or Git.
- **Reverting while others are in the session** → auto-save overwrites your revert. Disable collaboration first.
- **Leaving ex-collaborators in the group** → stale access. Offboard.
- **Auto-updating a contractor's personal package** → they keep control. Re-publish under the group.
- **Deleting a `PackageLink` "to clean up"** → the copy stops updating with no warning. Leave it.
- **Running "Update All" on packages and assuming it's live** → it saves places but doesn't publish them.
- **Transferring a live game at peak time** → every server closes. Do it at the quietest hour, announce it in Discord first.
- **Same DataStores for test and live** → a contractor's bug wipes real players. Separate universes.
- **Staff check only on the client** (hiding the admin button) → exploiters fire the remote anyway. Check on the server.

## FAQ

**Q: Can I give Edit access to someone who isn't my friend?**
For user-owned games, Edit access is for friends only. For group games, give them a role.

**Q: Live Scripting or Drafts?**
Live for one or two people and builders. Drafts or Git when several scripters work on code that must be tested before others see it.

**Q: How do I stop a collaborator from stealing the game?**
You can't stop someone copying what they can see. You can limit what they see (test places, packages with only their part), keep ownership in the group, and use contracts.

**Q: Is percentage pay a good idea?**
Only for long-term team members with a clear agreement. For contract work, fixed price is fairer to both sides.

**Q: Can minors be paid?**
Robux group payouts work for members who meet Roblox's rules; real-money payments to minors bring legal issues — involve parents/guardians.

**Q: Does Talent Hub check people's skills?**
It shows portfolios and some verification of identity; it doesn't certify skill. Use a paid test task.

**Q: Should contractors get access to the live game?**
Rarely. A test universe copy with test data is enough for most tasks.

**Q: What if two people edit the same script in Drafts Mode?**
The second to commit uses *Compare With Server* and *Merge From Server* to choose changes.

**Q: Can I move a game from my account to my group?**
Yes — Configure → Settings → Initiate ownership transfer (checked 2026-12-01). The game goes private and servers close; make it public again right after and test purchases.

**Q: Can a package made on my personal account be moved to the group?**
No, package ownership can't be transferred. Insert it, convert a fresh copy to a new package owned by the group, and replace the old copies.

**Q: How do test and live stay apart?**
Two universes: "Game (Test)" and "Game". Same code from Git, different DataStores, keys and products. Contractors only see the test one.

**Q: How should a team review AI-written Luau?**
The same way as human code: PR, CI (selene, luau-lsp strict), and a person checks every remote handler for validation and rate limits ([[Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo]]).

## Unverified / changes fast
- Talent Hub status and a "new Talent Hub" in 2026: **unverified**.
- Experience transfer: user → group is documented (2026-12-01); group → group and exactly what moves with the game (passes, products, badges) are **unverified**.
- GitHub Action names/versions for Rokit, selene, StyLua and luau-lsp change often — re-check before copying the workflow.
- Group payout eligibility and holds: **unverified**; check the group Revenue page.
- Branch and Merge for places (early 2027 per roadmap notes): **unverified**.
- How quickly a group rank change affects running servers: **unverified**.

## Real-world references
- Most successful Roblox studios publish under groups with role-based access and pay contractors per milestone; revenue shares are usually reserved for founders and long-term leads.
- DevForum's old Collaboration category was locked and replaced by Talent Hub when it launched.

## Sources
- https://create.roblox.com/docs/projects/collaboration — Team Create, permissions, age check, Live Scripting vs Drafts, commit/merge flow, comments, script history, owner-only revert, group roles (checked 2026-11-28).
- https://devforum.roblox.com/t/introducing-talent-hub-open-beta-new-platform-to-find-post-work/1396502 — Talent Hub purpose, Restricted accounts can't access, Collaboration category replaced (checked 2026-11-28 via search).
- https://devforum.roblox.com/t/team-pages-compensation-filtering-and-moderation-improvements-on-talent-hub/2068704 — Team Pages and compensation filtering (title seen in search, 2026-11-28).
- https://create.roblox.com/docs/projects/assets/packages — Convert to Package, ownership can't be transferred, PackageLink, AutoUpdate, versions, Compare Package Versions, Update All saves but doesn't publish, root Attributes as configuration, permissions (checked 2026-12-01).
- https://create.roblox.com/docs/projects/experience-ownership-transfer — Initiate ownership transfer steps, game made private and servers closed, card details removed, search ranking kept if title unchanged (checked 2026-12-01 via search).
- https://devforum.roblox.com/t/transfer-experiences-to-groups-track-group-activity/3299360 — self-serve user → group transfer replaced the manual process; group → group under investigation (checked 2026-12-01 via search).
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — Branch and Merge listed for early 2027, Test Teleports early 2027 (checked 2026-12-01).

## Related
- [[Studio Workflow, Tooling and Testing]]
- [[Template - Roblox Rojo Project]]
- [[Git Conventions and Templates]]
- [[Free Models, Plugins and Backdoors - Staying Safe]]
- [[Admin, Moderation and Reporting Tools]]
- [[Monetisation]]
- [[Open Cloud and External Tools for Roblox]]
- [[AI Task Brief and Acceptance Criteria Templates]]
- [[Working with Collaborators and Freelancers]]
- [[Common Roblox Exploits and How to Stop Them]]
- [[Roblox Development MOC]]
