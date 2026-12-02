---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, domain-modelling, ddd]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Practical domain modelling for solo-built apps and games in C# 14/15: entities vs value objects vs aggregates, strongly typed IDs, making illegal states unrepresentable, invariants in constructors and factories, rich vs anaemic models, separating DTO / domain / view-model types with hand mapping, persistence-ignorant models with versioned files, plus TypeScript and Luau equivalents and how to test models."
use-when: ["designing the core types of a new app (notes, app profiles, licences, inventories)", "deciding where validation and business rules should live", "stopping one class from being the JSON DTO, the entity and the bound view model at once", "adding strongly typed IDs or value objects", "modelling player data or inventories in a game"]
stack: [csharp, dotnet, typescript, luau, python]
level: intermediate
---

# Domain Modelling for Apps

> [!summary] TL;DR
> - The **domain model** is the set of types that express your rules: `Notebook`, `Note`, `AppProfile`, `License`, `Inventory`. It lives in Core and references no UI, IO or serializer attributes if you can help it.
> - **Value objects** (immutable, compared by value: `ProcessName`, `Percent`, `Money`) remove whole bug classes. **Entities** have identity that survives changes (`NoteId`). An **aggregate** is a cluster with one root that guards its invariants (a `Notebook` owns its notes).
> - **Make illegal states unrepresentable**: validate in constructors/factories, use enums or closed hierarchies for states, and keep setters private.
> - Use **three kinds of types at boundaries**: file/HTTP **DTOs**, **domain** types, **view models**. Map by hand; it's a few lines and it's where versioning lives.
> - Rich models for rule-heavy areas (note-sync merge, licence state, inventory stacking); plain records for CRUD-ish areas. Don't apply full DDD ceremony to a settings page.

## Use this note when

- You're writing the first types of a new app or game system.
- Rules are scattered across view models and services, or the same check is written in three places.
- A JSON format change breaks the UI because one class plays every role.
- **Read instead:** [[Architecture Styles for Small Apps]] for where the domain sits, [[SOLID and Clean Code in CSharp]] for class-level design, [[Schema Design Indexes and Migrations]] for server databases.

## The building blocks

| Concept | What it is | Equality | Mutability | Examples |
|---|---|---|---|---|
| **Value object** | A value with rules, no identity | By value | Immutable | `ProcessName`, `Percent`, `HotkeyChord`, `Money`, `EmailAddress` |
| **Entity** | Something with identity over time | By ID | Controlled mutation | `Note`, `AppProfile`, `Player` |
| **Aggregate (root)** | A consistency boundary; outside code goes through the root | By root ID | Root enforces invariants | `Notebook` (notes, sections), `Inventory` (slots) |
| **Domain service** | A rule that doesn't belong to one type | – | Stateless | `NoteMerger`, `ProfileMatcher` |
| **Domain event** | A fact that happened in the domain | By value | Immutable | `ItemAdded`, `LicenseExpired` ([[Event-Driven Design Inside an App]]) |
| **Factory** | Creates valid objects, possibly from untrusted input | – | – | `AppProfile.Create(...)`, `License.Parse(token)` |

These come from Eric Evans' *Domain-Driven Design* (2003). For a solo app you need the vocabulary and a few habits, not the full process.

```mermaid
flowchart LR
    subgraph Notebook["Aggregate: Notebook (root)"]
        V[Notebook] --> I1[Note entity]
        V --> I2[Note entity]
        V --> F[Section entity]
        I1 --> T[Title value]
        I1 --> U[TagSet value]
        I1 --> P[Body value]
    end
    UI[View models] -->|"only via Notebook methods"| V
    Store[INotebookStore] -->|"loads/saves whole aggregate"| V
```

## Value objects

Not run — check before use.
```csharp
/// 0–100 inclusive. Impossible to construct an out-of-range value.
public readonly record struct Percent
{
    public int Value { get; }
    public Percent(int value)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(value, 0);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(value, 100);
        Value = value;
    }
    public static Percent Clamp(int value) => new(Math.Clamp(value, 0, 100));
    public override string ToString() => $"{Value}%";
}

/// A hotkey like Ctrl+Alt+V, normalised so equality works.
public sealed record HotkeyChord(ModifierKeys Modifiers, VirtualKey Key)
{
    public static Result<HotkeyChord> Parse(string text)
    {
        var parts = text.Split('+', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length == 0) return new Error("hotkey.empty", "Enter a hotkey.");
        var mods = ModifierKeys.None;
        foreach (var p in parts[..^1])
        {
            mods |= p.ToLowerInvariant() switch
            {
                "ctrl" or "control" => ModifierKeys.Control,
                "alt" => ModifierKeys.Alt,
                "shift" => ModifierKeys.Shift,
                "win" => ModifierKeys.Windows,
                _ => ModifierKeys.None,
            };
        }
        if (!Enum.TryParse<VirtualKey>(parts[^1], ignoreCase: true, out var key))
            return new Error("hotkey.bad_key", $"'{parts[^1]}' isn't a key.");
        if (mods == ModifierKeys.None) return new Error("hotkey.no_modifier", "Add Ctrl, Alt, Shift or Win.");
        return new HotkeyChord(mods, key);
    }
}

[Flags] public enum ModifierKeys { None = 0, Alt = 1, Control = 2, Shift = 4, Windows = 8 }
public enum VirtualKey { A = 0x41, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U, V, W, X, Y, Z, F1 = 0x70, F2, F3, F4 }
```

