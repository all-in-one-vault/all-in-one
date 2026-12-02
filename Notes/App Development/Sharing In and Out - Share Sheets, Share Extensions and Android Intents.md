---
created: 2026-12-01
updated: 2026-12-01
tags: [app-dev, mobile, sharing, share-sheet, share-extension, intents, deep-links, expo, flutter]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "How a mobile app shares content out (system share sheet, files, images, links with rich previews, invite links) and receives content in (iOS Share Extension, Android ACTION_SEND intent filters, Direct Share targets), with App Group hand-off, file size and memory limits, security checks on received data, and complete Expo SDK 58 (expo-sharing, expo-share-intent 9), Flutter (share_plus 13, receive_sharing_intent), SwiftUI and Kotlin code."
use-when: ["adding a Share button for text, links, images or exported files", "making the app appear in other apps' share sheets (save a link, import a photo or PDF)", "building invite or referral links that open the right screen and show a nice preview", "handling shared files safely (size, type, malicious content)", "debugging a share extension that crashes or never shows up"]
stack: [expo, react-native, expo-sharing, expo-share-intent, flutter, share_plus, receive_sharing_intent, swiftui, kotlin]
level: intermediate
verified: 2026-12-01
---

# Sharing In and Out - Share Sheets, Share Extensions and Android Intents

> [!summary] TL;DR
> - **Sharing out is easy and almost always worth it:** use the system share sheet (`Share.share` / `expo-sharing` 58.0.24 for files / Flutter `share_plus` 13.3.1 / SwiftUI `ShareLink` / Android `Intent.createChooser`). Never build your own grid of social icons; the system sheet already knows the user's apps and contacts.
> - **Share links, not files, when the content lives on your server.** A link with Open Graph tags (`og:title`, `og:image`) shows a rich preview in Messages, WhatsApp, Discord and Slack, and opens your app via Universal Links / App Links. Files are for content that only exists on the device (exports, photos, PDFs).
> - **Receiving shares** needs a native piece on each OS: an iOS **Share Extension** (separate process, strict memory limit, talks to the app through an **App Group**), and an Android **`ACTION_SEND` / `ACTION_SEND_MULTIPLE` intent filter** on an activity. In Expo, **`expo-share-intent`** 9.0.0 (Expo SDK 58) adds both via a config plugin and redirects into the main app; in Flutter, `receive_sharing_intent` 1.9.0 does the same job.
> - **Treat everything shared in as untrusted input:** check MIME type by content (magic bytes), cap size, copy into your sandbox, strip metadata if you re-upload, and never execute or render received HTML directly.
> - **Keep the extension tiny:** iOS share extensions run with a tight memory budget (historically about 120 MB, **unverified** for iOS 26). Do the minimum (save the item to the App Group, maybe let the user pick a folder), then let the main app or a background upload finish the work.

## Use this note when
- Users ask "how do I send this to someone?" or "how do I save this link/photo into your app from Safari/Chrome/Photos?"
- You want invites, referrals or shared lists to open the right screen with a nice preview.
- A share extension crashes, doesn't appear, or the main app never receives the item.
- **Read instead:**
  - Universal Links / App Links setup files and routing → [[Push Notifications and Deep Links]].
  - Uploading the received photos/files (resize, EXIF strip, presigned uploads) → [[Camera, Photos and Media Uploads in Mobile Apps]].
  - Background uploads that survive the app closing → [[Background Work on iOS and Android]].
  - Desktop clipboard and drag-and-drop formats → [[Clipboard and Drag-and-Drop Data Exchange in Desktop Apps]].
  - Web Share API and PWAs → [[PWAs and Installable Web Apps]].
  - Viral loops and referral rewards → [[Retention Onboarding and Push]].

## Decision guide

