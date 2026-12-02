---
created: 2026-12-01
updated: 2026-12-01
tags: [desktop, performance, virtualization, datagrid, wpf, winui3, avalonia, tauri, electron, lists]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Keeping lists, tables and trees with 10,000 to millions of rows fast in desktop apps: UI virtualisation in WPF, WinUI 3 and Avalonia and the settings that silently break it, data virtualisation and keyset paging from SQLite, batched collection updates, filtering and search-as-you-type off the UI thread, DataGrid choices per stack (including Avalonia TreeDataGrid licensing and the retired WinUI toolkit DataGrid), and TanStack Virtual for Tauri and Electron."
use-when: ["a list, log view, file list or table freezes or uses too much memory", "showing 10,000+ rows in WPF, WinUI 3, Avalonia, Tauri or Electron", "choosing a DataGrid control for a desktop stack", "adding live filtering, sorting and search to a large list", "streaming rows in (logs, scan results) without stalling the UI", "a ListBox was fast until someone wrapped it in a ScrollViewer"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, avalonia, tauri, electron, react, typescript, sqlite]
level: intermediate
verified: 2026-12-01
---

# Large Lists, Virtualisation and Data Grids in Desktop Apps

> [!summary] TL;DR
> - **UI virtualisation** (only creating visuals for visible rows) is what makes 100,000-row lists possible. WPF `ListBox`/`ListView`/`DataGrid` virtualise by default **until you break it**: wrapping in a `ScrollViewer` or `StackPanel`, setting `CanContentScroll="False"`, or using grouping without `IsVirtualizingWhenGrouping`.
> - **Turn on recycling**: `VirtualizingPanel.VirtualizationMode="Recycling"`, keep row heights fixed where you can, and keep row templates flat (no nested panels of panels).
> - **Data virtualisation** (only loading the rows you need) is the next step above ~1 million rows or when rows are expensive: keyset paging from SQLite (`WHERE id > @last ORDER BY id LIMIT 200`), never `OFFSET` deep pages.
> - **Never add rows one by one to a bound `ObservableCollection`** from a stream; batch (every 100–250 ms) or replace the collection, and do filtering/sorting off the UI thread.
> - **Grids:** WPF built-in `DataGrid` is fine for most apps. WinUI 3 has no first-party DataGrid (the toolkit's was dropped in Windows Community Toolkit 8; it's archived at 7.1.x); use `ItemsView`/`ListView` with a header row, the community `WinUI.TableView`, or a commercial grid. Avalonia's `DataGrid` is free; **`TreeDataGrid` requires an Avalonia Accelerate licence** since 11.2 (a free Community licence exists for eligible users). Web stacks: TanStack Virtual (headless) or AG Grid Community.

## Use this note when
- A list or table is slow to open, scrolls with stutter, or uses hundreds of MB.
- You are building a log viewer, file browser, search results list, mod list, transaction table, inventory, or scan-results window.
- You need a grid with sorting, resizing columns and editing.
- **Read instead:**
  - General start-up and memory budgets → [[Performance and Startup Time for Desktop Apps]].
  - Storage layer and SQLite setup → [[Local Data Storage and Encryption]].
  - Caching strategy → [[Caching Architecture for Desktop Apps]].
  - How tables should behave (sorting, selection, keyboard) → [[UI Component Behaviour Specs - Navigation, Overlays and Data]].
  - Profiling tools → [[Profiling CPU and Memory]].
  - Basic WPF/WinUI control recipes → [[Cookbook - WPF and WinUI UI Recipes]].

## Two kinds of virtualisation

| | UI virtualisation | Data virtualisation |
|---|---|---|
| What's limited | Visual elements (containers, templates) | Rows loaded into memory |
| Who does it | The panel (`VirtualizingStackPanel`, `ItemsStackPanel`, Avalonia `VirtualizingStackPanel`, TanStack Virtual) | You: paging, a virtualising collection, or queries per viewport |
| Needed at | ~500+ rows with non-trivial templates | ~1M+ rows, or rows that are expensive to load (thumbnails, remote data) |
| Cost if missing | Seconds to open, huge memory, slow scroll | Long load time, memory proportional to all rows |

Rule of thumb on a mid-range PC (rough, measure yours): a virtualised WPF list handles 100,000 simple in-memory rows comfortably; without virtualisation it struggles past a few thousand.

## WPF

### Settings that keep virtualisation on

