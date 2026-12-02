---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, errors, roblox, luau, datastores, troubleshooting]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "Searchable catalogue of ~160 Roblox and Luau errors: runtime script errors, strict-mode type errors, WaitForChild infinite yields, remotes, the full documented DataStore error-code list (101–513 and named throttles), MemoryStore status codes, HttpService/429, ProcessReceipt, character and StreamingEnabled races, Rojo/Wally/selene/StyLua, with causes, fixes and prevention."
use-when: ["the Output window shows a Luau error and you want the usual cause", "a DataStore or MemoryStore call fails with a code", "strict mode or the new type solver reports a type error", "ProcessReceipt doesn't fire or purchases go missing", "parts or the character are nil on the client", "Rojo, Wally, selene or StyLua fail in the toolchain"]
stack: [roblox, luau, datastoreservice, memorystoreservice, rojo, wally, selene, stylua]
level: intermediate
---

# Errors and Fixes - Roblox and Luau

> [!summary] TL;DR: the five you will hit most
> - **"attempt to index nil with 'X'"**: something on the left of the `.` is nil. Usually a child that hasn't replicated yet, a character that isn't loaded, or a typo. Use `WaitForChild` with a timeout on the client, or `FindFirstChild` and check.
> - **"Infinite yield possible on 'X:WaitForChild("Y")'"**: the child never appeared within 5 s. Wrong name or parent, it's server-only (ServerStorage), or StreamingEnabled hasn't streamed it in.
> - **DataStore 502/503/504 or "…Throttled"**: transient or over budget. Wrap every call in `pcall` with capped exponential backoff, use `UpdateAsync`, and save less often. Better: use ProfileStore. See [[DataStores, Session Locking and ProfileStore]].
> - **DataStore 403 "Can't write to DataStore from Studio because API access is not enabled"**: turn on *Game Settings → Security → Enable Studio Access to API Services*. The place must be published.
> - **ProcessReceipt not firing**: it must be set once, in one server Script, and must return `Enum.ProductPurchaseDecision.PurchaseGranted` only after the grant is saved. Errors or yields that never return leave the receipt pending.

## Use this note when
- The Output window or Developer Console (F9) shows an error, or a service call returns an error code.
- For building data saving read [[DataStores, Session Locking and ProfileStore]]. For cross-server state read [[MemoryStore and MessagingService]].
- For remote design and security read [[Remotes and Networking Patterns]] and [[Client-Server Architecture and Remote Security]].
- For types read [[Luau Strict Typing and the New Type Solver]]. For tooling read [[Studio Workflow, Tooling and Testing]] and [[Roblox Dev Tooling]].
- Git and CI errors for Rojo projects are in [[Errors and Fixes - Git, CI and Windows Packaging]].

**Reading Roblox errors:** the format is `Path.To.Script:Line: message`, then a `Stack Begin … Stack End` trace. The first line of your own script in the stack is where to look. Client errors show in the client Output (Studio play) or F9 → Client in a live game. Server errors show in F9 → Server.