| You want to… | Use |
|---|---|
| Share a piece of text or a URL | RN `Share.share({ message, url })`, Flutter `SharePlus.instance.share(ShareParams(text:))`, SwiftUI `ShareLink(item: url)`, Android `ACTION_SEND` + `text/plain` |
| Share an image or exported file (PDF, CSV, ZIP) | Write it to a cache file, then `expo-sharing` `shareAsync(uri, { mimeType, UTI })`, Flutter `ShareParams(files: [XFile(path)])`, SwiftUI `ShareLink(item: fileURL)` / `Transferable`, Android `FileProvider` URI + `EXTRA_STREAM` |
| Share content stored on your server (a list, a post, a profile) | A **https link** with OG tags + Universal/App Links; fall back to the web page |
| Invite someone to a team/game/group | Single-use or expiring invite link with a token; preview without leaking private data ([[Push Notifications and Deep Links]] has a SaaS invite example) |
| Let users save links/images from other apps into yours | iOS Share Extension + Android intent filter (`expo-share-intent` / `receive_sharing_intent` / native) |
| Let other apps open files of your type (e.g. `.gpx`, `.myformat`) | iOS document types (`CFBundleDocumentTypes` + UTType declarations); Android `ACTION_VIEW` intent filter with MIME/path patterns |
| Show your app's contacts as share targets (like messaging apps) | iOS: donate `INSendMessageIntent` (communication); Android: **sharing shortcuts** (Direct Share) via `ShortcutManagerCompat` |
| Copy to clipboard | `expo-clipboard` / Flutter `Clipboard.setData`; mark sensitive data and expire it ([[App Security Basics]]) |

## Sharing out

### Expo SDK 58 / React Native

- `Share.share` (React Native core) shares text and URLs. On iOS `url` is a separate field; on Android only `message` is used, so put the URL in the message too.
- `expo-sharing` (58.0.24) opens the share sheet for a **local file URI**. Write the file first with `expo-file-system`.

Not run — check before use.

```tsx
// src/share/shareOut.ts
import { Platform, Share } from 'react-native';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

export async function shareListLink(list: { id: string; title: string }) {
  const url = `https://lists.example.com/l/${list.id}`;
  await Share.share(
    Platform.select({
      ios: { url, message: `${list.title}` },                // iOS shows the link preview from url
      default: { message: `${list.title}\n${url}` },          // Android only reads message
    })!,
    { dialogTitle: 'Share list', subject: list.title },      // subject used by email targets
  );
}

export async function shareCsvExport(rows: string[][], fileName = 'export.csv') {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing not available on this device');
  const csv = rows.map(r => r.map(cell => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write('﻿' + csv); // BOM so Excel opens UTF-8 correctly
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    UTI: 'public.comma-separated-values-text',
    dialogTitle: 'Export',
  });
}
```

Notes:
- On iPad the share sheet is a popover and needs an anchor; RN's `Share.share` handles it via the `anchor` option (iOS) for a specific view (**verify** option name for RN 0.88).
- Note from the Expo SDK 58 change list: `File.write()` became async in SDK 58 ([[Mobile Frameworks]] records the breaking changes); `await` it if your version returns a promise.
- Clean up cache files later; the OS may also purge them.

### Flutter (share_plus 13.3.1)

Not run — check before use. `share_plus` moved to a `SharePlus.instance.share(ShareParams(...))` API in recent majors (the older static `Share.share` was deprecated; **verify** for 13.x).

```dart
// lib/share/share_out.dart
import 'dart:io';
import 'package:flutter/widgets.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';

Future<void> shareListLink(BuildContext context, String id, String title) async {
  final box = context.findRenderObject() as RenderBox?;
  await SharePlus.instance.share(ShareParams(
    text: '$title\nhttps://lists.example.com/l/$id',
    subject: title,
    // required on iPad: where the popover points
    sharePositionOrigin: box == null ? null : box.localToGlobal(Offset.zero) & box.size,
  ));
}

Future<ShareResult> sharePdf(BuildContext context, List<int> bytes, String name) async {
  final dir = await getTemporaryDirectory();
  final file = File('${dir.path}/$name');
  await file.writeAsBytes(bytes, flush: true);
  return SharePlus.instance.share(ShareParams(
    files: [XFile(file.path, mimeType: 'application/pdf')],
    title: name,
  ));
}
```

`ShareResult.status` tells you `success`, `dismissed` or `unavailable` (Android often reports `unavailable` because the chooser doesn't return a result; don't build logic on it there).

### SwiftUI and Android native

Not run — check before use.

```swift
// SwiftUI: share a link and a generated image (iOS 16+)
import SwiftUI
import UniformTypeIdentifiers