Not run — check before use.
```xml
<ListBox ItemsSource="{Binding Rows}"
         VirtualizingPanel.IsVirtualizing="True"
         VirtualizingPanel.VirtualizationMode="Recycling"
         VirtualizingPanel.ScrollUnit="Pixel"
         VirtualizingPanel.CacheLengthUnit="Page"
         VirtualizingPanel.CacheLength="1,1"
         ScrollViewer.CanContentScroll="True"
         ScrollViewer.IsDeferredScrollingEnabled="False">
  <ListBox.ItemTemplate>
    <DataTemplate>
      <!-- Flat template: one Grid, fixed height, no nested StackPanels or heavy effects -->
      <Grid Height="28">
        <Grid.ColumnDefinitions>
          <ColumnDefinition Width="140" />
          <ColumnDefinition Width="70" />
          <ColumnDefinition Width="*" />
        </Grid.ColumnDefinitions>
        <TextBlock Text="{Binding TimeText}" />
        <TextBlock Grid.Column="1" Text="{Binding Level}" Foreground="{Binding LevelBrush}" />
        <TextBlock Grid.Column="2" Text="{Binding Message}" TextTrimming="CharacterEllipsis" />
      </Grid>
    </DataTemplate>
  </ListBox.ItemTemplate>
</ListBox>
```

| Setting | Effect | Notes |
|---|---|---|
| `IsVirtualizing="True"` | Containers only for visible items | Default on for `ListBox`/`ListView`/`DataGrid` |
| `VirtualizationMode="Recycling"` | Reuses containers instead of creating new ones | Big win for scrolling; templates must not hold state |
| `ScrollUnit="Pixel"` | Smooth pixel scrolling with virtualisation (.NET 4.5+) | `Item` scrolls row by row; slightly cheaper |
| `CacheLength` | Pre-realised rows above/below the viewport | `1,1` pages is a good default |
| `CanContentScroll="True"` | Required for virtualisation | `False` turns virtualisation **off** |
| `IsVirtualizingWhenGrouping="True"` | Keeps virtualisation with `GroupStyle` | Off by default when grouping |
| `IsDeferredScrollingEnabled` | Updates content only when thumb is released | Use for very expensive rows |

### Things that silently break it
1. **Wrapping the list in a `ScrollViewer`** or a `StackPanel` (vertical). The list gets infinite height, so it thinks everything is visible and realises all rows. Put the list directly in a `Grid` row with `*` height.
2. **Custom `ItemsPanel`** of `StackPanel`/`WrapPanel`. Use `VirtualizingStackPanel`. WPF has no built-in virtualising wrap panel; for tile grids use a community `VirtualizingWrapPanel` package or a fixed-column `UniformGrid` per row (rows of tiles as items).
3. **`ScrollViewer.CanContentScroll="False"`** (often added to get smooth scrolling — use `ScrollUnit="Pixel"` instead).
4. **Grouping** without `IsVirtualizingWhenGrouping`.
5. **`ItemsControl`** (plain) — it doesn't virtualise unless you template it with a `VirtualizingStackPanel` and a `ScrollViewer` in its control template. Prefer `ListBox` with selection styling removed.
6. **Variable-height rows with images that load late** — measure changes cause scroll jumps. Fix heights, or reserve space.

Check with Snoop/Live Visual Tree: the number of `ListBoxItem` containers should be roughly the visible count plus cache, not the total.

### DataGrid tuning

Not run — check before use.
```xml
<DataGrid ItemsSource="{Binding Transactions}"
          AutoGenerateColumns="False"
          EnableRowVirtualization="True"
          EnableColumnVirtualization="True"
          VirtualizingPanel.VirtualizationMode="Recycling"
          VirtualizingPanel.IsVirtualizingWhenGrouping="True"
          RowHeight="28"
          HeadersVisibility="Column"
          CanUserAddRows="False"
          IsReadOnly="True"
          SelectionMode="Extended"
          SelectionUnit="FullRow">
  <DataGrid.Columns>
    <DataGridTextColumn Header="Date"   Binding="{Binding Date, StringFormat=d}" Width="110" SortMemberPath="Date" />
    <DataGridTextColumn Header="Payee"  Binding="{Binding Payee}" Width="*" />
    <DataGridTextColumn Header="Amount" Binding="{Binding AmountText}" Width="110" SortMemberPath="Amount">
      <DataGridTextColumn.ElementStyle>
        <Style TargetType="TextBlock"><Setter Property="HorizontalAlignment" Value="Right" /></Style>
      </DataGridTextColumn.ElementStyle>
    </DataGridTextColumn>
  </DataGrid.Columns>
</DataGrid>
```

