---
created: 2026-12-01
updated: 2026-12-01
tags: [security, privacy, metadata, exif, gps, images, pdf, office, uploads]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How to build a metadata scrubber or add metadata stripping to any upload path: what hides in JPEG, HEIC, PNG, WebP, video, PDF and Office files (GPS, serial numbers, author names, embedded thumbnails, tracked changes), lossless removal vs re-encoding, keeping orientation and colour profiles, platform photo-picker behaviour, verification tests, with a lossless C# JPEG/PNG stripper, a Python Office scrubber and a TypeScript upload pipeline."
use-when: ["building a privacy app that removes EXIF/GPS and document metadata before sharing", "stripping metadata from user uploads in a web/SaaS app, Discord bot, game community site or mobile app", "deciding between lossless metadata removal and re-encoding", "checking that a photo or document a product publishes does not leak location, device or author data", "reviewing AI-written upload code that forgets orientation, thumbnails or HEIC"]
stack: [csharp, dotnet, python, pillow, typescript, nodejs, sharp, exiftool, mat2, android, ios]
level: intermediate
verified: 2026-12-01
---

# Metadata Stripping and Privacy Scrubber Build Guide

Files carry more than their visible content. A phone photo can include GPS coordinates to a few metres, the exact capture time, the phone model and lens serial number, and a small embedded thumbnail of the original crop. A Word file can include the author's full name, their organisation, every reviewer's comment and deleted text in tracked changes. A PDF exported from a redacted document can still contain the text under black boxes. A metadata scrubber removes this before sharing; a good upload pipeline does it automatically.

> [!summary] TL;DR
> - **Re-encode when you can, strip losslessly when you must.** Re-encoding an image (decode pixels, encode new file) drops everything except what you write back. Lossless stripping (remove metadata segments, keep compressed data) keeps quality but must know every container's hiding places.
> - **Always handle orientation first.** EXIF orientation tells viewers to rotate the image. Strip it without rotating the pixels and portraits turn sideways. Either rotate pixels then drop the tag, or keep a minimal EXIF block with orientation only.
> - **Keep the colour profile** (ICC) or wide-gamut photos look washed out. It is not personal data in practice.
> - Hiding places people miss: **embedded EXIF thumbnails**, **XMP** (APP1 in JPEG, `iTXt` in PNG, boxes in HEIC/MP4), **IPTC/Photoshop APP13**, **MakerNotes**, **MPF** secondary images, **HEIC/AVIF** metadata items, **video `udta`/`©xyz` location atoms**, **PDF Info dictionary, XMP and incremental-update history**, **Office `docProps`, comments, tracked changes, custom XML and `rsid` ids**.
> - Tools (checked 2026-12-01): **ExifTool 13.64** (read/write everything, Perl, GPL/Artistic), **mat2 0.15.0** (Python, LGPL-3.0, many formats), **Pillow 13.0.0**, **sharp 0.35.6** (Node; drops metadata unless you ask to keep it), **MetadataExtractor 2.9.3** (.NET, read-only), **SixLabors.ImageSharp 4.1.4** (check its licence for commercial use), **pikepdf 10.18.3** (PDF).
> - **Verify with a second tool.** A test that runs ExifTool (or exifr / MetadataExtractor) on the output and asserts "no GPS, no serial, no author" is the definition of done.

## Use this note when

- You are building a privacy tool that cleans photos, videos or documents before sharing (desktop, mobile, browser extension, CLI).
- Your app accepts uploads (profile photos, marketplace listings, bug-report screenshots, Discord bot image commands, community-site galleries, Roblox group or game-site assets) and republishes them.
- You publish files yourself (store screenshots, press kits, PDFs) and want them clean.
- **Read instead:** camera capture and upload flows on mobile → [[Camera, Photos and Media Uploads in Mobile Apps]]; storage and CDNs for processed files → [[File Storage and CDNs]]; personal-data duties → [[GDPR and Data Protection for Small Apps]]; other privacy-tool ideas → [[Other Security and Privacy App Ideas]].

## 1. What metadata exists, by format

