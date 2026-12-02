---
created: 2026-12-01
updated: 2026-12-01
tags: [desktop, clipboard, drag-and-drop, data-formats, wpf, winui3, avalonia, tauri, electron, interop]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "How a desktop app exchanges data with other apps through copy, cut, paste and drag and drop in 2026: offer several formats per item (plain text, HTML, RTF, PNG, TSV for Excel, files, a private format), paste the richest safe format, delayed rendering, dragging files and images out of the app, accepting drops from browsers and Explorer, retrying a busy clipboard, sanitising pasted HTML, and working code for WPF, WinUI 3, Avalonia, Electron and Tauri."
use-when: ["adding Copy, Cut, Paste or Paste as plain text to a desktop app", "making copied rows paste cleanly into Excel, Google Sheets, Word or Slack", "letting users drag items, images or files out of the app into Explorer, email or chat", "accepting drops of text, links, images or files from browsers and other apps", "fixing 'OpenClipboard failed' or paste that loses formatting or images", "copying within the app with full fidelity (a private clipboard format)"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, avalonia, win32, ole, electron, tauri, typescript, rust]
level: intermediate
verified: 2026-12-01
---

# Clipboard and Drag-and-Drop Data Exchange in Desktop Apps

> [!summary] TL;DR
> - **One copy, many formats.** When the user copies, put the same content on the clipboard in several formats at once: your **private format** (full fidelity, for pasting back into your app), **HTML** and/or **RTF** (Word, Outlook, Slack), **tab-separated text** for tables (Excel and Sheets), **PNG** for images, and **plain Unicode text** as the universal fallback. The receiving app picks the best one it understands.
> - **Paste the richest format you can handle safely, in a fixed priority order,** and always offer **Paste as plain text** (Ctrl+Shift+V). Sanitise pasted HTML; cap sizes; never execute anything pasted.
> - **Drag and drop uses the same data objects** as the clipboard (OLE `IDataObject` on Windows). Build one `CreateDataObject(selection)` method and use it for Copy, Cut and drag. For dragging files out, write real files to a temp folder (simple) or provide virtual files (`FileGroupDescriptorW`/`FileContents`, complex) only when needed.
> - **The Windows clipboard is a shared, lockable resource.** `OpenClipboard` fails when another process holds it (`CLIPBRD_E_CANT_OPEN`, 0x800401D0): retry a few times with a short delay. WPF clipboard calls need an STA thread.
> - **Electron** has a full `clipboard` module (text, HTML, RTF, image, custom buffers) and `webContents.startDrag` for files; **Tauri 2** uses `tauri-plugin-clipboard-manager` (text and images) plus webview drag-drop events; richer formats need a custom Rust command (`clipboard-win`/`arboard`) (**verify** plugin capabilities in your version).
> - **Secrets are a separate problem:** password and 2FA apps must exclude copies from clipboard history and auto-clear. That is covered in [[Clipboard Managers Build Guide]] and [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]; this note links to it rather than repeating it.