- **Avoid `Width="Auto"` / `SizeToCells`** columns on big data: the grid measures many cells. Use fixed or star widths.
- **Fixed `RowHeight`** helps scroll extent calculations.
- **`DataGridTemplateColumn`** is heavier than text columns; use only where needed.
- **Pre-format** display strings in the row view model (`AmountText`) instead of converters on every cell.
- **Sorting** through `ICollectionView` on 100k+ rows is slow (reflection-based `SortDescription`). Sort in your own code (or SQL) and replace the source; handle the `Sorting` event to take over.

### Bulk updates without freezing

`ObservableCollection<T>.Add` raises one `CollectionChanged` per item. 50,000 adds = 50,000 layout notifications.

Not run — check before use.
```csharp
// BulkObservableCollection.cs — AddRange with a single Reset notification
using System.Collections.ObjectModel;
using System.Collections.Specialized;
using System.ComponentModel;

public sealed class BulkObservableCollection<T> : ObservableCollection<T>
{
    public void ReplaceAll(IEnumerable<T> items)
    {
        CheckReentrancy();
        Items.Clear();
        foreach (var item in items) Items.Add(item);
        RaiseReset();
    }

    public void AddRange(IReadOnlyList<T> items)
    {
        if (items.Count == 0) return;
        CheckReentrancy();
        foreach (var item in items) Items.Add(item);
        RaiseReset(); // WPF list controls don't support range Add notifications; Reset is the safe choice
    }

    private void RaiseReset()
    {
        OnPropertyChanged(new PropertyChangedEventArgs(nameof(Count)));
        OnPropertyChanged(new PropertyChangedEventArgs("Item[]"));
        OnCollectionChanged(new NotifyCollectionChangedEventArgs(NotifyCollectionChangedAction.Reset));
    }
}
```

A `Reset` makes the control re-query and resets scroll position in some cases. For a tailing log view, keep the user's "follow" mode and scroll to end after the batch if they were already at the bottom.

**Alternatives:** the **DynamicData** library (`SourceList`/`SourceCache` with `.Filter().Sort().Bind()`) handles batching, filtering and sorting off the UI thread with minimal change sets; it's a strong choice for live data. Its API is reactive (System.Reactive), so it fits teams comfortable with Rx.

### Streaming rows in (logs, scan results)

Not run — check before use.
```csharp
// LogViewModel.cs — producer writes to a Channel; UI drains in batches on a timer
using System.Threading.Channels;
using System.Windows.Threading;

public sealed partial class LogViewModel : ObservableObject, IDisposable
{
    private readonly Channel<LogRow> _incoming = Channel.CreateBounded<LogRow>(
        new BoundedChannelOptions(100_000) { FullMode = BoundedChannelFullMode.DropOldest });
    private readonly DispatcherTimer _drain;
    private const int MaxRows = 500_000;

    public BulkObservableCollection<LogRow> Rows { get; } = new();
    [ObservableProperty] private bool _follow = true;

    public LogViewModel()
    {
        _drain = new DispatcherTimer(DispatcherPriority.Background) { Interval = TimeSpan.FromMilliseconds(200) };
        _drain.Tick += (_, _) => Drain();
        _drain.Start();
    }

    // Called from any thread (file tailer, network, scanner)
    public void Post(LogRow row) => _incoming.Writer.TryWrite(row);

    private void Drain()
    {
        var batch = new List<LogRow>(2_048);
        while (batch.Count < 20_000 && _incoming.Reader.TryRead(out var r)) batch.Add(r);
        if (batch.Count == 0) return;

        if (Rows.Count + batch.Count > MaxRows)
            Rows.ReplaceAll(Rows.Skip(Rows.Count + batch.Count - MaxRows).Concat(batch).ToList()); // ring-buffer behaviour
        else
            Rows.AddRange(batch);

        if (Follow) ScrollToEndRequested?.Invoke();
    }

    public event Action? ScrollToEndRequested;
    public void Dispose() => _drain.Stop();
}
```

`ObservableObject`/`[ObservableProperty]` come from CommunityToolkit.Mvvm ([[MVVM and Dependency Injection]]). The view handles `ScrollToEndRequested` by calling `ScrollIntoView(Rows[^1])`.

### Filtering and search-as-you-type