struct ScoreCard: Transferable {
    let image: Image
    let caption: String
    static var transferRepresentation: some TransferRepresentation {
        ProxyRepresentation(exporting: \.image)
    }
}

struct ShareButtons: View {
    let listURL = URL(string: "https://lists.example.com/l/abc123")!
    let card: ScoreCard
    var body: some View {
        HStack {
            ShareLink(item: listURL, subject: Text("Weekend packing list")) {
                Label("Share list", systemImage: "square.and.arrow.up")
            }
            ShareLink(item: card, preview: SharePreview(card.caption, image: card.image))
        }
    }
}
```

```kotlin
// Android: share a file from cache via FileProvider
fun shareFile(context: Context, file: File, mime: String) {
    val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
    val send = Intent(Intent.ACTION_SEND).apply {
        type = mime
        putExtra(Intent.EXTRA_STREAM, uri)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    context.startActivity(Intent.createChooser(send, "Share"))
}
```

```xml
<!-- AndroidManifest.xml -->
<provider
    android:name="androidx.core.content.FileProvider"
    android:authorities="${applicationId}.fileprovider"
    android:exported="false"
    android:grantUriPermissions="true">
    <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/file_paths" />
</provider>
<!-- res/xml/file_paths.xml -->
<paths><cache-path name="shared" path="shared/" /></paths>
```

Never share `file://` URIs on Android (blocked since Android 7 with `FileUriExposedException`); always use a `content://` URI from `FileProvider`.

### Rich link previews (Open Graph)

When a link is pasted into Messages, WhatsApp, Discord, Slack, Teams or X, their servers (or the device) fetch the page and read meta tags. Your share page should return them **server-side** (not injected by client JavaScript):

```html
<meta property="og:title" content="Weekend packing list" />
<meta property="og:description" content="12 items · shared by Sam" />
<meta property="og:image" content="https://lists.example.com/og/abc123.png" />
<meta property="og:url" content="https://lists.example.com/l/abc123" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="apple-itunes-app" content="app-id=YOUR_APP_ID, app-argument=https://lists.example.com/l/abc123" />
```

- Image 1200×630 px, under about 5 MB, served over HTTPS without auth.
- Generate per-item images server-side (for example Next.js `ImageResponse` / `@vercel/og`; see [[SEO and Metadata]]).
- **Private content:** the preview is fetched by third-party servers. For private lists, show a generic preview ("A list was shared with you") and require sign-in on open.
- Same link opens the app if installed (Universal Links / App Links) and the web page otherwise, with store badges and "Open in app".

### Invite and referral links

| Rule | Why |
|---|---|
| Token in the path, not a guessable ID (`/i/Xk3…`), random 128-bit | Prevents enumeration |
| Expire and/or cap uses; allow revoking | Leaked links in group chats |
| Survive install: store the pending invite on the web page (cookie/local storage) and resolve after sign-up, or use the Play Install Referrer on Android | Deferred deep linking without third-party SDKs |
| Show who invited and to what, but not private data | Preview fetchers and forwarded messages |
| Rate-limit redemption | Referral fraud |

Firebase Dynamic Links shut down on 2025-08-25, so apps that used it need their own links or another provider (Branch, Adjust, AppsFlyer, or self-hosted). [[Push Notifications and Deep Links]] has the routing code.

## Receiving shares

### How it works per OS

| | iOS | Android |
|---|---|---|
| Mechanism | Share Extension (app extension target) | Activity with `ACTION_SEND` / `ACTION_SEND_MULTIPLE` intent filter |
| Process | Separate process, own memory limit, no access to the main app's sandbox | Your normal app process |
| Data access | `NSExtensionContext.inputItems` → `NSItemProvider`s | `intent.getParcelableExtra(EXTRA_STREAM)` / `EXTRA_TEXT` (content URIs with temporary read permission) |
| Getting data to the app | Write to the **App Group** container, then open the main app via URL scheme (a common trick, not an official API) or let the app pick it up next launch | Already in the app; copy the content URI to your storage before the permission expires |
| What appears in the sheet | Controlled by `NSExtensionActivationRule` (types and max counts) | Controlled by `<data android:mimeType>` in the intent filter |
| UI | Default compose sheet (`SLComposeServiceViewController`) or your own view (SwiftUI via `UIHostingController`) | Your activity |

### Expo SDK 58: expo-share-intent 9.0.0

`expo-share-intent` (9.0.0, 2026-10-21, peer `expo ^58`) adds an iOS share extension and Android intent filters through a config plugin, then **redirects into the main app** where a hook gives you the shared text, URL, files and metadata. Requires a dev build (not Expo Go), `expo-linking`, and a URL `scheme`.

Not run — check before use.

```json
// app.json (excerpt)
{
  "expo": {
    "scheme": "packlist",
    "plugins": [
      ["expo-share-intent", {
        "iosActivationRules": {
          "NSExtensionActivationSupportsWebURLWithMaxCount": 1,
          "NSExtensionActivationSupportsWebPageWithMaxCount": 1,
          "NSExtensionActivationSupportsImageWithMaxCount": 5
        },
        "androidIntentFilters": ["text/*", "image/*"],
        "androidMultiIntentFilters": ["image/*"]
      }]
    ]
  }
}
```

```tsx
// app/_layout.tsx (expo-router): provider must wrap everything else
import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent';

function ShareRouter() {
  const router = useRouter();
  const { hasShareIntent, shareIntent, resetShareIntent, error } = useShareIntentContext();

  useEffect(() => {
    if (error) console.warn('share intent error', error);
    if (!hasShareIntent) return;
    // hand the payload to an import screen; it decides what to do and then resets
    router.push({
      pathname: '/import',
      params: {
        text: shareIntent.text ?? '',
        url: shareIntent.webUrl ?? '',
        files: JSON.stringify(shareIntent.files ?? []),
        title: shareIntent.meta?.title ?? '',
      },
    });
    resetShareIntent();
  }, [hasShareIntent]);

  return null;
}

export default function RootLayout() {
  return (
    <ShareIntentProvider>
      <ShareRouter />
      <Stack />
    </ShareIntentProvider>
  );
}
```

```tsx
// app/import.tsx: validate and copy into the app's own storage
import { useLocalSearchParams, router } from 'expo-router';
import { File, Directory, Paths } from 'expo-file-system';
import { Alert, Button, Text, View } from 'react-native';

type SharedFile = { path: string; mimeType: string; fileName: string; size: number };
const MAX_BYTES = 25 * 1024 * 1024;
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/heic', 'image/webp']);

export default function ImportScreen() {
  const p = useLocalSearchParams<{ text: string; url: string; files: string; title: string }>();
  const files: SharedFile[] = JSON.parse(p.files || '[]');

  async function save() {
    const inbox = new Directory(Paths.document, 'imports');
    if (!inbox.exists) inbox.create();
    for (const f of files) {
      if (f.size > MAX_BYTES || !ALLOWED.has(f.mimeType)) {
        Alert.alert('Skipped a file', `${f.fileName} is not a supported image or is too large.`);
        continue;
      }
      const src = new File(f.path);
      const dest = new File(inbox, `${Date.now()}-${f.fileName.replace(/[^\w.\-]/g, '_')}`);
      src.copy(dest);
      // then: check magic bytes, resize/strip EXIF before any upload (see the camera note)
    }
    if (p.url) {
      // save link item; fetch title/preview server-side, not in the app, to avoid SSRF-style issues on your backend
    }
    router.replace('/');
  }

  return (
    <View style={{ padding: 20, gap: 12 }}>
      <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '700' }}>Save to Packlist</Text>
      {p.url ? <Text numberOfLines={2}>{p.title || p.url}</Text> : null}
      {files.length ? <Text>{files.length} image(s)</Text> : null}
      <Button title="Save" onPress={save} />
      <Button title="Cancel" onPress={() => router.replace('/')} />
    </View>
  );
}
```

Trade-off: `expo-share-intent` opens the main app for every share. If users expect to stay in Safari (like "Save to Pocket" style), you need a **custom share extension UI** that saves without leaving: the package supports an iOS custom view option (see its README), or write the extension in Swift with `@bacons/apple-targets`.

### Flutter: receive_sharing_intent 1.9.0

Not run — check before use. Requires adding a Share Extension target in Xcode (with the package's `RSIShareViewController` subclass), App Group on both targets, and Android intent filters. Follow the package README for the iOS steps; they change between versions.

```dart
// lib/share/share_in.dart
import 'dart:async';
import 'package:receive_sharing_intent/receive_sharing_intent.dart';

class ShareInbox {
  StreamSubscription<List<SharedMediaFile>>? _sub;

  void start(void Function(List<SharedMediaFile>) onShared) {
    // shares arriving while the app is running
    _sub = ReceiveSharingIntent.instance.getMediaStream().listen(onShared);
    // share that launched the app
    ReceiveSharingIntent.instance.getInitialMedia().then((files) {
      if (files.isNotEmpty) onShared(files);
      ReceiveSharingIntent.instance.reset();
    });
  }

  void dispose() => _sub?.cancel();
}

// SharedMediaFile has path, type (image/video/file/text/url), mimeType, thumbnail, duration
```

```xml
<!-- android/app/src/main/AndroidManifest.xml inside the main <activity> -->
<intent-filter>
    <action android:name="android.intent.action.SEND" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="text/*" />
</intent-filter>
<intent-filter>
    <action android:name="android.intent.action.SEND" />
    <action android:name="android.intent.action.SEND_MULTIPLE" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="image/*" />
</intent-filter>
```

Set the activity's `android:launchMode="singleTask"` (or handle `onNewIntent`) so a second share doesn't stack a new copy of the app.

### Native iOS share extension that saves without opening the app

Not run — check before use.

```swift
// ShareExtension/ShareViewController.swift
import UIKit
import SwiftUI
import UniformTypeIdentifiers

final class ShareViewController: UIViewController {
    private let groupID = "group.com.example.packlist"

    override func viewDidLoad() {
        super.viewDidLoad()
        Task { await handle() }
    }

    private func handle() async {
        guard let item = extensionContext?.inputItems.first as? NSExtensionItem,
              let providers = item.attachments else { return finish() }

        var saved: [String] = []
        for p in providers {
            if p.hasItemConformingToTypeIdentifier(UTType.url.identifier),
               let url = try? await p.loadItem(forTypeIdentifier: UTType.url.identifier) as? URL,
               ["http", "https"].contains(url.scheme?.lowercased() ?? "") {
                saved.append(url.absoluteString)
            } else if p.hasItemConformingToTypeIdentifier(UTType.image.identifier) {
                // load as file URL to avoid decoding big images in memory
                if let url = try? await p.loadItem(forTypeIdentifier: UTType.image.identifier) as? URL {
                    let dest = containerURL().appendingPathComponent(UUID().uuidString + "." + url.pathExtension)
                    try? FileManager.default.copyItem(at: url, to: dest)
                    saved.append(dest.lastPathComponent)
                }
            }
        }
        appendToInbox(saved)
        await MainActor.run { showDone(count: saved.count) }
    }

    private func containerURL() -> URL {
        let base = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: groupID)!
        let dir = base.appendingPathComponent("Inbox", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }

    private func appendToInbox(_ entries: [String]) {
        let defaults = UserDefaults(suiteName: groupID)!
        var inbox = defaults.stringArray(forKey: "shareInbox") ?? []
        inbox.append(contentsOf: entries)
        defaults.set(Array(inbox.suffix(200)), forKey: "shareInbox")
    }

    @MainActor private func showDone(count: Int) {
        let host = UIHostingController(rootView:
            VStack(spacing: 12) {
                Image(systemName: count > 0 ? "checkmark.circle.fill" : "xmark.circle")
                    .font(.system(size: 44))
                Text(count > 0 ? "Saved to Packlist" : "Nothing to save").font(.headline)
            }.padding(32))
        addChild(host); view.addSubview(host.view); host.view.frame = view.bounds
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { self.finish() }
    }

    private func finish() {
        extensionContext?.completeRequest(returningItems: nil)
    }
}
```

```xml
<!-- ShareExtension/Info.plist (NSExtension excerpt) -->
<key>NSExtension</key>
<dict>
  <key>NSExtensionAttributes</key>
  <dict>
    <key>NSExtensionActivationRule</key>
    <dict>
      <key>NSExtensionActivationSupportsWebURLWithMaxCount</key><integer>1</integer>
      <key>NSExtensionActivationSupportsImageWithMaxCount</key><integer>5</integer>
    </dict>
  </dict>
  <key>NSExtensionPointIdentifier</key><string>com.apple.share-services</string>
  <key>NSExtensionPrincipalClass</key><string>$(PRODUCT_MODULE_NAME).ShareViewController</string>
</dict>
```

The main app drains `shareInbox` on launch and on `scenePhase == .active`, imports the files, and syncs them. Never use `TRUEPREDICATE` as the activation rule: App Review rejects extensions that appear for every content type.

## Security checklist for received content

| Risk | Defence |
|---|---|
| Wrong or spoofed MIME type | Check magic bytes (`FF D8 FF` JPEG, `89 50 4E 47` PNG, `%PDF`); reject mismatches |
| Huge files / zip bombs | Cap size before copying; stream; never unzip without limits |
| Malicious images (decoder bugs) | Decode with system APIs; downsample (`CGImageSourceCreateThumbnailAtIndex`, `BitmapFactory.Options.inSampleSize`) |
| Path traversal in file names | Generate your own names; sanitise anything displayed |
| HTML/JS in shared text | Render as plain text; never into a WebView with JS enabled |
| URLs with `javascript:` or custom schemes | Allow only `http`/`https` |
| Server fetching shared URLs (link previews) | Fetch on the server with SSRF protection (block private IP ranges, limit redirects and size); see [[API Security Hardening Checklist]] |
| Personal data in shared photos | Strip EXIF GPS before uploading or re-sharing ([[Camera, Photos and Media Uploads in Mobile Apps]]) |
| Content URIs revoked (Android) | Copy immediately on receipt; the read grant ends with the receiving activity |

## Accessibility and UX
- The share button uses the platform icon (`square.and.arrow.up` on iOS, the Android share icon) and has the accessible label "Share".
- After sharing out, don't show your own "Shared!" toast unless you know it succeeded (iOS returns an activity type; Android usually doesn't).
- Import screens should be quick: a preview, a destination picker (list/folder), Save/Cancel. Remember the last destination.
- Show progress for multi-file imports and allow cancel.

## Testing

| Test | How |
|---|---|
| Share out text/URL/file | Share to Notes/Messages/Mail/Files/Google Drive; check Android shows the link (message) |
| iPad popover | Share from an iPad: no crash, sheet anchored |
| Receive from Safari/Chrome | Share a page; app or extension receives URL and title |
| Receive from Photos | 1 image, 5 images, a HEIC, a Live Photo, a video if allowed |
| Large file | 200 MB video → rejected gracefully |
| Cold start | Kill the app, share into it; payload arrives (initial intent) |
| Warm start | App in background; payload arrives once (no duplicates on resume) |
| Extension memory (iOS) | Share 5 large photos; extension must not be killed (Xcode memory gauge on the extension process) |
| Link previews | Paste the link in iMessage, WhatsApp, Discord, Slack; check image/title, and that private items show a generic preview |

## Checklist
- [ ] System share sheet used for all sharing out; iPad anchor set.
- [ ] Files shared via cache files (iOS) / `FileProvider` content URIs (Android).
- [ ] Share links have server-rendered OG tags, Universal/App Links, and safe previews for private content.
- [ ] Invite links: random tokens, expiry, revoke, rate limits, deferred deep linking.
- [ ] Share extension / intent filters accept only the types you handle, with max counts.
- [ ] Received content validated (type by bytes, size), copied into your storage, file names regenerated.
- [ ] App Group configured on app and extension; inbox drained on launch/foreground.
- [ ] Cold and warm start shares tested; no duplicates.
- [ ] Privacy label / Data safety updated if shared content is uploaded ([[Shipping to the App Stores]]).

## What great looks like

| Area | Acceptance bar |
|---|---|
| Share out | One tap opens the system sheet with a rich link preview; recipients without the app see a useful web page |
| Share in | From Safari or Photos, saving to the app takes two taps and under 2 seconds, without losing the user's place |
| Correctness | Each shared item imports exactly once, from cold or warm start |
| Safety | Unsupported or oversized content is refused with a clear message; nothing shared in can run code |
| Privacy | Previews of private content reveal nothing; GPS stripped from re-shared photos |

## Worked example: "Save to list" for a packing/shopping list app (Expo)

**Context:** an Expo SDK 58 list app wants users to save product links from Safari/Chrome and photos from the gallery into a list, and to share lists with family.

1. **Share out:** each list has "Share" → `shareListLink`. The link `https://lists.example.com/l/<token>` has OG tags with a generated image showing the list title and item count; private lists show "A list was shared with you". Universal Links / App Links open the list in the app; the web page offers store badges.
2. **Share in:** `expo-share-intent` with URL, web page (for titles) and up to 5 images on iOS; `text/*` and `image/*` on Android.
3. **Import screen:** shows the page title or image thumbnails, a list picker (last used preselected), and Save. Links are stored immediately; the backend fetches the product page title/image later with SSRF protections.
4. **Images:** copied into `Paths.document/imports`, magic bytes checked, resized to 1600 px, EXIF stripped, uploaded through the existing outbox ([[Camera, Photos and Media Uploads in Mobile Apps]]).
5. **Edge case found in QA:** sharing from Chrome on Android sent both the URL and page text as one `EXTRA_TEXT` string; `shareIntent.webUrl` extracted the link correctly, but the title had to come from `EXTRA_SUBJECT` (exposed in `meta.title`).
6. **Metric:** items added via share vs typed; it became the most-used add path within a month in testing with early users (illustrative; measure your own).

## Worked example 2: sharing a run summary image and a challenge link in a Flutter fitness game

**Context:** a Flutter running game (collect virtual items on runs) wants players to share a summary card to Instagram Stories/WhatsApp and challenge friends.

1. **Summary image:** render a Flutter widget offscreen with `RepaintBoundary.toImage()` at 1080×1920 for Stories (and 1080×1080 for feeds), encode PNG to the temp directory, share via `SharePlus.instance.share(ShareParams(files: [XFile(path, mimeType: 'image/png')], text: 'Beat my 5K!'))`.
2. **No precise location in the image:** the map trace is cropped and offset, and the start point is hidden by default (privacy for runners leaving home; a setting "Hide start and end of routes").
3. **Challenge link:** `https://run.example.com/c/<token>` with OG preview "Sam challenged you: 5K under 28:00". Opens the challenge screen in the app or the web page with store links; after install, the pending challenge is resolved by the token stored on the web page or Play Install Referrer.
4. **Fraud limits:** each challenge token redeemable 20 times, expires in 7 days; referral rewards only after the new player completes a run (stops fake-account farming).
5. **Platform-specific sharing:** Instagram Stories' own sharing API needs a Facebook app ID and a specific URL scheme; the team uses the system sheet first and adds the Stories integration later only if data shows demand (**verify** Meta's current Stories sharing requirements).

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Building a custom social-icons share menu | Use the system share sheet |
| Passing `url` only to RN `Share.share` on Android | Android reads `message`; include the URL in it |
| Sharing `file://` paths on Android | `FileProvider` + `content://` + read grant |
| Sharing a remote URL with `expo-sharing` | It needs a local file URI; download first or share the link as text |
| No `sharePositionOrigin`/anchor on iPad | Provide it, or the app crashes/misplaces the popover |
| Activation rule `TRUEPREDICATE` | Specific type rules with max counts |
| Doing uploads inside the share extension's main thread | Save to the App Group; let the app or a background `URLSession` upload |
| Trusting the shared MIME type | Check magic bytes and size |
| Fetching link previews from the app for every pasted URL | Fetch server-side once with SSRF protections, cache result |
| Using Firebase Dynamic Links for new invite flows | Shut down 2025-08-25; use your own links or another provider |