| Format | Containers / blocks | Sensitive fields | Notes |
|---|---|---|---|
| JPEG | APP0 (JFIF), **APP1 (EXIF, XMP)**, APP2 (ICC profile, **MPF**), APP13 (IPTC / Photoshop IRB), APP14 (Adobe), COM | GPS, DateTimeOriginal, Make/Model, BodySerialNumber, LensSerialNumber, OwnerName, Software, **embedded thumbnail (IFD1)**, MakerNotes (often contain serials and face data), XMP history, IPTC creator/contact | MPF holds extra images (depth map, preview); APP14 is needed for CMYK/YCCK colour |
| HEIC / HEIF / AVIF | ISO BMFF `meta` box with `Exif` and `mime` (XMP) items, `iref`, thumbnails as separate items | Same EXIF fields, depth maps, auxiliary images (portrait mode matte) | Lossless editing is hard; convert to JPEG/WebP or re-encode |
| PNG | `tEXt`, `zTXt`, `iTXt` (XMP), `eXIf`, `tIME` | Software, author, comments, EXIF block | Keep `IHDR`, `PLTE`, `tRNS`, `IDAT`, `IEND`, colour chunks (`iCCP`, `sRGB`, `gAMA`, `cHRM`), `pHYs` |
| WebP | RIFF `EXIF`, `XMP ` chunks, flags in `VP8X` | EXIF/XMP | When removing chunks, update the `VP8X` flags and the RIFF size |
| GIF | Comment and application extensions | Comments, XMP in app extension | Rarely sensitive, but strip comments |
| MP4 / MOV | `moov/udta`, `meta`, Apple `©xyz` (ISO 6709 location), `com.apple.quicktime.location.ISO6709`, `make`, `model`, creation time | Location, device, creation time | Remux with ffmpeg `-map_metadata -1` plus stream-level metadata; check with ExifTool afterwards |
| MP3 / audio | ID3v1/v2, Vorbis comments | Encoder, comments, artwork | Strip unless the user wants tags |
| PDF | `/Info` dictionary, XMP metadata stream, **incremental updates** (old objects remain), annotations, attachments, form fields, JavaScript, hidden layers (OCG) | Author, Creator tool, file paths, earlier revisions, redacted text under rectangles | Rewrite the whole file (no incremental save); real redaction removes content streams |
| DOCX / XLSX / PPTX (OOXML zip) | `docProps/core.xml`, `docProps/app.xml`, `docProps/custom.xml`, `word/comments.xml`, `w:ins`/`w:del` tracked changes, `w:rsid*` ids, `customXml/`, embedded objects, thumbnails | Author, LastModifiedBy, Company, Manager, template path, revision count, total edit time, deleted text, comment authors | Accept or reject tracked changes before sharing; remove comments; embedded images carry their own EXIF |
| ODT / ODS | `meta.xml`, `settings.xml`, change tracking | Same as OOXML | Same approach |
| Screenshots | Usually clean, but some tools add EXIF or PNG text with software, user name or window titles | Window titles, file paths in `tEXt` | Strip anyway |

## 2. Lossless strip vs re-encode

| | Lossless strip | Re-encode |
|---|---|---|
| Image quality | Unchanged | Small loss (JPEG q 85–90 is usually invisible) |
| Completeness | Only as good as your parser's knowledge of the format | Everything not written back is gone, including unknown blocks |
| Speed | Fast (copy bytes) | Decode + encode cost; memory for large images |
| Risk | Missing a hiding place; leaving MPF images | Decoder bugs on hostile files (run in a sandbox or a worker, keep libraries patched) |
| Hidden steganography / watermark in pixels | Kept | Mostly kept (pixel-level marks survive re-encoding) |
| Best for | Desktop privacy tools where users care about quality; archival | Upload pipelines (profile photos, listings), thumbnails, anything resized anyway |

Rule of thumb: **upload pipelines re-encode** (you are resizing anyway); **privacy tools offer both**, lossless by default for JPEG/PNG, re-encode for HEIC and formats you do not parse.

### Decision guide

