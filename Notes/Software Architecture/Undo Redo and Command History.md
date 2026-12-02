---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, undo-redo, command-pattern]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Designing undo/redo for editors, settings screens and game tools: command objects vs memento snapshots vs immutable state vs patches, a hardened C# UndoManager (limits, merging, nested transactions, failure handling, save point), undoing OS side effects, WPF/MVVM wiring, TypeScript with Immer patches, Roblox Studio plugins with ChangeHistoryService, and property-based tests."
use-when: ["adding Ctrl+Z / Ctrl+Y to an editor, profile editor or level editor", "choosing between command objects and snapshots for undo", "grouping several edits into one undo step (apply preset, drag)", "undoing changes that touch the OS (system volume, registry, files)", "building a Roblox Studio plugin that must support undo"]
stack: [csharp, dotnet, wpf, typescript, luau, godot, python]
level: intermediate
---

# Undo, Redo and Command History

> [!summary] TL;DR
> - Four ways to implement undo: **command objects** (each action knows how to reverse itself), **memento snapshots** (copy state before each change), **immutable state history** (keep old state objects), **patches/diffs** (record inverse patches). Small documents (< ~1 MB): snapshots or immutable state. Large documents or OS side effects: commands.
> - Rules that never change: a **new action clears redo**; **cap the history**; **merge** rapid edits (typing, slider drags); **transactions** group multi-step edits into one step; **don't push failed commands**.
> - Undo for OS side effects (system volume, registry) must be **idempotent and re-applicable**: store the *old value read from the OS*, not "the value we think it was".
> - Track a **save point** in the history so the title bar can show "unsaved changes" correctly after undo.
> - Test with a property: for any sequence of commands, *do all then undo all = original state*.

## Use this note when

- An editor-like screen needs Ctrl+Z (preset editor, level editor, authenticator entry editor, macro editor, overlay layout editor).
- You already have a basic `UndoManager` (from [[Design Patterns That Matter in Apps]]) and hit its edge cases.
- **Read instead:** [[Design Patterns That Matter in Apps]] for the Command pattern basics, [[App State Management and Unidirectional Data Flow]] for immutable stores (undo falls out almost for free), [[Event-Driven Design Inside an App]] for event logs (history ≠ undo).

## Choosing an approach

| Approach | How undo works | Memory | Code per action | Best for |
|---|---|---|---|---|
| **Command objects** | Each command has `Execute` + `Undo` | Small (only deltas) | High (write both directions) | Large documents, OS side effects, fine-grained history UI |
| **Memento snapshots** | Save a copy of state before each change; restore it | State size × history length | Low | Small mutable documents (settings, a profile) |
| **Immutable state history** | State is immutable; keep references to old states | Shared structure, usually small | Very low | Apps already using records/immutable collections or a store |
| **Patches / inverse patches** | Record a patch and its inverse per change (JSON Patch, Immer) | Small | Low (library generates) | TypeScript UIs with Immer, sync-friendly editors |

```mermaid
flowchart TD
    A[Need undo] --> B{Does the action touch the OS,<br/>network or external files?}
    B -- yes --> C[Command objects with<br/>idempotent Undo]
    B -- no --> D{Is state immutable already?<br/>records / store}
    D -- yes --> E[Keep a list of past states]
    D -- no --> F{State under ~1 MB?}
    F -- yes --> G[Memento snapshots]
    F -- no --> H{TypeScript + Immer?}
    H -- yes --> I[Immer patches]
    H -- no --> C
```

**Real apps:** Photoshop's History panel and VS Code's editor are command/patch based (huge documents). Figma and most collaborative editors use operation logs with inverse operations so undo works alongside other users' edits (*internal details from public talks, unverified*). Small settings dialogs usually just snapshot.

## Rules every approach must follow