`ModifierKeys`/`VirtualKey` are declared in Core on purpose, so the domain doesn't reference `System.Windows.Input`. The adapter maps them to Win32 `MOD_*`/`VK_*` values ([[Tray Startup Single Instance and Hotkeys]]).

**`record struct` vs `record class` for value objects:**

| | `readonly record struct` | `sealed record class` |
|---|---|---|
| Allocation | None (stack/inline) | Heap |
| `default` value | Always possible (`Value == 0` / `null`) — can bypass validation | `null`, caught by nullable analysis |
| Best for | Small numeric values (`Percent`, `Ticks`) where `default` is valid | Strings and composites where "unset" must be impossible |

## Strongly typed IDs

Not run — check before use.
```csharp
public readonly record struct NoteId(Guid Value)
{
    public static NoteId New() => new(Guid.CreateVersion7());   // time-ordered GUIDs (.NET 9+): nicer indexes and sorting
    public override string ToString() => Value.ToString("N");
}

public readonly record struct ProfileId(string Value);

// The compiler now stops this:
// notebook.Remove(profile.Id);   // error: ProfileId is not NoteId
```

For JSON, add a small converter per ID type (or a generic one), or map IDs in DTOs as plain strings. Source-generator packages exist that generate converters for EF Core and System.Text.Json (*names not verified*). `Guid.CreateVersion7()` arrived in .NET 9; on older targets use `Guid.NewGuid()`.

## Entities and aggregates with invariants

**Invariant** = a rule that must *always* hold: "item titles are unique within a folder", "an inventory slot holds at most 64 of a stackable item", "a game profile matches at least one process". The aggregate root is the only way to change things, so it can check the rule every time.

Not run — check before use.
```csharp
public sealed class Inventory
{
    public const int SlotCount = 36;
    private readonly InventorySlot?[] _slots = new InventorySlot?[SlotCount];
    private readonly List<IDomainEvent> _events = [];

    public IReadOnlyList<InventorySlot?> Slots => _slots;
    public IReadOnlyList<IDomainEvent> DequeueEvents() { var e = _events.ToArray(); _events.Clear(); return e; }

    public Result Add(ItemType type, int quantity)
    {
        if (quantity <= 0) return new Error("inv.bad_quantity", "Quantity must be positive.");
        var remaining = quantity;

        // 1. Top up existing stacks of the same type
        for (int i = 0; i < SlotCount && remaining > 0; i++)
            if (_slots[i] is { } s && s.Type == type && s.Quantity < type.MaxStack)
            {
                var add = Math.Min(remaining, type.MaxStack - s.Quantity);
                _slots[i] = s with { Quantity = s.Quantity + add };
                remaining -= add;
            }

        // 2. Fill empty slots
        for (int i = 0; i < SlotCount && remaining > 0; i++)
            if (_slots[i] is null)
            {
                var add = Math.Min(remaining, type.MaxStack);
                _slots[i] = new InventorySlot(type, add);
                remaining -= add;
            }

        if (remaining > 0)
        {
            // All-or-nothing would need a copy-then-commit; here we report what didn't fit
            _events.Add(new InventoryOverflowed(type, remaining));
            return new Error("inv.full", $"{remaining} {type.Name} didn't fit.");
        }
        _events.Add(new ItemsAdded(type, quantity));
        return Result.Ok();
    }
}

public sealed record ItemType(string Id, string Name, int MaxStack);
public sealed record InventorySlot(ItemType Type, int Quantity);
public interface IDomainEvent { }
public sealed record ItemsAdded(ItemType Type, int Quantity) : IDomainEvent;
public sealed record InventoryOverflowed(ItemType Type, int Lost) : IDomainEvent;
```

Design notes:
- **No public setters** on the root; changes go through methods named after user intent (`Add`, `Remove`, `Split`), not `SetSlot`.
- Methods return `Result` for expected refusals and **throw for broken invariants** (bugs).
- The root collects **domain events**; the use case publishes them after saving ([[Event-Driven Design Inside an App]]).
- **Load and save the whole aggregate**. If it's too big to load at once, the boundary is wrong.

### Rich vs anaemic: before and after