Not run — check before use.
```csharp
// Debounced, cancellable filter that runs off the UI thread and swaps the result in one go
private CancellationTokenSource? _filterCts;
private IReadOnlyList<LogRow> _all = Array.Empty<LogRow>();

partial void OnSearchTextChanged(string value) => _ = ApplyFilterAsync(value);

private async Task ApplyFilterAsync(string text)
{
    _filterCts?.Cancel();
    var cts = _filterCts = new CancellationTokenSource();
    try
    {
        await Task.Delay(150, cts.Token); // debounce keystrokes
        var snapshot = _all;              // immutable snapshot; producers create a new list
        var result = await Task.Run(() =>
            string.IsNullOrWhiteSpace(text)
                ? snapshot
                : snapshot.Where(r => r.Message.Contains(text, StringComparison.OrdinalIgnoreCase)).ToList(),
            cts.Token);
        if (!cts.IsCancellationRequested) Visible.ReplaceAll(result);
    }
    catch (OperationCanceledException) { }
}
```

For millions of rows, search in SQLite with FTS5 instead of LINQ over memory ([[Algorithms for App Developers - Search, Text and Diff]]).

## Data virtualisation with SQLite keyset paging

When rows live in a database, load pages around the viewport.

Not run — check before use.
```csharp
// TransactionPager.cs — keyset paging (fast at any depth) with Microsoft.Data.Sqlite + Dapper
public sealed class TransactionPager(SqliteConnection db)
{
    public const int PageSize = 200;

    // Sorted by (Date DESC, Id DESC): the cursor is the last row's (Date, Id)
    public Task<IReadOnlyList<TxRow>> NextAsync((long date, long id)? after, string? search, CancellationToken ct)
    {
        var sql = """
            SELECT Id, Date, Payee, Amount FROM Tx
            WHERE (@search IS NULL OR Payee LIKE '%' || @search || '%')
              AND (@hasCursor = 0 OR (Date, Id) < (@cDate, @cId))
            ORDER BY Date DESC, Id DESC
            LIMIT @limit
            """;
        return db.QueryAsync<TxRow>(new CommandDefinition(sql, new
        {
            search,
            hasCursor = after is null ? 0 : 1,
            cDate = after?.date ?? 0,
            cId = after?.id ?? 0,
            limit = PageSize,
        }, cancellationToken: ct)).ContinueWith(t => (IReadOnlyList<TxRow>)t.Result.AsList(), ct);
    }
}
```

- Needs an index on `(Date DESC, Id DESC)` (SQLite supports row-value comparisons `(a, b) < (x, y)` since 3.15).
- `OFFSET 500000` scans and discards half a million rows; keyset paging doesn't.
- **Infinite scroll** pattern: load page 1, then load the next page when the user scrolls within ~2 pages of the end (`ScrollViewer.ScrollChanged`, check `VerticalOffset + ViewportHeight >= ExtentHeight - threshold`).
- **Jump-anywhere scrolling** (a scrollbar that represents all 2M rows): needs a virtualising collection that reports the full `Count` and fetches pages on index access (`IList` + `INotifyCollectionChanged` with placeholders). It's more complex; consider whether "infinite scroll + search + jump to date" serves users better.

## WinUI 3

| Control | Use | Virtualises |
|---|---|---|
| `ListView` / `GridView` | Classic lists and tiles with selection | Yes (`ItemsStackPanel` / `ItemsWrapGrid`) |
| `ItemsView` | Newer list/grid control built on `ItemsRepeater` with layouts (`StackLayout`, `UniformGridLayout`, `LinedFlowLayout`) and selection | Yes |
| `ItemsRepeater` | Lowest-level building block; you provide scrolling and selection | Yes, inside a `ScrollViewer`/`ScrollView` |
| `TreeView` | Hierarchies | Partial; keep trees lazy-loaded |
| DataGrid | **None first-party.** Windows Community Toolkit 8 dropped its DataGrid; the 7.x package (`CommunityToolkit.WinUI.UI.Controls.DataGrid` 7.1.2) still works but is archived/deprecated | Yes, but unmaintained |

WinUI tips:
- **`x:Bind` with `x:DataType`** in item templates (compiled bindings) and `x:Phase` for progressive rendering of expensive parts (images last).
- **`ContainerContentChanging`** on `ListView` lets you set content in phases manually for maximum speed.
- **Incremental loading:** implement `ISupportIncrementalLoading` on your collection to load pages as the user scrolls.
- **Table-like layout:** `ListView` with a header `Grid` and item templates using the same column definitions (share widths via a `ColumnDefinition` binding or a fixed width set). The community **WinUI.TableView** project offers a DataGrid-like control (check maintenance and licence).