1. **New action clears redo.** After undo, doing something new discards the redo branch (unless you build an undo *tree*, which almost nobody needs).
2. **Cap the history** by count (200) or memory; drop the oldest.
3. **Merge rapid edits**: typing "Valorant" should be one step, a slider drag from 40 to 80 should be one step.
4. **Transactions**: "Apply preset" touching 12 fields is one step, and nested transactions fold into the outer one.
5. **Failed actions aren't recorded**; partially applied actions are rolled back.
6. **Undo restores selection/focus** where it matters (the item that changed is selected again).
7. **Describe steps** for the UI: "Undo Rename profile".
8. **Save point**: the document is "clean" when the history position equals the save position.
9. **Clear or keep on save?** Keep history across saves (users expect undo after Ctrl+S); clear on close/reload.
10. **Security apps:** history can hold old secrets. Cap it hard, clear it on lock, and never persist it ([[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]).

## A hardened UndoManager (command objects)

This fixes the gaps in the minimal version in [[Design Patterns That Matter in Apps]]: redo respects the limit, transactions nest, failures roll back, and there's a save point.

Not run — check before use.
```csharp
public interface IUndoableCommand
{
    string Description { get; }
    /// Apply the change. Return a failure instead of throwing for expected problems.
    Result Execute();
    void Undo();
    /// Absorb 'next' into this command (typing, slider drags). Default: no merging.
    bool TryMerge(IUndoableCommand next) => false;
}

public sealed class UndoManager(int limit = 200)
{
    private readonly LinkedList<IUndoableCommand> _undo = new();
    private readonly Stack<IUndoableCommand> _redo = new();
    private readonly Stack<CompositeCommand> _transactions = new();
    private IUndoableCommand? _savePoint;          // the command on top of the undo list when last saved
    private bool _savedAtEmpty = true;             // saved with nothing on the undo list

    public event EventHandler? Changed;
    public bool CanUndo => _undo.Count > 0 && _transactions.Count == 0;
    public bool CanRedo => _redo.Count > 0 && _transactions.Count == 0;
    public string? UndoText => _undo.Last?.Value.Description;
    public string? RedoText => _redo.TryPeek(out var c) ? c.Description : null;
    public bool IsDirty => _undo.Last is { } last ? !ReferenceEquals(last.Value, _savePoint) : !_savedAtEmpty;

    public Result Do(IUndoableCommand cmd)
    {
        var r = cmd.Execute();
        if (!r.IsSuccess) return r;                                     // rule 5: failures aren't recorded

        if (_transactions.TryPeek(out var tx)) { tx.Add(cmd); return r; }

        if (_undo.Last is { } last && !ReferenceEquals(last.Value, _savePoint) && last.Value.TryMerge(cmd)) { }
        else Push(cmd);
        _redo.Clear();                                                  // rule 1
        Changed?.Invoke(this, EventArgs.Empty);
        return r;
    }

    public void Undo()
    {
        if (!CanUndo) return;
        var cmd = _undo.Last!.Value;
        _undo.RemoveLast();
        cmd.Undo();
        _redo.Push(cmd);
        Changed?.Invoke(this, EventArgs.Empty);
    }

    public Result Redo()
    {
        if (!CanRedo) return Result.Ok();
        var cmd = _redo.Pop();
        var r = cmd.Execute();
        if (!r.IsSuccess) { _redo.Clear(); Changed?.Invoke(this, EventArgs.Empty); return r; }   // world changed under us
        Push(cmd);                                                      // limit applies to redo too
        Changed?.Invoke(this, EventArgs.Empty);
        return r;
    }

    public void MarkSaved()
    {
        _savePoint = _undo.Last?.Value;
        _savedAtEmpty = _undo.Count == 0;
        Changed?.Invoke(this, EventArgs.Empty);
    }

    public void Clear() { _undo.Clear(); _redo.Clear(); _savePoint = null; _savedAtEmpty = true; Changed?.Invoke(this, EventArgs.Empty); }

    /// Nested transactions fold into the outermost one. Dispose to commit; call Rollback() to cancel.
    public Transaction BeginTransaction(string description)
    {
        var tx = new CompositeCommand(description);
        _transactions.Push(tx);
        return new Transaction(this, tx);
    }

    private void Push(IUndoableCommand cmd)
    {
        _undo.AddLast(cmd);
        while (_undo.Count > limit)
        {
            if (ReferenceEquals(_undo.First!.Value, _savePoint)) { _savePoint = null; _savedAtEmpty = false; } // save point fell off
            _undo.RemoveFirst();
        }
    }

    private void End(CompositeCommand tx, bool commit)
    {
        if (!_transactions.TryPeek(out var top) || !ReferenceEquals(top, tx))
            throw new InvalidOperationException("Transactions must end in reverse order.");
        _transactions.Pop();

        if (!commit) { tx.Undo(); Changed?.Invoke(this, EventArgs.Empty); return; }
        if (tx.Count == 0) return;
        if (_transactions.TryPeek(out var outer)) { outer.Add(tx); return; }   // nested: fold into the outer
        Push(tx);
        _redo.Clear();
        Changed?.Invoke(this, EventArgs.Empty);
    }

    public sealed class Transaction(UndoManager owner, CompositeCommand tx) : IDisposable
    {
        private bool _done;
        public void Rollback() { if (_done) return; _done = true; owner.End(tx, commit: false); }
        public void Dispose() { if (_done) return; _done = true; owner.End(tx, commit: true); }
    }
}

public sealed class CompositeCommand(string description) : IUndoableCommand
{
    private readonly List<IUndoableCommand> _parts = [];
    public string Description => description;
    public int Count => _parts.Count;
    internal void Add(IUndoableCommand c) => _parts.Add(c);

    public Result Execute()
    {
        for (int i = 0; i < _parts.Count; i++)
        {
            var r = _parts[i].Execute();
            if (!r.IsSuccess)
            {
                for (int j = i - 1; j >= 0; j--) _parts[j].Undo();   // roll back the parts that succeeded
                return r;
            }
        }
        return Result.Ok();
    }

    public void Undo() { for (int i = _parts.Count - 1; i >= 0; i--) _parts[i].Undo(); }   // reverse order
}
```

`Result` is from [[Error Handling Result Types and Resilience]]. Merging is blocked across the save point so "save, type more, undo" returns exactly to the saved text.

Using a transaction:

Not run — check before use.
```csharp
public Result ApplyPreset(ExportProfile profile, Preset preset)
{
    using var tx = _undo.BeginTransaction($"Apply preset {preset.Name}");
    foreach (var (field, value) in preset.Values)
    {
        var r = _undo.Do(new SetFieldCommand(profile, field, value));
        if (!r.IsSuccess) { tx.Rollback(); return r; }    // all-or-nothing
    }
    return Result.Ok();                                   // Dispose commits as one undo step
}
```

## Concrete commands

### Property change with merging (typing, sliders)

Not run — check before use.
```csharp
public sealed class SetPropertyCommand<T>(string description, Func<T> get, Action<T> set, T newValue,
    TimeProvider clock, object? mergeKey = null) : IUndoableCommand
{
    private readonly T _old = get();
    private T _new = newValue;
    private DateTimeOffset _last = clock.GetUtcNow();

    public string Description => description;
    public Result Execute() { set(_new); return Result.Ok(); }
    public void Undo() => set(_old);

    public bool TryMerge(IUndoableCommand next)
    {
        if (next is not SetPropertyCommand<T> n || mergeKey is null || !Equals(n.MergeKey, mergeKey)) return false;
        if (clock.GetUtcNow() - _last > TimeSpan.FromSeconds(1)) return false;
        _new = n._new;
        _last = clock.GetUtcNow();
        return true;
    }

    private object? MergeKey => mergeKey;
}

// A slider drag: same mergeKey for the whole drag, so 40 -> 80 is one step
_undo.Do(new SetPropertyCommand<int>("Change JPEG quality", () => preset.Quality, v => preset.Quality = v,
    newValue, clock, mergeKey: (preset.Id, nameof(ResizePreset.Quality))));
```

For slider drags, a cleaner alternative to time-based merging: don't record during the drag at all; on `DragCompleted` record one command from the value at `DragStarted` to the final value.

### Collection edits

Not run — check before use.
```csharp
public sealed class RemoveItemCommand<T>(IList<T> list, T item) : IUndoableCommand
{
    private int _index = -1;
    public string Description => "Delete item";
    public Result Execute()
    {
        _index = list.IndexOf(item);
        if (_index < 0) return new Error("undo.item_missing", "That item no longer exists.");
        list.RemoveAt(_index);
        return Result.Ok();
    }
    public void Undo() => list.Insert(_index, item);   // restore at the same position, not at the end
}
```

### OS side effects (system volume)

Not run — check before use.
```csharp
public sealed class SetVolumeCommand(IAudioEndpoints audio, AudioDevice device, int newPercent) : IUndoableCommand
{
    private int? _oldPercent;                        // read from the OS at execute time, not from our model

    public string Description => $"Set volume to {newPercent}%";

    public Result Execute()
    {
        var current = audio.TryGetVolume(device);
        if (!current.IsSuccess) return Result.Fail(current.Error!);
        _oldPercent ??= current.Value;               // keep the *first* old value across redo
        return audio.TrySetVolume(device, newPercent);
    }

    public void Undo()
    {
        if (_oldPercent is { } old) _ = audio.TrySetVolume(device, old);   // idempotent: setting a value twice is harmless
    }
}
```

What makes OS commands safe:
- **Read the old value from the source of truth** (the OS audio endpoint) at execute time.
- **Idempotent**: `Set(x)` twice equals once.
- **Handle the world changing**: headset unplugged between do and undo → `Undo` fails quietly and logs; `Redo` returns an error and clears redo.
- **Don't put irreversible actions in history** (sending an email, deleting a file permanently). Confirm them instead, or implement "delete" as "move to trash" so undo is a restore.

## Memento snapshots (the simple option)

Not run — check before use.
```csharp
public sealed class SnapshotHistory<T>(T initial, int limit = 100) where T : class
{
    private readonly LinkedList<(string Label, T State)> _past = new();
    private readonly Stack<(string Label, T State)> _future = new();
    public T Current { get; private set; } = initial;

    public void Apply(string label, Func<T, T> change)          // change returns a NEW state (records + 'with')
    {
        _past.AddLast((label, Current));
        if (_past.Count > limit) _past.RemoveFirst();
        Current = change(Current);
        _future.Clear();
    }

    public bool Undo()
    {
        if (_past.Last is not { } node) return false;
        _past.RemoveLast();
        _future.Push((node.Value.Label, Current));
        Current = node.Value.State;
        return true;
    }

    public bool Redo()
    {
        if (!_future.TryPop(out var next)) return false;
        _past.AddLast((next.Label, Current));
        Current = next.State;
        return true;
    }
}

// With immutable records, each "snapshot" shares unchanged parts with the previous one
history.Apply("Rename profile", p => p with { Name = "Web thumbnails (small)" });
```

With immutable records and `ImmutableList<T>`, snapshots share structure, so memory cost is proportional to the change, not the document. This is why immutable state makes undo nearly free ([[App State Management and Unidirectional Data Flow]]).

## Wiring it into WPF / MVVM

Not run — check before use.
```csharp
public sealed partial class EditorViewModel : ObservableObject
{
    private readonly UndoManager _undo;

    public EditorViewModel(UndoManager undo)
    {
        _undo = undo;
        _undo.Changed += (_, _) =>
        {
            UndoCommand.NotifyCanExecuteChanged();
            RedoCommand.NotifyCanExecuteChanged();
            OnPropertyChanged(nameof(UndoMenuText));
            OnPropertyChanged(nameof(Title));
        };
    }

    public string UndoMenuText => _undo.UndoText is { } t ? $"Undo {t}" : "Undo";
    public string Title => _undo.IsDirty ? "Profile editor *" : "Profile editor";

    [RelayCommand(CanExecute = nameof(CanUndo))] private void Undo() => _undo.Undo();
    [RelayCommand(CanExecute = nameof(CanRedo))] private void Redo() => _undo.Redo();
    private bool CanUndo() => _undo.CanUndo;
    private bool CanRedo() => _undo.CanRedo;
}
```

Not run — check before use.
```xml
<Window.InputBindings>
  <KeyBinding Key="Z" Modifiers="Control" Command="{Binding UndoCommand}" />
  <KeyBinding Key="Y" Modifiers="Control" Command="{Binding RedoCommand}" />
  <KeyBinding Key="Z" Modifiers="Control+Shift" Command="{Binding RedoCommand}" />
</Window.InputBindings>
```

**TextBox trap:** WPF `TextBox` has its own built-in undo stack. When focus is in a text box, Ctrl+Z goes to the text box first. Either let text boxes keep native undo and only record a command on `LostFocus`, or set `IsUndoEnabled="False"` and record merged commands yourself. Pick one per app.

**Scope:** one `UndoManager` per document/window (register as a scoped or per-window service), not a global singleton, or undo in one window reverts edits in another.

## TypeScript: Immer patches

Not run — check before use.
```typescript
import { produceWithPatches, applyPatches, enablePatches, type Patch } from "immer";
enablePatches();

type Recipe = { name: string; servings: number; tags: string[] };
type Step = { label: string; patches: Patch[]; inverse: Patch[] };

export class History {
  private past: Step[] = [];
  private future: Step[] = [];
  constructor(public state: Recipe, private limit = 200) {}

  apply(label: string, edit: (draft: Recipe) => void) {
    const [next, patches, inverse] = produceWithPatches(this.state, edit);
    if (patches.length === 0) return;
    this.state = next;
    this.past.push({ label, patches, inverse });
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
  }
  undo() {
    const step = this.past.pop(); if (!step) return;
    this.state = applyPatches(this.state, step.inverse);
    this.future.push(step);
  }
  redo() {
    const step = this.future.pop(); if (!step) return;
    this.state = applyPatches(this.state, step.patches);
    this.past.push(step);
  }
}
```

Patches are small JSON objects, so they can also be sent to a sync server or saved for crash recovery. *Immer API names from memory; check your version.*

## Roblox Studio plugins

Studio plugins must register edits with `ChangeHistoryService` or users can't undo them (and a plugin that breaks Ctrl+Z gets uninstalled fast). The current API wraps changes in a recording. Signatures confirmed on the Creator Hub reference on 2026-11-28:

- `ChangeHistoryService:TryBeginRecording(name: string, displayName: string?): string?` returns a recording identifier, or `nil` if this plugin already has a recording open that it never finished. Only one recording per plugin can be active.
- `ChangeHistoryService:FinishRecording(identifier: string, operation: Enum.FinishRecordingOperation, finalOptions: Dictionary?): ()`
- `Enum.FinishRecordingOperation` has three items: `Cancel` (0), `Commit` (1) and `Append` (2). The reference page gives no descriptions; from the names, `Append` most likely merges the changes into the previous waypoint instead of making a new one (**unverified**).
- `SetWaypoint(name)` is still documented and not marked deprecated; call it *after* making changes. Prefer recordings in new plugins because they can be cancelled.

Not run — check before use.
```lua
local ChangeHistoryService = game:GetService("ChangeHistoryService")

local function alignSelected(parts: { BasePart }, y: number)
    local recording = ChangeHistoryService:TryBeginRecording("Align parts", "Align selected parts")
    if not recording then
        warn("This plugin already has an unfinished recording")   -- nil means our own previous recording was never finished
        return
    end
    local ok, err = pcall(function()
        for _, part in parts do
            part.Position = Vector3.new(part.Position.X, y, part.Position.Z)
        end
    end)
    ChangeHistoryService:FinishRecording(recording,
        if ok then Enum.FinishRecordingOperation.Commit else Enum.FinishRecordingOperation.Cancel)
    if not ok then warn(err) end
end
```

In-game (runtime) undo — for a building game — is your own command stack in Luau, run on the **server** for anything that affects other players or saved data ([[Client-Server Architecture and Remote Security]]).

## Testing undo

Not run — check before use.
```csharp
[Fact]
public void Undo_then_redo_restores_exact_state()
{
    var preset = Presets.Sample();
    var undo = new UndoManager();
    var clock = new FakeTimeProvider();

    undo.Do(new SetPropertyCommand<string>("Rename", () => preset.Name, v => preset.Name = v, "A", clock));
    undo.Do(new SetPropertyCommand<int>("Quality", () => preset.Quality, v => preset.Quality = v, 80, clock));

    undo.Undo(); undo.Undo();
    Assert.Equal(Presets.Sample(), preset with { });     // records compare by value

    undo.Redo(); undo.Redo();
    Assert.Equal(("A", 80), (preset.Name, preset.Quality));
}
```

The property worth testing with random sequences ([[Property-Based Testing and Fuzzing]]): for any list of valid commands, *execute all, undo all → equals the original*; *undo k, redo k → equals the state before undoing*. Also test: merge window boundaries with `FakeTimeProvider`, the limit (201st command drops the first), transaction rollback, `IsDirty` after save → edit → undo.

## Worked example

### Example 2FA authenticator: undo in the entry editor without keeping secrets around

The image-resizer preset editor is the classic undo case and is covered above (property merging, OS side effects). An authenticator app adds a twist: **the undo history is a copy of secrets**. Every old secret key the user pasted over is sitting in an undo command.

**Before.** The entry editor used the generic `UndoManager` with property-change commands for every field, including `Secret`. The history lived in a singleton, so after locking and unlocking the app, Ctrl+Z in the editor brought back the previous session's old secret key. "Delete entry" was also an undo command, so a deleted entry survived only until the history cap pushed it out, then was gone for good.

**Design rules.**
1. **History is scoped to one editor session.** The `UndoManager` is a scoped service in the per-entry editor scope inside the unlocked-session scope ([[Composition Roots and Dependency Injection Design]]); closing the editor or locking the app disposes it.
2. **Secret fields store a protected reference, not the value.** The command for `Secret` keeps the old value in a `SecretValue` that is wiped on dispose, and the manager disposes commands it drops (cap, redo cleared, editor closed).
3. **Deletes are not undo commands.** They move the entry to a trash with a 30-day retention, which survives restarts and sync. Undo for delete is "Restore from trash", shown in a toast.
4. **Saving is a save point, not a history reset**, so "Unsaved changes" stays accurate after undo past the save.

Not run — check before use.
```csharp
// Secret-aware property command: holds old/new in wipeable containers
public sealed class SetSecretFieldCommand(
    EditableItem item, SecretField field, SecretValue oldValue, SecretValue newValue)
    : IUndoableCommand, IDisposable
{
    public string Name => $"Change {field}";
    public void Do() => item.Set(field, newValue);
    public void Undo() => item.Set(field, oldValue);

    public bool TryMerge(IUndoableCommand next)            // typing in the secret box = one step
    {
        if (next is not SetSecretFieldCommand n || n.field != field) return false;
        newValue.Dispose();
        newValue = n.newValue.Clone();
        return true;
    }

    public void Dispose() { oldValue.Dispose(); newValue.Dispose(); }
}

// UndoManager changes from the hardened version above: dispose what you drop
public sealed partial class UndoManager : IDisposable
{
    private void Drop(IUndoableCommand c) { if (c is IDisposable d) d.Dispose(); }

    // called when redo is cleared, when the cap trims the oldest entry, and from Dispose()
    private void ClearRedo() { foreach (var c in _redo) Drop(c); _redo.Clear(); }

    public void Dispose()
    {
        foreach (var c in _undo) Drop(c);
        ClearRedo();
        _undo.Clear();
    }
}
```

`SecretValue` here is the app's pinned, wipeable buffer type; .NET can't guarantee every copy is gone (the text box itself, strings created for display), so this **reduces** exposure rather than eliminating it ([[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]).

Delete as soft delete with a restore action:

Not run — check before use.
```csharp
public async Task<Result<Unit>> DeleteAsync(ItemId id, CancellationToken ct)
{
    var r = await _writer.MoveToTrashAsync(id, _clock.GetUtcNow(), ct);   // tombstone + 30-day retention, syncs
    if (r.IsSuccess)
        _toasts.Show("Entry moved to Trash", action: ("Undo", () => _writer.RestoreFromTrashAsync(id, CancellationToken.None)));
    return r;
}
```

The trash entry is the same tombstone the sync layer already uses, so "undo delete" on one device works after sync on another ([[Sync and Conflict Resolution as Architecture]]).

### Roblox game: undo in a player build mode (server-authoritative)

A tycoon or sandbox "build mode" lets players place, move and remove parts. Undo must run on the **server**, because the server owns the placed objects and the player's currency (placing costs coins, undoing refunds them). The client only sends `Undo` as an intent.

Not run — check before use.
```lua
--!strict
type BuildCommand = { name: string, undo: () -> (), cost: number }

local MAX_HISTORY = 30
local histories: { [Player]: { BuildCommand } } = {}

local BuildService = {}

function BuildService.place(player: Player, itemId: string, cf: CFrame): boolean
	local def = BuildItems[itemId]
	if not def or not BuildRules.canPlace(player, def, cf) then return false end
	if not CurrencyService.trySpend(player, def.price, "build:" .. itemId) then return false end

	local model = def.template:Clone()
	model:PivotTo(cf)
	model:SetAttribute("Owner", player.UserId)
	model.Parent = PlotService.folderFor(player)

	local h = histories[player] or {}
	histories[player] = h
	table.insert(h, {
		name = "Place " .. itemId,
		cost = def.price,
		undo = function()
			if model.Parent then model:Destroy() end
			CurrencyService.refund(player, def.price, "build_undo:" .. itemId)
		end,
	})
	if #h > MAX_HISTORY then table.remove(h, 1) end    -- oldest step becomes permanent
	return true
end

Remotes.BuildUndo.OnServerEvent:Connect(function(player: Player)
	local h = histories[player]
	local last = h and table.remove(h)
	if last then last.undo() end
end)

game:GetService("Players").PlayerRemoving:Connect(function(p) histories[p] = nil end)

return BuildService
```

The same rules as the desktop manager apply: a new action is pushed only after it **succeeded**, the history is **capped**, it's **per owner** and cleared on leave, and undo restores the economy as well as the world. Rate-limit the undo remote like any other ([[Client-Server Architecture and Remote Security]]). For undo inside Studio plugins use `ChangeHistoryService` as described above.

## TypeScript: a full history with merging, transactions and a save point

The Immer `History` above covers the basics. A web editor (form builder, diagram tool, level editor in the browser, Electron app) also needs the rules from the top of this note: merge rapid edits, group steps, track the save point, and stay out of the way of native text-field undo.

Not run — check before use. (Immer 10 API names from memory.)
```ts
// features/editor/history.ts
import { applyPatches, enablePatches, produceWithPatches, type Draft, type Patch } from "immer";
enablePatches();

type Step = { label: string; mergeKey?: string; at: number; patches: Patch[]; inverse: Patch[] };

export class EditorHistory<S> {
  private past: Step[] = [];
  private future: Step[] = [];
  private savedAt: Step | null = null;          // the step that was on top when the user saved
  private tx: Step | null = null;               // open transaction collects patches
  private listeners = new Set<() => void>();

  constructor(public state: S, private readonly limit = 200, private readonly mergeWindowMs = 800) {}

  /** mergeKey: consecutive edits with the same key inside the window become one step (typing, slider drags). */
  apply(label: string, edit: (draft: Draft<S>) => void, mergeKey?: string): void {
    const [next, patches, inverse] = produceWithPatches(this.state, edit);
    if (patches.length === 0) return;
    this.state = next as S;
    const now = Date.now();

    if (this.tx) {
      this.tx.patches.push(...patches);
      this.tx.inverse.unshift(...inverse);       // inverse patches apply in reverse order
    } else {
      const top = this.past.at(-1);
      const canMerge = mergeKey && top?.mergeKey === mergeKey && now - top.at < this.mergeWindowMs && top !== this.savedAt;
      if (canMerge && top) {
        top.patches.push(...patches);
        top.inverse.unshift(...inverse);
        top.at = now;
      } else {
        this.past.push({ label, mergeKey, at: now, patches, inverse });
        if (this.past.length > this.limit) this.past.shift();
      }
    }
    this.future = [];                            // rule 1: a new action clears redo
    this.emit();
  }

  /** Group many edits into one undo step; a throw inside rolls everything back. */
  transaction(label: string, run: () => void): void {
    if (this.tx) { run(); return; }              // nested: fold into the outer transaction
    const before = this.state;
    this.tx = { label, at: Date.now(), patches: [], inverse: [] };
    try {
      run();
      if (this.tx.patches.length) {
        this.past.push(this.tx);
        if (this.past.length > this.limit) this.past.shift();
      }
    } catch (e) {
      this.state = before;                       // roll back partial edits
      throw e;
    } finally {
      this.tx = null;
      this.emit();
    }
  }

  undo(): void {
    const step = this.past.pop();
    if (!step) return;
    this.state = applyPatches(this.state as object, step.inverse) as S;
    this.future.push(step);
    this.emit();
  }

  redo(): void {
    const step = this.future.pop();
    if (!step) return;
    this.state = applyPatches(this.state as object, step.patches) as S;
    this.past.push(step);
    this.emit();
  }

  markSaved(): void { this.savedAt = this.past.at(-1) ?? null; this.emit(); }
  get isDirty(): boolean { return (this.past.at(-1) ?? null) !== this.savedAt; }
  get undoLabel(): string | undefined { return this.past.at(-1)?.label; }
  get redoLabel(): string | undefined { return this.future.at(-1)?.label; }

  subscribe(fn: () => void): () => void { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  private emit() { this.listeners.forEach((l) => l()); }
}
```

Keyboard handling that does not fight the browser:

Not run — check before use.
```ts
// Let text inputs keep their native undo; use the document history everywhere else.
window.addEventListener("keydown", (e) => {
  const target = e.target as HTMLElement | null;
  const inTextField = !!target?.closest("input, textarea, [contenteditable='true']");
  if (inTextField) return;
  const mod = e.metaKey || e.ctrlKey;                        // Cmd on macOS, Ctrl elsewhere
  if (!mod || e.key.toLowerCase() !== "z" && e.key.toLowerCase() !== "y") return;
  e.preventDefault();
  if (e.key.toLowerCase() === "y" || e.shiftKey) history.redo();
  else history.undo();
});
```

Commit text-field changes to the document history on blur or Enter (one step per field edit), so Ctrl+Z inside the field undoes keystrokes and Ctrl+Z outside undoes whole edits, which is what users of Figma-style and form-builder tools expect.

## Engines: Godot `UndoRedo` and Unity

**Godot 4** ships an `UndoRedo` class usable at runtime (not only in the editor), which implements the command approach with `create_action`/`commit_action` and merge modes. A level editor inside a Godot game can use it directly:

Not run — check before use. (Godot 4.x `UndoRedo` API from memory; check `MERGE_ENDS` semantics in the docs.)
```gdscript
# features/level_editor/editor_history.gd
extends Node

var undo_redo := UndoRedo.new()

func place_tile(map: TileMapLayer, cell: Vector2i, source_id: int, atlas: Vector2i) -> void:
	var old_source := map.get_cell_source_id(cell)
	var old_atlas := map.get_cell_atlas_coords(cell)
	undo_redo.create_action("Place tile", UndoRedo.MERGE_ENDS)   # a drag stroke merges into one step
	undo_redo.add_do_method(map.set_cell.bind(cell, source_id, atlas))
	undo_redo.add_undo_method(map.set_cell.bind(cell, old_source, old_atlas))
	undo_redo.commit_action()                                   # executes the do methods

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_undo"):
		undo_redo.undo()
	elif event.is_action_pressed("ui_redo"):
		undo_redo.redo()

func _exit_tree() -> void:
	undo_redo.free()                     # UndoRedo is an Object, not RefCounted
```

**Unity's** `UnityEditor.Undo` API is **editor-only**; it is for custom inspectors and editor tools. A runtime level editor needs its own command history, which is the C# `UndoManager` earlier in this note, with `ScriptableObject` or plain-data level state rather than live `GameObject` references (objects destroyed by an action and re-created by undo get new instance IDs).

## Property test for any history (Python, Hypothesis)

The "do all then undo all = original" property is worth running on every history implementation. In Python with Hypothesis:

Not run — check before use. (Needs `pip install hypothesis pytest`.)
```python
# tests/test_history_property.py — a reference history over a dict document
import copy

from hypothesis import given, strategies as st

class History:
    def __init__(self, doc: dict, limit: int = 1000) -> None:
        self.doc, self.past, self.future, self.limit = doc, [], [], limit

    def set(self, key: str, value: int) -> None:
        had, old = key in self.doc, self.doc.get(key)
        self.doc[key] = value
        self.past.append((key, had, old, value))
        self.past = self.past[-self.limit:]
        self.future.clear()

    def undo(self) -> None:
        if not self.past:
            return
        key, had, old, new = self.past.pop()
        if had:
            self.doc[key] = old
        else:
            del self.doc[key]
        self.future.append((key, had, old, new))

    def redo(self) -> None:
        if not self.future:
            return
        key, had, old, new = self.future.pop()
        self.doc[key] = new
        self.past.append((key, had, old, new))

edits = st.lists(st.tuples(st.sampled_from(["a", "b", "c"]), st.integers(-5, 5)), max_size=50)

@given(start=st.dictionaries(st.sampled_from(["a", "b"]), st.integers()), ops=edits)
def test_do_all_undo_all_restores_original(start, ops):
    h = History(copy.deepcopy(start))
    for key, value in ops:
        h.set(key, value)
    after = copy.deepcopy(h.doc)
    for _ in ops:
        h.undo()
    assert h.doc == start
    for _ in ops:
        h.redo()
    assert h.doc == after
```

Port the same property to fast-check (TypeScript), FsCheck/CsCheck (C#) or a seeded random loop in Luau ([[Property-Based Testing and Fuzzing]]).

## What great looks like

- [ ] Every user-visible edit is undoable with Ctrl/Cmd+Z, and the menu shows "Undo *Rename layer*", not just "Undo".
- [ ] Typing, drags and slider moves are one step each; "Apply preset" is one step.
- [ ] Undo restores selection and scrolls the changed item into view.
- [ ] The dirty marker is correct after save, undo past save, and redo back to save.
- [ ] Failed or partially applied actions leave no history entry and no half-changed document.
- [ ] Native text-field undo still works inside fields.
- [ ] History is per document, capped, cleared on close (and on lock in security apps), and never persisted unless designed for.
- [ ] A do-all/undo-all property test runs in CI.

## Telling an AI agent to keep undo working

```markdown
## Undo rules (features/editor/history.*)
- Every document mutation goes through the history (apply/transaction/command). Never mutate document state directly,
  or the change cannot be undone and the dirty marker breaks.
- Multi-step operations use one transaction. Continuous input (typing, drags) passes a mergeKey.
- Commands capture old values at execute time (read from the OS/engine where that is the source of truth).
- Do not push a step until the action succeeded. Do not persist history.
- Run the do-all/undo-all property test after changing history or any command.
```

### Common AI mistakes with undo

| Mistake | Effect | Fix |
|---|---|---|
| Mutates state directly in a new feature, bypassing the history | That feature cannot be undone; dirty flag wrong | All edits through `apply`/commands |
| Stores a reference to the object instead of the old value | Undo "restores" the already-changed object | Copy values or use immutable snapshots |
| Pushes a step per keystroke | Undo removes one letter at a time | Merge key / commit on blur |
| Global keydown handler that always calls `preventDefault` on Ctrl+Z | Native field undo broken | Skip when focus is in a text field |
| Implements undo for irreversible actions (sent message, purchase) | Users believe it was undone | Confirm before, compensating action after |

## Pitfalls

- **Capturing live references** instead of old values (`_old = profile` instead of `_old = profile.Name`).
- **Pushing before executing**, so a failed execute leaves a bogus step.
- **Forgetting to clear redo** on new actions → redo applies to a different state.
- **One global UndoManager** shared by several windows.
- **Unbounded history** holding large images or decrypted secrets.
- **Merging across a save point**, so "undo to saved" overshoots.
- **TextBox native undo fighting** your manager.
- **Undo of irreversible actions** (sent email): don't pretend; confirm instead.
- **OS undo restoring a stale value** from your model instead of what the driver had.

## Checklist

- [ ] Approach chosen deliberately (commands vs snapshots vs patches).
- [ ] New actions clear redo; history is capped.
- [ ] Typing and drags merge into one step.
- [ ] Multi-step operations use transactions with rollback.
- [ ] Failed commands aren't recorded; composite failures roll back.
- [ ] OS commands read the old value from the OS and are idempotent.
- [ ] Save point drives the dirty marker.
- [ ] History is per document and cleared on lock in security apps.
- [ ] Do-all/undo-all property test passes.

## Quick reference

| Need | Use |
|---|---|
| Tiny settings dialog | Snapshot the options record on open; Cancel restores |
| Profile/level editor, small | `SnapshotHistory<T>` with records |
| Big documents, OS side effects | `IUndoableCommand` + `UndoManager` |
| TS/React editor | Immer `produceWithPatches` |
| Roblox Studio plugin | `ChangeHistoryService` recordings |
| One step for many edits | `BeginTransaction` |
| Dirty marker | `MarkSaved()` + `IsDirty` |

## FAQ

**Commands or snapshots?**
Snapshots (or immutable state history) for small documents under about 1 MB, because they can't get the inverse wrong. Commands for large documents and anything with OS side effects.

**How big should the undo history be?**
A count cap (100–500 steps) plus a memory cap for snapshot-based history. Users rarely undo more than a few dozen steps; unbounded history is a slow memory leak.

**How do I make a slider drag one undo step?**
Merge consecutive property commands for the same property within a short window, or open a transaction on drag start and commit on release.

**Should undo survive closing the app?**
Usually no for desktop utilities. Persisting history means persisting old values, which is a privacy problem in any app that edits secrets (an authenticator, an encrypted notes app) and a format-versioning burden everywhere.

**How do I undo an OS change like system volume?**
Store the old value **read from the OS** before applying, make the undo re-apply that value idempotently, and handle the device having changed (headset unplugged) by failing gracefully.

**Is "delete" an undo command?**
For in-document edits, yes. For records users care about (notes, saves, profiles), prefer soft delete to a trash with a restore action, which survives restarts and sync.

**How do I test undo?**
Property-based: generate random command sequences, do all, undo all, and assert the state equals the original; then redo all and compare to the after state ([[Property-Based Testing and Fuzzing]]).

**How does undo work with sync?**
Keep undo local and per device. Undo produces a new edit that syncs like any other, rather than rewinding shared history.

## Unverified / changes fast

- Roblox `ChangeHistoryService` signatures and `FinishRecordingOperation` items were confirmed 2026-11-28; only the exact meaning of `Append` is **unverified** (no description on the reference page).
- Immer `produceWithPatches` / `enablePatches` names in the current major version.
- Figma/Photoshop internals.
- *(Added 2026-12-01, not run)* Godot 4 runtime `UndoRedo` merge modes and `TileMapLayer` API (4.3+); Immer 10 `Draft` type export; Unity `Undo` being editor-only (long-standing, from memory).

## Real-world references

- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — undo trees (Vim, Emacs) and when a linear stack isn't enough.
- [[Algorithms for App Developers - Search, Text and Diff]] — piece tables and ropes, the text structures editors build undo on.
- [[Reference Repos - Websites and Web Apps]] — Excalidraw and tldraw history managers.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — VS Code's undo/redo service and Zed's buffer history.
- Gamma et al., *Design Patterns* (1994), Command and Memento.
- Immer, "Patches" — https://immerjs.github.io/immer/patches/
- Roblox Creator Docs, `ChangeHistoryService` — https://create.roblox.com/docs/reference/engine/classes/ChangeHistoryService

## Sources

- Command and Memento are GoF patterns (1994); the rest is general practice. API names flagged above should be checked before use.
- https://create.roblox.com/docs/reference/engine/classes/ChangeHistoryService — `TryBeginRecording`, `FinishRecording`, one active recording per plugin, `SetWaypoint` guidance, checked 2026-11-28.
- https://create.roblox.com/docs/reference/engine/enums/FinishRecordingOperation — `Cancel` = 0, `Commit` = 1, `Append` = 2, checked 2026-11-28.

## Related

- [[Design Patterns That Matter in Apps]] — Command pattern basics
- [[App State Management and Unidirectional Data Flow]] — immutable state and time travel
- [[Domain Modelling for Apps]] — records and value equality used in snapshots
- [[Testing MVVM View Models]] · [[Property-Based Testing and Fuzzing]]
- [[Godot 4 Crash Course]] · [[Tilemaps and Level Design Workflow]] — in-game level editors
- [[Software Architecture MOC]]