## Use this note when
- Users ask "why does pasting into Excel put everything in one cell?" or "why did the formatting disappear?"
- You are adding Copy/Paste to a list, grid, canvas, editor or diagram tool.
- You want drag-out (thumbnail → Explorer folder, attachment → email) or drop-in (link from a browser, image from a website).
- **Read instead:**
  - Opening files dropped from Explorer as documents, and the elevated-app drop block → [[Document Files - Open, Save, Recent Files and Autosave]].
  - Building a clipboard history manager or copying secrets → [[Clipboard Managers Build Guide]] and [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
  - Reordering items within a list by drag → [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] (and [[Drag and Drop, Sortable Lists and Kanban Boards on the Web]] for web UIs).
  - Undo for paste and drop operations → [[Undo Redo and Command History]].
  - Mobile share sheets → [[Sharing In and Out - Share Sheets, Share Extensions and Android Intents]].

## Formats that matter on Windows

| Format | Clipboard name / constant | Who reads it | Notes |
|---|---|---|---|
| Unicode text | `CF_UNICODETEXT` (13); WPF `DataFormats.UnicodeText`; WinRT `StandardDataFormats.Text` | Everyone | Always include. Use `\r\n` line endings |
| HTML fragment | `HTML Format` (registered); WPF `DataFormats.Html`; WinRT `StandardDataFormats.Html` | Word, Outlook, browsers, Slack, Teams, Google Docs | Needs the **CF_HTML header** with byte offsets (UTF-8). WinRT `HtmlFormatHelper.CreateHtmlFormat` builds it; WPF does not |
| Rich Text | `Rich Text Format`; WPF `DataFormats.Rtf`; WinRT `StandardDataFormats.Rtf` | Word, WordPad, Outlook | Good for styled text where HTML isn't read |
| Tab-separated table | Plain text with `\t` and `\r\n` | Excel, Google Sheets, LibreOffice | Quote fields containing tabs/newlines with `"` and double inner quotes |
| CSV | `Csv` (WPF `DataFormats.CommaSeparatedValue`) | Excel (sometimes) | TSV in text is more reliable for pasting |
| Bitmap | `CF_DIB`/`CF_DIBV5`, `CF_BITMAP`; WPF `DataFormats.Bitmap` | Paint, Office, chat apps | Loses alpha in many apps; add PNG too |
| PNG | Registered `PNG` format | Office, browsers, chat apps, image editors | Keeps transparency; widely supported |
| Files | `CF_HDROP`; WPF `DataFormats.FileDrop`; WinRT `StandardDataFormats.StorageItems` | Explorer, email, chat, editors | Paths to real files |
| Virtual files | `FileGroupDescriptorW` + `FileContents` | Explorer, Outlook | Files that don't exist on disk yet; complex but no temp files |
| URL | `UniformResourceLocatorW` / WinRT `StandardDataFormats.WebLink` | Browsers, Explorer (creates `.url`) | Add with plain text too |
| Drop effect | `Preferred DropEffect` | Explorer | Tells Explorer whether Cut means move |
| Private format | `RegisterClipboardFormat("MyApp.Items.v1")` / any string in WPF | Your app only | Versioned JSON or binary of your model |

Privacy marker formats (`ExcludeClipboardContentFromMonitorProcessing`, `CanIncludeInClipboardHistory`, `CanUploadToCloudClipboard`) are covered in [[Clipboard Managers Build Guide]].

### Format priority when pasting

```mermaid
flowchart TD
    A[Paste] --> B{Private format MyApp.Items.v1?}
    B -- yes --> P1[Deserialize, validate, insert with full fidelity]
    B -- no --> C{Files?}
    C -- yes --> P2[Import files: type and size checks]
    C -- no --> D{Image PNG or DIB?}
    D -- yes --> P3[Insert image, downscale if huge]
    D -- no --> E{HTML or RTF and target accepts rich text?}
    E -- yes --> P4[Sanitise, convert to own model]
    E -- no --> F{Text}
    F -- tabular? --> P5[Parse TSV into rows]
    F -- else --> P6[Insert plain text]
```

The order depends on the target: pasting into a single-line text box should always take plain text, even if HTML is available.

## Building one data object for Copy, Cut and drag (WPF)

Not run — check before use. .NET 10, WPF.

```csharp
// Clipboard/ClipboardFormats.cs
using System.Globalization;
using System.IO;
using System.Net;
using System.Text;
using System.Text.Json;
using System.Windows;
using System.Windows.Media.Imaging;

public sealed record Product(string Sku, string Name, int Quantity, decimal Price);

public static class AppFormats
{
    public const string Products = "ExampleInventory.Products.v1"; // private, versioned
}

public static class DataObjectFactory
{
    public static DataObject ForProducts(IReadOnlyList<Product> items)
    {
        var data = new DataObject();

        // 1. private, full fidelity
        data.SetData(AppFormats.Products, JsonSerializer.Serialize(items));

        // 2. TSV for spreadsheets (and as plain text)
        var tsv = new StringBuilder("SKU\tName\tQuantity\tPrice\r\n");
        foreach (var p in items)
            tsv.Append(Tsv(p.Sku)).Append('\t').Append(Tsv(p.Name)).Append('\t')
               .Append(p.Quantity.ToString(CultureInfo.CurrentCulture)).Append('\t')
               .Append(p.Price.ToString(CultureInfo.CurrentCulture)).Append("\r\n");
        data.SetText(tsv.ToString(), TextDataFormat.UnicodeText);

        // 3. HTML table for Word/Outlook/Teams/Slack
        var html = new StringBuilder("<table><thead><tr><th>SKU</th><th>Name</th><th>Quantity</th><th>Price</th></tr></thead><tbody>");
        foreach (var p in items)
            html.Append("<tr><td>").Append(WebUtility.HtmlEncode(p.Sku))
                .Append("</td><td>").Append(WebUtility.HtmlEncode(p.Name))
                .Append("</td><td>").Append(p.Quantity)
                .Append("</td><td>").Append(WebUtility.HtmlEncode(p.Price.ToString("C", CultureInfo.CurrentCulture)))
                .Append("</td></tr>");
        html.Append("</tbody></table>");
        data.SetData(DataFormats.Html, CfHtml.Wrap(html.ToString()));

        return data;
    }

    static string Tsv(string s) =>
        s.IndexOfAny(['\t', '\r', '\n', '"']) >= 0 ? "\"" + s.Replace("\"", "\"\"") + "\"" : s;

    public static DataObject ForImage(BitmapSource bitmap)
    {
        var data = new DataObject();
        data.SetImage(bitmap); // CF_BITMAP/DIB for older apps
        var png = new MemoryStream();
        var enc = new PngBitmapEncoder();
        enc.Frames.Add(BitmapFrame.Create(bitmap));
        enc.Save(png);
        data.SetData("PNG", png, autoConvert: false); // keeps transparency for apps that read PNG
        return data;
    }
}

// CF_HTML needs a header with UTF-8 byte offsets
public static class CfHtml
{
    public static string Wrap(string fragment)
    {
        const string header = "Version:0.9\r\nStartHTML:{0:D10}\r\nEndHTML:{1:D10}\r\nStartFragment:{2:D10}\r\nEndFragment:{3:D10}\r\n";
        const string pre = "<html><body><!--StartFragment-->";
        const string post = "<!--EndFragment--></body></html>";
        int headerLen = Encoding.UTF8.GetByteCount(string.Format(header, 0, 0, 0, 0));
        int startHtml = headerLen;
        int startFrag = startHtml + Encoding.UTF8.GetByteCount(pre);
        int endFrag = startFrag + Encoding.UTF8.GetByteCount(fragment);
        int endHtml = endFrag + Encoding.UTF8.GetByteCount(post);
        return string.Format(header, startHtml, endHtml, startFrag, endFrag) + pre + fragment + post;
    }
}
```

### Setting and reading the clipboard with retries

Not run — check before use.

```csharp
// Clipboard/SafeClipboard.cs
using System.Runtime.InteropServices;
using System.Windows;

public static class SafeClipboard
{
    const int CLIPBRD_E_CANT_OPEN = unchecked((int)0x800401D0);

    public static bool TrySet(DataObject data, int attempts = 5)
    {
        for (int i = 0; i < attempts; i++)
        {
            try
            {
                // copy:true flushes data so it survives app exit (renders all formats now)
                Clipboard.SetDataObject(data, copy: true);
                return true;
            }
            catch (COMException ex) when (ex.HResult == CLIPBRD_E_CANT_OPEN)
            {
                Thread.Sleep(30 * (i + 1)); // another app (often a clipboard manager or RDP) holds it
            }
        }
        return false;
    }

    public static IDataObject? TryGet(int attempts = 5)
    {
        for (int i = 0; i < attempts; i++)
        {
            try { return Clipboard.GetDataObject(); }
            catch (COMException ex) when (ex.HResult == CLIPBRD_E_CANT_OPEN) { Thread.Sleep(30 * (i + 1)); }
        }
        return null;
    }
}
```

- Call from the UI (STA) thread. From a background thread, marshal with `Dispatcher.InvokeAsync`.
- `copy: true` renders everything immediately (fine for small data). For very large data (a 50 MB image) consider delayed rendering (below) or keep `copy: false` and accept that the data disappears when the app exits.
- If `TrySet` fails, show "Couldn't copy: another app is using the clipboard. Try again." rather than silently doing nothing.

### Paste with priority, sanitising and size limits

Not run — check before use.

```csharp
public sealed class PasteService(IProductRepository repo, IHtmlSanitizer sanitizer)
{
    const int MaxTextChars = 2_000_000;

    public async Task<int> PasteProductsAsync(bool plainTextOnly)
    {
        var data = SafeClipboard.TryGet();
        if (data is null) return 0;

        if (!plainTextOnly && data.GetDataPresent(AppFormats.Products))
        {
            var json = data.GetData(AppFormats.Products) as string;
            var items = System.Text.Json.JsonSerializer.Deserialize<List<Product>>(json ?? "[]") ?? [];
            return await repo.AddRangeAsync(items.Select(Validate));       // validate even our own format
        }

        if (data.GetDataPresent(DataFormats.UnicodeText))
        {
            var text = (string)data.GetData(DataFormats.UnicodeText);
            if (text.Length > MaxTextChars) throw new InvalidOperationException("Clipboard text is too large to paste.");
            var rows = TsvParser.Parse(text);                               // handles quoted fields
            return await repo.AddRangeAsync(MapRows(rows));                 // header detection, column mapping
        }

        return 0;
    }

    static Product Validate(Product p) =>
        p with { Name = p.Name.Trim()[..Math.Min(p.Name.Trim().Length, 200)], Quantity = Math.Max(0, p.Quantity) };

    IEnumerable<Product> MapRows(List<string[]> rows) { /* map columns by header names or position, report skipped rows */ yield break; }
}

public static class TsvParser
{
    // Excel puts quotes around cells containing tabs, newlines or quotes; inner quotes doubled
    public static List<string[]> Parse(string text)
    {
        var rows = new List<string[]>();
        var row = new List<string>();
        var cell = new System.Text.StringBuilder();
        bool quoted = false;
        for (int i = 0; i < text.Length; i++)
        {
            char c = text[i];
            if (quoted)
            {
                if (c == '"' && i + 1 < text.Length && text[i + 1] == '"') { cell.Append('"'); i++; }
                else if (c == '"') quoted = false;
                else cell.Append(c);
            }
            else if (c == '"' && cell.Length == 0) quoted = true;
            else if (c == '\t') { row.Add(cell.ToString()); cell.Clear(); }
            else if (c == '\r') { }
            else if (c == '\n') { row.Add(cell.ToString()); cell.Clear(); rows.Add([.. row]); row.Clear(); }
            else cell.Append(c);
        }
        if (cell.Length > 0 || row.Count > 0) { row.Add(cell.ToString()); rows.Add([.. row]); }
        return rows;
    }
}
```

**Pasted numbers from Excel follow the copier's locale** ("1.234,56" from a German user). Parse with the current culture first, then try invariant, and show a preview/confirmation for bulk pastes ("Paste 120 rows? 3 rows have errors").

### Sanitising pasted HTML

Pasted HTML can contain scripts, event handlers, `javascript:` links, remote images (tracking pixels) and huge inline styles. If your app renders rich text:
- Parse with an HTML parser (AngleSharp in .NET; DOMPurify in web UIs) and keep only an allow-list of tags (`p, br, b, strong, i, em, u, a, ul, ol, li, h1–h3, table, tr, td, th, code, pre`) and attributes (`href` with `http/https/mailto` only).
- Drop `style` attributes or map a few (bold/italic) into your model.
- Don't fetch remote images automatically; offer "Download images" or embed only data you control.
- Convert to your own document model rather than storing raw HTML.

## Delayed rendering (large or expensive data)

Windows lets you promise a format and render it only when another app asks. Use it when copying large selections (thousands of rows, a large image) where most pastes will use only one format.

- **WPF:** implement `System.Windows.IDataObject` yourself (or subclass `DataObject` and override `GetData`) and pass with `copy: false`; data is produced on request but lost when your app exits unless you flush. The OLE flush on exit renders all formats, which can be slow; keep it bounded (**verify** WPF's behaviour on exit for custom data objects).
- **WinRT/WinUI 3:** `DataPackage.SetDataProvider(format, request => { var d = request.GetDeferral(); ...; request.SetData(value); d.Complete(); })`. Clean and documented.
- **Rule:** never do network I/O inside a delayed render callback; the pasting app is blocked waiting.

## WinUI 3 (Windows App SDK 2.x)

Not run — check before use.

```csharp
using Windows.ApplicationModel.DataTransfer;
using Windows.Storage;
using Windows.Storage.Streams;

public static class WinUiClipboard
{
    public static void CopyProducts(IReadOnlyList<Product> items)
    {
        var pkg = new DataPackage { RequestedOperation = DataPackageOperation.Copy };
        pkg.SetData(AppFormats.Products, System.Text.Json.JsonSerializer.Serialize(items));
        pkg.SetText(ToTsv(items));
        pkg.SetHtmlFormat(HtmlFormatHelper.CreateHtmlFormat(ToHtmlTable(items))); // builds the CF_HTML header
        // expensive format rendered only if someone asks for it:
        pkg.SetDataProvider(StandardDataFormats.Rtf, async request =>
        {
            var deferral = request.GetDeferral();
            try { request.SetData(await Task.Run(() => ToRtf(items))); }
            finally { deferral.Complete(); }
        });
        Clipboard.SetContent(pkg);
        Clipboard.Flush(); // keep data after the app exits
    }

    public static async Task<string?> PasteTextAsync()
    {
        DataPackageView view = Clipboard.GetContent();
        if (view.Contains(AppFormats.Products)) return (string)await view.GetDataAsync(AppFormats.Products);
        if (view.Contains(StandardDataFormats.Text)) return await view.GetTextAsync();
        return null;
    }

    static string ToTsv(IReadOnlyList<Product> items) => /* as in the WPF example */ "";
    static string ToHtmlTable(IReadOnlyList<Product> items) => "";
    static string ToRtf(IReadOnlyList<Product> items) => "";
}
```

Listen for changes only when you need to enable/disable Paste: `Clipboard.ContentChanged += ...` (WinRT; fires while your app has focus in some cases: **verify** for unpackaged desktop apps). Otherwise query on demand when the Edit menu opens.

## Drag and drop

### Being a drag source (WPF)

Not run — check before use.

```csharp
public partial class ProductList : UserControl
{
    private Point? _dragStart;

    private void List_PreviewMouseLeftButtonDown(object sender, MouseButtonEventArgs e) => _dragStart = e.GetPosition(null);

    private void List_PreviewMouseMove(object sender, MouseEventArgs e)
    {
        if (_dragStart is null || e.LeftButton != MouseButtonState.Pressed) return;
        var delta = _dragStart.Value - e.GetPosition(null);
        // respect the system drag threshold so clicks don't start drags
        if (Math.Abs(delta.X) < SystemParameters.MinimumHorizontalDragDistance &&
            Math.Abs(delta.Y) < SystemParameters.MinimumVerticalDragDistance) return;

        var selected = ((ListBox)sender).SelectedItems.Cast<Product>().ToList();
        if (selected.Count == 0) return;
        _dragStart = null;

        var data = DataObjectFactory.ForProducts(selected);
        // optional: real files so users can drop into Explorer or email
        var csvPath = Path.Combine(Path.GetTempPath(), "ExampleInventory", $"products-{DateTime.Now:yyyyMMdd-HHmmss}.csv");
        Directory.CreateDirectory(Path.GetDirectoryName(csvPath)!);
        File.WriteAllText(csvPath, ToCsv(selected), new System.Text.UTF8Encoding(encoderShouldEmitUTF8Identifier: true));
        data.SetFileDropList([csvPath]);

        var result = DragDrop.DoDragDrop((DependencyObject)sender, data, DragDropEffects.Copy | DragDropEffects.Move);
        if (result == DragDropEffects.Move) { /* remove from source if your model supports moving out */ }
    }

    static string ToCsv(IEnumerable<Product> items) => "SKU,Name,Quantity,Price\r\n" +
        string.Join("\r\n", items.Select(p => $"{Csv(p.Sku)},{Csv(p.Name)},{p.Quantity},{p.Price.ToString(System.Globalization.CultureInfo.InvariantCulture)}"));
    static string Csv(string s) => s.IndexOfAny([',', '"', '\r', '\n']) >= 0 ? "\"" + s.Replace("\"", "\"\"") + "\"" : s;
}
```

- **Drag-out files:** writing temp files at drag start is simplest. Clean the temp folder on next start (files must exist until the drop finishes, which can be after `DoDragDrop` returns for async-capable targets).
- **Virtual files** (`FileGroupDescriptorW` + `FileContents` streams) avoid temp files and let Explorer pull content on drop; implementing `IDataObject` with these formats in C# is involved (custom COM `IStream`); use only if generating files is slow or huge.
- **Drag image:** WPF's default is a plain cursor. For a thumbnail, use the shell's `IDragSourceHelper` via COM interop (**verify** sample code) or show an adorner inside your own window.
- **Move vs copy:** respect modifier keys (Ctrl copies, Shift moves) through the `DragDropEffects` you allow and the target chooses.

### Being a drop target (WPF)

Not run — check before use.

```csharp
// XAML: <Border AllowDrop="True" DragOver="Zone_DragOver" Drop="Zone_Drop" DragLeave="Zone_DragLeave" .../>
private void Zone_DragOver(object sender, DragEventArgs e)
{
    e.Effects = e.Data.GetDataPresent(AppFormats.Products) ? DragDropEffects.Copy
              : e.Data.GetDataPresent(DataFormats.FileDrop) ? DragDropEffects.Copy
              : e.Data.GetDataPresent("UniformResourceLocatorW") || e.Data.GetDataPresent(DataFormats.UnicodeText) ? DragDropEffects.Link
              : DragDropEffects.None;
    ShowDropHighlight(e.Effects != DragDropEffects.None);
    e.Handled = true;
}

private async void Zone_Drop(object sender, DragEventArgs e)
{
    ShowDropHighlight(false);
    if (e.Data.GetData(AppFormats.Products) is string json) { await ImportOwnAsync(json); return; }
    if (e.Data.GetData(DataFormats.FileDrop) is string[] paths) { await ImportFilesAsync(paths); return; }
    if (e.Data.GetData("UniformResourceLocatorW") is MemoryStream urlStream)
    {
        var url = System.Text.Encoding.Unicode.GetString(urlStream.ToArray()).TrimEnd('\0');
        if (Uri.TryCreate(url, UriKind.Absolute, out var u) && (u.Scheme == Uri.UriSchemeHttps || u.Scheme == Uri.UriSchemeHttp))
            await AddLinkAsync(u);
        return;
    }
    if (e.Data.GetData(DataFormats.UnicodeText) is string text) await AddTextAsync(text);
}
```

- **Images dragged from browsers** usually arrive as a URL, HTML (`<img src>`) and sometimes a file in the temp folder or `FileGroupDescriptorW` virtual file. Prefer the file/virtual file; otherwise download the URL in the background with size and type checks (and tell the user if the site blocks it).
- **Elevated apps can't receive drops from non-elevated Explorer** (UIPI). Don't run your UI elevated ([[IPC and Background Workers]] shows the helper-process pattern; [[Document Files - Open, Save, Recent Files and Autosave]] covers the symptom).
- Show a clear drop zone highlight and the effect cursor (copy/link/none); keyboard users need an equivalent (Paste, or an "Add files…" button).

### WinUI 3 drag and drop

Not run — check before use.

```xml
<ListView x:Name="Products" CanDragItems="True" DragItemsStarting="Products_DragItemsStarting"
          AllowDrop="True" DragOver="Products_DragOver" Drop="Products_Drop" SelectionMode="Extended"/>
```

```csharp
private async void Products_DragItemsStarting(object sender, DragItemsStartingEventArgs e)
{
    var items = e.Items.Cast<Product>().ToList();
    e.Data.RequestedOperation = DataPackageOperation.Copy;
    e.Data.SetData(AppFormats.Products, System.Text.Json.JsonSerializer.Serialize(items));
    e.Data.SetText(string.Join("\r\n", items.Select(i => $"{i.Sku}\t{i.Name}")));
    // files for Explorer, created lazily when a target asks
    e.Data.SetDataProvider(StandardDataFormats.StorageItems, async request =>
    {
        var d = request.GetDeferral();
        try
        {
            var folder = await StorageFolder.GetFolderFromPathAsync(Path.GetTempPath());
            var file = await folder.CreateFileAsync("products.csv", CreationCollisionOption.GenerateUniqueName);
            await FileIO.WriteTextAsync(file, "SKU,Name\r\n" + string.Join("\r\n", items.Select(i => $"{i.Sku},{i.Name}")));
            request.SetData(new List<IStorageItem> { file });
        }
        finally { d.Complete(); }
    });
}

private void Products_DragOver(object sender, DragEventArgs e)
{
    if (e.DataView.Contains(StandardDataFormats.StorageItems) || e.DataView.Contains(AppFormats.Products))
    {
        e.AcceptedOperation = DataPackageOperation.Copy;
        e.DragUIOverride.Caption = "Add to inventory";
    }
}

private async void Products_Drop(object sender, DragEventArgs e)
{
    var deferral = e.GetDeferral();
    try
    {
        if (e.DataView.Contains(StandardDataFormats.StorageItems))
        {
            var files = await e.DataView.GetStorageItemsAsync();
            await ImportFilesAsync(files.OfType<StorageFile>().Select(f => f.Path).ToArray());
        }
    }
    finally { deferral.Complete(); }
}
```

### Avalonia 12

Avalonia uses `DragDrop.DoDragDrop(pointerEvent, dataObject, effects)` and `IClipboard` from `TopLevel.GetTopLevel(control)!.Clipboard`; custom formats are supported as strings or byte arrays. Avalonia 11 introduced `DataFormats.Files` with `IStorageItem`s; Avalonia 12 API names may have shifted again (**verify** against Avalonia 12 docs: the clipboard/drag APIs were being reworked toward `DataTransfer` types).

## Electron and Tauri

### Electron 45

Not run — check before use.

```ts
// main.ts: copy rows in several formats, drag a generated file out
import { clipboard, ipcMain, nativeImage, app } from 'electron';
import { join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';

ipcMain.handle('clip:copy-rows', (_e, rows: { sku: string; name: string; qty: number }[]) => {
  if (!Array.isArray(rows) || rows.length > 50_000) throw new Error('bad input');
  const tsv = ['SKU\tName\tQty', ...rows.map(r => [r.sku, r.name, String(r.qty)].map(tsvCell).join('\t'))].join('\r\n');
  const html = `<table>${rows.map(r => `<tr><td>${esc(r.sku)}</td><td>${esc(r.name)}</td><td>${r.qty}</td></tr>`).join('')}</table>`;
  clipboard.write({ text: tsv, html });
  // private format (Windows/macOS): custom buffer
  clipboard.writeBuffer('com.example.inventory.rows.v1', Buffer.from(JSON.stringify(rows), 'utf8'));
});

ipcMain.handle('clip:paste', () => {
  const formats = clipboard.availableFormats();
  if (formats.includes('com.example.inventory.rows.v1')) {
    return { kind: 'rows', json: clipboard.readBuffer('com.example.inventory.rows.v1').toString('utf8') };
  }
  const img = clipboard.readImage();
  if (!img.isEmpty()) return { kind: 'image', pngBase64: img.toPNG().toString('base64') };
  return { kind: 'text', text: clipboard.readText() };
});

ipcMain.on('drag:start-file', async (event, name: string, csv: string) => {
  const dir = join(app.getPath('temp'), 'example-inventory');
  await mkdir(dir, { recursive: true });
  const safe = name.replace(/[^\w.\-]/g, '_').slice(0, 80) || 'export.csv';
  const file = join(dir, safe);
  await writeFile(file, '﻿' + csv, 'utf8');
  event.sender.startDrag({ file, icon: nativeImage.createFromPath(join(__dirname, 'assets', 'csv-32.png')) });
});

const tsvCell = (s: string) => /[\t\r\n"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
```

In the renderer, call `window.api.startFileDrag(name, csv)` from a `dragstart` handler (with `event.preventDefault()`), exposed through the preload `contextBridge`. Custom buffer formats on Windows are registered clipboard formats; on Linux support varies (**verify**).

### Tauri 2

- **Clipboard:** `@tauri-apps/plugin-clipboard-manager` (`writeText`, `readText`, `writeImage`, `readImage`; `writeHtml` exists in recent versions: **verify** for your version). Grant only the permissions you use in the capability file (`clipboard-manager:allow-write-text`, etc.).
- **Drops into the window:** `getCurrentWebview().onDragDropEvent(e => …)` gives file **paths** for `drop` events (and `enter`/`over`/`leave` for highlighting). HTML5 drag-and-drop inside the page works as on the web; set `dragDropEnabled: false` in the window config if you need HTML5 file drops instead of Tauri's native event on Windows.
- **Dragging files out:** not in Tauri core; community plugins (`tauri-plugin-drag`, crabnebula's `drag` crate) start a native drag of files (**verify** maintenance status).
- **Rich formats:** write a Rust command using `clipboard-win` (Windows formats including HTML) or `arboard` (cross-platform text/images) when the plugin lacks a format.

Not run — check before use.

```ts
import { writeText, readText } from '@tauri-apps/plugin-clipboard-manager';
import { getCurrentWebview } from '@tauri-apps/api/webview';

export async function copyTsv(tsv: string) { await writeText(tsv); }

export async function listenForDrops(onFiles: (paths: string[]) => void, highlight: (on: boolean) => void) {
  return getCurrentWebview().onDragDropEvent(event => {
    const p = event.payload;
    if (p.type === 'over' || p.type === 'enter') highlight(true);
    else if (p.type === 'leave') highlight(false);
    else if (p.type === 'drop') { highlight(false); onFiles(p.paths); }
  });
}
```

Validate dropped paths in Rust before reading (allowed extensions, size, inside scope) like any file input ([[Cross-Platform Desktop Frameworks Compared]] covers Tauri scopes).

## Keyboard and menu conventions

| Command | Windows | macOS | Notes |
|---|---|---|---|
| Copy / Cut / Paste | Ctrl+C / Ctrl+X / Ctrl+V | ⌘C / ⌘X / ⌘V | Also Ctrl+Insert / Shift+Delete / Shift+Insert on Windows |
| Paste as plain text | Ctrl+Shift+V | ⌥⇧⌘V | Office uses Ctrl+Shift+V for "Keep text only" in recent versions |
| Paste special | Ctrl+Alt+V | — | Shows format choices |
| Duplicate | Ctrl+D | ⌘D | Use the private format internally |

- Enable/disable Paste in the Edit menu based on available formats when the menu opens, not on a timer.
- Cut = copy + delete, as one undoable action; if the paste never happens, the data is still gone (that's expected), so make Cut undoable ([[Undo Redo and Command History]]).
- See [[Menus, Keyboard Shortcuts and Command Routing in Desktop Apps]] for wiring these commands once for menus, toolbars and shortcuts.

## Security and privacy

| Risk | Defence |
|---|---|
| Pasted HTML with scripts/trackers | Allow-list sanitiser; no remote image fetch by default |
| Huge pastes freezing the UI | Size caps; parse off the UI thread; preview for bulk imports |
| Malformed private-format data (another app can write your format name) | Validate and version; treat as untrusted |
| Dropped paths to sensitive locations or symlinks | Resolve, check type/size, copy what you need; don't follow into system folders blindly |
| Secrets on the clipboard | Exclusion formats + auto-clear ([[Clipboard Managers Build Guide]]) |
| Clipboard snooping | Don't read the clipboard except on user paste; reading on focus for "smart suggestions" surprises users (and on macOS 15.4+ triggers paste-permission prompts in some cases: **verify**) |
| Logging | Never log clipboard contents |

## Testing

| Test | How |
|---|---|
| Excel round trip | Copy 3 rows with tabs, quotes and newlines in cells → paste into Excel and Google Sheets → copy back → paste into app |
| Word/Outlook/Teams/Slack | Paste copied rows: a table appears, not raw HTML |
| Images | Copy a transparent image → paste into Paint (flattened) and into a PNG-aware app (transparent) |
| Busy clipboard | Run a clipboard manager or RDP session; copy repeatedly; no unhandled `COMException` |
| Drag to Explorer | Drag rows → CSV file appears; temp folder cleaned on next start |
| Drop from browsers | Drag a link, an image and selected text from Edge, Chrome and Firefox |
| Locale | Paste "1.234,56" with a German culture and "1,234.56" with US/UK |
| Accessibility | Every drag action has a keyboard alternative (Copy/Paste or a menu command) |
| Automated | Unit-test `TsvParser`, `CfHtml.Wrap` offsets, and the format priority logic; UI tests with FlaUI can set clipboard data before invoking Paste ([[Desktop Testing Crash Reporting and CI]]) |

## Checklist
- [ ] One `CreateDataObject(selection)` used by Copy, Cut and drag.
- [ ] Formats offered: private (versioned), HTML (correct CF_HTML header) and/or RTF, TSV/plain text, PNG + bitmap for images, files where useful.
- [ ] Paste priority defined per target; Paste as plain text available.
- [ ] Clipboard calls retried on `CLIPBRD_E_CANT_OPEN`; failures shown to the user.
- [ ] Pasted HTML sanitised; size caps; bulk paste preview with error rows.
- [ ] Drag threshold respected; effects (copy/move/link) correct; drop zones highlighted; keyboard alternatives exist.
- [ ] Temp files from drag-out cleaned up.
- [ ] Locale-aware number parsing for pasted tables.
- [ ] Secrets never copied without exclusion + auto-clear.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Interop | Copied rows paste as a proper table in Excel, Sheets, Word, Outlook, Teams and Slack, and as clean text in Notepad |
| Fidelity | Copy/paste within the app keeps every property (IDs, formatting, links) |
| Robustness | No crash or silent failure when the clipboard is busy, huge or contains odd formats |
| Drag and drop | Dragging feels native: threshold, cursor effects, highlight, thumbnails where it matters; drag-out produces usable files |
| Safety | Pasted rich content can't run code or phone home |
| Accessibility | Everything possible by drag is possible by keyboard |

## Worked example: copy/paste between an inventory grid and Excel (WPF)

**Context:** a WPF inventory tool for small shops (UK, EU and US users) with a `DataGrid` of products.

1. **Copy:** Ctrl+C on selected rows builds the data object from `DataObjectFactory.ForProducts`: private JSON, TSV with header row, HTML table. The default `DataGrid` clipboard support (`ClipboardCopyMode`) is turned off because it produces only text and can't include the private format.
2. **Paste into Excel:** TSV lands in cells; prices use the user's culture so Excel recognises them as numbers in the same locale.
3. **Paste from Excel:** `PasteService` parses TSV, detects the header row by matching column names (in English and the UI language), maps columns, and shows a preview dialog: "Add 118 products, 2 rows skipped (missing SKU)". Imports run in a background task; one undo step reverts the whole paste.
4. **Paste within the app:** uses the private format, keeping supplier IDs and images that TSV can't carry.
5. **Drag out:** dragging selected rows to Explorer creates `products-YYYYMMDD-HHMMSS.csv` (UTF-8 with BOM so Excel opens accents correctly).
6. **Bug found:** pastes failed randomly on a user's PC running a clipboard manager; fixed by `SafeClipboard` retries and a visible error message.

## Worked example 2: a Tauri screenshot annotator (copy image, drag out PNG, drop images in)

**Context:** a cross-platform Tauri 2 screenshot and annotation tool (Windows, macOS, Linux).

1. **Copy image:** after annotating, Ctrl/⌘+C renders the canvas to PNG bytes in the frontend, sends them to a Rust command that calls `arboard`'s image API (RGBA) so transparency survives where the target supports it; Windows also gets `CF_DIB` via `arboard`.
2. **Copy as file (Windows):** a second command writes the PNG to a temp folder and puts it on the clipboard as a file list (`CF_HDROP` via `clipboard-win`) so pasting into Explorer or chat apps that prefer files works.
3. **Drag out:** the thumbnail strip uses a native drag plugin to drag the PNG file into chat apps and folders (**verify** plugin support on Linux Wayland).
4. **Drop in:** `onDragDropEvent` accepts PNG/JPEG/WebP files up to 50 MB; the Rust side validates magic bytes and decodes with size limits before the image opens as a new canvas.
5. **Paste in:** Ctrl/⌘+V reads an image via the clipboard plugin; text pastes create a text annotation.
6. **Privacy:** the app never reads the clipboard in the background; it doesn't keep a history; screenshots of password fields are the user's responsibility, but the app offers "Blur selection" before copying.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Putting only plain text on the clipboard | Add HTML/RTF/TSV/PNG and a private format as appropriate |
| Setting `DataFormats.Html` to raw `<table>` HTML | Wrap in the CF_HTML header with correct UTF-8 byte offsets |
| Using `Clipboard.SetText` with no retry | Retry on `CLIPBRD_E_CANT_OPEN`; show failures |
| Calling WPF clipboard from a background thread | Marshal to the UI (STA) thread |
| Starting a drag on mouse down | Wait for the system drag threshold |
| Dragging files that don't exist yet | Create temp files (or provide virtual files) before/at drag start |
| Rendering pasted HTML directly into a WebView or RichTextBox | Sanitise and convert to your own model |
| Splitting pasted Excel text on `\n` and `\t` naively | Handle quoted cells with embedded tabs/newlines and doubled quotes |
| Parsing pasted numbers with invariant culture only | Try current culture, then invariant; preview |
| Reading the clipboard on every window focus | Read only on explicit paste |
| Running the app elevated and wondering why drops fail | Don't elevate the UI; use a helper |

## FAQ

**Why does my HTML paste show the raw tags in Word?** The CF_HTML header is missing or the offsets are wrong (often computed in characters instead of UTF-8 bytes).

**How do I support Paste in a custom canvas control?** Handle `ApplicationCommands.Paste` with a `CommandBinding` (WPF) or `KeyboardAccelerator` (WinUI) and call your paste service; see [[Menus, Keyboard Shortcuts and Command Routing in Desktop Apps]].

**Can I tell where pasted data came from?** Not reliably. Some sources add `Chromium internal source URL` or HTML `SourceURL:` in the CF_HTML header; treat as hints only.

**Is the private format visible to other apps?** Yes; any app can enumerate formats and read it. Don't put secrets in it.

**How do I copy a file (not its contents) like Explorer does?** File drop list (`SetFileDropList`) plus `Preferred DropEffect` = Copy (or Move for Cut).

**Why does dragging from my app into Outlook attach nothing?** Outlook prefers virtual files (`FileGroupDescriptorW`/`FileContents`) or real files via `CF_HDROP`; plain text drags become message text.

## Pitfalls
- **CF_HTML offsets in characters, not bytes.** Breaks with any non-ASCII text.
- **Losing transparency.** Only `CF_DIB` provided; add PNG.
- **Temp file buildup.** Drag-out files never deleted; clean old ones at start-up.
- **Clipboard ownership on exit.** Data disappears after exit when using delayed rendering without flushing.
- **Locale-dependent separators.** CSV with commas breaks in locales that use comma decimals; TSV avoids it.
- **Huge single-line pastes** in text boxes freezing layout; cap length.

## Unverified / changes fast
- Avalonia 12 clipboard and drag-and-drop API names (move toward `DataTransfer`): **verify**.
- Tauri clipboard plugin HTML support and the status of community drag-out plugins: **verify** for Tauri 2.12.
- Electron custom-format behaviour on Linux: **verify**.
- WinRT `Clipboard.ContentChanged` behaviour for unpackaged WinUI 3 apps: **verify**.
- macOS paste-permission prompts for programmatic clipboard reads (introduced around macOS 15.4/16): **unverified**.
- WPF behaviour when flushing custom delayed-render data objects on exit: **verify**.

## Real-world references
- [[Clipboard Managers Build Guide]] — clipboard listening, privacy markers, history storage.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — clipboard P/Invoke helpers and retries.
- [[Cookbook - WPF and WinUI UI Recipes]] — drag-and-drop recipes.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys (Advanced Paste), ShareX, Files.
- Microsoft: "HTML Clipboard Format" (CF_HTML) and "Clipboard formats" docs.
- Microsoft: `DataPackage`, `DataPackageView`, `HtmlFormatHelper` (Windows.ApplicationModel.DataTransfer).
- Electron `clipboard` and `webContents.startDrag` docs.

## Sources
- https://learn.microsoft.com/en-us/windows/win32/dataxchg/html-clipboard-format — CF_HTML header (general knowledge; not re-fetched 2026-12)
- https://learn.microsoft.com/en-us/windows/win32/dataxchg/standard-clipboard-formats — CF_UNICODETEXT, CF_DIB, CF_HDROP (general knowledge)
- https://learn.microsoft.com/en-us/uwp/api/windows.applicationmodel.datatransfer.datapackage — `SetDataProvider`, `SetHtmlFormat` (general knowledge)
- https://www.electronjs.org/docs/latest/api/clipboard — `write`, `writeBuffer`, `readImage` (general knowledge; not re-fetched 2026-12)
- https://v2.tauri.app/plugin/clipboard/ — clipboard-manager plugin (general knowledge; not re-fetched 2026-12)
- Existing vault notes [[Clipboard Managers Build Guide]] and [[Cookbook - Win32 and P-Invoke for Desktop Apps]] for the privacy formats and retry pattern (2026-12-01)

## Related
- [[Desktop App Engineering MOC]]
- [[Document Files - Open, Save, Recent Files and Autosave]] · [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] · [[Menus, Keyboard Shortcuts and Command Routing in Desktop Apps]]
- [[Clipboard Managers Build Guide]] · [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] · [[Undo Redo and Command History]]
- [[Cross-Platform Desktop Frameworks Compared]] · [[IPC and Background Workers]] · [[Accessibility for Desktop Apps]]
- [[Drag and Drop, Sortable Lists and Kanban Boards on the Web]] · [[Sharing In and Out - Share Sheets, Share Extensions and Android Intents]]