Not run — check before use.
```xml
<!-- WinUI 3: compiled bindings and phased rendering -->
<ListView ItemsSource="{x:Bind ViewModel.Files, Mode=OneWay}" SelectionMode="Extended">
  <ListView.ItemTemplate>
    <DataTemplate x:DataType="local:FileRow">
      <Grid Height="36" ColumnSpacing="12">
        <Grid.ColumnDefinitions>
          <ColumnDefinition Width="32" /><ColumnDefinition Width="*" /><ColumnDefinition Width="100" />
        </Grid.ColumnDefinitions>
        <Image Source="{x:Bind Icon}" x:Phase="2" Width="20" Height="20" />
        <TextBlock Grid.Column="1" Text="{x:Bind Name}" TextTrimming="CharacterEllipsis" VerticalAlignment="Center" />
        <TextBlock Grid.Column="2" Text="{x:Bind SizeText}" x:Phase="1" HorizontalAlignment="Right" VerticalAlignment="Center" />
      </Grid>
    </DataTemplate>
  </ListView.ItemTemplate>
</ListView>
```

## Avalonia 12

| Control | Licence | Notes |
|---|---|---|
| `ListBox` / `ItemsControl` with `VirtualizingStackPanel` | MIT | Virtualises by default in `ListBox` |
| `DataGrid` (`Avalonia.Controls.DataGrid`) | MIT (free) | Row virtualisation; fine for most tables |
| `TreeDataGrid` | **Avalonia Accelerate** licence required since 11.2; free Community licence for eligible individuals/organisations | High-performance tree + grid; the old FOSS version remains forkable |

