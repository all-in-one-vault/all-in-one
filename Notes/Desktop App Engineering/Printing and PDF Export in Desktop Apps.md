---
created: 2026-12-01
updated: 2026-12-01
tags: [desktop, printing, pdf, reports, questpdf, wpf, winui3, webview2, electron, tauri]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "How a desktop app prints and exports PDFs in 2026: generate a PDF first and print that, library choice with licences (QuestPDF 2026.9 community licence under $1M revenue, PDFsharp 6.5 now AGPL on NuGet, iText, Typst, ReportLab), WPF PrintDialog and FlowDocument, WinUI 3 PrintManagerInterop, WebView2 PrintToPdfAsync, Electron printToPDF, Tauri and Python options, paper sizes by region, fonts, accessible and archival PDFs, and print preview."
use-when: ["adding Print or Export to PDF to a desktop app", "generating invoices, reports, receipts, labels or character sheets as PDF", "choosing a PDF library and checking its licence for a paid app", "printing from WPF, WinUI 3, WebView2, Electron or Tauri", "fixing blurry, cut-off or wrongly sized printouts", "making PDFs accessible (tagged) or archival (PDF/A)"]
stack: [csharp, dotnet, wpf, winui3, webview2, questpdf, pdfsharp, electron, tauri, rust, python, typst]
level: intermediate
verified: 2026-12-01
---

# Printing and PDF Export in Desktop Apps