Not run — check before use.
```csharp
// ANAEMIC: data bag + rules in a service (and copied into the import code and the UI)
public sealed class LicenseDto { public string? Tier; public DateTimeOffset? Expires; public int Seats; }
public static class LicenseService
{
    public static bool IsPro(LicenseDto l) => l.Tier == "pro" && (l.Expires is null || l.Expires > DateTimeOffset.Now);
}

// RICH: the type answers questions about itself, with injected time for tests
public sealed record License(LicenseTier Tier, DateTimeOffset? ExpiresAt, int Seats)
{
    public bool GrantsPro(TimeProvider clock) =>
        Tier is LicenseTier.Pro or LicenseTier.Lifetime && (ExpiresAt is null || ExpiresAt > clock.GetUtcNow());

    public TimeSpan? TimeLeft(TimeProvider clock) => ExpiresAt is { } e ? e - clock.GetUtcNow() : null;
}
public enum LicenseTier { Free, Pro, Lifetime }
```

| Area | Rich model? | Why |
|---|---|---|
| Note sync merge / conflict rules | Yes | Many rules, high cost of bugs |
| Licence and entitlements | Yes | Security, time-dependent rules ([[Licensing and Anti-Piracy]]) |
| Game inventory, currency, quests | Yes | Exploit-prone; rules must be in one place (server) |
| Per-app profile inheritance | Yes, moderately | Merge rules |
| Settings page | No | Plain record + validation attributes |
| Telemetry events | No | Plain records |

## Making illegal states unrepresentable

Not run — check before use.
```csharp
// BEFORE: which combinations are valid?
public sealed class Session { public bool IsSignedIn; public string? Token; public DateTimeOffset? SignedInAt; }

// AFTER (works on .NET 10): an abstract record hierarchy; Token only exists when signed in
public abstract record SessionState;
public sealed record SignedOut(SignOutReason Reason) : SessionState;
public sealed record SignedIn(AccessToken Token, DateTimeOffset At) : SessionState;

// On .NET 11 / C# 15: 'public closed record SessionState;' makes switches exhaustive at compile time
```

Techniques, cheapest first:
1. **Required members and constructors** (`required`, primary constructors) so objects can't be half-built.
2. **Value objects** for constrained primitives.
3. **Enums** for closed sets of simple states.
4. **Record hierarchies** (closed on .NET 11) or **unions** for states with different data ([[State Machines for Apps and Games]]).
5. **Private constructors + factories** returning `Result<T>` for parsing untrusted input.
6. **Read-only collections** exposed from aggregates (`IReadOnlyList<T>`), never the backing `List<T>`.

## DTO, domain and view model: three types, hand-mapped

```mermaid
flowchart LR
    F[(profiles.json<br/>v3)] <--> D1[ProfileFileDto v3<br/>JSON attributes, nullable, strings]
    D1 <-->|"map + migrate"| M[AppProfile<br/>domain: value objects, invariants]
    M <-->|"map"| VM[ProfileEditorViewModel<br/>observable, editable strings, validation messages]
```

Not run — check before use.
```csharp
// Adapter project: the file shape (tolerant, versioned, serializer-friendly)
internal sealed record ProfileFileDto(int SchemaVersion, string Id, string Name, string[] Processes, int Volume);

[JsonSerializable(typeof(ProfileFileDto[]))]
internal sealed partial class ProfileJsonContext : JsonSerializerContext { }   // source-generated, trim/AOT friendly

internal static class ProfileMapping
{
    public static Result<AppProfile> ToDomain(ProfileFileDto dto) =>
        AppProfile.Create(new ProfileId(dto.Id), dto.Name, dto.Processes.Select(p => new ProcessName(p)), Percent.Clamp(dto.Volume));

    public static ProfileFileDto ToDto(AppProfile p) =>
        new(SchemaVersion: 3, p.Id.Value, p.Name, p.Processes.Select(x => x.Value).ToArray(), p.Volume.Value);
}
```

Why separate types even in a small app:
- The file can change shape (v1 → v3) without touching the domain or UI; migrations live in the adapter ([[Configuration and Feature Flags]] has a migrator pattern, [[Local Data Storage and Encryption]] has atomic writes).
- The view model can hold **invalid, in-progress** input ("Spoti" typed halfway, an empty name) without corrupting the domain object.
- Serializer attributes, `[ObservableProperty]` and nullable-everything stay out of the rules.

**Skip the split** for pure data with no rules (telemetry, a cache file) — one record is fine. AutoMapper-style libraries are unnecessary at this size, and AutoMapper's newer majors changed licence in 2025 ([[Modularity and Dependency Management]]).

## Persistence ignorance (pragmatic version)

- Domain types don't inherit from ORM base classes or carry `[JsonPropertyName]`/`[Table]` attributes.
- The **port** (`IProfileStore`, `INotebookStore`) speaks in aggregates: `LoadAsync()`, `SaveAsync(notebook)`.
- If you use EF Core, mapping config (`IEntityTypeConfiguration<T>`) in the adapter keeps attributes off domain types; EF can map private fields and value converters for value objects. That's an acceptable compromise; a fully separate persistence model is only worth it if the storage shape differs a lot.
- **Version everything persisted** and test loading every old version.

## Modelling for games