Avalonia tips: use compiled bindings (`x:CompileBindings="True"`, `x:DataType`), keep item templates simple, and use DynamicData (Avalonia's ReactiveUI templates already include it) for filter/sort pipelines.

## Tauri and Electron (web UI)

Use a headless virtualiser for lists and a grid library for tables.

Not run — check before use.
```tsx
// ModList.tsx — TanStack Virtual (React) for 20,000+ rows
import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef } from 'react';

type Mod = { id: string; name: string; version: string; enabled: boolean };

export function ModList({ mods, onToggle }: { mods: Mod[]; onToggle: (id: string) => void }) {
  const parentRef = useRef<HTMLDivElement>(null);
  const rv = useVirtualizer({
    count: mods.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 10,
  });

  return (
    <div ref={parentRef} role="list" aria-rowcount={mods.length} style={{ height: '100%', overflow: 'auto', contain: 'strict' }}>
      <div style={{ height: rv.getTotalSize(), position: 'relative' }}>
        {rv.getVirtualItems().map((v) => {
          const m = mods[v.index];
          return (
            <div key={m.id} role="listitem" aria-posinset={v.index + 1} aria-setsize={mods.length}
                 style={{ position: 'absolute', top: 0, left: 0, right: 0, height: v.size, transform: `translateY(${v.start}px)` }}
                 className="mod-row">
              <input type="checkbox" checked={m.enabled} onChange={() => onToggle(m.id)} aria-label={`Enable ${m.name}`} />
              <span className="name">{m.name}</span>
              <span className="ver">{m.version}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

| Library | Licence | Use |
|---|---|---|
| TanStack Virtual | MIT | Lists and custom tables, any framework |
| TanStack Table | MIT | Headless table logic (sorting, filtering, grouping); pair with TanStack Virtual |
| AG Grid Community | MIT | Full-featured grid; Enterprise features need a paid licence |
| Glide Data Grid | MIT | Canvas-based, millions of rows, spreadsheet feel |

**Do heavy work outside the renderer:** in Tauri, filter and sort in Rust commands and send only the visible page; in Electron, use a worker or the main process with a typed IPC ([[IPC and Background Workers]]). Sending 200,000 objects through IPC on each keystroke will stall.

## Accessibility for virtualised lists
- Screen readers only see realised items. Set `aria-rowcount`/`aria-setsize` on web, and in XAML make sure `AutomationProperties.Name` is set on rows so the reader announces something meaningful.
- Keyboard: Home/End/PageUp/PageDown must work and scroll to unrealised items (built into WPF/WinUI lists; you implement it for web virtual lists).
- Announce result counts after filtering ("1,204 results") via a live region / `AutomationProperties.LiveSetting`. See [[Accessibility for Desktop Apps]].

## Measuring

| Metric | Target (guidance) | How |
|---|---|---|
| Time to first rows visible | < 200 ms after navigation | Stopwatch around load + `ContentRendered`/first frame |
| Scroll frame time | No frames > 50 ms during fling | WPF Performance Suite / PerfView, Chrome DevTools performance for web |
| Realised containers | ≈ visible rows + cache | Live Visual Tree / Snoop |
| Memory for 100k rows | Dominated by row view models, not visuals | dotnet-counters, dotMemory, Visual Studio diagnostics |
| Filter latency | < 100 ms perceived for 100k in-memory rows | Debounce + background filter, measure |

See [[Performance Budgets and Measurement Recipes]] and [[Benchmarks and Performance Tests]].

## Quick reference: the virtualisation switch in each stack

| Stack | Virtualising container | Recycling / reuse | Incremental loading | Classic breaker |
|---|---|---|---|---|
| WPF | `VirtualizingStackPanel` (default in `ListBox`, `ListView`, `DataGrid`, `TreeView` with `IsVirtualizing`) | `VirtualizationMode="Recycling"` | Your own paging on `ScrollChanged` | Parent `ScrollViewer`/`StackPanel`, `CanContentScroll=False` |
| WinUI 3 | `ItemsStackPanel` / `ItemsWrapGrid` (`ListView`/`GridView`), `ItemsRepeater` layouts (`ItemsView`) | Built in; `ContainerContentChanging` for phased work | `ISupportIncrementalLoading` | Replacing the items panel with a `StackPanel`; nesting in a `ScrollViewer` |
| Avalonia 12 | `VirtualizingStackPanel` (default in `ListBox`) | Built in | Your own paging | Nesting in a `ScrollViewer`; `ItemsControl` with a `StackPanel` panel |
| Qt (PySide6/C++) | `QListView`/`QTableView`/`QTreeView` with models | Views only paint visible rows | `canFetchMore`/`fetchMore` on the model | `QListWidget`/`QTableWidget` with 100k items |
| Web (Tauri/Electron) | TanStack Virtual, react-window, Glide | Keyed rows, `React.memo` | Fetch next page near the end | Rendering `array.map` of every row |

## Decision guide

| Rows | Row cost | Approach |
|---|---|---|
| < 500 | Any | Plain list; don't bother |
| 500–200k, in memory | Cheap | UI virtualisation + recycling + batched updates |
| 200k–2M, in memory | Cheap | Above + immutable snapshots + background filter/sort, or DynamicData |
| Any, in SQLite | Any | Keyset paging + infinite scroll, FTS5 for search |
| Any | Expensive (thumbnails, network) | UI virtualisation + phased/lazy content + cancellation of off-screen loads |
| Tree with 100k nodes | Any | Lazy-load children on expand; Avalonia TreeDataGrid (licensed) or flattened list with indentation |
| Spreadsheet-like editing, millions of cells | — | Canvas grid (Glide) on web; commercial grid in XAML |

### DataGrid choice per stack

| Stack | Free choice | Commercial choices | Notes |
|---|---|---|---|
| WPF | Built-in `DataGrid` | Syncfusion, Telerik, DevExpress, Infragistics | Syncfusion has a community licence for small companies (terms: **verify**) |
| WinUI 3 | `ListView`/`ItemsView` + header; WinUI.TableView (community); archived WCT 7.x DataGrid | Syncfusion, Telerik, DevExpress | No first-party grid |
| Avalonia | `DataGrid` (MIT) | `TreeDataGrid` (Accelerate) | Community licence may cover small users |
| Tauri / Electron | TanStack Table + Virtual, AG Grid Community, Glide | AG Grid Enterprise, Handsontable (commercial) | Do data work off the UI thread |

## Errors and fixes

| Symptom | Cause | Fix |
|---|---|---|
| List takes seconds to open; memory jumps | Virtualisation off (ScrollViewer/StackPanel parent) | Put list directly in a `*` grid row |
| Scroll jumps or "rubber bands" | Variable row heights + `ScrollUnit=Item` | Fixed heights or `ScrollUnit=Pixel` |
| Checkboxes change on scroll | Recycling with state stored in the template | Bind state to the view model |
| UI freezes while results stream in | Per-item `Add` from many events | Batch via Channel + timer |
| `NotSupportedException: Range actions are not supported` | Raised `Add` with multiple items | Raise `Reset` |
| Cross-thread exception adding items | Collection modified from a background thread | Marshal to UI thread or use `BindingOperations.EnableCollectionSynchronization` |
| Sorting 200k rows takes seconds | `ICollectionView` `SortDescription` reflection | Sort yourself and replace, or `ListCollectionView.CustomSort` with a typed comparer |
| Grouped list slow | `IsVirtualizingWhenGrouping` off | Turn on |
| Web list janky | Re-rendering all rows; heavy CSS | Virtualiser, `React.memo` rows, `contain: strict` |

## Checklist
- [ ] Virtualisation verified with Live Visual Tree (realised count ≈ visible).
- [ ] Recycling on; row templates flat with fixed heights where possible.
- [ ] No `ScrollViewer`/`StackPanel` wrapping the list.
- [ ] Bulk updates batched; streaming via Channel + timer.
- [ ] Filtering/sorting off the UI thread, debounced, cancellable.
- [ ] SQLite paging is keyset, with an index matching `ORDER BY`.
- [ ] Off-screen thumbnail/network loads cancelled.
- [ ] Keyboard navigation and screen reader announcements work.
- [ ] Grid choice licence checked (TreeDataGrid, AG Grid Enterprise, commercial suites).
- [ ] Measured on a low-end PC with realistic data volume.

## What great looks like

| Area | Great | Not good enough |
|---|---|---|
| Open | 100k-row view shows first rows instantly | Spinner for seconds, or a frozen window |
| Scroll | Smooth fling, no blank rows, stable thumb | Stutters, rows pop in late |
| Live data | Thousands of rows/second ingested; UI responsive; follow mode | UI locks during bursts |
| Search | Results update as you type with no dropped keystrokes | Typing lags behind |
| Memory | Bounded (ring buffer / paging) | Grows forever in long sessions |
| Polish | Sticky header, column resize, sort indicators, selection kept after filter | Selection lost on every refresh |

## Worked example: a log viewer for 1 million lines (WPF)

**Tool:** a WPF log viewer for app developers: open a 400 MB log, tail it live, filter by level and text, jump to timestamps.

1. **Ingest:** a background reader parses lines into compact `LogRow` structs-in-classes (`long Ticks`, `byte Level`, `int MessageOffset`, `int MessageLength` into a shared `char[]` chunk) to keep memory low. It posts batches of rows to the view model via a `Channel`.
2. **Display:** `ListBox` with the flat template above, `Recycling`, `ScrollUnit="Pixel"`, fixed 22 px rows. `Message` is materialised lazily from the chunk when the row is realised.
3. **Bounded memory:** in tail mode keep the last 500,000 rows; for opened files keep an index of line offsets (8 bytes per line ≈ 8 MB per million lines) and load text by page.
4. **Filter:** level checkboxes and text search run on a snapshot in `Task.Run`, producing an index array of matching row numbers; the list binds to a lightweight wrapper that maps visible index → row.
5. **Jump to time:** binary search over `Ticks` (rows are time-ordered) → `ScrollIntoView`.
6. **Highlight:** search hits highlighted with `Run` elements built only for realised rows.
7. **Measured target (to verify on your hardware):** open 1M lines in under 2 s (indexing), filter in under 300 ms, smooth scrolling throughout.

## Worked example 2: a cross-platform game mod manager list (Tauri 2 + React)

**App:** a Tauri mod manager ([[Game Mods and Modding Tools Build Guide]]) listing 20,000+ installed and available mods with search, category filter, enable toggles and load-order drag.

1. **Data lives in Rust:** mods are indexed in SQLite (rusqlite) with FTS5 on name and description. The React UI never receives all 20,000 records at once for filtering.
2. **Query command:** `#[tauri::command] fn query_mods(q: Option<String>, category: Option<String>, after: Option<Cursor>, limit: u32) -> Page<ModRow>` returns 200 rows plus a cursor, keyset-paginated.
3. **UI:** TanStack Virtual list; when the user scrolls within 400 px of the end, request the next page. Typing triggers a debounced (150 ms) new query and resets the list.
4. **Toggles:** optimistic UI update, then `set_enabled(id, bool)` command; rollback on error with a toast.
5. **Load order:** only the enabled list (usually < 500) supports drag-and-drop reordering, using a non-virtualised list with keyboard alternatives (Move up/down buttons) for accessibility.
6. **Thumbnails:** loaded lazily via a custom protocol (`asset://` or a Tauri URI scheme handler) with cache; off-screen requests aborted with `AbortController`.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Wrapping a `ListBox`/`DataGrid` in a `ScrollViewer` | Remove it; the list has its own |
| Using `ItemsControl` + `StackPanel` for big lists | `ListBox`/`ListView` with `VirtualizingStackPanel` |
| `CanContentScroll="False"` for smooth scrolling | `VirtualizingPanel.ScrollUnit="Pixel"` |
| Adding rows one at a time from a background event | Batch with Channel + timer; one Reset per batch |
| `OFFSET`-based paging for deep pages | Keyset paging with a matching index |
| Recommending the WinUI toolkit DataGrid as current | Dropped in WCT 8; archived 7.x; use alternatives |
| Assuming Avalonia TreeDataGrid is MIT | Accelerate licence required since 11.2 |
| Filtering 1M items on the UI thread per keystroke | Debounce, background task, cancellation; FTS5 for DB data |
| Sending whole datasets over Tauri/Electron IPC on every change | Query pages in the backend |
| Storing UI state (checked, expanded) in recycled containers | Bind to view model properties |

## FAQ

**Is WPF's DataGrid good enough?** For read-mostly tables up to a few hundred thousand rows, yes, with fixed widths, fixed row height, pre-formatted strings and virtualisation on. Heavy editing scenarios or pivoting benefit from commercial grids.

**Why does `Reset` lose my selection?** Controls clear container state on reset. Store selection as IDs in the view model and restore after updating.

**Can I virtualise a WrapPanel in WPF?** Not with built-ins. Use a community `VirtualizingWrapPanel` package, or turn tiles into rows of N tiles.

**How do I keep a "jump to letter" index?** Compute an index map (first row per letter) in the view model; jumping calls `ScrollIntoView` on that row.

**Do I need DynamicData?** No, but it makes live filter/sort pipelines much easier and faster than hand-rolled code when data changes continuously.

## Pitfalls
- **Large `string` allocations** per row (formatting dates on every bind). Cache formatted strings.
- **Images decoded at full size** in rows. Use `DecodePixelWidth` (WPF `BitmapImage`) or thumbnails.
- **Effects** (`DropShadowEffect`) on rows kill scrolling performance in WPF; use borders or pre-rendered assets.
- **Converters with allocations** in templates multiply by visible rows × scroll frames.
- **Events per row** (subscribing to a service in each row view model) leak when rows are recycled; use weak events or central notifications.

## Unverified / changes fast
- Windows Community Toolkit DataGrid: archived at 7.1.x (NuGet 7.1.2), not in WCT 8 (per Microsoft docs via search, 2026-12-01). Any future first-party WinUI grid: **unverified**.
- Avalonia TreeDataGrid: Accelerate licence required since 11.2; NuGet listings show 12.x versions; Community licence terms and paid prices: **verify** on avaloniaui.net.
- WinUI.TableView maintenance status and licence: **unverified**.
- Syncfusion community licence eligibility thresholds: **unverified**.
- `ItemsView` layouts (`LinedFlowLayout`) availability in your Windows App SDK version: **verify**.
- Performance numbers here are rough guidance; measure on your target hardware.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — open-source WPF/WinUI apps with large lists (file managers, log viewers).
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — editors and tools with virtualised views.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — table behaviour: sorting, selection, keyboard.
- [[Algorithms for App Developers - Search, Text and Diff]] — FTS5 and search ranking.
- [[Errors and Fixes - WPF and WinUI]] — collection and binding errors.
- WPF optimisation (controls): https://learn.microsoft.com/en-us/dotnet/desktop/wpf/advanced/optimizing-performance-controls
- WinUI ListView/GridView optimisation: https://learn.microsoft.com/en-us/windows/apps/develop/performance/optimize-gridview-and-listview
- TanStack Virtual: https://tanstack.com/virtual/latest

## Sources
- https://learn.microsoft.com/en-us/dotnet/communitytoolkit/archive/windows/datagrid — WCT DataGrid archived, last in 7.1.x, deprecated (via search, 2026-12-01)
- https://devblogs.microsoft.com/ifdef-windows/announcing-windows-community-toolkit-v8-0/ — DataGrid removed in v8, Labs DataTable as interim (via search, 2026-12-01)
- https://www.nuget.org/packages/Avalonia.Controls.TreeDataGrid/ — Accelerate licence required since 11.2 (via search, 2026-12-01)
- https://avaloniaui.net/blog/building-a-sustainable-future-for-avalonia and https://docs.avaloniaui.net/accelerate/community — Accelerate components and Community licence (via search, 2026-12-01)
- https://learn.microsoft.com/en-us/dotnet/desktop/wpf/advanced/optimizing-performance-controls — virtualisation, recycling, deferred scrolling (general knowledge; not re-fetched 2026-12)
- https://www.sqlite.org/rowvalue.html — row-value comparisons for keyset paging (general knowledge)

## Related
- [[Desktop App Engineering MOC]]
- [[Performance and Startup Time for Desktop Apps]] · [[Caching Architecture for Desktop Apps]] · [[Local Data Storage and Encryption]]
- [[MVVM and Dependency Injection]] · [[IPC and Background Workers]] · [[Accessibility for Desktop Apps]]
- [[Cookbook - WPF and WinUI UI Recipes]] · [[Profiling CPU and Memory]] · [[Performance Budgets and Measurement Recipes]]
- [[WebView2 in WPF and WinUI 3 Apps]] · [[Game Mods and Modding Tools Build Guide]] · [[Data Visualisation and Chart Design]]