## FAQ

**Can my app appear as a target without a share extension on iOS?** For files of your declared types, yes ("Open in…" / document types). For URLs, text and images from any app, you need a Share Extension (or an Action Extension).

**Can the share extension access my app's database?** Only if the database lives in the App Group container. Move it there (and handle concurrent access, for example SQLite WAL with care) or keep an inbox file instead.

**Why does my extension work in debug but not from TestFlight?** App Group or entitlements missing in the release provisioning profile; extension bundle ID not prefixed by the app's; or the extension crashes on a large item (memory).

**How do I share to a specific app (WhatsApp, Instagram)?** Prefer the system sheet. App-specific URL schemes and SDKs exist but change and need extra setup; check each platform's current docs.

**Does sharing count as data collection for privacy labels?** Sharing out via the system sheet doesn't. Uploading received content to your server does; update the privacy label and Play Data safety form.

**Can I share from a widget or notification?** Widgets can deep link into a share screen; notification actions can open the app to share. Neither can open the share sheet directly.

## Pitfalls
- **Duplicated imports on resume:** forgetting to reset the share intent after handling it.
- **Lost Android shares:** not copying the content URI before the activity finishes.
- **Extension killed by memory:** decoding full-resolution images in the extension.
- **Wrong previews:** OG tags rendered by client JavaScript are invisible to most preview fetchers.
- **Leaky invites:** sequential IDs in invite URLs let strangers join private groups.
- **Encoding issues:** CSV without a BOM shows garbled accents in Excel; filenames with non-ASCII characters break on some targets (sanitise).