- **Server-authoritative data model** in multiplayer and Roblox: the domain model runs on the server; clients get a projection (what they're allowed to see) ([[Client-Server Architecture and Remote Security]]).
- **Separate definition data from instance data**: `ItemType` (designer-authored config: name, max stack, price) vs `InventorySlot` (player state). Definitions live in config tables; instances in save data.
- **IDs, not references, in save data**: save `"sword_iron"`, not a serialized copy of the item definition, so a balance change applies to existing saves.
- **Integers for currency** (or `decimal` in C#); never floats.

Not run — check before use.
```lua
--!strict
-- Roblox: definitions (shared, read-only) vs instance data (server-owned, saved)
export type ItemDef = { id: string, name: string, maxStack: number, price: number }
export type Slot = { itemId: string, quantity: number }
export type PlayerData = { schemaVersion: number, coins: number, slots: { Slot } }

local ItemDefs: { [string]: ItemDef } = {
    sword_iron = { id = "sword_iron", name = "Iron Sword", maxStack = 1, price = 250 },
    potion_hp  = { id = "potion_hp",  name = "Health Potion", maxStack = 16, price = 20 },
}

local Inventory = {}

function Inventory.add(data: PlayerData, itemId: string, quantity: number): (boolean, string?)
    local def = ItemDefs[itemId]
    if not def then return false, "inv.unknown_item" end
    if quantity <= 0 or quantity ~= math.floor(quantity) then return false, "inv.bad_quantity" end
    local remaining = quantity
    for _, slot in data.slots do
        if slot.itemId == itemId and slot.quantity < def.maxStack then
            local add = math.min(remaining, def.maxStack - slot.quantity)
            slot.quantity += add
            remaining -= add
            if remaining == 0 then return true end
        end
    end
    while remaining > 0 and #data.slots < 36 do
        local add = math.min(remaining, def.maxStack)
        table.insert(data.slots, { itemId = itemId, quantity = add })
        remaining -= add
    end
    return remaining == 0, if remaining > 0 then "inv.full" else nil
end

return Inventory
```

Save-data versioning and session locking are in [[DataStores, Session Locking and ProfileStore]].

## TypeScript equivalents

Not run — check before use.
```typescript
// Branded value objects + discriminated unions + factories returning results
type Brand<T, B extends string> = T & { readonly __brand: B };
export type Percent = Brand<number, "Percent">;
export const percent = (n: number): Percent | null => (Number.isInteger(n) && n >= 0 && n <= 100 ? (n as Percent) : null);

export type License =
  | { tier: "free" }
  | { tier: "pro"; expiresAt: string }        // ISO 8601
  | { tier: "lifetime" };

export const grantsPro = (l: License, now = new Date()) =>
  l.tier === "lifetime" || (l.tier === "pro" && new Date(l.expiresAt) > now);
```

Validate untrusted JSON at the boundary with a schema library (Zod or similar) and convert to these types once ([[TypeScript Essentials for Apps]]).

## Testing the model

- Value objects: constructor rejects bad input; equality and normalisation (`"Game.EXE" == "game.exe"`).
- Aggregates: each invariant has a test that tries to break it.
- Factories/parsers: fuzz with junk input ([[Property-Based Testing and Fuzzing]]).
- Mapping: round-trip tests (domain → DTO → domain equals original) and **one test per old file version**.

Not run — check before use.
```csharp
[Fact]
public void Adding_more_than_fits_reports_overflow_and_keeps_existing_items()
{
    var potion = new ItemType("potion_hp", "Health Potion", MaxStack: 16);
    var inv = new Inventory();
    Assert.True(inv.Add(potion, 16 * Inventory.SlotCount).IsSuccess);   // exactly full

    var r = inv.Add(potion, 1);

    Assert.Equal("inv.full", r.Error!.Code);
    Assert.All(inv.Slots, s => Assert.Equal(16, s!.Quantity));
}
```

## Decision guide

| Question | Answer |
|---|---|
| Does it have identity that survives edits? | Entity (with a typed ID) |
| Is it defined only by its values? | Value object (record) |
| Do several objects need one consistency rule? | Aggregate with a root |
| Rule involves several aggregates? | Domain service, or a use case that loads both |
| Input from file/network/user? | DTO → factory returning `Result<T>` |
| State with different data per mode? | Record hierarchy / union |
| Needs to be bound and edited in the UI? | View model mapped from the domain |

## Worked example

### Example audio-switcher tray tool: from a stringly-typed profile to a model that survives several output devices

The app sets a volume per output device when a given program starts (quiet speakers for a music player, louder headset for a voice chat app).

**Before.** v0.7 had one class used as the JSON file format, the domain object and the WPF binding source. It assumed one output device.

Not run — check before use.
```csharp
// BEFORE: DTO + entity + view model in one; primitives everywhere
public class AppProfile : INotifyPropertyChanged
{
    public string Exe { get; set; } = "";          // "Spotify.exe", "spotify", "C:\\Apps\\Spotify.exe" all seen in the wild
    public int Volume { get; set; }                // 0–100? 0–65535 (legacy waveOut range)? both were stored
    public int Device { get; set; }                // index; changes when a headset is unplugged
    public bool Enabled { get; set; }
    public event PropertyChangedEventHandler? PropertyChanged;
}
```

Bugs this caused: duplicate profiles for the same program (`spotify` vs `Spotify.exe`), a 0–100 slider value written straight into a 0–65535 range on one code path (so 80 meant nearly silent), and profiles applying to the wrong output after a dock/undock.

**After.** Value objects own their rules; the entity owns its invariants; the file DTO and view model are separate types.

Not run — check before use.
```csharp
namespace AudioSwitch.Core.Profiles;

// Value object: one normalised form, compared by value
public readonly record struct ProcessName
{
    public string Value { get; }
    private ProcessName(string v) => Value = v;

    public static Result<ProcessName> Parse(string raw)
    {
        var name = Path.GetFileNameWithoutExtension(raw?.Trim() ?? "");
        return name.Length is 0 or > 260
            ? Result.Fail<ProcessName>(Errors.Profile.BadProcessName)
            : Result.Ok(new ProcessName(name.ToLowerInvariant()));
    }
}

// Value object: the app's scale is always 0–100; adapters convert to API ranges
public readonly record struct Percent
{
    public int Value { get; }
    private Percent(int v) => Value = v;
    public static Percent Of(int v) => v is >= 0 and <= 100 ? new(v) : throw new ArgumentOutOfRangeException(nameof(v));
}

// Stable identity for an output device: the Core Audio endpoint ID, not an index
public readonly record struct DeviceId(string Value);

public sealed record DeviceSetting(DeviceId Device, Percent Volume);

// Entity + aggregate root: guards "one setting per device" and "at least one device"
public sealed class AppProfile
{
    private readonly Dictionary<DeviceId, DeviceSetting> _settings = new();

    public ProfileId Id { get; }
    public ProcessName Process { get; }
    public bool Enabled { get; private set; } = true;
    public IReadOnlyCollection<DeviceSetting> Settings => _settings.Values;

    private AppProfile(ProfileId id, ProcessName process) => (Id, Process) = (id, process);

    public static AppProfile Create(ProcessName process, DeviceSetting first)
    {
        var p = new AppProfile(ProfileId.New(), process);
        p._settings[first.Device] = first;
        return p;
    }

    public void SetVolume(DeviceId device, Percent level) => _settings[device] = new(device, level);

    public Result<Unit> RemoveDevice(DeviceId device)
    {
        if (_settings.Count == 1) return Result.Fail<Unit>(Errors.Profile.NeedsOneDevice);
        _settings.Remove(device);
        return Result.Ok(Unit.Value);
    }

    public void Disable() => Enabled = false;
}
```

The profile store enforces "one profile per `ProcessName`", which is now trivially correct because `spotify`, `Spotify.exe` and a full path all normalise to `spotify`. The Core Audio adapter converts `Percent` to the API's 0.0–1.0 scalar in one place.

**The file format is versioned at the edge.** Old v1 files still load:

Not run — check before use.
```csharp
// Windows adapter: DTOs mirror the JSON, nothing else
internal sealed record ProfileFileV1(string Exe, int Volume, int Device, bool Enabled);
internal sealed record ProfileFileV2(int SchemaVersion, string Id, string Process, bool Enabled,
                                     List<DeviceSettingDto> Devices);
internal sealed record DeviceSettingDto(string DeviceId, int Volume);

internal static class ProfileMapping
{
    // v1 → v2: index → "default device" ID, 0–65535 values rescaled
    public static ProfileFileV2 Upgrade(ProfileFileV1 v1, DeviceId fallback) => new(
        SchemaVersion: 2,
        Id: Guid.CreateVersion7().ToString(),
        Process: v1.Exe,
        Enabled: v1.Enabled,
        Devices: [new(fallback.Value, v1.Volume > 100 ? (int)Math.Round(v1.Volume * 100 / 65535.0) : v1.Volume)]);
}
```

The rescale rule is a guess about old data (values above 100 assumed to be legacy waveOut units), so it's logged and shown once to the user: "We updated 4 profiles to the new format; check the levels." Write that kind of judgement call into an ADR ([[Architecture Decision Records]]).

### Roblox game: unique items with per-instance data and a schema bump

Stackable items (potions) are `{ itemId, quantity }`, as above. Unique items (pets with levels) need identity: a `uid` per instance, generated on the server.

Not run — check before use.
```lua
--!strict
local HttpService = game:GetService("HttpService")

export type Pet = { uid: string, defId: string, level: number, xp: number }
export type PlayerDataV3 = { schemaVersion: number, coins: number, slots: { any }, pets: { [string]: Pet } }

local Migrations: { [number]: (any) -> any } = {
	-- v2 stored pets as an array of def IDs; v3 gives each pet identity and stats
	[2] = function(d)
		local pets = {}
		for _, defId in d.pets or {} do
			local uid = HttpService:GenerateGUID(false)
			pets[uid] = { uid = uid, defId = defId, level = 1, xp = 0 }
		end
		d.pets = pets
		d.schemaVersion = 3
		return d
	end,
}

local function migrate(d: any): PlayerDataV3
	while Migrations[d.schemaVersion] do
		d = Migrations[d.schemaVersion](d)
	end
	return d
end
```

Pets are keyed by `uid` so trading, equipping and deleting refer to one specific pet, not "the first Dragon in the list" (which is how dupes and wrong-pet trades happen). Migrations run once on load, in order, and are never edited after release ([[DataStores, Session Locking and ProfileStore]]).

### Also applies to: a SaaS subscription model

Subscription state is the classic "boolean soup" of web apps: `isPro`, `isTrial`, `cancelAtPeriodEnd`, `paymentFailed`. Model it as a closed set of states, each with only the data it needs, and derive entitlements from it in one function.

Not run — check before use.
```typescript
type Subscription =
  | { status: "free" }
  | { status: "trialing"; plan: PlanId; trialEndsAt: Date }
  | { status: "active"; plan: PlanId; renewsAt: Date }
  | { status: "cancelling"; plan: PlanId; endsAt: Date }            // paid until endsAt, won't renew
  | { status: "pastDue"; plan: PlanId; graceEndsAt: Date }          // payment failed, retrying
  | { status: "ended"; endedAt: Date };

type PlanId = "starter" | "pro" | "team";

// One place decides what the user may do; UI and API both call it
export function entitlements(s: Subscription, now: Date): { plan: PlanId | "free"; canExport: boolean } {
  switch (s.status) {
    case "trialing":   return { plan: s.plan, canExport: now < s.trialEndsAt };
    case "active":
    case "cancelling": return { plan: s.plan, canExport: true };
    case "pastDue":    return { plan: s.plan, canExport: now < s.graceEndsAt };
    case "free":
    case "ended":      return { plan: "free", canExport: false };
  }
}
```

The payment provider's webhook events map onto transitions; the database stores the state and its fields, not four booleans; and an exhaustive `switch` makes the compiler point at every place to update when a new status (say, `paused`) is added ([[Subscriptions vs One-Time vs Lifetime Deals]], [[Template - Next.js SaaS App]]).

## Python: dataclasses as value objects and aggregates

Python has no compiler to enforce types, so the model leans on `frozen` dataclasses, validation in `__post_init__` or factory functions, and a type checker (mypy or pyright) in CI.

Not run — check before use. (Python 3.11+.)
```python
# core/inventory.py — a Discord bot economy or a CLI game: rules live on the types
from __future__ import annotations

from dataclasses import dataclass, field
from typing import NewType

ItemId = NewType("ItemId", str)          # typed IDs: a checker flags passing a UserId where an ItemId goes
UserId = NewType("UserId", int)

class DomainError(Exception):
    """Broken rule the caller should handle (insufficient stock, full inventory)."""

@dataclass(frozen=True, slots=True)
class Quantity:
    value: int
    def __post_init__(self) -> None:
        if not isinstance(self.value, int) or self.value < 0:
            raise ValueError(f"quantity must be a non-negative int, got {self.value!r}")
    def __add__(self, other: Quantity) -> Quantity:
        return Quantity(self.value + other.value)

@dataclass(frozen=True, slots=True)
class ItemDef:                          # definition: shared, read-only, never saved per user
    id: ItemId
    name: str
    max_stack: int
    price: int                          # integer coins, never float

@dataclass
class Inventory:                        # aggregate root: the only way to change slots
    owner: UserId
    capacity: int = 20
    _slots: dict[ItemId, Quantity] = field(default_factory=dict)

    def add(self, item: ItemDef, qty: Quantity) -> None:
        current = self._slots.get(item.id, Quantity(0))
        if item.id not in self._slots and len(self._slots) >= self.capacity:
            raise DomainError("inventory full")
        if (current + qty).value > item.max_stack:
            raise DomainError(f"can carry at most {item.max_stack} {item.name}")
        self._slots[item.id] = current + qty

    def remove(self, item_id: ItemId, qty: Quantity) -> None:
        current = self._slots.get(item_id, Quantity(0))
        if current.value < qty.value:
            raise DomainError("not enough items")
        left = current.value - qty.value
        if left == 0:
            del self._slots[item_id]
        else:
            self._slots[item_id] = Quantity(left)

    def count(self, item_id: ItemId) -> int:
        return self._slots.get(item_id, Quantity(0)).value

    # DTO mapping lives next to the model but produces plain data for storage
    def to_record(self) -> dict:
        return {"v": 2, "owner": self.owner, "capacity": self.capacity,
                "slots": {k: q.value for k, q in self._slots.items()}}

    @classmethod
    def from_record(cls, data: dict) -> Inventory:
        if data.get("v", 1) == 1:                         # v1 stored a list of item ids, one per unit
            slots: dict[str, int] = {}
            for item_id in data.get("items", []):
                slots[item_id] = slots.get(item_id, 0) + 1
            data = {"v": 2, "owner": data["owner"], "capacity": 20, "slots": slots}
        inv = cls(owner=UserId(data["owner"]), capacity=data["capacity"])
        inv._slots = {ItemId(k): Quantity(v) for k, v in data["slots"].items()}
        return inv
```

Command handlers call `inventory.add(...)` and turn `DomainError` into a friendly reply; they never edit `_slots`. The leading underscore is only a convention in Python, so the agent instructions below matter more here than in C#.

## Luau: definitions vs instances, typed

Not run — check before use.
```lua
--!strict
-- shared/Types.luau — the domain vocabulary shared by server and client
export type ItemId = string
export type ItemDef = {
	id: ItemId,
	name: string,
	rarity: "Common" | "Rare" | "Epic" | "Legendary",
	maxStack: number,
	price: number,
}
-- Per-player instance data: only what changes per copy. Never copy the def into the save.
export type OwnedPet = { uid: string, defId: ItemId, level: number, xp: number, equipped: boolean }
export type PlayerData = {
	schema: number,
	coins: number,
	pets: { [string]: OwnedPet },          -- keyed by uid for O(1) lookup and stable references
	inventory: { [ItemId]: number },
}

return nil
```

Not run — check before use.
```lua
--!strict
-- shared/Rules/Pets.luau — invariants as pure functions over the types
local Types = require(script.Parent.Parent.Types)

local Pets = {}
local MAX_EQUIPPED = 3

function Pets.equippedCount(data: Types.PlayerData): number
	local n = 0
	for _, pet in data.pets do
		if pet.equipped then n += 1 end
	end
	return n
end

function Pets.canEquip(data: Types.PlayerData, uid: string): (boolean, string?)
	local pet = data.pets[uid]
	if not pet then return false, "pet.not_owned" end
	if pet.equipped then return false, "pet.already_equipped" end
	if Pets.equippedCount(data) >= MAX_EQUIPPED then return false, "pet.too_many_equipped" end
	return true, nil
end

return Pets
```

The server service calls `Pets.canEquip` before changing the profile; the client calls the same function to grey out the button. One rule, two uses, zero chance of the client and server disagreeing on the limit ([[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]).

## What great looks like

- [ ] A newcomer can read the core types and learn the business rules without reading any UI, handler or database code.
- [ ] Every constrained value (money, percentages, IDs, quantities, emails) has a type that cannot hold an invalid value.
- [ ] States are enums/unions, not combinations of booleans; the compiler (or an exhaustive check) finds every place to update when a state is added.
- [ ] Each aggregate changes only through intent-named methods, and each invariant has a test that tries to break it.
- [ ] Storage, API and UI shapes are separate types with hand-written, versioned mapping.
- [ ] Games: definitions are data keyed by ID; saves contain IDs and per-instance fields only.

## Telling an AI agent to respect the model

```markdown
## Domain model rules (core/ or shared/Types + shared/Rules)
- Business rules live on the domain types or in pure rule modules. Handlers, components and services call them;
  they never re-implement a check or edit internal fields (_slots, private setters, profile.Data tables directly).
- Use the typed IDs and value types (ItemId, Money/minor units, Quantity, Percent). No raw floats for money.
- New state = new enum/union member + update every exhaustive switch. Never add a boolean that combines with others.
- Changing a persisted shape: bump the version, update from_record/fromDto mapping, add a test loading the old shape.
- Never save definitions (names, prices, stats) into player/user records; save IDs.
```

### Common AI mistakes in domain modelling

| Mistake | Effect | Fix |
|---|---|---|
| Uses the ORM/JSON type as the domain type and binds it to UI | Schema changes break screens; validation bypassed | DTO + domain + view model |
| Adds `isActive`, `isTrial`, `isCancelled` booleans | Impossible combinations appear in data | One status union |
| Duplicates a rule in the client and server with different numbers | Client allows what server rejects, or exploits | Shared pure rule module |
| Stores computed totals alongside their inputs without a rule | Totals drift | Compute, or recompute on every change in one method |
| Copies item stats into each saved item | Balance changes never reach old saves | Save IDs |

## Pitfalls

- **One class for DTO, domain and UI.** Every change ripples everywhere.
- **Public setters on aggregates**, so any code can break invariants.
- **Validation only in the UI.** Imports and sync bypass it.
- **`default(record struct)` bypassing validation.** Use record classes where "unset" must be impossible.
- **Floats for money.** Use `decimal` (C#) or integers (Luau, JS cents).
- **Saving object references in game data** instead of IDs.
- **Huge aggregates** (the entire app state as one root) — every save rewrites everything and concurrency gets hard.
- **DDD ceremony for CRUD** — repositories, factories and specifications for a settings page.

## Checklist

- [ ] Core domain types reference no UI, IO or serializer packages.
- [ ] IDs are strongly typed.
- [ ] Constrained primitives are value objects with validation.
- [ ] Aggregate roots expose intent-named methods and read-only collections.
- [ ] Untrusted input goes through factories returning `Result<T>`.
- [ ] DTOs are versioned, with mapping and migration tests for every old version.
- [ ] Game definitions and player instance data are separate; saves store IDs.

## Quick reference

| C# feature | Use in modelling |
|---|---|
| `record` / `record struct` | Value objects, DTOs, events |
| `with` expressions | Non-destructive updates (snapshots, undo) |
| `required` members | No half-built objects |
| `ArgumentOutOfRangeException.ThrowIfLessThan` etc. | Constructor guards (.NET 8+) |
| `Guid.CreateVersion7()` | Time-ordered IDs (.NET 9+) |
| `closed` records / `union` | Exhaustive states (C# 15, .NET 11) |
| `JsonSerializerContext` source generation | Trim/AOT-friendly DTOs |

## FAQ

**Do I need DDD for a small app?**
Not the full method. Use the cheap parts everywhere (value objects, typed IDs, private setters, hand-mapped DTOs) and aggregates only where rules are real: note-sync merge, licence state, inventories.

**Records or classes for entities?**
Classes for entities (identity, controlled mutation); records or `readonly record struct` for value objects and DTOs. Record equality on an entity compares all fields, which is wrong for identity.

**Where does validation go?**
Shape validation (required field, length) at the boundary DTO; rule validation (no duplicate process names, at least one output device) in the domain factory or aggregate method. The UI can repeat checks for instant feedback, but the domain has the final say.

**Is hand-mapping DTOs worth it over AutoMapper?**
Yes for a small app: a few lines per type, compile-time checked, and the natural place for version upgrades. AutoMapper's newer versions are also commercial ([[Architecture Styles for Small Apps]]).

**Which ID type should I use?**
`Guid.CreateVersion7()` (time-ordered, .NET 9+) wrapped in a typed ID such as `ProfileId` for anything created on a device and synced. Integers only for server-assigned IDs.

**How should money or game currency be stored?**
Integers in the smallest unit (pence, coins) or `decimal` in C#. Never `double`/`float`.

**How do I model an item with many types (a note app's text, checklist and image notes)?**
A common base (ID, title, timestamps, section) plus a closed set of typed payloads, as an abstract record hierarchy or a C# 15 `union` on .NET 11.

**Should Roblox item definitions be saved with the player?**
No. Save IDs and per-instance data; keep definitions in a shared ModuleScript so balance changes apply to existing saves.

## Unverified / changes fast

- Strongly-typed-ID source generator package names.
- `Guid.CreateVersion7` availability on your target (stated as .NET 9+ from memory).
- *(Added 2026-12-01, not run)* Python and Luau model code; Luau string-literal union types in exported types require the type checker in strict mode (behaviour with the new type solver not re-checked).

## Real-world references

- [[Reading List - Books for App and Game Developers]] — *Learning Domain-Driven Design* (Khononov) first, then *Domain-Driven Design* (Evans) if the domain is complex.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Notion's block data model: a small set of typed entities that everything is built from.
- [[Reference Repos - Roblox and Luau]] — ProfileStore templates and whole-game repos for player data shapes.
- Scott Wlaschin, "Designing with types: Making illegal states unrepresentable" — https://fsharpforfunandprofit.com/posts/designing-with-types-making-illegal-states-unrepresentable/
- Martin Fowler, "Value Object" — https://martinfowler.com/bliki/ValueObject.html
- Martin Fowler, "Anemic Domain Model" — https://martinfowler.com/bliki/AnemicDomainModel.html

## Sources

- No web pages were opened specifically for this note. Concepts are from Eric Evans, *Domain-Driven Design* (2003), and Scott Wlaschin's "make illegal states unrepresentable" (from memory). C# 15 `closed` details were checked at https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-15 on 2026-11-27.

## Related
- [[Validation Architecture - Trust Boundaries and Parse, Don't Validate]]: the five validation layers and boundary parsing
- [[Data Access Design - Persistence Ports, Transactions and Read Models]]: loading and saving aggregates
- [[Architecture Styles for Small Apps]] — where the domain lives
- [[SOLID and Clean Code in CSharp]] — value objects and SRP
- [[State Machines for Apps and Games]] — states as types
- [[DataStores, Session Locking and ProfileStore]] — game save data
- [[Undo Redo and Command History]] — records make snapshots cheap
- [[Sync and Conflict Resolution as Architecture]] — device-generated IDs, per-field merge and tombstones for synced models
- [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] — game models in practice
- [[Python for Tools and Automation]] — dataclasses and type checking
- [[Software Architecture MOC]]
- [[Local Data Migration and Versioned Formats]] — evolving persisted models across releases
- [[Authorization Architecture - Roles, Permissions and Policies]] — ownership and permission rules