| Situation | Do |
|---|---|
| Web/SaaS user uploads images | Decode with sharp/Pillow/ImageSharp → auto-orient → resize → re-encode to WebP/AVIF/JPEG without metadata → verify |
| Discord bot posts user images | Same as uploads; never re-post the original attachment URL if privacy matters (Discord's own handling of EXIF on its CDN is **unverified** and may change) |
| Desktop "clean before sharing" tool | Lossless strip JPEG/PNG/WebP; re-encode HEIC; ExifTool for exotic formats (bundled, licence check) |
| Mobile "share without location" | Use the platform's location-stripping options first (section 5), then strip in-app before upload |
| PDFs | pikepdf/qpdf full rewrite + remove Info/XMP + optionally flatten; for redaction use a real redaction tool, then verify by text extraction |
| Office documents | Remove `docProps` personal fields, comments, `customXml`; reject the user if tracked changes exist and let them accept/reject in Office |
| Video | ffmpeg remux with metadata removed (container and streams), then verify; re-encode if you also transcode |

## 3. Orientation and colour: the two things you must keep

**Orientation.** EXIF tag `0x0112` has values 1–8. Phones usually store pixels in sensor orientation and set 6 (rotate 90° clockwise) for portrait shots. Options:

1. Rotate/flip the pixels according to the tag, then drop all EXIF (re-encode path). sharp: `.rotate()` with no arguments; Pillow: `ImageOps.exif_transpose`; ImageSharp: `AutoOrient()`.
2. Keep a **minimal EXIF** block containing only Orientation (lossless path). The C# stripper below does this.

**Colour.** Keep the ICC profile (JPEG APP2 `ICC_PROFILE`, PNG `iCCP`). Display-P3 photos from phones look dull if treated as sRGB. Alternatively convert pixels to sRGB during re-encode and embed the small sRGB profile.

## 4. Building the scrubber

### 4.1 Architecture

```mermaid
flowchart LR
    In[File in] --> Sniff[Sniff real type by magic bytes]
    Sniff -->|JPEG/PNG/WebP| Lossless[Lossless stripper]
    Sniff -->|HEIC/AVIF/unknown image| Reencode[Decode + re-encode]
    Sniff -->|PDF| Pdf[Full rewrite, drop Info/XMP]
    Sniff -->|DOCX/XLSX/PPTX| Ooxml[Zip rewrite, scrub parts]
    Sniff -->|MP4/MOV| Video[ffmpeg remux, drop metadata]
    Lossless --> Verify[Verify with second parser]
    Reencode --> Verify
    Pdf --> Verify
    Ooxml --> Verify
    Video --> Verify
    Verify -->|clean| Out[Write new file, never overwrite original by default]
    Verify -->|still has GPS/author| Fail[Report and refuse]
```

### 4.2 Rules for any scrubber

- **Sniff by magic bytes**, not file extension (`FF D8 FF` JPEG, `89 50 4E 47` PNG, `RIFF....WEBP`, `....ftypheic`, `%PDF-`, `PK\x03\x04` for OOXML).
- **Bound everything**: segment lengths, chunk counts, decompressed sizes (zip bombs in OOXML, decompression bombs in PNG). Pillow raises `DecompressionBombError` above about 179 million pixels by default; keep a cap.
- **Write to a new file**, then atomically rename; keep the original unless the user opts in to replace it.
- **Preserve what the user wants**: some people want capture date kept; offer presets ("Remove location only", "Remove everything").
- **Show what was found**: a before/after list builds trust ("Removed: GPS location, phone model, 1 embedded thumbnail, author name").
- **Verify with a different parser** than the one that stripped.
- **Treat files as hostile**: parsers have CVEs (libwebp CVE-2023-4863 was exploited in the wild). Keep image libraries updated; in servers, process in a separate worker with memory and time limits.

## 5. Platform behaviour (check on your target OS versions)

| Platform | What the OS does | What you still need to do |
|---|---|---|
| Android | Apps without `ACCESS_MEDIA_LOCATION` get photos with location redacted from MediaStore (Android 10+). The system **Photo Picker** returns images that may have location removed (**unverified** exact behaviour per version) | Strip anyway before upload; never request `ACCESS_MEDIA_LOCATION` unless the feature needs it |
| iOS / iPadOS | `PHPickerViewController` gives a copy; the share sheet has "Options → Location" to exclude location (iOS 13+). Images can still include device model and time | Strip in-app; for HEIC re-encode to JPEG or strip with ImageIO (`CGImageDestinationAddImageFromSource` with `kCGImageMetadataShouldExcludeGPS`) |
| Web | `<input type=file>` gives the original bytes | Strip on the client (canvas re-encode or a JS library) **and** on the server |
| Windows | Explorer "Remove Properties and Personal Information" removes some fields; Office "Inspect Document" | Desktop tools can call ExifTool or own parsers |
| macOS | Preview can remove location ("Tools → Show Location Info → Remove") | Same |

Canvas re-encoding in the browser drops EXIF, but browsers now honour orientation when drawing (`image-orientation: from-image` default since 2020), so drawing to canvas bakes the rotation in. Test on Safari and Chrome.

## 6. Code: lossless JPEG and PNG stripper (C# / .NET 10, BCL only)

Ran on 2026-12-01 (.NET SDK 10.0.404, `net10.0`) against JPEGs and a PNG generated by Pillow 13.0.0 with GPS, Make/Model, an IPTC-style APP13, a comment and PNG `tEXt`/`iTXt`: output kept APP0, ICC, orientation 6 and pixel data, and Pillow plus a byte scan found no GPS, Make, comment or text chunks. See the test notes after the code.

```csharp
// MetadataStripper.cs — lossless JPEG + PNG metadata removal. net10.0, no packages.
using System.Buffers.Binary;
using System.Text;

public sealed record StripReport(List<string> Removed, ushort? KeptOrientation);

public static class MetadataStripper
{
    public static (byte[] Output, StripReport Report) Strip(ReadOnlySpan<byte> input)
    {
        if (input.Length >= 3 && input[0] == 0xFF && input[1] == 0xD8 && input[2] == 0xFF) return StripJpeg(input);
        if (input.Length >= 8 && input[..8].SequenceEqual(PngSig)) return StripPng(input);
        throw new NotSupportedException("Only JPEG and PNG are handled losslessly; re-encode other formats.");
    }

    // ---------------- JPEG ----------------
    private static (byte[], StripReport) StripJpeg(ReadOnlySpan<byte> src)
    {
        var removed = new List<string>();
        ushort? orientation = null;
        using var outMs = new MemoryStream(src.Length);
        outMs.Write(src[..2]);                       // SOI
        int pos = 2;
        bool wroteOrientation = false;

        while (pos < src.Length)
        {
            if (src[pos] != 0xFF) throw new InvalidDataException($"Expected marker at {pos}");
            // Skip fill bytes (0xFF 0xFF ...).
            int m = pos + 1;
            while (m < src.Length && src[m] == 0xFF) m++;
            if (m >= src.Length) throw new InvalidDataException("Truncated marker");
            byte marker = src[m];
            pos = m + 1;

            if (marker == 0xD9) { outMs.WriteByte(0xFF); outMs.WriteByte(0xD9); break; }    // EOI
            if (marker is >= 0xD0 and <= 0xD7 or 0x01)                                     // RSTn/TEM: no length
            { outMs.WriteByte(0xFF); outMs.WriteByte(marker); continue; }

            if (pos + 2 > src.Length) throw new InvalidDataException("Truncated length");
            int len = BinaryPrimitives.ReadUInt16BigEndian(src.Slice(pos, 2));
            if (len < 2 || pos + len > src.Length) throw new InvalidDataException("Bad segment length");
            ReadOnlySpan<byte> payload = src.Slice(pos + 2, len - 2);
            ReadOnlySpan<byte> whole = src.Slice(m - 1, len + 2);   // 0xFF, marker, length, payload

            if (marker == 0xDA)                       // SOS: copy header + entropy data + rest verbatim
            {
                if (!wroteOrientation && orientation is ushort o && o != 1)
                { WriteMinimalExif(outMs, o); wroteOrientation = true; }
                outMs.Write(src[(m - 1)..]);
                break;
            }

            bool keep;
            switch (marker)
            {
                case 0xE0: keep = true; break;                                  // APP0 JFIF/JFXX
                case 0xE1:                                                      // APP1: EXIF or XMP
                    if (StartsWith(payload, "Exif\0\0"u8))
                    { orientation ??= ReadOrientation(payload[6..]); removed.Add("EXIF (APP1)"); }
                    else if (StartsWith(payload, "http://ns.adobe.com/xap/1.0/\0"u8)) removed.Add("XMP (APP1)");
                    else if (StartsWith(payload, "http://ns.adobe.com/xmp/extension/\0"u8)) removed.Add("Extended XMP (APP1)");
                    else removed.Add("Unknown APP1");
                    keep = false; break;
                case 0xE2:                                                      // APP2: keep ICC only
                    keep = StartsWith(payload, "ICC_PROFILE\0"u8);
                    if (!keep) removed.Add(StartsWith(payload, "MPF\0"u8) ? "MPF secondary images (APP2)" : "Unknown APP2");
                    break;
                case 0xED: removed.Add("IPTC / Photoshop (APP13)"); keep = false; break;
                case 0xEE: keep = StartsWith(payload, "Adobe"u8); if (!keep) removed.Add("Unknown APP14"); break;
                case 0xFE: removed.Add("Comment (COM)"); keep = false; break;
                case >= 0xE3 and <= 0xEF: removed.Add($"APP{marker - 0xE0}"); keep = false; break;
                default: keep = true; break;                                    // DQT, SOFn, DHT, DRI, etc.
            }
            if (keep) outMs.Write(whole);
            pos += len;
        }
        return (outMs.ToArray(), new StripReport(removed, orientation));
    }

    private static bool StartsWith(ReadOnlySpan<byte> s, ReadOnlySpan<byte> prefix) => s.Length >= prefix.Length && s[..prefix.Length].SequenceEqual(prefix);

    /// Reads tag 0x0112 from IFD0 of a TIFF structure; returns null if absent or malformed.
    private static ushort? ReadOrientation(ReadOnlySpan<byte> tiff)
    {
        if (tiff.Length < 8) return null;
        bool le = tiff[0] == (byte)'I' && tiff[1] == (byte)'I';
        bool be = tiff[0] == (byte)'M' && tiff[1] == (byte)'M';
        if (!le && !be) return null;
        uint ifd = U32(tiff, 4, le);
        if (ifd > tiff.Length - 2) return null;
        int count = U16(tiff, (int)ifd, le);
        for (int i = 0; i < count; i++)
        {
            int e = (int)ifd + 2 + i * 12;
            if (e + 12 > tiff.Length) return null;
            if (U16(tiff, e, le) == 0x0112 && U16(tiff, e + 2, le) == 3)
            {
                ushort v = U16(tiff, e + 8, le);
                return v is >= 1 and <= 8 ? v : null;
            }
        }
        return null;
    }

    private static ushort U16(ReadOnlySpan<byte> s, int o, bool le) =>
        le ? BinaryPrimitives.ReadUInt16LittleEndian(s.Slice(o, 2)) : BinaryPrimitives.ReadUInt16BigEndian(s.Slice(o, 2));
    private static uint U32(ReadOnlySpan<byte> s, int o, bool le) =>
        le ? BinaryPrimitives.ReadUInt32LittleEndian(s.Slice(o, 4)) : BinaryPrimitives.ReadUInt32BigEndian(s.Slice(o, 4));

    /// APP1 with "Exif\0\0" + big-endian TIFF header + IFD0 holding only Orientation.
    private static void WriteMinimalExif(Stream s, ushort orientation)
    {
        Span<byte> b = stackalloc byte[2 + 2 + 6 + 8 + 2 + 12 + 4];
        int p = 0;
        b[p++] = 0xFF; b[p++] = 0xE1;
        BinaryPrimitives.WriteUInt16BigEndian(b[p..], (ushort)(b.Length - 2)); p += 2;
        "Exif\0\0"u8.CopyTo(b[p..]); p += 6;
        "MM\0*"u8.CopyTo(b[p..]); p += 4;
        BinaryPrimitives.WriteUInt32BigEndian(b[p..], 8); p += 4;           // IFD0 offset
        BinaryPrimitives.WriteUInt16BigEndian(b[p..], 1); p += 2;           // one entry
        BinaryPrimitives.WriteUInt16BigEndian(b[p..], 0x0112); p += 2;      // Orientation
        BinaryPrimitives.WriteUInt16BigEndian(b[p..], 3); p += 2;           // SHORT
        BinaryPrimitives.WriteUInt32BigEndian(b[p..], 1); p += 4;           // count
        BinaryPrimitives.WriteUInt16BigEndian(b[p..], orientation); p += 2; // value (left-justified)
        b[p++] = 0; b[p++] = 0;
        BinaryPrimitives.WriteUInt32BigEndian(b[p..], 0); p += 4;           // no next IFD (no thumbnail)
        s.Write(b);
    }

    // ---------------- PNG ----------------
    private static readonly byte[] PngSig = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    private static readonly HashSet<string> PngKeep =
        ["IHDR", "PLTE", "IDAT", "IEND", "tRNS", "cHRM", "gAMA", "iCCP", "sBIT", "sRGB", "cICP", "mDCV", "cLLI",
         "bKGD", "hIST", "pHYs", "sPLT", "acTL", "fcTL", "fdAT"];

    private static (byte[], StripReport) StripPng(ReadOnlySpan<byte> src)
    {
        var removed = new List<string>();
        using var outMs = new MemoryStream(src.Length);
        outMs.Write(PngSig);
        int pos = 8;
        while (pos + 12 <= src.Length)
        {
            uint len = BinaryPrimitives.ReadUInt32BigEndian(src.Slice(pos, 4));
            if (len > int.MaxValue || pos + 12 + (long)len > src.Length) throw new InvalidDataException("Bad PNG chunk length");
            string type = Encoding.ASCII.GetString(src.Slice(pos + 4, 4));
            int total = 12 + (int)len;
            if (PngKeep.Contains(type)) outMs.Write(src.Slice(pos, total));    // CRC copied unchanged
            else removed.Add($"PNG {type}");
            pos += total;
            if (type == "IEND") break;
        }
        // Note: a PNG eXIf chunk may hold orientation; browsers apply it. If you remove eXIf from an
        // oriented PNG, rotate the pixels first (re-encode path).
        return (outMs.ToArray(), new StripReport(removed, null));
    }
}
```

What the test did (Python, Pillow 13.0.0, then the C# stripper):

1. Pillow wrote a 64×48 JPEG with EXIF Orientation 6, Make, Model, GPS latitude/longitude, an embedded ICC profile and a JPEG comment, and a synthetic APP13 segment was inserted.
2. The stripper's output reopened in Pillow with the same pixel size; `getexif()` had exactly one tag (`0x0112 = 6`); GPS IFD empty; no comment; ICC profile present.
3. A PNG with `tEXt` (Author) and `iTXt` chunks came back with only `IHDR`, `IDAT`, `IEND`.

Add to your own suite: a real phone JPEG with MakerNotes and MPF, CMYK JPEG with APP14, a truncated file (must throw, not hang), a JPEG with a 0-length segment, and fuzzing of `Strip` ([[Fuzzing the Vault Parser]] shows the harness pattern).

## 7. Code: scrub Office (OOXML) documents (Python, standard library only)

Ran on 2026-12-01 (Python 3.15.0) against a hand-built `.docx`-shaped zip with `docProps/core.xml` (creator, lastModifiedBy), `docProps/app.xml` (Company, Manager, TotalTime), `docProps/custom.xml`, `word/comments.xml` and `rsid` attributes: the personal elements were removed, the custom-properties and comments parts and their `[Content_Types].xml` / `.rels` entries were dropped, `rsid` attributes were gone, and a copy with a `<w:ins>` tracked change was refused with a `ValueError`. Not tested on real Word-saved files.

```python
# scrub_ooxml.py — remove personal metadata from .docx/.xlsx/.pptx without Office installed.
# Refuses files with tracked changes (the user must accept/reject them in Office first).
import re
import sys
import zipfile
from pathlib import Path

MAX_TOTAL_UNCOMPRESSED = 512 * 1024 * 1024   # zip-bomb guard
DROP_PARTS = re.compile(r"^(docProps/custom\.xml|docProps/thumbnail\.\w+|customXml/.*|word/people\.xml)$")
CORE_FIELDS = ["dc:creator", "cp:lastModifiedBy", "cp:keywords", "dc:description", "dc:subject",
               "dc:title", "cp:category", "cp:contentStatus", "cp:lastPrinted", "cp:revision"]
APP_FIELDS = ["Company", "Manager", "TotalTime", "Template", "HyperlinkBase"]
TRACKED = re.compile(rb"<w:(ins|del|moveFrom|moveTo)\b")
RSID_ATTR = re.compile(rb'\sw:rsid\w*="[0-9A-Fa-f]+"')
RSIDS_BLOCK = re.compile(rb"<w:rsids>.*?</w:rsids>", re.S)

def blank_elements(xml: bytes, names: list[str]) -> bytes:
    for n in names:
        tag = re.escape(n.encode())
        xml = re.sub(rb"<" + tag + rb"(\s[^>]*)?>.*?</" + tag + rb">", b"", xml, flags=re.S)
        xml = re.sub(rb"<" + tag + rb"(\s[^>]*)?/>", b"", xml)
    return xml

def scrub(src: Path, dst: Path) -> list[str]:
    report: list[str] = []
    with zipfile.ZipFile(src) as zin:
        total = sum(i.file_size for i in zin.infolist())
        if total > MAX_TOTAL_UNCOMPRESSED:
            raise ValueError("archive too large when uncompressed")
        names = zin.namelist()
        for n in names:
            if n.startswith("word/") and n.endswith(".xml") and TRACKED.search(zin.read(n)):
                raise ValueError(f"tracked changes in {n}: accept or reject them in Office first")
        with zipfile.ZipFile(dst, "w", compression=zipfile.ZIP_DEFLATED) as zout:
            for info in zin.infolist():
                name = info.filename
                data = zin.read(name)
                if DROP_PARTS.match(name):
                    report.append(f"removed part {name}")
                    continue
                if name == "docProps/core.xml":
                    data = blank_elements(data, CORE_FIELDS); report.append("cleared core properties")
                elif name == "docProps/app.xml":
                    data = blank_elements(data, APP_FIELDS); report.append("cleared app properties")
                elif name == "word/comments.xml" or name.startswith(("word/commentsExtended", "word/commentsIds",
                                                                      "xl/comments", "ppt/comments")):
                    report.append(f"removed comments part {name}")
                    continue
                elif name.endswith(".xml") and name.startswith("word/"):
                    new = RSID_ATTR.sub(b"", data)
                    new = RSIDS_BLOCK.sub(b"", new)
                    if new != data:
                        report.append(f"removed rsid ids in {name}")
                    data = new
                elif name == "[Content_Types].xml":
                    data = re.sub(rb'<Override PartName="/(docProps/custom\.xml|word/comments\w*\.xml|word/people\.xml)"[^>]*/>',
                                  b"", data)
                elif name.endswith(".rels"):
                    data = re.sub(rb'<Relationship [^>]*Target="[^"]*(custom\.xml|comments\w*\.xml|people\.xml|thumbnail\.\w+)"[^>]*/>',
                                  b"", data)
                zinfo = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))   # no real timestamps
                zinfo.compress_type = zipfile.ZIP_DEFLATED
                zout.writestr(zinfo, data)
    return report

if __name__ == "__main__":
    for line in scrub(Path(sys.argv[1]), Path(sys.argv[2])):
        print(line)
```

Limits: embedded images inside `word/media/` keep their own EXIF (run the image stripper on them); regex edits assume well-formed Office XML (use `lxml` for production); this removes comments without removing their anchors in `document.xml` (Word opens such files, but verify on your Office versions).

## 8. What great looks like

- [ ] Real type detected from magic bytes; unknown types refused or re-encoded, never passed through.
- [ ] Orientation baked into pixels or kept as the only EXIF tag; ICC profile kept.
- [ ] EXIF thumbnails, MPF images, XMP, IPTC, MakerNotes, comments removed.
- [ ] HEIC/AVIF handled by re-encoding; video by remux with container and stream metadata removed.
- [ ] PDFs fully rewritten; redaction verified by text extraction.
- [ ] Office files: personal properties, comments, custom XML and `rsid` ids removed; tracked changes block the scrub.
- [ ] Output verified by a second parser in automated tests; CI fixture set includes real phone photos.
- [ ] Bounded parsing; decompression-bomb limits; image libraries kept patched; server processing in an isolated worker.
- [ ] Before/after report shown to the user; original kept unless the user opts in.
- [ ] Upload pipelines strip on the server even when the client also strips.

## Worked example 1: a desktop "Clean before sharing" tool (Windows, C#)

A tray or Explorer context-menu tool: right-click photos → "Share clean copy". Flow:

1. Context-menu verb (see [[Windows Shell Extensions and Context Menus Build Guide]]) passes file paths to the app.
2. For each file: sniff type → JPEG/PNG through `MetadataStripper` → HEIC through WIC decode + JPEG encode (Windows HEIF extension needed) → others refused with a message.
3. Write `name (clean).jpg` next to the original via temp file + `File.Move`.
4. Verify with **MetadataExtractor 2.9.3** (read-only, separate parser): fail the item if any GPS directory, Make/Model or XMP remains.
5. Show the report ("3 photos cleaned: removed GPS location ×3, phone model ×3, 2 embedded previews"), copy clean files to the clipboard as a file drop list for pasting into chat apps.

Not run — check before use.

```csharp
// Verify.cs — second-parser check with MetadataExtractor (NuGet MetadataExtractor 2.9.x).
using MetadataExtractor;
using MetadataExtractor.Formats.Exif;
using MetadataExtractor.Formats.Xmp;
using MetadataExtractor.Formats.Iptc;

public static class CleanCheck
{
    public static List<string> Problems(string path)
    {
        var problems = new List<string>();
        foreach (var dir in ImageMetadataReader.ReadMetadata(path))
        {
            switch (dir)
            {
                case GpsDirectory g when g.TagCount > 0: problems.Add("GPS"); break;
                case ExifIfd0Directory ifd0:
                    foreach (var t in ifd0.Tags)
                        if (t.Type != ExifDirectoryBase.TagOrientation) problems.Add($"IFD0 {t.Name}");
                    break;
                case ExifSubIfdDirectory sub when sub.TagCount > 0: problems.Add("EXIF SubIFD"); break;
                case ExifThumbnailDirectory: problems.Add("EXIF thumbnail"); break;
                case XmpDirectory: problems.Add("XMP"); break;
                case IptcDirectory: problems.Add("IPTC"); break;
            }
        }
        return problems;
    }
}
```

Product notes: free for single files, paid for batch folders and video; market on "nothing leaves your PC". See [[Selling a Security App]] for honest privacy claims.

## Worked example 2: upload pipeline for a web/SaaS app or Discord bot (TypeScript + sharp)

A marketplace or community site (or a Discord bot that re-hosts images on its own dashboard) accepts photos. Requirements: no location or device data ever published, correct orientation, bounded resource use.

Not run — check before use. Versions on npm 2026-12-01: sharp 0.35.6, exifr 7.1.3.

```ts
// image-ingest.ts — Node 22+, sharp 0.35.x. Call from a worker/queue, not the request thread.
import sharp from "sharp";
import exifr from "exifr";

const MAX_INPUT_BYTES = 20 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;          // ~40 MP
const OUTPUT_LONG_EDGE = 2048;

export async function ingestImage(input: Buffer): Promise<{ webp: Buffer; width: number; height: number }> {
  if (input.length > MAX_INPUT_BYTES) throw new Error("file too large");

  const img = sharp(input, { limitInputPixels: MAX_PIXELS, failOn: "error" });
  const meta = await img.metadata();
  const allowed = new Set(["jpeg", "png", "webp", "heif", "avif", "gif"]);
  if (!meta.format || !allowed.has(meta.format)) throw new Error(`unsupported format ${meta.format}`);

  // .rotate() with no args applies EXIF orientation to the pixels.
  // sharp writes no EXIF/XMP/IPTC unless .withMetadata()/.keepMetadata()/.keepExif() is called,
  // so do NOT call those here. keepIccProfile() would keep the ICC; instead convert to sRGB.
  const { data, info } = await img
    .rotate()
    .resize({ width: OUTPUT_LONG_EDGE, height: OUTPUT_LONG_EDGE, fit: "inside", withoutEnlargement: true })
    .toColourspace("srgb")
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  await assertClean(data);
  return { webp: data, width: info.width, height: info.height };
}

async function assertClean(buf: Buffer) {
  // Second parser: exifr. Any GPS, device or XMP data means a bug; fail closed.
  const parsed = await exifr.parse(buf, { gps: true, exif: true, xmp: true, iptc: true, tiff: true });
  if (parsed && Object.keys(parsed).length > 0) {
    throw new Error(`metadata survived: ${Object.keys(parsed).slice(0, 10).join(", ")}`);
  }
}
```

Test with fixtures (Vitest, see [[Testing TypeScript, Python and Rust Code]]): a portrait phone JPEG with orientation 6 must come out taller than wide; a JPEG with GPS must produce no `latitude` from `exifr.gps`; a 30,000 × 30,000 PNG must be rejected by `limitInputPixels`; a `.jpg` file that is really a PDF must be rejected.

For the Discord bot variant: download the attachment with a size cap from Discord's CDN, run `ingestImage`, upload the clean copy to your own storage, and post that. Do not re-post the original attachment URL.

## Common AI mistakes

| AI-generated mistake | Why it is wrong | Fix |
|---|---|---|
| `sharp(input).withMetadata().toBuffer()` "to keep quality" | `withMetadata` keeps EXIF including GPS | Omit it; use `rotate()` + optional `keepIccProfile()` |
| Strips EXIF without rotating | Portrait photos appear sideways | Rotate pixels first or keep orientation only |
| Deletes only the GPS IFD | Device model, serials, thumbnail with original crop remain | Remove all EXIF; keep orientation only |
| Trusts the file extension | `photo.jpg` is a HEIC or a PDF | Magic-byte sniffing |
| Leaves APP2 MPF | Secondary images (previews, depth maps) remain | Keep APP2 only when it is `ICC_PROFILE` |
| Saves PDFs incrementally after removing Info | Old objects remain in the file | Full rewrite (qpdf/pikepdf `save` without incremental) |
| Draws black rectangles over PDF text and calls it redaction | Text is still there | Real redaction and text-extraction check |
| Strips client-side only | Attackers and old clients send originals | Strip on the server too |
| Processes uploads on the request thread with no pixel limit | Decompression bombs exhaust memory | Worker + `limitInputPixels` / Pillow bomb limit |
| Uses ImageSharp in a commercial closed-source product without checking the licence | Six Labors Split License requires a paid licence above a revenue threshold (**unverified** current threshold) | Check licence or use another library |

## FAQ

**Is EXIF location really precise?** Phone GPS is typically accurate to a few metres outdoors. Location in shared photos has been used to find people's homes. Treat it as sensitive personal data.

**Does stripping change the image quality?** Lossless stripping does not. Re-encoding at high quality is visually lossless for most uses.

**Should I keep the capture date?** Offer it as an option. Default for public sharing: remove.

**Do social platforms strip metadata for me?** Many large platforms strip EXIF from public images, but behaviour varies and changes; some keep originals on their servers. Do not rely on it for your users.

**What about pixel watermarks and steganography?** Metadata tools do not remove information encoded in pixels (camera sensor noise fingerprints, invisible watermarks, C2PA manifests are a separate box). C2PA content credentials are metadata you may want to **keep** on purpose for provenance; decide per product.

**How do I test PDFs?** After processing, run text extraction (pdftotext or pikepdf) and search for redacted strings; check `/Info` and XMP are absent; check the file has a single `%%EOF` (no incremental updates).

## Pitfalls

| Pitfall | Fix |
|---|---|
| CMYK JPEG colours wrong after stripping | Keep APP14 Adobe segment |
| PNG removal of `eXIf` changes orientation in browsers | Rotate pixels first for oriented PNGs |
| HEIC decode missing on Windows without the HEIF extension | Detect and explain; or bundle a decoder with licence checked |
| Video still has location in a stream-level tag | Remove stream metadata too and verify with ExifTool |
| Office embedded images keep GPS | Run the image stripper on `word/media/*` |
| Zip slip or zip bomb in OOXML | Never extract to disk by entry name; cap uncompressed totals |
| Scrubber overwrites the original and crashes midway | Temp file + atomic rename |
| Large batch blocks the UI | Background queue with progress and cancel |

## Unverified / changes fast

- Versions read on 2026-12-01: ExifTool 13.64 (exiftool.org/ver.txt), mat2 0.15.0 and Pillow 13.0.0 and pikepdf 10.18.3 (PyPI), sharp 0.35.6 and exifr 7.1.3 (npm), MetadataExtractor 2.9.3 and SixLabors.ImageSharp 4.1.4 (NuGet).
- Android Photo Picker location handling per Android version; iOS share-sheet location option details; ImageIO key names.
- Discord and other platforms' current EXIF handling on uploaded images.
- ImageSharp Split License revenue threshold; mat2 supported-format list for 0.15.
- The MetadataExtractor directory class names and the TypeScript pipeline have not been run; sharp's `failOn` and colourspace method names should be checked against 0.35 docs.

## Real-world references

- Mobile photo capture and upload flows: [[Camera, Photos and Media Uploads in Mobile Apps]].
- Storage, CDNs and image transforms: [[File Storage and CDNs]].
- Python automation recipes (Pillow batch jobs): [[Cookbook - Python Automation Recipes]].
- Privacy law basics: [[GDPR and Data Protection for Small Apps]].

## Sources

- ExifTool current version: https://exiftool.org/ver.txt — 13.64 checked 2026-12-01; tag reference https://exiftool.org/TagNames/ — not re-fetched.
- mat2: https://0xacab.org/jvoisin/mat2 and https://pypi.org/project/mat2/ — 0.15.0 checked 2026-12-01.
- sharp output options (metadata dropped by default, `withMetadata`, `keepExif`, `keepIccProfile`): https://sharp.pixelplumbing.com/api-output — not re-fetched; version from npm 2026-12-01.
- Pillow `ImageOps.exif_transpose` and decompression bomb limit: https://pillow.readthedocs.io — not re-fetched; 13.0.0 ran locally.
- JPEG marker and EXIF/TIFF layout: CIPA DC-008 (Exif 2.3x/3.0) and ITU-T T.81 — not re-fetched.
- PNG chunk list: W3C PNG Specification (Third Edition) — not re-fetched.
- Android scoped storage and `ACCESS_MEDIA_LOCATION`: https://developer.android.com/training/data-storage/shared/media — not re-fetched.

## Related

- [[Other Security and Privacy App Ideas]] — the metadata stripper idea in the platform table
- [[Camera, Photos and Media Uploads in Mobile Apps]] · [[File Storage and CDNs]]
- [[End-to-End Encrypted Messaging Build Guide]] — strip before encrypting attachments
- [[Fuzzing the Vault Parser]] — fuzz your format parsers
- [[Security Code Review Checklist - Apps That Hold Secrets]] · [[Selling a Security App]]
- [[GDPR and Data Protection for Small Apps]] · [[Security Apps MOC]]