## Contents
1. [Luau runtime errors](#1-luau-runtime-errors)
2. [Instances, WaitForChild and properties](#2-instances-waitforchild-and-properties)
3. [Strict mode and type errors](#3-strict-mode-and-type-errors)
4. [Remotes and networking](#4-remotes-and-networking)
5. [Character and StreamingEnabled races](#5-character-and-streamingenabled-races)
6. [DataStore error codes (full documented list)](#6-datastore-error-codes-full-documented-list)
7. [MemoryStore and MessagingService](#7-memorystore-and-messagingservice)
8. [HttpService](#8-httpservice)
9. [Purchases and ProcessReceipt](#9-purchases-and-processreceipt)
10. [Assets, animation, teleport and permissions](#10-assets-animation-teleport-and-permissions)
11. [Rojo, Wally, selene, StyLua and luau-lsp](#11-rojo-wally-selene-stylua-and-luau-lsp)
12. [More errors (added 2026-11-28)](#12-more-errors-added-2026-11-28): yields across C-call boundaries, read-only tables, buffers, Parallel Luau, deferred events, `loadstring`, `LoadCharacter`, attributes, shutdown deadline, client HttpService, teleport `Flooded`, legacy chat removal, Wally and Rojo

---

## 1. Luau runtime errors

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"attempt to index nil with 'Humanoid'"** | `x.Humanoid` where `x` is nil. | 1. `player.Character` is nil (not spawned yet or dead/respawning). 2. `FindFirstChild` returned nil. 3. A module function returned nothing. 4. Typo in a name earlier in the chain. | Check each link: `local char = player.Character; if not char then return end`. On the client use `WaitForChild`. Read the stack: the nil thing is the left of the failing `.`. | Typed code (`--!strict`) flags many nil paths. Wrap character access in a helper (see §5). |
| **"attempt to index number with 'X'"** / "attempt to index string with 'X'" / "attempt to index boolean with 'X'" | You indexed a non-table. | 1. Variable reused for a different value. 2. Called `.Value` on a value that's already the value. 3. Function returns a number, not a table. | Print `typeof(x)` before the line. | Strict types. |
| **"attempt to call a nil value"** (newer: "attempt to call a nil value (method 'Foo')" or "(field 'Foo')") | Calling something that doesn't exist. | 1. Method name typo or wrong capitalisation (`getChildren`). 2. Module doesn't export that function. 3. Using `.` instead of `:` (or the reverse) on your own objects. 4. Deprecated/removed API. | Fix the name; check the module's return table. | Strict types catch missing methods. |
| **"attempt to perform arithmetic (add) on nil and number"** | Maths with nil. | 1. Missing data field (`data.Coins + 10` on old save without `Coins`). 2. Attribute not set (`GetAttribute` returns nil). | Default it: `(data.Coins or 0) + 10`; reconcile saves against a template. | ProfileStore `Reconcile()`; typed data template. |
| **"attempt to compare nil < number"** / "attempt to compare number <= nil" | Comparison with nil. | Same as above; sort function receiving nil. | Same; make sort comparators total. | Same. |
| **"attempt to concatenate string with nil"** | `..` with nil. | Missing value in a message. | `tostring(x)` or string interpolation `` `Coins: {coins}` `` (handles nil). | Use interpolation. |
| **"invalid argument #1 to 'X' (number expected, got nil)"** | Built-in got the wrong type. | Nil passed to `math.floor`, `string.format`, `Vector3.new`, `task.wait`. | Check the argument. | Strict types. |
| **"Script timeout: exhausted allowed execution time"** | A script ran too long without yielding (~10 s default). | `while true do` loop without `task.wait()`; huge loop on the main thread. | Add `task.wait()`; split work across frames; use `RunService.Heartbeat` for per-frame work. | Never write a `while` loop without a yield. |
| **"Maximum event re-entrancy depth exceeded"** | An event handler fires the same event recursively. | `.Changed` handler that sets the property it listens to. | Guard with a flag or compare old/new values. | Avoid setting watched properties in their own handlers. |
| **"stack overflow"** | Infinite recursion. | Recursive function without a base case; `__index` metamethod loop. | Fix the recursion; use `rawget` in metamethods. | None. |
| **"Requested module experienced an error while loading"** | The required ModuleScript threw while running its top-level code. | Error inside the module (look further up in Output for the real error). | Fix the first error printed. | Keep module top-level code to definitions. |
| **"Module code did not return exactly one value"** | ModuleScript must `return` one value. | Forgot `return Module`, or returned two values. | Add `return Module` at the end. | Template every module with `return`. |
| **"Requested module was required recursively"** | Cyclic `require` (A requires B requires A). | Two modules that need each other. | Break the cycle: move shared code to a third module, or require lazily inside a function. | Layered modules: shared → services → controllers. |
| **"Attempted to call require with invalid argument(s)."** | `require` got something that isn't a ModuleScript (or a valid path in the new require-by-string). | 1. `require(script.Parent.Foo)` where `Foo` is a Script/Folder. 2. Nil because of a wrong path. | Point at the ModuleScript; check the class. | Rojo naming: plain `.luau` = ModuleScript, `.server.luau` = Script. |
| **"Expected ')' (to close '(' at line 3), got 'end'"** / "Incomplete statement: expected assignment or a function call" / "Expected 'end' (to close 'function' at line 10), got <eof>" | Syntax error: the script doesn't run at all. | Missing bracket/`end`/`then`; `=` vs `==`. | Fix at or before the reported line. | StyLua formatting reveals mismatched blocks. |
| **"cannot resume dead coroutine"** / "cannot resume non-suspended coroutine" | Resuming a thread that finished or is running. | `coroutine.resume` on a finished thread; double `task.spawn` of the same thread. | Track state; prefer `task.spawn`/`task.defer` with functions, not raw coroutines. | Use task library. |

---

## 2. Instances, WaitForChild and properties

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"Infinite yield possible on 'ReplicatedStorage:WaitForChild("Remotes")'"** | Warning: the child didn't appear within 5 s. The thread keeps waiting forever. | 1. Wrong name or parent (case-sensitive). 2. Object is in **ServerStorage/ServerScriptService** (never replicates to clients). 3. StreamingEnabled: part not streamed in yet (§5). 4. Created by a server script that errored. 5. Rojo didn't sync it. | Check the Explorer during Play (switch to Client view). Move shared objects to ReplicatedStorage. Use a timeout: `WaitForChild("X", 10)` and handle nil. | Create remotes from one server module at startup; reference them from a shared module. |
| **"X is not a valid member of Folder "ReplicatedStorage.Items""** | `Parent.X` dot-access for a child that doesn't exist (yet). | 1. Not replicated yet (client). 2. Typo. 3. Name clashes with a property (a child called `Name` or `Parent` can't be dot-accessed). | Client: `WaitForChild("X")`. Server: `FindFirstChild("X")` and check. Rename children that clash with properties. | Never dot-access replicated children from the client at startup. |
| **"X is not a valid member of Part "Workspace.Door""** (for a property) | Property name doesn't exist on that class. | Wrong class assumption (`Model` has no `Position`; use `GetPivot()`), deprecated name. | Use the right API (`model:PivotTo(cf)`). | Strict types know class members. |
| **"Unable to assign property Text. string expected, got nil"** | Wrong type for a property. | Nil or number into a string property. | `tostring(x)` / default value. | Strict types. |
| **"Unable to cast value to Object"** / "Unable to cast string to int64" / "Unable to cast Instance to Content" | Argument type conversion failed in an API call. | 1. Passing a name string where an Instance is expected. 2. UserId as string. 3. Wrong asset id format (`"rbxassetid://123"` vs number). | Pass the right type: `tonumber(id)`, the Instance itself. | Typed wrappers. |
| **"The Parent property of X is locked, current parent: NULL, new parent Workspace"** | X was `:Destroy()`ed; destroyed instances can't be reparented. | Reusing a destroyed object (e.g. cached tool or effect). | `:Clone()` a template each time instead of reusing; or set `Parent = nil` instead of `Destroy` if you mean to reuse. | Templates in ReplicatedStorage/ServerStorage, clone on use. |
| **"Something unexpectedly tried to set the parent of X to NULL while trying to set the parent of X. Current parent is Y."** | Reparenting during an `AncestryChanged`/`ChildRemoved` handler conflict. | Handler changes the parent of the object being moved. | Defer with `task.defer`. | Don't reparent inside ancestry events. |
| **"Can only call SetNetworkOwner on descendants of Workspace"** / "Network Ownership API cannot be called on Anchored parts or parts welded to Anchored parts" | Ownership rules. | Calling before parenting; anchored parts. | Parent to Workspace first; unanchor (or don't set owner on anchored assemblies). | Set ownership only on the root part of an unanchored assembly. |
| **"The current thread cannot access 'X' (lacking capability Y)"** / "The current identity (2) cannot … (lacking permission N)" | Script security level too low. | Calling plugin/CoreGui-only APIs from a game script; sandboxed script capabilities. | Use the public API; plugins only for plugin APIs. | Check the API page's security tag. |

---

## 3. Strict mode and type errors

Shown in Script Analysis and luau-lsp. Wording differs between the old solver and the **new type solver**; codes are not shown in Studio, so search by phrase. See [[Luau Strict Typing and the New Type Solver]].

| Message (typical) | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **"Type 'nil' could not be converted into 'number'"** / new solver: "Type 'number?' could not be converted into 'number'" | A maybe-nil value goes where nil isn't allowed. | `FindFirstChild`, `GetAttribute`, table lookups. | Narrow: `if x == nil then return end`, or `assert(x, "msg")`, or a default `x or 0`. | Return non-optional types from your own functions. |
| **"Value of type 'Part?' could be nil"** (new solver) | Same, for indexing. | `workspace:FindFirstChild("Door").Position`. | Narrow first, or `::` cast only when you've checked by other means. | Same. |
| **"Unknown global 'x'"** | Name not defined. | Typo; global used across scripts (`_G`); missing `local`. | Declare it `local`; require the module. | `--!strict` everywhere; selene `undefined_variable`. |
| **"Key 'Coins' not found in table 'PlayerData'"** / "Type 'PlayerData' does not have key 'Coins'" | Accessing a field the type doesn't declare. | Type definition out of date, or typo. | Add the field to the type or fix the name. | Single source of truth for the data template type. |
| **"Unknown require: unsupported path"** | The type checker can't resolve a dynamic require. | `require(path)` built at runtime; Rojo sourcemap missing in VS Code. | Use static paths (`require(script.Parent.Foo)` or `require("./Foo")`); run `rojo sourcemap --watch` for luau-lsp. | Static requires only. |
| **"Type 'X' could not be converted into 'Y'; type X.Name (string) is not exactly Y.Name (number)"** | Shape mismatch, with the exact field. | Wrong field type in a table literal. | Fix the field named in the message. | None. |
| **"Cannot call non-function 'X'"** / "Cannot call a value of type 'X'" | Calling a non-function type. | Field typed as a table, or union not narrowed. | Narrow with `typeof(x) == "function"`. | None. |
| **"Function only returns 1 value, but 2 are required here"** | Arity mismatch on returns. | `local ok, data = Module.Load()` where `Load` returns one value. | Match returns, or return a tuple. | Annotate return types. |
| **"Argument count mismatch. Function 'X' expects 2 arguments, but only 1 is specified"** | Missing argument. | Forgot `self` (`.` vs `:`). | Use `obj:Method()` or pass `self`. | Methods always with `:`. |
| **"Type 'Instance' does not have key 'Humanoid'"** | `Instance` is too broad. | `char:FindFirstChild("Humanoid").Health`. | `char:FindFirstChildOfClass("Humanoid")` (typed), or `:: Humanoid` after `IsA` check. | `FindFirstChildOfClass` and `IsA` narrowing. |
| **"TypeError: Type pack '...' ..." / "Generic type 'T' ..."** (generic inference failures, new solver) | Inference couldn't settle. | Complex generics, metatables-based classes. | Add explicit annotations on function parameters and returns; for OOP use the documented class pattern with `typeof(setmetatable(...))`. | Annotate public module APIs. |

Not run — check before use.
```lua
--!strict
local Players = game:GetService("Players")

local function getHumanoid(player: Player): Humanoid?
	local character = player.Character
	if not character then
		return nil
	end
	return character:FindFirstChildOfClass("Humanoid")
end

local humanoid = getHumanoid(Players.LocalPlayer)
if humanoid then
	humanoid.WalkSpeed = 20 -- narrowed: no "could be nil" error
end
```

---

## 4. Remotes and networking

See [[Remotes and Networking Patterns]] and [[Client-Server Architecture and Remote Security]].

| Error / symptom | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"Remote event invocation queue exhausted for ReplicatedStorage.Remotes.X; did you forget to implement OnClientEvent? (N events dropped)"** | Events arrived on the client with no listener; the queue filled and dropped them. | 1. Client listener connected late (after `WaitForChild` chains) or never. 2. Listener script disabled/errored. 3. Server firing every frame. | Connect `OnClientEvent` early (in a script that starts first); send state snapshots on join instead of relying on early events. | Client requests initial state when ready (a "ready" RemoteFunction). |
| **"Remote event invocation discarded event for ReplicatedStorage.X; did you forget to implement OnServerEvent?"** | Same, server side. | No server listener. | Connect `OnServerEvent` in a server Script. | Remote registry module that connects every remote. |
| **"FireServer can only be called from the client"** / "OnServerEvent can only be used on the server" / "FireClient can only be called from the server" | Wrong side. | Code in the wrong script type, or a ModuleScript required from both sides. | Split client and server modules; check `RunService:IsServer()`. | Folders `Server/`, `Client/`, `Shared/`. |
| **"FireClient: player argument must be a Player object"** | First argument isn't a Player. | Passed a character or UserId. | `remote:FireClient(player, ...)`; `Players:GetPlayerFromCharacter(char)`. | Typed remote wrappers. |
| Data arrives as nil or missing keys | Remotes can't send some values. | 1. Mixed tables (array + string keys) lose parts. 2. Non-string dictionary keys converted/dropped. 3. Functions, metatables, and Instances the receiver can't see (e.g. server-only) become nil. 4. Arrays with `nil` holes stop at the hole. | Send plain arrays or string-keyed dictionaries; send ids instead of Instances the client can't see. | Serialise to a known shape; validate on receive. |
| Lag, delayed events, dropped unreliable events | Network budget exceeded. Roblox doesn't publish one fixed per-remote limit; a commonly quoted budget is ~50 KB/s per player (**unverified**). | Firing every frame; large tables; per-part updates. | Batch updates (send at 10–20 Hz), send deltas, use `UnreliableRemoteEvent` for cosmetic high-frequency data (payload limit ~900 bytes, **unverified**), rate-limit per player on the server. | Measure in the Developer Console → Network/Stats. |
| **RemoteFunction InvokeClient hangs forever** | Client never returned, left, or errored. | Using `InvokeClient` (the server waits on an untrusted client). | Don't use `InvokeClient`; use two RemoteEvents. | Rule: server never waits on the client. |
| **Exploit: players give themselves items/coins** | The server trusted client data. | Remote takes `amount`/`price` from the client. | Server decides everything; validate type, range, rate and ownership of every argument. | [[Client-Server Architecture and Remote Security]], [[Secure Coding Quick Checks by Stack]]. |

---

## 5. Character and StreamingEnabled races

See [[Performance, Streaming and Mobile]] and [[Avatars, Character Customisation and Layered Clothing]].

| Error / symptom | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **"attempt to index nil with 'HumanoidRootPart'"** on join or respawn | Character not loaded, or parts not yet added. | 1. Reading `player.Character` immediately in `PlayerAdded`. 2. `CharacterAdded` connected after the character already spawned. 3. Respawn replaced the character; old reference is dead. | Use the pattern below: handle `player.Character` if present, then connect `CharacterAdded`; inside, `WaitForChild("HumanoidRootPart")`. | One `onCharacterAdded(char)` function; never cache the character across respawns. |
| **LocalScript in StarterCharacterScripts runs, StarterPlayerScripts one gets nil** | `LocalPlayer.Character` is nil at script start in StarterPlayerScripts. | Script runs before spawn. | `local char = player.Character or player.CharacterAdded:Wait()`. | Same. |
| **Appearance-dependent code fails (accessories missing)** | `CharacterAdded` fires before appearance loads. | Reading accessories/body colours immediately. | Wait for `player.CharacterAppearanceLoaded` (or `player:HasAppearanceLoaded()`). | Same. |
| **"LoadAnimation requires the Humanoid object (Player.Humanoid) to be a descendant of the game object"** | Animator used before the character is parented. | Loading animations in `CharacterAdded` instantly in some setups. | Use `humanoid:WaitForChild("Animator"):LoadAnimation(anim)` after the character is in Workspace (`char.AncestryChanged` or a `task.wait()`). | Load on the client that owns the character. |
| **Client: part is nil / WaitForChild infinite yield with StreamingEnabled** | The part isn't streamed to this client (too far away). | 1. Client code assumes the whole map exists. 2. Referencing far-away parts at startup. | Use `WaitForChild` with timeout and handle nil; set important models `ModelStreamingMode = Persistent` (always sent) or `Atomic` (all-or-nothing); `player:RequestStreamAroundAsync(position)` before teleporting the character; respond to `ChildAdded`/`ChildRemoved` or `CollectionService` tag signals. | Design client code to handle parts appearing and disappearing. |
| **Part was there, now it's gone** (client) | Streamed out when the player moved away. | StreamingEnabled streams out distant content. | Don't hold references expecting permanence; listen for removal. Persistent for UI-critical models. | Same. |
| **Server sees the part, client doesn't** | Expected with streaming or with server-only folders. | Same as above. | Same. | Same. |

Not run — check before use.
```lua
--!strict
local Players = game:GetService("Players")

local function onCharacterAdded(character: Model)
	local root = character:WaitForChild("HumanoidRootPart", 10) :: BasePart?
	local humanoid = character:WaitForChild("Humanoid", 10) :: Humanoid?
	if not root or not humanoid then
		return -- character removed or broken; try again next spawn
	end
	-- set up per-character things here
end

local function onPlayerAdded(player: Player)
	player.CharacterAdded:Connect(onCharacterAdded)
	if player.Character then
		task.spawn(onCharacterAdded, player.Character)
	end
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayerAdded, player) -- players who joined before this script ran
end
```

---

## 6. DataStore error codes (full documented list)

Codes and messages below are from the official error-codes page (fetched 2026-11-28). **X** in a message is a value Roblox fills in. Every DataStore call yields and can fail, so every call goes in `pcall`. Full patterns: [[DataStores, Session Locking and ProfileStore]].

### 6.1 Numbered codes

| Code | Name | Message | Meaning | Fix | Prevent |
|---|---|---|---|---|---|
| **101** | KeyNameEmpty | "Key name can't be empty." | Key is `""`. | Build keys from `UserId`: `"Player_" .. player.UserId`. | Key-builder function. |
| **102** | KeyNameLimit | "Key name exceeds the 50 character limit." | Key > 50 chars. | Shorten; don't put names/JSON in keys. | Keys = prefix + id. |
| **103** | ValueNotAllowed | "Can't allow X in DataStore." | Update function returned a disallowed type (function, userdata, Instance). | Return plain tables/strings/numbers/booleans. | Serialise Instances to ids/strings. |
| **104** | CantStoreValue | "Can't store X in DataStore." | Value couldn't be serialised. | Remove mixed tables, non-string keys, NaN/inf, cyclic tables, Vector3/CFrame (convert to arrays). | Serialiser for Roblox types. |
| **105** | ValueTooLarge | "Serialized value exceeds X limit." | Over 4,194,304 characters after JSON encoding. | Trim history/logs out of saves; split rarely-used data into a second key; compress ids. | Check `#HttpService:JSONEncode(data)` in tests. |
| **106** | MaxValueInvalid / MinValueInvalid / PageSizeGreater / PageSizeLesser | "MaxValue must be an integer." / "MinValue must be an integer." / "PageSize must be within a predefined range." | Bad `GetSortedAsync` arguments; page size must be 1–100. | Pass integers; page size 1–100. | Constants for leaderboard queries. |
| **107** | MinMaxOrderInvalid | "MaxValue must be greater than or equal to MinValue." | Min/max swapped. | Swap them. | None. |
| **301** | GetAsyncThrottle | "GetAsync request dropped. Request was throttled but queue was full." | Too many reads; queue (30) overflowed. | Backoff and retry; cache reads in memory. | Read once on join, keep in memory. |
| **302** | SetAsyncThrottle | "SetAsync request dropped. Request was throttled but queue was full." | Too many writes. | Save less often (autosave every 60–300 s, on leave, after purchases). | Batch changes into one save. |
| **303** | IncreAsyncThrottle | "IncrementAsync request dropped. Request was throttled but queue was full." | Too many increments. | Accumulate locally, flush periodically. | Same. |
| **304** | UpdateAsyncThrottle / TransformThrottle | "UpdateAsync request dropped. Request was throttled but queue was full." | Too many UpdateAsync calls. | Same as 302. | Same. |
| **305** | GetSortedThrottle | "GetSorted request dropped. Request was throttled but queue was full." | Too many leaderboard reads. | Refresh leaderboards every 60+ s, one server-side cache. | Same. |
| **306** | RemoveAsyncThrottle | "RemoveAsync request dropped. Request was throttled but queue was full." | Too many removes. | Spread deletions out. | Same. |
| **401** | DataModelNoAccess | "Request failed. DataModel is inaccessible while the experience is shutting down." | Called during shutdown after the DataModel went away. | Do final saves inside `game:BindToClose` (about 30 s budget) and wait for them there. | ProfileStore handles this. |
| **402** | LuaWebSrvsNoAccess | "Request failed. LuaWebService is inaccessible while the experience is shutting down." | Same, web service side. | Same. | Same. |
| **403** | StudioAccessToApisNotAllowed | "Can't write to DataStore from Studio because API access is not enabled." | Studio needs permission. | Game Settings → Security → **Enable Studio Access to API Services** (place must be published). | Use a separate test experience so Studio doesn't write live data. |
| **404** | InternalError | "OrderedDataStore doesn't exist." | Ordered store not found; may indicate corruption. | Retry later; check the store name. | Constants for store names. |
| **501** | InternalError | "Can't parse response because data might be corrupted." | Server couldn't parse the response. | Retry with backoff; if persistent for one key, restore from versions (`ListVersionsAsync`/`GetVersionAsync`). | Schema `Version` field, migrations. |
| **502** | RequestRejected | "API Services rejected the request with error X." | Roblox servers rejected it (X is often an HTTP status like 500/503). | Retry later with exponential backoff and jitter. Don't kick players instantly; retry a few times. | Backoff helper (code below). |
| **503** | InternalError | "Data store request was successful but key wasn't found." | The request worked but the key is missing. | Usually treat as "new player" only if you're sure; retry once. | Distinguish "no data" (nil from GetAsync) from errors. |
| **504** | InternalError | "Data store request was successful but the response wasn't formatted correctly." | Malformed response. | Retry with backoff. | Same. |
| **505** | InternalError | "OrderedDataStore request was successful but the response wasn't formatted correctly." | Same for ordered stores. | Retry. | Same. |
| **509** | OperationNotAllowed | "Data store operations are blocked while running on a Personal RCC to prevent possible data corruption." | Writes blocked on private RCC channels (special test servers). | Test on normal servers. | None. |
| **511** | AttributeSizeTooLarge | "Metadata attribute size exceeds X limit." | Metadata over limit (key ≤ 50, value ≤ 250, total ≤ 300 chars). | Shrink metadata. | Keep metadata tiny. |
| **512** | UserIdLimitExceeded | "UserID size exceeds X limit." | Too many user ids in `SetAsync`'s user-id array. | Pass only the owning player's id. | Same. |
| **513** | AttributeFormatError | "Attribute userId format is invalid." / "Attribute metadata format is invalid." | User ids not numbers, or metadata not a table. | Pass `{player.UserId}` and a table. | Typed wrapper. |

### 6.2 Named throttle errors (no number)

| Name | Means | Fix |
|---|---|---|
| **StandardRead/Write/List/RemoveExperienceThrottled**, **OrderedRead/Write/List/RemoveExperienceThrottled** | Experience-wide budget (shared by all servers) exceeded. Budgets per minute: read 300 + 40 × CCU, write 300 + 20 × CCU, list 300 + 2 × CCU, remove 300 + 40 × CCU. | Reduce total calls; cache; fewer leaderboard queries; check the Data Stores Observability dashboard. |
| **StandardRead/Write/List/RemoveGameServerThrottled**, **Ordered…GameServerThrottled** | Per-server budget exceeded or queue full. Standard per server: read/write/remove 60 + 40 × players, list 5 + 2 × players. Ordered write/remove 30 + 5 × players. | Spread saves over time (stagger autosaves per player), backoff. |
| **GetVersionAsyncThrottle**, **GetVersionAtTimeAsyncThrottle**, **ListDataStoresAsyncThrottle**, **ListKeysAsyncThrottle**, **ListVersionsAsyncThrottle**, **RemoveVersionAsyncThrottle** | Versioning/listing calls throttled. | Run admin/recovery tools slowly; add waits between pages. |
| **InvalidTimestamp** "Timestamp must be positive and not more than ten minutes in the future." | Bad `GetVersionAtTimeAsync` time. | Pass milliseconds since epoch, not seconds, in the past. |
| **KeyThrottled** / **DatastoreThrottled** | Too many requests to one key / one store. Per-key throughput: 25 MB/min read, 4 MB/min write. | Don't hammer a single shared key (global counters); shard keys or use MemoryStore for hot data. |
| **InternalServerError** | Transient Roblox error. | Retry with exponential backoff. |
| **KeyNotFound**, **DatastoreDeleted**, **InvalidJson** (nesting depth > 400), **InvalidExclusiveStartKey**, **InvalidPlace**, **InvalidUniverse**, **InvalidUserIds**, **InvalidTarget** | Server-side status names (also seen via Open Cloud). | Fix the request; flatten deeply nested data. |

### 6.3 DataStore warnings and messages without codes

| Text | Means | Fix |
|---|---|---|
| **"DataStore request was added to queue. If request queue fills, further requests will be dropped. Try sending fewer requests. Key = X"** | You're near the per-server limit for that key or request type. Calls to the same key also need ~6 s between writes (**unverified** exact gap). | Save less often per key; don't save on every coin change. |
| **"You must publish this place to the web to access DataStore."** | Unpublished place. | File → Publish to Roblox, then enable API access (code 403). |
| Data rolls back / items duplicate between servers | Not an error message, but the classic DataStore bug. | Session locking (ProfileStore) and `UpdateAsync`. See [[DataStores, Session Locking and ProfileStore]] and [[Trading System Walkthrough]]. |

Not run — check before use.
```lua
--!strict
-- Capped exponential backoff with jitter for any DataStore call.
local function withRetries<T>(label: string, fn: () -> T, maxAttempts: number?): (boolean, T | string)
	local attempts = maxAttempts or 5
	local delay = 1
	local lastErr: string = "unknown"
	for attempt = 1, attempts do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		lastErr = tostring(result)
		warn(`[{label}] attempt {attempt} failed: {lastErr}`)
		if attempt < attempts then
			task.wait(delay + math.random() * 0.5)
			delay = math.min(delay * 2, 16)
		end
	end
	return false, lastErr
end

-- Usage:
-- local ok, data = withRetries("LoadProfile", function()
--     return store:GetAsync("Player_" .. player.UserId)
-- end)
```

---

## 7. MemoryStore and MessagingService

Status codes from the official memory stores page (fetched 2026-11-28). See [[MemoryStore and MessagingService]].

| Status / text | Side | Means | Fix | Prevent |
|---|---|---|---|---|
| **RequestThrottled** | Client (your script) | Recent requests hit a limit. | Backoff and retry. | Fewer, bigger operations. |
| **TotalRequestsOverLimit** | Server | Experience-wide request units exceeded: 1000 + 120 × CCU per minute. | Reduce polling; `GetRangeAsync` costs one unit per returned item. | Poll at 1–5 s, not every frame. |
| **PartitionRequestsOverLimit** | Server | One partition or key too hot (~30,000 units/min per partition; hash map key ~5,000 write / 15,000 read units/min, estimates). | Shard hot keys; spread across several sorted maps. | Don't funnel all servers through one key. |
| **TotalMemoryOverLimit** | Server | Memory quota exceeded: 64 KB + 1.2 KB × users (quota drops only 8 days after users leave). | Shorter expirations, smaller items, remove entries. | Always set expiration; store ids not blobs. |
| **DataStructureMemoryOverLimit / DataStructureItemsOverLimit / DataStructureRequestsOverLimit** | Server | One sorted map/queue over 100 MB, 1,000,000 items, or 100,000 units/min. | Split the structure. | Same. |
| **ItemValueSizeTooLarge** | Server | Value > 32 KB. | Store less per item. | Same. |
| **InvalidExpirationTime** | Client | Expiration must be 0–3,888,000 seconds (45 days). | Clamp it. | Constant. |
| **InvalidClientAccess** | Client | Called from a LocalScript. | Server only. | Same. |
| **UnpublishedPlace** | Client | Place not published. | Publish first. | Same. |
| **UpdateConflict / DataUpdateConflict** | Client/Server | Concurrent updates; max retries exceeded. | Retry later; shrink contention. | Shard. |
| **TransformCallbackFailed** | Client | Your `UpdateAsync` callback errored. | Fix the callback; keep it pure and non-yielding. | Same. |
| **InvalidRequest** | Both | Value not JSON-convertible, or bad sort key. | Plain tables; numeric/string sort keys. | Same. |
| **NoItemFound**, **AccessDenied**, **InternalError** | Server | Missing item / unauthorised / internal. | Handle nil; retry internal errors. | Same. |
| MessagingService publish fails or messages missing | — | MessagingService is best-effort, with message size ~1 KB and per-server/topic rate limits (**unverified** current numbers). | Don't use it for anything that must arrive; pair with MemoryStore/DataStore for state. | Treat messages as hints. |

---

## 8. HttpService

| Error text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **"Http requests are not enabled. Enable via game settings"** | HttpService disabled for this experience. | Default off. | Game Settings → Security → **Allow HTTP Requests**. | Only enable if needed. |
| **"HttpService is not allowed to access ROBLOX resources"** | Calls to `roblox.com` domains are blocked. | Fetching Roblox web APIs directly. | Use the in-engine service (e.g. `MarketplaceService`, `UserService`), Open Cloud from your own backend, or a proxy you run. | Don't depend on public proxies (they get rate-limited and are a trust risk). |
| **"Number of requests exceeded limit"** / **HTTP 429 (Too Many Requests)** | Per-server limit (commonly 500 requests per minute per server, from memory) or the remote API's own rate limit. | Polling an API every frame; one request per player per action. | Queue and batch; cache responses; honour `Retry-After`. | Central HTTP queue module with rate limiting. |
| **"HttpError: DnsResolve"** / "ConnectFail" / "TimedOut" / "SslConnectFail" / "SslVerificationFail" / "TooManyRedirects" / "NetFail" | `Enum.HttpError` names for transport failures. | Bad URL, server down, TLS misconfig on your server, slow server. | Fix the endpoint (valid public HTTPS cert); retry with backoff for timeouts. | Health-check your backend. |
| **"Header "X" is not allowed"** / "Can't set header X" (**unverified** exact text) | Restricted headers. | Setting `User-Agent`, `Host` etc. | Remove them. | Use only custom headers you need. |
| Secrets in scripts | Not an error, a risk. | API keys hard-coded in server scripts. | Use **Secrets Store** (`HttpService:GetSecret("Name")`) for API keys. | Never put keys in ReplicatedStorage or client code. |

---

## 9. Purchases and ProcessReceipt

See [[Monetisation]] and [[Monetisation Policy, Safety and Age Rules]].

| Symptom / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **ProcessReceipt never fires** | Callback not set or overwritten. | 1. Set in a LocalScript (must be server). 2. Set in two scripts; the last one wins. 3. Script errors before setting it. 4. Testing a game pass (passes don't use ProcessReceipt; use `PromptGamePassPurchaseFinished` + `UserOwnsGamePassAsync`). | One server Script/module sets `MarketplaceService.ProcessReceipt = handler` at startup. | Single purchase module. |
| **Player charged, item not granted** | Callback errored, yielded too long, or returned `PurchaseGranted` before saving. | 1. DataStore save failed after you returned granted. 2. Exception in handler (Roblox retries later). 3. Player left before grant. | Grant → save (with receipt id recorded to prevent double-grant) → only then return `PurchaseGranted`. Return `NotProcessedYet` on any failure; Roblox retries on later joins. | Store processed receipt ids in the player profile (ProfileStore has a receipt helper). |
| **Item granted twice** | Same receipt processed twice. | Not recording `receiptInfo.PurchaseId`. | Check the id before granting. | Same. |
| **"PromptProductPurchase() player should be a valid Player"** / prompts don't show | Bad prompt call. | Called with wrong arg, from server for a client-only flow (fine), or product id wrong. | `MarketplaceService:PromptProductPurchase(player, productId)` with the real id. | Constants module of product ids. |
| Purchases in Studio "succeed" but nothing happens live | Studio test purchases are free and behave differently. | Logic depends on Studio. | Test in a live private server too. | Checklist before release. |

Not run — check before use.
```lua
--!strict
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")

local PRODUCTS: { [number]: (player: Player) -> () } = {
	[123456789] = function(player) -- placeholder product id
		-- add coins to the player's in-memory profile here
	end,
}

MarketplaceService.ProcessReceipt = function(receiptInfo)
	local player = Players:GetPlayerByUserId(receiptInfo.PlayerId)
	if not player then
		return Enum.ProductPurchaseDecision.NotProcessedYet -- retry when they rejoin
	end
	local grant = PRODUCTS[receiptInfo.ProductId]
	if not grant then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	-- 1. if receiptInfo.PurchaseId already recorded in profile: return PurchaseGranted
	-- 2. grant, record PurchaseId, and make sure the profile save succeeds
	local ok = pcall(grant, player)
	if not ok then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	return Enum.ProductPurchaseDecision.PurchaseGranted
end
```

---

## 10. Assets, animation, teleport and permissions

| Error text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **"Failed to load animation - sanitized ID: rbxassetid://…"** / animation plays for you but not others | The animation asset isn't usable in this experience. | Animation owned by a different user/group than the experience owner. | Re-upload the animation under the experience owner (group game → upload to the group). | Upload all assets from the owning account/group. |
| **"Failed to load sound rbxassetid://…: User is not authorized to access Asset."** | Audio privacy/permissions. | Private audio not shared with the experience. | Grant permission to the experience in Creator Hub, or use your own/licensed audio. | [[Audio and Sound Design on Roblox]]. |
| **"Asset is not approved / is under review"** (**unverified** text) | Moderation pending. | New upload. | Wait; test with placeholders. | Upload early. |
| **InsertService "User is not authorized to access asset"** | `LoadAsset` only works for assets the owner has access to. | Inserting third-party models at runtime. | Use assets owned by the experience owner, or packages. | Same. |
| **TeleportService "Teleport failed because … unauthorized" / "TeleportService is not available in Studio"** | Teleports don't work in Studio and only to places in the same universe (or allowed ones). | Testing in Studio; wrong place id. | Test teleports in live servers; use `TeleportAsync` with `pcall` and handle `TeleportInitFailed` (retry with backoff). | Teleport module with retries. |
| **"Teleport failed because The previous teleport is in processing"** | Double teleport. | Teleport button spammed. | Debounce; track pending teleports per player. | Same. |
| **TextService/Chat "filtering failed"** / FilterStringAsync errors | Filtering service call failed. | Transient, or Studio limitations. | `pcall` and treat failure as "hide the text". Never show unfiltered user text. | [[Admin, Moderation and Reporting Tools]]. |
| **Studio: "Studio API Services must be enabled" style failures for other services** (Badges, Ordered stores) | Same toggle as DataStore 403. | Disabled. | Enable Studio API access. | Same. |

---

## 11. Rojo, Wally, selene, StyLua and luau-lsp

See [[Roblox Dev Tooling]], [[Studio Workflow, Tooling and Testing]] and [[Luau Beyond Roblox - Lune and Standalone Tooling]]. Exact CLI messages change between tool versions; treat wording as **unverified** and match by meaning.

| Symptom / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| Rojo plugin: **"Couldn't connect to the Rojo server"** / connection refused on `localhost:34872` | Plugin can't reach `rojo serve`. | 1. `rojo serve` not running. 2. Different port. 3. Firewall prompt dismissed. | Run `rojo serve` in the project folder; match the port in the plugin. | Script `rojo serve` in a task. |
| Rojo: **version mismatch between server and plugin** | Plugin and CLI versions differ in protocol. | Updated one, not the other. | Install the plugin from the CLI: `rojo plugin install`; pin the CLI in `rokit.toml`/`aftman.toml`. | Pin tool versions. |
| **"rojo: command not found"** / "'rojo' is not recognized as an internal or external command" | Tool not installed or not on PATH. | Rokit/Aftman not set up; new terminal needed. | `rokit install` (or `aftman install`); restart the terminal. Trust the tool when prompted. | Commit `rokit.toml`. |
| Rojo: **"Rojo project file not found"** / errors about `default.project.json` | Wrong folder or file name. | Running from a subfolder; custom project name not passed. | `rojo serve path/to/default.project.json`. | Keep the project file at repo root. |
| Rojo: script becomes the wrong type | File naming decides class. | `foo.luau` = ModuleScript, `foo.server.luau` = Script, `foo.client.luau` = LocalScript, `init.luau` makes the folder a module. | Rename the file. | Convention in the README. |
| Rojo: changes in Studio lost after sync | Rojo syncs files → Studio, not Studio → files (two-way sync is limited/experimental). | Editing scripts in Studio while Rojo-managed. | Edit in the editor only; for instances, export to `.rbxm`/`.model.json`. | Decide which tree Rojo owns (`$path`) and leave the rest to Studio. |
| Rojo: **duplicate names** / sync errors | Two siblings with the same name, or a `.meta.json` conflict. | Case-only differences on Windows. | Rename. | Unique names per folder. |
| **luau-lsp "Unknown require"** in VS Code, Studio fine | The language server doesn't know the Rojo tree. | No `sourcemap.json`. | `rojo sourcemap default.project.json --output sourcemap.json --watch` (or enable the extension's auto-sourcemap). | Add to dev task. |
| Wally: **"failed to download package"** / "could not find package" | Registry or name/version wrong. | Typo in `scope/name@version`; network. | Check the package on wally.run; quote versions in `wally.toml`. | Pin versions. |
| Wally: **realm error** (a shared package depending on a server-realm package) | Realm rules: `shared` packages can't depend on `server` packages. | Package in `[dependencies]` that should be `[server-dependencies]`. | Move it to the right section. | Know each package's realm. |
| Wally packages have **no types** in luau-lsp | Wally's generated link files lose types. | Known limitation. | Run `wally-package-types --sourcemap sourcemap.json Packages/` after `wally install`. | Script it with install. |
| Wally `Packages/` missing in Studio | Not mapped in the Rojo project. | Project file lacks `"Packages": { "$path": "Packages" }` under ReplicatedStorage. | Add it; run `wally install`. | Template project. |
| selene: **"error[undefined_variable]: `game` is not defined"** | selene doesn't know Roblox globals. | `selene.toml` missing `std = "roblox"`. | Add `std = "roblox"` (selene generates/downloads the Roblox std; older versions need `selene generate-roblox-std`). | Commit `selene.toml`. |
| selene: **"warning[unused_variable]"**, "warning[shadowing]", "error[incorrect_standard_library_use]" | Lint findings. | Real code smells, or wrong argument counts to std functions. | Fix, or `-- selene: allow(lint_name)` for a line. | Run in CI. |
| StyLua: **"error: could not format file … error parsing"** on type annotations | Parser not in Luau mode. | Missing `syntax = "Luau"` in `stylua.toml` (or old StyLua). | Set `syntax = "Luau"`; update StyLua. | Commit `stylua.toml`. |
| StyLua **`--check` fails in CI** (exit code 1) with a diff | Files not formatted. | Formatter not run locally. | `stylua src` then commit. | Format on save. |
| Whole-file diffs after formatting on Windows | Line endings. | CRLF vs LF. | `line_endings = "Unix"` in stylua.toml and a `.gitattributes` (`* text=auto eol=lf`). See [[Errors and Fixes - Git, CI and Windows Packaging]]. | Same. |

Not run — check before use.
```toml
# stylua.toml
syntax = "Luau"
column_width = 120
line_endings = "Unix"
indent_type = "Tabs"
quote_style = "AutoPreferDouble"

# selene.toml (separate file)
# std = "roblox"
```

## 12. More errors (added 2026-11-28)

Same format as above. Written from knowledge on 2026-11-28 and not reproduced; Roblox rewords messages often, so match by the distinctive words.

### Runtime and engine behaviour

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"attempt to yield across metamethod/C-call boundary"** | Code yielded (`task.wait`, `WaitForChild`, any `…Async`) inside something that can't yield. | 1. Yield inside a metamethod (`__index`, `__newindex`). 2. Yield inside a `table.sort` comparator or `string.gsub` callback. 3. Old `pcall` patterns in some callbacks. | Move the yielding call out; prefetch data before sorting or indexing. | Keep metamethods and comparators pure and instant. |
| **"attempt to modify a readonly table"** | The table was frozen with `table.freeze`. | 1. Editing a shared config module that's frozen. 2. Mutating a table received from a module that freezes its returns. | `table.clone(cfg)` and change the copy. | Freeze config on purpose and document it ([[Coding Conventions - CSharp, TypeScript and Luau]]). |
| **"buffer access out of bounds"** | A `buffer.read*`/`write*` offset plus size is past the end. | 1. Wrong offset maths for a packed payload. 2. Client sent a short or malformed buffer. | Check `buffer.len(b)` before reading; validate sizes on the server like any remote argument. | Write one encode/decode pair and unit-test it with Lune. |
| **"Function X is not safe to call in parallel"** (Parallel Luau) | A non-thread-safe API was called after `task.desynchronize()` or in `ConnectParallel`. | 1. Setting properties, `SetAttribute`, `Instance.new` or firing remotes in parallel code. | Compute in parallel, then `task.synchronize()` before touching the DataModel. | Keep parallel sections to pure maths (pathing, raycasts allowed per docs, terrain sampling). |
| Parallel Luau does nothing / **"task.desynchronize"** errors that the script must be under an **Actor** | Parallel execution only happens for scripts inside an `Actor`. | 1. Script not parented under an `Actor`. | Put each worker script under its own `Actor` instance. | One Actor per independent unit of work (e.g. per NPC group). Exact error wording **unverified**. |
| Event handler sees "old" or already-changed state; code after `:Destroy()` behaves differently than in old tutorials | **Deferred signals** (`Workspace.SignalBehavior = Deferred`, the default for new places) run handlers later in the frame, not immediately. | 1. Code that relied on immediate events (fire, then read a value the handler set). 2. Connecting to an instance right after destroying its parent. | Don't depend on handler timing; pass values in the event, or `task.defer` your follow-up. | Test with Deferred on (it's the default); don't switch to Immediate to "fix" bugs. |
| **"loadstring() is not available"** | `ServerScriptService.LoadStringEnabled` is off (default), and it never works on the client. | 1. Admin script or obfuscated free model calling `loadstring`. | Don't enable it; it lets injected strings run as code. Rewrite with a command table. | Treat any free model that needs `loadstring` as a backdoor risk. |
| **"LoadCharacter can only be called by the backend server"** | `Player:LoadCharacter()` was called from a LocalScript. | 1. Client-side respawn button calling it directly. | Fire a rate-limited remote; the server calls `LoadCharacter`. | All spawning is server-side ([[Cookbook - Luau and Roblox Recipes]] has a respawn recipe). |
| Character never appears, no error | `Players.CharacterAutoLoads` is false and nothing calls `LoadCharacter`. | 1. Turned off for a custom spawn flow, then the flow broke. | Call `player:LoadCharacter()` in your spawn code, or turn auto-load back on. | Log when each player's first character spawns. |
| `inst:Clone()` returns **nil**, then "attempt to index nil" | The instance (or an ancestor template) has `Archivable = false`. | 1. Cloning the player's character (Archivable false by default). 2. Template set non-archivable by a plugin. | Set `Archivable = true` before cloning, then restore. | Keep clone templates in `ServerStorage` with Archivable on. |
| **SetAttribute** errors about an unsupported type or invalid name (wording **unverified**) | Attributes accept only certain types (string, number, boolean, `Vector3`, `Color3`, `UDim2`, `CFrame`, `NumberRange`, etc.), and names must be alphanumeric/underscore and not reserved. | 1. Passing a table or an Instance. 2. Name with spaces or starting with `RBX`. | Store tables as JSON strings or use ObjectValues for instance references; rename the attribute. | Define attribute names as constants in one module. |
| **"Not running script because past shutdown deadline"** | The server is closing and `BindToClose` work ran out of time (about 30 s total). | 1. Saving every player one by one with long retries. 2. Waiting on teleports or HTTP. | Save all players in parallel (`task.spawn` per player) and wait on a counter; cap retries. | Keep a single `BindToClose` that coordinates saves ([[DataStores, Session Locking and ProfileStore]]). |

### Services: HTTP, teleport, chat, assets

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"Http requests can only be executed by game server"** | `HttpService:GetAsync/PostAsync/RequestAsync` was called on the client. | 1. LocalScript calling an external API. | Call from a server Script; send the result to the client if needed. | Keep secrets and external calls server-side; store API keys in Secrets (`HttpService:GetSecret`). |
| Teleport fails with **`Enum.TeleportResult.Flooded`** in `TeleportInitFailed` | Too many teleport requests in a short time. | 1. Retrying a failed teleport in a tight loop. 2. Teleporting players one by one in a loop instead of as a group. | Retry with backoff (2, 4, 8 s, max 3–5 tries); teleport groups with one `TeleportAsync` call. | Handle every `TeleportResult` (Failure, GameFull, Unauthorized, Flooded, IsTeleporting) explicitly. |
| Old chat code does nothing: `ChatService` modules missing, `Chat:Chat()` bubbles don't show, custom chat commands silent | The legacy chat system has been replaced by **TextChatService** for all experiences. | 1. Free model or old tutorial using `ChatServiceRunner`/`ChatService:RegisterProcessCommandsFunction`. | Port to `TextChatService`: `TextChatCommand` for commands, `TextChannel` and `TextChatService.OnIncomingMessage` for formatting, `TextChatService:DisplayBubble` for bubbles. | Use only TextChatService APIs in new code; see the admin command recipe in [[Cookbook - Luau and Roblox Recipes]]. Exact retirement dates **unverified**. |
| **"Failed to load mesh rbxassetid://…"** or the MeshPart is invisible | The mesh asset couldn't be loaded for this experience. | 1. Asset still moderating. 2. Asset owned by another account without permission. 3. Deleted asset. | Re-upload under the experience's owner (user or group), wait for moderation, update the ID. | Keep all assets under the same group that owns the experience. |
| `PathfindingService` path has **`Status = NoPath`** (no error, NPC stands still) | No walkable route with the agent parameters given. | 1. `AgentRadius`/`AgentHeight` too big for doors. 2. Start or goal inside a part. 3. Target on an unreachable ledge. | Shrink agent params, use `PathfindingModifier`/`PathfindingLink`, raise the goal slightly above the floor. | Visualise waypoints with small parts while tuning. |

### Rojo and Wally

| Symptom / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| Rojo warns that an instance **has more than one child with the same name**, or sync picks the wrong one | Two files or folders map to the same instance name. | 1. `Foo.luau` and `Foo/init.luau` both present. 2. A `.model.json` and a script with one name. | Rename or remove the duplicate; one source per instance. | Keep one naming scheme (`init.luau` for folders with code). Wording **unverified**. |
| Wally: **"failed to resolve package"** / version not found | The package or version in `wally.toml` doesn't exist on the registry. | 1. Wrong scope (`sleitnick/trove` vs another author). 2. Version range too tight. 3. **An AI invented the package.** | Search https://wally.run for the real name and version; fix `wally.toml`, run `wally install`. | Look up every new dependency before adding it. |
| luau-lsp: **types from Wally packages are all `any`** or "Unknown require" for `Packages` | Wally's generated link files hide the types. | 1. No type re-export step. | Run `wally-package-types --sourcemap sourcemap.json Packages/` after `wally install` (needs `rojo sourcemap`). | Put `wally install`, `rojo sourcemap` and `wally-package-types` in one script. |

---

## Worked example

**Situation:** a Roblox simulator's new "daily reward + soft shutdown" update causes three reports: some players lose their streak, the daily button sometimes does nothing, and the Output shows red text on every server shutdown.

1. **Read the Output (F9 → Server) in a live test server**, not Studio. Three lines stand out:
   - `DataStore request was added to queue. If request queue fills, further requests will be dropped.`
   - `Not running script because past shutdown deadline`
   - `attempt to index nil with 'DailyStreak'` from `Daily.server.lua`
2. **Index nil.** `Sessions.get(player)` returned nil because the player's data hadn't loaded when they clicked. The handler then read `data.DailyStreak`. Fix: return `"Still loading"` when data is nil (the recipe does this — the shipped code skipped it).
3. **Queue warning.** Autosave, the daily claim and the leave save all wrote the same key within seconds. Fix: the daily claim changes the in-memory profile only; the session module saves on its normal schedule.
4. **Shutdown deadline.** `BindToClose` saved players one at a time with 5 retries each. With 20 players that's well past ~30 s, so later players never saved — the "lost streak" reports. Fix: save in parallel and cap retries:
   Not run — check before use.
   ```lua
   game:BindToClose(function()
   	local pending = 0
   	for _, player in Players:GetPlayers() do
   		pending += 1
   		task.spawn(function()
   			Sessions.saveAndRelease(player, { maxRetries = 2 }) -- your session module
   			pending -= 1
   		end)
   	end
   	local started = os.clock()
   	while pending > 0 and os.clock() - started < 25 do
   		task.wait(0.1)
   	end
   end)
   ```
5. **Verify** in a test place with several accounts: shut the server down from the Creator Dashboard, rejoin, check streaks survived; spam the daily button on join to confirm "Still loading" instead of an error.
6. **Record** the shutdown-deadline lesson here and in [[DataStores, Session Locking and ProfileStore]].

## What great looks like
Added 2026-12-01.

- [ ] The full output line, including script path and line number, was matched to an entry; server and client consoles both checked.
- [ ] The fix keeps the server authoritative; no error is "fixed" by moving logic to the client.
- [ ] DataStore fixes respect budgets (`GetRequestBudgetForRequestType`) and retry with backoff; never tight-loop retries.
- [ ] Type errors fixed with real types, not `:: any` casts, in `--!strict` scripts.
- [ ] Streaming-related nil errors fixed with streaming-aware code, not by disabling StreamingEnabled.
- [ ] A Studio test (multi-client Play Test or a TestEZ/Jest-Lua spec) reproduces the bug before and passes after ([[Testing Roblox Games]]).
- [ ] New errors found are added here with exact message, cause, fix and prevention.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Wrapping everything in `pcall` and ignoring the result | Silent failures | `pcall`, then log and handle the error branch |
| `:WaitForChild()` with no timeout everywhere | Infinite yields hide bugs | Timeouts and clear warnings, or streaming-aware patterns |
| Fixing "attempt to index nil" by adding `if x then` checks only | Root cause (ordering, streaming) remains | Find why it is nil: load order, replication, streaming |
| Retrying DataStore calls immediately in a loop | Throttling, lost requests | Exponential backoff with budget checks |
| `:: any` to silence the type checker | Bugs return at runtime | Correct type annotations or refinements |
| Disabling FilteringEnabled-era advice (old forum posts) | Wrong for modern Roblox | Use current docs; client changes never replicate to the server |
| Ignoring HTTP 429 from external APIs | Bans and failures | Backoff and caching |

## Pitfalls
- **`WaitForChild` with no timeout on the server.** It can hang a server thread forever. Server code should know what exists; use `FindFirstChild` and handle nil.
- **Treating every DataStore error as "no data".** A failed `GetAsync` is not a new player. If you then save defaults, you wipe their progress. Kick or retry instead, and never save a profile that failed to load.
- **Saving on every change.** Throttles (301–306, "…Throttled") follow. Save on a timer, on leave, in `BindToClose`, and after purchases.
- **Returning `PurchaseGranted` before the save succeeds.** Players lose paid items. Return `NotProcessedYet` on any failure.
- **Trusting client data in remotes.** Validate type, range and rate on the server for every argument.
- **Assuming the whole map exists on the client.** With StreamingEnabled it doesn't. Code for parts arriving and leaving.
- **Caching the character.** A respawn replaces it. Re-read in `CharacterAdded`.
- **Testing purchases, teleports and DataStores only in Studio.** Behaviour differs; test in a live private server.
- **Saving players one by one in `BindToClose`.** Later players miss the shutdown deadline. Save in parallel.
- **Enabling `LoadStringEnabled` for a free admin model.** It's an open door for backdoors; replace the model.

## How to add a new error

Add an entry only **after the fix worked** in Studio *and* a live server where that matters (DataStores, purchases, teleports). Use the row format of the matching section:

```text
| **"exact Output text, names replaced with X"** | What it means. | 1. Most common cause. 2. Next. | The fix (code, setting, Studio menu path). | How to stop it recurring. |
```

- **Where:** runtime → §1, instances → §2, types → §3, remotes → §4, character/streaming → §5, DataStore codes → §6, MemoryStore/Messaging → §7, HttpService → §8, purchases → §9, assets/teleport → §10, tooling → §11, anything else → §12.
- Search first (`Ctrl+F` a distinctive word) and add a cause to an existing row instead of duplicating it.
- Say whether it was client or server Output — the same text can mean different things on each side.
- Unconfirmed fixes go under [[#Unverified / changes fast]]. Bump the count in `summary` and in [[AI Build Kit MOC]].

## FAQ

**Where do I see errors from a live game?** Press F9 (or type `/console` in chat) for the Developer Console; the Server tab needs edit access to the experience. Studio's Output only shows your local test session.

**Why does it work in Studio but not live?** Studio runs server and client on one machine with no latency, often with API access and different streaming. Test DataStores, purchases and teleports in a published test place with real accounts.

**Is "Infinite yield possible" an error?** It's a warning after 5 s; the script is still waiting. It usually means the name or parent is wrong, the object is server-only, or StreamingEnabled hasn't sent it yet.

**How do I find which script spams an error?** Click the error in Output to jump to the line, or filter the Developer Console log by the script name. Script Profiler (F9) shows which scripts use the most time.

**Should I `pcall` everything?** Every call that talks to a Roblox web service (DataStore, Marketplace, Teleport, HTTP, Badge, Text filtering) — yes. Plain game logic, no: let real bugs error so you see them.

**What does a DataStore 5xx code mean for my players?** Usually a temporary Roblox-side problem. Retry with backoff; never treat a failed load as "new player" or you'll overwrite their data with defaults.

**My strict-mode errors changed after a Studio update — why?** The new type solver reports some things differently. Re-read the message; most fixes are adding a type annotation or a nil check. See [[Luau Strict Typing and the New Type Solver]].

**Can an exploiter cause these errors on my server?** Yes — bad remote arguments are the usual way. Validate type and range before using any argument, so malformed input is ignored instead of erroring.

## Unverified / changes fast
- DataStore codes, limits and budgets in §6 were confirmed against the official page on 2026-11-28; Roblox changes limits, so recheck before relying on numbers. The ~6 s same-key write gap is **unverified**.
- MemoryStore quotas in §7 confirmed 2026-11-28; the docs call the per-partition numbers estimates.
- HttpService 500 requests/min, MessagingService limits, the ~50 KB/s network budget and UnreliableRemoteEvent payload size are from memory (**unverified**).
- New type solver error wording changes often (**unverified** exact phrasing).
- Rojo, Wally, selene and StyLua message wording varies by version (**unverified**).
- §12 entries were written from knowledge on 2026-11-28 and not reproduced; the Parallel Luau, SetAttribute and Rojo duplicate-name wording, the ~30 s shutdown window and legacy chat retirement timing are **unverified**.

## Real-world references
- [[Reference Repos - Roblox and Luau]] — ProfileStore, Trove, Rojo projects whose issue trackers document many of these errors.
- [[Architecture Case Studies - Games and Roblox]] — how large experiences structure data and shutdown handling.
- [[Platform Policies and Guidelines Directory]] — Roblox rules that change what's allowed (paid random items, chat).
- Roblox DevForum bug reports and announcements — https://devforum.roblox.com/
- Parallel Luau guide — https://create.roblox.com/docs/scripting/multithreading
- TextChatService overview — https://create.roblox.com/docs/chat/in-experience-text-chat
- Wally package registry — https://wally.run/

## Sources
- Roblox DataStore error codes and limits: https://create.roblox.com/docs/cloud-services/data-stores/error-codes-and-limits (fetched 2026-11-28; confirmed codes 101–513, named throttles, budgets, size and metadata limits).
- Roblox memory stores: https://create.roblox.com/docs/cloud-services/memory-stores (fetched 2026-11-28; confirmed quotas and status codes).
- ProcessReceipt reference: https://create.roblox.com/docs/reference/engine/classes/MarketplaceService#ProcessReceipt (reference; not fetched, 2026-11).
- HttpService: https://create.roblox.com/docs/reference/engine/classes/HttpService (reference; not fetched, 2026-11).
- Streaming: https://create.roblox.com/docs/workspace/streaming (reference; not fetched, 2026-11).
- Luau type checking: https://luau.org/typecheck (reference; not fetched, 2026-11).
- Rojo docs: https://rojo.space/docs/ ; selene: https://kampfkarren.github.io/selene/ ; StyLua: https://github.com/JohnnyMorganz/StyLua (reference; not fetched, 2026-11).

## Related
- [[DataStores, Session Locking and ProfileStore]] · [[MemoryStore and MessagingService]] · [[Trading System Walkthrough]]
- [[Remotes and Networking Patterns]] · [[Client-Server Architecture and Remote Security]] · [[Combat, Hitboxes and Server Authority]]
- [[Luau Strict Typing and the New Type Solver]] · [[Luau Language Essentials]] · [[Coding Conventions - CSharp, TypeScript and Luau]]
- [[Performance, Streaming and Mobile]] · [[Studio Workflow, Tooling and Testing]] · [[Roblox Dev Tooling]] · [[Testing Roblox Games]]
- [[Monetisation]] · [[Monetisation Policy, Safety and Age Rules]] · [[Frameworks and Libraries]]
- [[Errors and Fixes - Git, CI and Windows Packaging]] · [[Debugging Techniques]]