## Unverified / changes fast
- `expo-sharing` 58.0.24, `expo-share-intent` 9.0.0 (peer `expo ^58`, published 2026-10-21), `share_plus` 13.3.1 (2026-10-01), `receive_sharing_intent` 1.9.0 (2026-06-24) from the npm and pub.dev registries on 2026-12-01.
- `share_plus` 13 API names (`SharePlus.instance.share(ShareParams(...))`): believed current, **verify**.
- iOS share extension memory limit (~120 MB): long-standing community figure, **unverified** for iOS 26.
- Firebase Dynamic Links shutdown date 2025-08-25: from Firebase's deprecation FAQ, not re-fetched 2026-12.
- Instagram Stories sharing requirements: **unverified**.

## Real-world references
- [[Reference Repos - Mobile Apps]] — apps with share extensions (read-later, notes, photo apps).
- [[Platform Policies and Guidelines Directory]] — App Review rules on extensions.
- expo-share-intent: https://github.com/achorein/expo-share-intent
- Apple: App Extension Programming Guide (Share extensions), `ShareLink`, `Transferable`.
- Android: "Receive simple data from other apps", "Provide Direct Share targets" (sharing shortcuts), `FileProvider`.
- Open Graph protocol: https://ogp.me/

## Sources
- https://registry.npmjs.org/expo-share-intent — 9.0.0, MIT, peer `expo ^58`, published 2026-10-21; README for `useShareIntent`, `ShareIntentProvider`, `iosActivationRules`, `androidIntentFilters`, payload fields (checked 2026-12-01)
- https://registry.npmjs.org/expo-sharing/latest — 58.0.24 (checked 2026-12-01)
- https://pub.dev/api/packages/share_plus — 13.3.1 published 2026-10-01 (checked 2026-12-01)
- https://pub.dev/api/packages/receive_sharing_intent — 1.9.0 published 2026-06-24 (checked 2026-12-01)
- https://developer.android.com/training/sharing/receive — intent filters for ACTION_SEND (general knowledge; not re-fetched 2026-12)
- https://firebase.google.com/support/dynamic-links-faq — Dynamic Links shutdown (general knowledge; not re-fetched 2026-12)

## Related
- [[App Development MOC]]
- [[Push Notifications and Deep Links]] · [[Camera, Photos and Media Uploads in Mobile Apps]] · [[Background Work on iOS and Android]]
- [[Retention Onboarding and Push]] · [[SEO and Metadata]] · [[PWAs and Installable Web Apps]]
- [[App Security Basics]] · [[API Security Hardening Checklist]] · [[Shipping to the App Stores]]
- [[In-app Chat and Real-time Messaging in Mobile Apps]] · [[Home-screen Widgets and Live Activities]]