> [!summary] TL;DR
> - **Generate a PDF, then print the PDF.** One layout engine gives you identical "Export to PDF", "Print" and "Email as attachment" output, testable in CI with snapshot tests. Native print pipelines (WPF `FlowDocument`, WinUI 3 `PrintDocument`) are only worth it for printing exactly what's on screen or for WYSIWYG editors.
> - **Library by stack:** .NET → **QuestPDF** (2026.9.2, fluent C# layout; free Community licence for individuals, non-profits, open source and companies under **$1M** annual gross revenue, paid above that). **PDFsharp 6.5.0** (2026-10-14) is listed on NuGet as **AGPL-3.0-only**, unlike earlier MIT releases: check before using it in a closed-source app. HTML-based apps (WebView2, Electron, Tauri) → render HTML/CSS and use the engine's print-to-PDF. Rust/CLI → **Typst** (embeddable). Python → ReportLab or Qt `QPdfWriter`.
> - **Printing APIs:** WPF `PrintDialog` + `DocumentPaginator`; WinUI 3 `PrintManagerInterop.ShowPrintUIForWindowAsync(hwnd)` + `Microsoft.UI.Xaml.Printing.PrintDocument`; WebView2 `PrintAsync` / `PrintToPdfAsync` / `ShowPrintUI`; Electron `webContents.print()` / `printToPDF()`; Tauri → `window.print()` in the webview.
> - **Paper size follows the user's region:** Letter (8.5×11 in) in the US, Canada and parts of Latin America; A4 (210×297 mm) almost everywhere else, including the UK and EU. Default from the OS/printer, let the user change it, and design layouts that survive both (A4 is narrower and taller).
> - **Embed fonts you're licensed to embed, set PDF metadata (title, author, language), and tag the PDF** if documents go to customers or public bodies: accessibility rules (EAA in the EU, Section 508 in the US, PSBAR in UK public sector) increasingly apply to documents too.

## Use this note when
- Users need invoices, receipts, reports, timesheets, certificates, labels, tickets, character or level sheets out of your app.
- A "Print" button prints a blurry screenshot, cuts off columns, or ignores the printer's paper size.
- You are about to add a PDF library to a paid app and need the licence picture.
- **Read instead:**
  - Opening/saving user documents, recent files, autosave → [[Document Files - Open, Save, Recent Files and Autosave]].
  - Embedding HTML UI in WPF/WinUI 3 → [[WebView2 in WPF and WinUI 3 Apps]].
  - Extracting data from PDFs (OCR, parsing receipts) → [[Document Extraction Pipelines - PDFs, Receipts and Forms]].
  - Metadata stripping before sharing documents → [[Metadata Stripping and Privacy Scrubber Build Guide]].
  - Web-only report export → [[Data Tables, Filters and Dashboards in React]].

## Decision guide

| Situation | Approach |
|---|---|
| Business documents (invoices, reports, statements) from a .NET app | QuestPDF → PDF file → open/print/attach |
| App UI is HTML (WebView2, Electron, Tauri) | Print-specific HTML template + `@media print` CSS → engine print-to-PDF |
| "Print what I see" (a chart, a canvas, a diagram) in WPF | `PrintDialog.PrintVisual` for one page, or render to a high-DPI bitmap/vector and place it in a PDF |
| WYSIWYG editor with page layout (word processor, label designer) | Your own pagination model rendered both to screen and to PDF/printer |
| Long flowing text (manuals, letters) in WPF | `FlowDocument` + `PrintDialog` (built in, no dependency) |
| WinUI 3 must show the modern Windows print dialog with preview | `PrintManagerInterop` + `PrintDocument` (more code, some rough edges) |
| Rust or CLI tool, or templates users can edit | Typst (markup → PDF, embeddable crate) |
| Python desktop tool (PySide6) | `QPdfWriter`/`QPrinter` + `QTextDocument`, or ReportLab |
| Need PDF/A archival or PDF/UA accessibility certified | A library with explicit PDF/A and tagging support (check QuestPDF, iText, commercial SDKs; validate with veraPDF) |
| Avalonia app | No first-party print dialog in Avalonia (**verify** for 12.x): generate PDF, then open it in the default viewer or print via the shell |

## PDF library comparison (2026-12)

| Library | Language | Licence (check before use) | Strengths | Watch out |
|---|---|---|---|---|
| **QuestPDF** 2026.9.2 | C# | Community (free) for individuals, non-profits, OSS, companies < $1M annual gross revenue; Professional/Enterprise paid above | Fluent layout, tables, page headers/footers, automatic pagination, previewer, fast | Set `QuestPDF.Settings.License` explicitly; revenue threshold is per organisation |
| **PDFsharp / MigraDoc** 6.5.0 | C# | NuGet lists **AGPL-3.0-only** for 6.5.0 and 7.0.0-preview-2 (2026-10-14); 6.x before that was MIT | Low-level drawing, editing existing PDFs, MigraDoc document model | AGPL obliges you to release source of apps that use it under AGPL terms unless you get another licence: **verify** the project's licence statement |
| **iText** (Core) | Java/.NET | AGPL or commercial | Very complete: forms, signatures, PDF/A, PDF/UA | Commercial licence for closed-source apps |
| **Syncfusion / Telerik / DevExpress** | .NET | Commercial (Syncfusion has a community licence with eligibility rules) | Reporting designers, viewers | Licence keys in builds; size |
| **PdfPig** | C# | Apache-2.0 | Reading/extracting text from PDFs | Not a layout engine |
| **Windows.Data.Pdf** | WinRT (C#/C++) | Part of Windows | Rendering PDF pages to images (previews, thumbnails) | Read-only |
| **Chromium print-to-PDF** (WebView2, Electron, Puppeteer) | HTML/CSS | Engine licence (BSD-style Chromium) | Use existing web skills; CSS paged media basics | Limited page-break control; fonts must load before printing |
| **Typst** | Rust crate / CLI | Apache-2.0 | Fast, scriptable templates, excellent typography | Learning the Typst language; embedding API changes between versions |
| **ReportLab** | Python | BSD (open-source toolkit); commercial "PLUS" | Mature, charts | Lower-level API |
| **Qt `QPdfWriter` / `QPrinter`** | C++/Python | Qt LGPL/commercial | Same painter for screen and print | Layout is manual unless you use `QTextDocument` |

Package versions checked on NuGet on 2026-12-01. Licences change: PDFsharp's switch is a recent example. Record the licence of every PDF dependency in your third-party notices ([[Open Source, Closed Source and Licences]]; [[Desktop App Release Checklist]] for the release-time check).

## QuestPDF: an invoice in C#

Not run — check before use. .NET 10, `QuestPDF` 2026.9.x.

```csharp
// Reports/InvoiceDocument.cs
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

public sealed record InvoiceLine(string Description, int Quantity, long UnitPriceMinor);
public sealed record Invoice(
    string Number, DateOnly IssueDate, DateOnly DueDate,
    string SellerName, string SellerAddress, string? SellerTaxId,
    string BuyerName, string BuyerAddress,
    string Currency, IReadOnlyList<InvoiceLine> Lines, decimal TaxRate, string TaxLabel);

public sealed class InvoiceDocument : IDocument
{
    private readonly Invoice _inv;
    private readonly PageSize _size;
    private readonly System.Globalization.CultureInfo _culture;

    public InvoiceDocument(Invoice inv, PageSize size, System.Globalization.CultureInfo culture)
        => (_inv, _size, _culture) = (inv, size, culture);

    public DocumentMetadata GetMetadata() => new()
    {
        Title = $"Invoice {_inv.Number}",
        Author = _inv.SellerName,
        Subject = "Invoice",
        Language = _culture.Name,          // helps screen readers pick the right voice
    };

    public DocumentSettings GetSettings() => DocumentSettings.Default;

    string Money(long minor) => (minor / 100m).ToString("C", _culture);

    public void Compose(IDocumentContainer container)
    {
        long subtotal = _inv.Lines.Sum(l => l.Quantity * l.UnitPriceMinor);
        long tax = (long)Math.Round(subtotal * _inv.TaxRate, MidpointRounding.AwayFromZero);

        container.Page(page =>
        {
            page.Size(_size);
            page.Margin(18, Unit.Millimetre);
            page.DefaultTextStyle(t => t.FontSize(10).FontFamily("Inter"));

            page.Header().Row(row =>
            {
                row.RelativeItem().Column(col =>
                {
                    col.Item().Text(_inv.SellerName).FontSize(16).SemiBold();
                    col.Item().Text(_inv.SellerAddress);
                    if (_inv.SellerTaxId is not null) col.Item().Text($"Tax ID: {_inv.SellerTaxId}");
                });
                row.ConstantItem(180).AlignRight().Column(col =>
                {
                    col.Item().Text($"Invoice {_inv.Number}").FontSize(14).SemiBold();
                    col.Item().Text($"Issued: {_inv.IssueDate.ToString("d", _culture)}");
                    col.Item().Text($"Due: {_inv.DueDate.ToString("d", _culture)}");
                });
            });

            page.Content().PaddingVertical(12).Column(col =>
            {
                col.Spacing(12);
                col.Item().Text(t => { t.Span("Bill to: ").SemiBold(); t.Span($"{_inv.BuyerName}, {_inv.BuyerAddress}"); });

                col.Item().Table(table =>
                {
                    table.ColumnsDefinition(c =>
                    {
                        c.RelativeColumn(6);
                        c.RelativeColumn(1);
                        c.RelativeColumn(2);
                        c.RelativeColumn(2);
                    });

                    table.Header(h =>
                    {
                        static IContainer Cell(IContainer c) => c.BorderBottom(1).BorderColor(Colors.Grey.Medium).PaddingVertical(4);
                        h.Cell().Element(Cell).Text("Description").SemiBold();
                        h.Cell().Element(Cell).AlignRight().Text("Qty").SemiBold();
                        h.Cell().Element(Cell).AlignRight().Text("Unit price").SemiBold();
                        h.Cell().Element(Cell).AlignRight().Text("Amount").SemiBold();
                    });

                    foreach (var l in _inv.Lines)
                    {
                        static IContainer Cell(IContainer c) => c.BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).PaddingVertical(4);
                        table.Cell().Element(Cell).Text(l.Description);
                        table.Cell().Element(Cell).AlignRight().Text(l.Quantity.ToString(_culture));
                        table.Cell().Element(Cell).AlignRight().Text(Money(l.UnitPriceMinor));
                        table.Cell().Element(Cell).AlignRight().Text(Money(l.Quantity * l.UnitPriceMinor));
                    }
                });

                col.Item().AlignRight().Width(220).Column(t =>
                {
                    t.Item().Row(r => { r.RelativeItem().Text("Subtotal"); r.AutoItem().Text(Money(subtotal)); });
                    t.Item().Row(r => { r.RelativeItem().Text($"{_inv.TaxLabel} ({_inv.TaxRate:P0})"); r.AutoItem().Text(Money(tax)); });
                    t.Item().BorderTop(1).PaddingTop(4).Row(r =>
                    {
                        r.RelativeItem().Text("Total").SemiBold();
                        r.AutoItem().Text(Money(subtotal + tax)).SemiBold();
                    });
                });
            });

            page.Footer().AlignCenter().Text(t =>
            {
                t.Span("Page ");
                t.CurrentPageNumber();
                t.Span(" of ");
                t.TotalPages();
            });
        });
    }
}
```

```csharp
// Program start-up (once)
QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community; // only if you qualify
// Register a bundled font you have the right to embed
QuestPDF.Drawing.FontManager.RegisterFont(File.OpenRead(Path.Combine(AppContext.BaseDirectory, "Fonts", "Inter-Regular.ttf")));

// Export
var size = RegionInfo.CurrentRegion.IsMetric ? PageSizes.A4 : PageSizes.Letter;
new InvoiceDocument(invoice, size, CultureInfo.CurrentCulture).GeneratePdf(outputPath);
```

- `RegionInfo.IsMetric` is a reasonable default for paper size (US → Letter; UK, EU → A4). Better: read the default printer's paper size if printing, and remember the user's choice.
- Generate off the UI thread (`await Task.Run(() => doc.GeneratePdf(path))`) for long reports.
- **Snapshot test** the output: render to images (QuestPDF can generate images) and compare, or compare extracted text with PdfPig ([[Snapshot Testing with Verify]]).
- QuestPDF has a live **Companion/Previewer** app for designing layouts (**verify** current tooling name).

## Printing a PDF you generated

Windows has no single "print this PDF silently" API that works everywhere. Options:

| Option | How | Notes |
|---|---|---|
| Open in the default viewer and let the user print | `Process.Start(new ProcessStartInfo(path) { UseShellExecute = true })` | Simplest, always works; user sees a preview |
| Shell "print" verb | `new ProcessStartInfo(path) { Verb = "print", UseShellExecute = true }` | Depends on the default PDF app supporting the verb (Edge does not register it on all systems: **unverified**) |
| Render pages with `Windows.Data.Pdf` and print them yourself | Render each `PdfPage` to a bitmap at printer DPI and print via WPF/WinUI | Full control; bitmaps are large; text not selectable on paper (fine) |
| WebView2 `PrintAsync` with the PDF loaded | Load the PDF in WebView2 (built-in PDF viewer) and call print | Works if you already ship WebView2 |
| Commercial PDF viewer/printing SDK | Pdfium-based SDKs | Licence cost; best fidelity and silent printing |

### Rendering PDF pages for preview or printing (Windows.Data.Pdf)

Not run — check before use. Works in .NET 10 apps targeting a Windows TFM (`net10.0-windows10.0.19041.0`).

```csharp
using Windows.Data.Pdf;
using Windows.Storage;
using Windows.Storage.Streams;

public static async Task<List<byte[]>> RenderPdfPagesAsPngAsync(string path, uint widthPx)
{
    var file = await StorageFile.GetFileFromPathAsync(path);
    var pdf = await PdfDocument.LoadFromFileAsync(file);
    var pages = new List<byte[]>();
    for (uint i = 0; i < pdf.PageCount; i++)
    {
        using var page = pdf.GetPage(i);
        using var stream = new InMemoryRandomAccessStream();
        await page.RenderToStreamAsync(stream, new PdfPageRenderOptions { DestinationWidth = widthPx });
        var bytes = new byte[stream.Size];
        await stream.ReadAsync(bytes.AsBuffer(), (uint)stream.Size, InputStreamOptions.None);
        pages.Add(bytes);
    }
    return pages;
}
```

Use 150–200 DPI equivalents for on-screen preview thumbnails and the printer's DPI (often 300–600) for printing; at 600 DPI an A4 page is about 4960×7016 px (≈140 MB as raw BGRA), so render and print one page at a time.

## WPF printing

### Flowing documents (letters, reports) with FlowDocument

Not run — check before use.

```csharp
using System.Printing;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Media;

public static class WpfPrint
{
    public static void PrintReport(string title, IEnumerable<(string Label, string Value)> rows)
    {
        var dlg = new PrintDialog { UserPageRangeEnabled = true };
        if (dlg.ShowDialog() != true) return;

        var doc = new FlowDocument
        {
            PageWidth = dlg.PrintableAreaWidth,
            PageHeight = dlg.PrintableAreaHeight,
            PagePadding = new Thickness(48),          // 0.5 inch at 96 DIPs per inch
            ColumnWidth = double.PositiveInfinity,    // one column, not the default newspaper columns
            FontFamily = new FontFamily("Segoe UI"),
            FontSize = 12,
        };
        doc.Blocks.Add(new Paragraph(new Run(title)) { FontSize = 20, FontWeight = FontWeights.SemiBold });

        var table = new Table { CellSpacing = 0 };
        table.Columns.Add(new TableColumn { Width = new GridLength(2, GridUnitType.Star) });
        table.Columns.Add(new TableColumn { Width = new GridLength(1, GridUnitType.Star) });
        var group = new TableRowGroup();
        foreach (var (label, value) in rows)
        {
            var row = new TableRow();
            row.Cells.Add(new TableCell(new Paragraph(new Run(label))) { Padding = new Thickness(0, 2, 8, 2) });
            row.Cells.Add(new TableCell(new Paragraph(new Run(value)) { TextAlignment = TextAlignment.Right }));
            group.Rows.Add(row);
        }
        table.RowGroups.Add(group);
        doc.Blocks.Add(table);

        IDocumentPaginatorSource src = doc;
        dlg.PrintDocument(src.DocumentPaginator, title);   // title shows in the print queue
    }
}
```

- WPF units are DIPs (1/96 inch). `PrintableAreaWidth/Height` come from the selected printer and paper.
- `ColumnWidth` defaults to a narrow value that makes newspaper-style columns: set it to infinity.
- For headers/footers and page numbers, wrap the paginator in a custom `DocumentPaginator` that draws them on each `DocumentPage` (or use QuestPDF instead).

### Printing a visual (chart, canvas)

`dlg.PrintVisual(visual, "Chart")` prints one page at the visual's size. Scale it to the printable area first with a `ViewBox` or `LayoutTransform`, and render vector content (WPF shapes, not a screenshot bitmap) so it stays sharp. For anything multi-page, use a paginator or a PDF.

### Print preview in WPF

`DocumentViewer` displays a `FixedDocument`. Convert a `FlowDocument` by paginating into an `XpsDocument` in memory, or show PDF page images from `Windows.Data.Pdf` in an `ItemsControl` (works for any PDF-first pipeline).

## WinUI 3 printing

WinUI 3 (Windows App SDK 2.x) uses the WinRT print system through **interop with a window handle**. Microsoft's pattern: get the HWND with `WinRT.Interop.WindowNative.GetWindowHandle(window)`, register `PrintTaskRequested` via `PrintManagerInterop.GetForWindow(hwnd)`, build pages in `Microsoft.UI.Xaml.Printing.PrintDocument`, and show the dialog with `PrintManagerInterop.ShowPrintUIForWindowAsync(hwnd)`.

Not run — check before use. Known rough edges: preview page rendering must happen on the UI thread; elements must be in a visual tree (an off-screen `Canvas` that you add pages to); some vendor reporting tools still fall back to the Win32 print dialog in WinUI 3 (**verify** current state in Windows App SDK 2.7).

```csharp
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Printing;
using Windows.Graphics.Printing;

public sealed class WinUiPrinter
{
    private readonly Window _window;
    private readonly Func<IReadOnlyList<UIElement>> _buildPages; // each element sized to the page
    private PrintDocument? _doc;
    private IPrintDocumentSource? _source;
    private IReadOnlyList<UIElement> _pages = [];

    public WinUiPrinter(Window window, Func<IReadOnlyList<UIElement>> buildPages)
        => (_window, _buildPages) = (window, buildPages);

    public async Task ShowAsync()
    {
        var hwnd = WinRT.Interop.WindowNative.GetWindowHandle(_window);
        var manager = PrintManagerInterop.GetForWindow(hwnd);
        manager.PrintTaskRequested += OnPrintTaskRequested;

        _doc = new PrintDocument();
        _source = _doc.DocumentSource;
        _doc.Paginate += (_, e) => { _pages = _buildPages(); _doc!.SetPreviewPageCount(_pages.Count, PreviewPageCountType.Final); };
        _doc.GetPreviewPage += (_, e) => _doc!.SetPreviewPage(e.PageNumber, _pages[e.PageNumber - 1]);
        _doc.AddPages += (_, e) => { foreach (var p in _pages) _doc!.AddPage(p); _doc!.AddPagesComplete(); };

        try { await PrintManagerInterop.ShowPrintUIForWindowAsync(hwnd); }
        finally { manager.PrintTaskRequested -= OnPrintTaskRequested; }
    }

    private void OnPrintTaskRequested(PrintManager sender, PrintTaskRequestedEventArgs args)
    {
        var task = args.Request.CreatePrintTask("Report", req => req.SetSource(_source));
        task.Options.MediaSize = PrintMediaSize.Default; // printer default (A4 or Letter)
        task.Completed += (_, e) =>
        {
            if (e.Completion == PrintTaskCompletion.Failed) { /* log and show an InfoBar */ }
        };
    }
}
```

If this feels heavy, the PDF-first route (QuestPDF → open in viewer) is a perfectly good WinUI 3 answer.

## WebView2, Electron and Tauri

### WebView2 (WPF/WinUI 3 hybrid apps)

Not run — check before use. `CoreWebView2.PrintToPdfAsync`, `PrintAsync` and `ShowPrintUI` exist in current WebView2 SDKs (Microsoft.Web.WebView2 1.0.x).

```csharp
public static async Task ExportHtmlToPdfAsync(Microsoft.Web.WebView2.Wpf.WebView2 webView, string html, string outPath, bool letter)
{
    await webView.EnsureCoreWebView2Async();
    var tcs = new TaskCompletionSource();
    void Done(object? s, Microsoft.Web.WebView2.Core.CoreWebView2NavigationCompletedEventArgs e) => tcs.TrySetResult();
    webView.CoreWebView2.NavigationCompleted += Done;
    webView.CoreWebView2.NavigateToString(html);  // or a virtual-host URL for templates with assets
    await tcs.Task;
    webView.CoreWebView2.NavigationCompleted -= Done;

    // wait for web fonts before printing
    await webView.CoreWebView2.ExecuteScriptAsync("document.fonts.ready.then(() => true)");

    var settings = webView.CoreWebView2.Environment.CreatePrintSettings();
    settings.PageWidth = letter ? 8.5 : 8.27;     // inches
    settings.PageHeight = letter ? 11 : 11.69;
    settings.MarginTop = settings.MarginBottom = 0.6;
    settings.MarginLeft = settings.MarginRight = 0.6;
    settings.ShouldPrintBackgrounds = true;
    settings.ShouldPrintHeaderAndFooter = false;   // no URL/date in the corners

    bool ok = await webView.CoreWebView2.PrintToPdfAsync(outPath, settings);
    if (!ok) throw new InvalidOperationException("PDF export failed");
}
```

For a print dialog with preview: `webView.CoreWebView2.ShowPrintUI(CoreWebView2PrintDialogKind.Browser)` (Edge-style preview) or `.System` (Windows dialog). Use a **hidden, dedicated WebView2** for exports so the user's current view isn't navigated away ([[WebView2 in WPF and WinUI 3 Apps]] covers sharing one environment).

### Print CSS that works in Chromium

```css
@page { size: A4; margin: 16mm; }              /* overridden by printer settings in dialogs */
@media print {
  nav, .toolbar, .no-print { display: none !important; }
  body { font: 10pt/1.4 "Inter", system-ui, sans-serif; color: #000; }
  table { width: 100%; border-collapse: collapse; }
  thead { display: table-header-group; }        /* repeat table headers on each page */
  tr, img, figure { break-inside: avoid; }
  h2, h3 { break-after: avoid; }
  .page-break { break-before: page; }
  a[href^="http"]::after { content: " (" attr(href) ")"; font-size: 8pt; }
}
```

Chromium does not support CSS paged-media margin boxes for running headers (`@top-center`) in all versions (**verify**); use the engine's header/footer templates (Electron `printToPDF` options, Puppeteer) or a fixed-position element.

### Electron

Not run — check before use. Electron 45.

```ts
// main.ts: export the current report window to PDF
import { BrowserWindow, dialog, ipcMain, app } from 'electron';
import { writeFile } from 'node:fs/promises';

ipcMain.handle('report:export-pdf', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return { ok: false };
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: 'report.pdf',
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (canceled || !filePath) return { ok: false };

  const locale = app.getLocaleCountryCode(); // e.g. 'US', 'GB'
  const pdf = await event.sender.printToPDF({
    pageSize: ['US', 'CA', 'MX', 'PH'].includes(locale) ? 'Letter' : 'A4',
    printBackground: true,
    margins: { top: 0.6, bottom: 0.6, left: 0.6, right: 0.6 }, // inches
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: '<div style="font-size:8px;width:100%;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    generateTaggedPDF: true, // accessible structure (verify option availability in Electron 45)
  });
  await writeFile(filePath, pdf);
  return { ok: true, filePath };
});

ipcMain.handle('report:print', async (event) => {
  return new Promise(resolve => {
    event.sender.print({ silent: false, printBackground: true }, (success, reason) => resolve({ success, reason }));
  });
});
```

Expose these through the preload's `contextBridge` with fixed channel names ([[IPC and Background Workers]]); never let the renderer pass a file path to write.

### Tauri 2

- **Print:** call `window.print()` in the webview. WebView2 (Windows) shows its print UI; WKWebView (macOS) and WebKitGTK (Linux) behave differently (macOS needs the print panel via native code in some versions: **verify** for Tauri 2.12).
- **PDF export:** there is no cross-platform webview print-to-PDF API in Tauri core (**verify** for plugins). Reliable options: generate the PDF in Rust (Typst as a library, `printpdf`, or `genpdf`) from your data, or on Windows call WebView2's `PrintToPdf` through the `with_webview` platform handle.
- Save with the dialog plugin (`@tauri-apps/plugin-dialog` `save()`), write with a Rust command that validates the path.

## Python (PySide6)

Not run — check before use.

```python
from PySide6.QtGui import QPdfWriter, QPageSize, QPageLayout, QTextDocument
from PySide6.QtCore import QMarginsF, QLocale

def export_html_to_pdf(html: str, path: str) -> None:
    writer = QPdfWriter(path)
    letter_countries = {QLocale.Country.UnitedStates, QLocale.Country.Canada}
    size = QPageSize.Letter if QLocale.system().territory() in letter_countries else QPageSize.A4
    writer.setPageSize(QPageSize(size))
    writer.setPageMargins(QMarginsF(15, 15, 15, 15), QPageLayout.Unit.Millimeter)
    writer.setResolution(300)
    writer.setTitle("Report")
    doc = QTextDocument()
    doc.setHtml(html)                       # QTextDocument supports a subset of HTML/CSS
    doc.setPageSize(writer.pageLayout().paintRectPixels(writer.resolution()).size().toSizeF())
    doc.print_(writer)
```

`QPrintDialog` + `QPrinter` prints the same document; see [[Python Desktop Apps with PySide6]].

## Paper, units and fonts

| Topic | Rule |
|---|---|
| Paper default | Letter: US, Canada, Mexico, Philippines and some others; A4: UK, EU, most of the world. Use the printer's default when printing; the region default when exporting |
| Designing for both | Keep content within 8.27 in width (A4) and 10.5 in height (Letter minus) to be safe; or reflow per size |
| Units | WPF DIPs (1/96 in); PDF points (1/72 in); WebView2 settings in inches; QuestPDF any unit |
| Margins | At least 10 mm / 0.4 in: many printers can't print to the edge |
| Fonts | Bundle fonts whose licence allows embedding (OFL fonts like Inter, Noto); subset to keep files small; Noto families for non-Latin scripts |
| Colour | Assume black-and-white printing; don't encode meaning in colour only |
| Numbers and dates | Format with the document's culture, not the developer's |
| Right-to-left | Libraries vary; test Arabic/Hebrew layouts if you localise ([[Localisation for Desktop Apps]]) |

## Accessible and archival PDFs

| Need | What it means | How |
|---|---|---|
| **Tagged PDF / PDF/UA** | Structure tree (headings, tables, reading order), alt text, document language and title | Choose a generator with tagging (Chromium `generateTaggedPDF`, iText, commercial SDKs; QuestPDF accessibility support **unverified**); validate with PAC (PDF Accessibility Checker) or veraPDF |
| **PDF/A** (archival) | Embedded fonts, no external dependencies, colour profiles | Libraries with PDF/A conformance options; validate with veraPDF |
| **Regional context** | EU: European Accessibility Act (applies from 2025-06-28 to many consumer products/services, including e-commerce documents); US: Section 508 for federal procurement; UK: PSBAR for public-sector bodies | Tag PDFs sent to customers; offer an HTML version where possible |

See [[Accessibility for Desktop Apps]] for the app side.

## Security and privacy

- Don't render untrusted HTML into the export WebView with script enabled; build templates from data, escape everything.
- Strip internal paths, usernames and machine names from PDF metadata (`Producer`, `Creator` fields are fine; author from settings, not `Environment.UserName`, unless the user chose it).
- Generated PDFs with personal data (invoices, payslips): save to a location the user chooses; don't leave copies in `%TEMP%` (delete after printing).
- Electron/Tauri: validate save paths in the main/Rust side; never accept a path from the renderer.

## Checklist
- [ ] One layout pipeline for PDF and print; output snapshot-tested.
- [ ] PDF library licence checked and recorded (QuestPDF revenue threshold; PDFsharp AGPL from 6.5.0).
- [ ] Paper size from printer/region, user-selectable, layout tested on A4 and Letter.
- [ ] Fonts bundled, embedding allowed, non-Latin scripts tested if localised.
- [ ] Page numbers "Page X of Y", repeated table headers, no split rows.
- [ ] Generation off the UI thread with progress and cancel for long reports.
- [ ] Metadata: title, language, author from settings; no machine/user leakage.
- [ ] Tagged PDF if documents go to customers or public bodies; validated.
- [ ] Temp files cleaned up; saves go where the user chose.
- [ ] Print dialog cancel, printer offline and "Microsoft Print to PDF" paths tested.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Fidelity | Same output in preview, PDF and on paper; text sharp at 600 DPI; nothing cut off on A4 or Letter |
| Speed | A 10-page report exports in under 2 seconds; UI stays responsive with a progress indicator for long ones |
| Correctness | Totals, dates and currency formatted for the document's locale; page numbers correct |
| Accessibility | PDFs have title, language, headings and table structure; pass an automated checker |
| Licensing | Every PDF dependency's licence is compatible with how the app is sold |
| UX | "Export PDF" remembers last folder and paper size; "Print" shows a preview |

## Worked example: invoices in a WPF freelancer time-tracking tool (QuestPDF)

**Context:** a paid WPF (.NET 10, WPF-UI) time tracker sold to freelancers in the UK, EU and US needs invoices.

1. **Library and licence:** QuestPDF with the Community licence while the business is under $1M revenue; a reminder in the release checklist to revisit. PDFsharp was considered for merging attachments but skipped because of the AGPL listing.
2. **Model:** `Invoice` record from tracked time; amounts in minor units; currency from the client profile.
3. **Regional fields:** UK: VAT number and "VAT" label, VAT shown at 20% only if registered; EU: seller and buyer VAT IDs and a "Reverse charge" note for B2B cross-border; US: no VAT, optional sales tax line, "Tax ID/EIN" field left optional. Labels come from resx ([[Localisation for Desktop Apps]]). These are layout features, not tax advice; the user enters their own rates.
4. **Paper:** A4 for UK/EU users, Letter for US/Canada, overridable in Settings → Documents.
5. **Flow:** Invoices page → "Export PDF" (save dialog, last folder remembered) → "Open folder" link in an InfoBar. "Print" opens the PDF in the default viewer.
6. **Preview:** a side panel shows page 1 rendered with `Windows.Data.Pdf` at 150 DPI, regenerated 300 ms after edits stop.
7. **Tests:** Verify snapshot of extracted text (PdfPig) for three fixture invoices, one per region; a page-count test for a 60-line invoice (header repeats).
8. **Accessibility:** metadata title and language set; tagged-PDF support of the library checked before advertising "accessible invoices".

## Worked example 2: weekly report export in an Electron SaaS desktop client

**Context:** a project-management SaaS ships an Electron 45 desktop client. Managers want a printable weekly report with charts.

1. **Template:** a dedicated `/print/weekly?week=2026-W48` route in the renderer with print CSS; charts render as SVG (crisp in PDF). The route waits for data and `document.fonts.ready`, then sets `window.__READY__ = true`.
2. **Export:** a hidden `BrowserWindow` loads the route, the main process polls `__READY__`, then `printToPDF` with region-based page size, footer page numbers and tagged PDF; result saved via `showSaveDialog`.
3. **Print:** the same hidden window's `webContents.print()` with the system dialog.
4. **Server alternative:** the web app also needs PDFs (emailed weekly), so the same template is rendered server-side with headless Chromium (Puppeteer/Playwright); the desktop export uses the server endpoint when online and the local pipeline offline, keeping one template.
5. **Security:** the hidden window has `contextIsolation`, no Node integration, and only loads the app's own origin ([[WebView2 in WPF and WinUI 3 Apps]] and the Electron sections in [[Cross-Platform Desktop Frameworks Compared]] list the hardening flags).
6. **Edge case:** a 40-row table split a row across pages; fixed with `tr { break-inside: avoid; }` and `thead { display: table-header-group; }`.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Printing a screenshot of the window | Generate a vector layout (PDF or paginator) sized to the page |
| Using `PrintVisual` for multi-page content | Paginator or PDF pipeline |
| Hard-coding A4 (or Letter) | Printer/region default + user choice |
| Forgetting `ColumnWidth` on `FlowDocument` | Set to `double.PositiveInfinity` |
| Adding PDFsharp/iText to a closed-source paid app without reading the licence | Check AGPL/commercial terms; prefer a compatible licence |
| Not setting `QuestPDF.Settings.License` | Set it explicitly and confirm eligibility |
| Printing before web fonts load | Await `document.fonts.ready` |
| Navigating the user's visible WebView2 to the export template | Use a hidden, dedicated WebView2/BrowserWindow |
| Letting the renderer choose the output path in Electron/Tauri | Save dialog in main/Rust; validate |
| Generating on the UI thread | Background task with progress |
| Leaving temp PDFs with personal data in `%TEMP%` | Delete after printing; save only where the user chose |

## FAQ

**Can I print silently (no dialog) to the default printer?** WPF: create a `PrintDialog` and call `PrintDocument` without `ShowDialog()` (uses the default queue). Electron: `print({ silent: true })`. Kiosk/POS apps often need this; for normal apps always show the dialog.

**How do I print receipts on thermal printers?** Thermal receipt printers usually take ESC/POS commands over USB/serial/network rather than page layouts; use an ESC/POS library and the printer's width (58/80 mm).

**Labels (Avery-style sheets)?** Lay out a grid in your PDF matching the sheet's exact measurements; print at 100% scale ("Actual size"), and warn users to turn off "Fit to page".

**Why is my printout slightly smaller than designed?** The print dialog or viewer applied "Fit to printable area". Tell users to print at 100%, or design within printable margins.

**Should I use XPS?** No for new work. XPS is legacy; PDF is universal.

**How do I add a digital signature to a PDF?** Libraries such as iText or commercial SDKs support PAdES signatures; this needs a certificate and careful handling. Not covered here.

## Pitfalls
- **DPI confusion:** WPF DIPs vs printer DPI vs PDF points; convert explicitly.
- **Licence drift:** a dependency's licence changing in a minor version (PDFsharp 6.5.0 on NuGet). Pin versions and review licences on upgrade.
- **Huge files:** embedding full fonts or full-resolution photos; subset fonts and downscale images to ~200–300 DPI at print size.
- **Thread affinity:** WinUI 3 print pages are UI elements; build them on the UI thread.
- **Locale mistakes:** printing "1,234.56" in a German invoice or a US date format in the UK.
- **Long tables:** row splits and missing repeated headers.

## Unverified / changes fast
- QuestPDF 2026.9.2 and Community-licence threshold ($1M) from NuGet on 2026-12-01; licence terms on QuestPDF's site not re-read in full.
- PDFsharp 6.5.0 licence shown as AGPL-3.0-only on NuGet (2026-10-14), with 7.0.0-preview-1 (2026-03) showing MIT: **verify** the project's own licence statement before relying on either.
- WinUI 3 printing quirks in Windows App SDK 2.7: from community reports, **unverified**.
- Electron `printToPDF` `generateTaggedPDF` option and CSS margin-box support in current Chromium: **verify**.
- Tauri 2.12 printing/PDF behaviour on macOS and Linux: **verify**.
- QuestPDF tagged-PDF/PDF/UA support: **unverified**.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — desktop apps with print/export features.
- [[Official Documentation Directory]] — WPF printing, WinUI printing, WebView2 and Electron APIs.
- QuestPDF docs: https://www.questpdf.com/
- Typst: https://typst.app/docs/
- veraPDF (PDF/A and PDF/UA validation): https://verapdf.org/
- PAC PDF Accessibility Checker: https://pac.pdf-accessibility.org/

## Sources
- https://www.nuget.org/packages/QuestPDF — 2026.9.2, Community licence under $1M annual gross revenue (checked 2026-12-01)
- https://api.nuget.org/v3/registration5-semver1/pdfsharp/index.json — 6.5.0 AGPL-3.0-only (2026-10-14), 7.0.0-preview-1 MIT (2026-03-24), 7.0.0-preview-2 AGPL (2026-10-14) (checked 2026-12-01)
- https://www.nuget.org/packages/PDFsharp — 6.5.0 target frameworks incl. .NET 10 (checked 2026-12-01)
- https://learn.microsoft.com/en-us/windows/uwp/devices-sensors/print-from-your-app — WinRT print flow; WinUI 3 desktop uses `PrintManagerInterop` with an HWND (search result summary, 2026-12-01)
- https://learn.microsoft.com/en-us/microsoft-edge/webview2/ — `PrintToPdfAsync`, `PrintAsync`, `ShowPrintUI` (general knowledge; not re-fetched 2026-12)
- https://www.electronjs.org/docs/latest/api/web-contents — `print`, `printToPDF` (general knowledge; not re-fetched 2026-12)

## Related
- [[Desktop App Engineering MOC]]
- [[Document Files - Open, Save, Recent Files and Autosave]] · [[WebView2 in WPF and WinUI 3 Apps]] · [[Large Lists, Virtualisation and Data Grids in Desktop Apps]]
- [[Localisation for Desktop Apps]] · [[Accessibility for Desktop Apps]] · [[Python Desktop Apps with PySide6]]
- [[IPC and Background Workers]] · [[Cross-Platform Desktop Frameworks Compared]] · [[Snapshot Testing with Verify]]
- [[Document Extraction Pipelines - PDFs, Receipts and Forms]] · [[Metadata Stripping and Privacy Scrubber Build Guide]]
