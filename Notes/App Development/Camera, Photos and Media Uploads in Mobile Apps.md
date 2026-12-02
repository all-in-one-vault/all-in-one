---
created: 2026-12-01
updated: 2026-12-01
tags: [app-dev, mobile, camera, photos, media, uploads, storage, privacy]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "Capturing, picking, processing and uploading photos and video in Expo, Flutter and native apps: system pickers vs camera vs full library access (and Google Play's photo-permission policy), resizing and EXIF stripping, presigned and resumable uploads to S3, R2 or Supabase Storage, server-side validation and moderation, and display caching."
use-when: ["adding a profile photo, attachment or photo gallery to an app", "building a camera screen, QR/barcode scanner or document scanner", "uploading images or video reliably on mobile networks", "deciding whether the app needs READ_MEDIA_IMAGES or full photo library access", "validating and moderating user-uploaded media on the server", "fixing huge uploads, rotated images or leaked GPS metadata"]
stack: [expo, react-native, flutter, swiftui, jetpack-compose, expo-image-picker, expo-camera, supabase-storage, s3, cloudflare-r2]
level: intermediate
verified: 2026-12-01
---

# Camera, Photos and Media Uploads in Mobile Apps

> [!summary] TL;DR
> - **Use the system photo picker by default.** It needs no library permission on modern iOS and Android, and Google Play has required since **2025-05-28** that apps use the picker unless broad photo/video access is their *core* function (`READ_MEDIA_IMAGES`/`READ_MEDIA_VIDEO` need a Play Console declaration).
> - **Expo SDK 58:** `expo-image-picker` for picking and simple capture (`mediaTypes: ['images']`, `MediaTypeOptions` is deprecated), `expo-camera` (`CameraView`) for an in-app camera and barcode scanning, `expo-image-manipulator` for resizing, `expo-image` for display. Flutter: `image_picker`, `camera`, `mobile_scanner`.
> - **Process before upload:** resize to the size you display (often 1600–2048 px long edge), re-encode to JPEG/WebP at ~0.7–0.8 quality, fix orientation, and **strip EXIF GPS** unless location is the feature. A 12 MB HEIC becomes ~400 KB.
> - **Upload directly to storage** with a short-lived presigned URL (S3, R2) or Supabase Storage with RLS; use **resumable** uploads (TUS or S3 multipart) above ~6 MB; record the file in your DB only after the upload is confirmed.
> - **Never trust the client**: check size and magic bytes on the server, re-encode, generate thumbnails server-side, and moderate user-generated media (App Store and Play both require UGC moderation tools).

## Use this note when
- A feature needs a photo or video from the user: avatars, attachments, receipts, listings, posts, proof photos.
- You need an in-app camera: QR/barcode scanning, document capture, custom overlays.
- Uploads fail on mobile data, take forever, or arrive rotated.
- **Read instead:**
  - Storage buckets, CDNs and signed URLs from the server side → [[File Storage and CDNs]].
  - Background upload mechanics in depth → [[Background Work on iOS and Android]].
  - On-device vision AI (OCR, labelling, describe image) → [[Voice and Vision Features]].
  - Offline queueing of uploads → [[Offline-first and Sync]].
  - Store rules for user-generated content → [[Shipping to the App Stores]].

## Pick the right capture path

| Need | Use | Permission | Notes |
|---|---|---|---|
| User chooses existing photos | System photo picker (PHPicker on iOS, Android Photo Picker) | None on iOS 14+ and Android 11+ (backported further via Play services) | Default choice |
| Take one photo quickly | `launchCameraAsync` / `image_picker` camera source (system camera UI) | Camera | Simple, no custom UI |
| Custom camera UI, overlays, continuous scanning | `expo-camera` `CameraView`, `react-native-vision-camera`, Flutter `camera` | Camera (+ microphone for video) | You own the UI and lifecycle |
| QR / barcodes | `CameraView` with `barcodeScannerSettings`, Flutter `mobile_scanner`, native VisionKit `DataScannerViewController` / ML Kit barcode | Camera | Prefer on-device scanning |
| Documents / receipts with edge detection | iOS VisionKit `VNDocumentCameraViewController`; Android ML Kit Document Scanner (Play services UI, no camera permission needed) | iOS: camera; Android: none | Gives cropped, de-skewed pages |
| Full gallery app, backup app, editor that browses all media | `expo-media-library`, `photo_manager`, PhotoKit, MediaStore | Full library (iOS "Full/Limited Access", Android `READ_MEDIA_*`) | Needs Play declaration; justify on iOS |
| Save an image to the gallery | `MediaLibrary.saveToLibraryAsync` / `PHPhotoLibrary` add-only | iOS "add only" (`NSPhotoLibraryAddUsageDescription`); Android 10+ none for MediaStore inserts | Ask only when saving |

### Google Play photo and video policy (checked 2026-12-01)
- Applies to apps targeting Android 13+ that declare `READ_MEDIA_IMAGES` / `READ_MEDIA_VIDEO`.
- Allowed only if the app's **core function** needs broad access (gallery/media manager style) or the picker technically can't serve it. A custom picker UI is **not** an automatic reason; you still file a declaration.
- Full compliance was required from **2025-05-28**; non-qualifying apps had to remove the permissions.
- If a user declines broad access, keep the app useful with a picker-based flow.
- Watch out: a library you add may put `READ_MEDIA_IMAGES` into the merged manifest. Check the merged manifest and remove with `tools:node="remove"` if you don't qualify.

### iOS photo access levels
- **Picker (PHPicker):** no permission; the app gets only what the user picked.
- **Limited Library (iOS 14+):** user chooses a subset; the app sees only those. iOS 17+ shows a picker-like prompt to manage the selection.
- **Full Access:** everything. Ask only if browsing the whole library is the feature.
- Purpose strings: `NSCameraUsageDescription`, `NSMicrophoneUsageDescription` (video with sound), `NSPhotoLibraryUsageDescription`, `NSPhotoLibraryAddUsageDescription`.
- `expo-image-picker` note: picking *videos* with `allowsEditing: false` and the default passthrough preset can show a library permission dialog after selection on iOS; call `requestMediaLibraryPermissionsAsync()` first if that matters.

## Processing on the device

| Step | Why | Expo | Flutter |
|---|---|---|---|
| Resize | Cameras shoot 12–48 MP; you display ~1–2 MP | `expo-image-manipulator` | `image` package (pure Dart, slower) or `flutter_image_compress` |
| Re-encode | HEIC isn't viewable everywhere; JPEG/WebP are | `SaveFormat.JPEG` / `WEBP` | `CompressFormat.jpeg` / `webp` |
| Orientation | EXIF orientation tags make images appear rotated in some viewers | Re-encoding through the manipulator bakes orientation in (**verify** per SDK) | `flutter_image_compress` `autoCorrectionAngle` |
| Strip metadata | EXIF holds GPS, device model, timestamps | Re-encoding drops EXIF unless you ask for it | Same; `keepExif: false` |
| Thumbnails | Lists need small images | Do it server-side (preferred) or a second resize | Same |
| Video | 1 min of 4K ≈ 350 MB | Limit `videoMaxDuration`, pick `videoQuality`; transcode server-side | `image_picker` `maxDuration`; server transcode |

### Size targets

| Use | Long edge | Format / quality | Typical size |
|---|---|---|---|
| Avatar | 512 px | JPEG 0.8 or WebP | 30–80 KB |
| Feed / post photo | 1600–2048 px | JPEG 0.75–0.8 or WebP | 250–600 KB |
| Receipt / document | 2000–2500 px | JPEG 0.85 (text legibility) | 400–900 KB |
| Original quality backup | As shot | Original (HEIC/JPEG) | 2–12 MB |

## Code: Expo SDK 58

### Install and config

Not run — check before use.
```bash
npx expo install expo-image-picker expo-image-manipulator expo-image expo-camera expo-file-system
```

Not run — check before use.
```json
{
  "expo": {
    "plugins": [
      ["expo-image-picker", {
        "photosPermission": "Lets you choose photos to attach to your recipes.",
        "cameraPermission": "Lets you take a photo of your dish.",
        "microphonePermission": false
      }],
      ["expo-camera", {
        "cameraPermission": "Used to scan QR codes on product labels.",
        "microphonePermission": false,
        "recordAudioAndroid": false
      }]
    ]
  }
}
```

`microphonePermission: false` removes `RECORD_AUDIO` that `expo-image-picker` otherwise adds on Android. Leaving unused permissions in makes Data safety forms and reviews harder. Option names for `expo-camera` are from memory (**verify** for SDK 58).

### Pick or capture, then prepare for upload

Not run — check before use.
```ts
// src/media/pickAndPrepare.ts
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export type Prepared = { uri: string; width: number; height: number; mime: 'image/jpeg'; bytes?: number };

export async function pickPhoto(source: 'library' | 'camera'): Promise<Prepared | null> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null; // caller shows "Allow camera in Settings"
  }
  const opts: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 1,              // we re-encode ourselves
    allowsEditing: false,
    exif: false,
  };
  const res = source === 'camera'
    ? await ImagePicker.launchCameraAsync(opts)
    : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets?.length) return null;
  return prepare(res.assets[0].uri, res.assets[0].width, res.assets[0].height);
}

export async function prepare(uri: string, w: number, h: number, maxEdge = 2048): Promise<Prepared> {
  const scale = Math.min(1, maxEdge / Math.max(w, h));
  const ctx = ImageManipulator.manipulate(uri);
  if (scale < 1) ctx.resize(w >= h ? { width: Math.round(w * scale) } : { height: Math.round(h * scale) });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 }); // no EXIF carried over
  return { uri: out.uri, width: out.width, height: out.height, mime: 'image/jpeg' };
}
```

The contextual `ImageManipulator.manipulate(...).renderAsync()` API replaced the older `manipulateAsync` in recent SDKs; check which one your SDK exposes (**verify** for SDK 58).

On Android, the OS can kill your activity while the picker is open. Call `ImagePicker.getPendingResultAsync()` on mount to recover a result that arrived while the app was restarted.

### Upload with a presigned URL (S3 or R2)

Server side issues a short-lived URL for **one object key** with the content type and a size limit enforced where possible.

Not run — check before use.
```ts
// server: POST /uploads/sign  (Node/Hono or Next.js route; AWS SDK v3 works for S3 and R2)
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';

const s3 = new S3Client({
  region: 'auto',
  endpoint: process.env.S3_ENDPOINT,            // R2: https://<account>.r2.cloudflarestorage.com
  credentials: { accessKeyId: process.env.S3_KEY_ID!, secretAccessKey: process.env.S3_SECRET! },
});

export async function signUpload(userId: string, mime: string, bytes: number) {
  const allowed = new Set(['image/jpeg', 'image/webp']);
  if (!allowed.has(mime)) throw new Error('type');
  if (bytes > 8 * 1024 * 1024) throw new Error('size');
  const key = `incoming/${userId}/${randomUUID()}.${mime === 'image/webp' ? 'webp' : 'jpg'}`;
  const url = await getSignedUrl(
    s3,
    new PutObjectCommand({ Bucket: process.env.S3_BUCKET!, Key: key, ContentType: mime, ContentLength: bytes }),
    { expiresIn: 300 },
  );
  // Record a pending upload row: (key, userId, status='pending', created_at)
  return { url, key };
}
```

Not run — check before use.
```ts
// app: upload the prepared file
import { File } from 'expo-file-system';

export async function uploadPrepared(p: { uri: string; mime: string }, api: (path: string, body: unknown) => Promise<any>) {
  const file = new File(p.uri);
  const size = file.size ?? 0;
  const { url, key } = await api('/uploads/sign', { mime: p.mime, bytes: size });
  const res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': p.mime }, body: file });
  if (!res.ok) throw new Error(`upload ${res.status}`);
  await api('/uploads/complete', { key }); // server verifies the object, processes, and links it
  return key;
}
```

Passing an Expo `File` as a `fetch` body relies on SDK 58's `expo/fetch` / file system integration (**verify**). The older reliable alternative is `FileSystem.uploadAsync(url, uri, { httpMethod: 'PUT', uploadType: FileSystemUploadType.BINARY_CONTENT, headers })` from `expo-file-system/legacy`, which also supports background session type on iOS.

### Supabase Storage with RLS

Not run — check before use.
```sql
-- Private bucket "photos"; users may only write under their own folder: photos/<uid>/...
create policy "own folder insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder read" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
```

Not run — check before use.
```ts
import { supabase } from '../lib/supabase';
import { File } from 'expo-file-system';

export async function uploadToSupabase(userId: string, uri: string) {
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const bytes = await new File(uri).arrayBuffer();
  const { error } = await supabase.storage.from('photos').upload(path, bytes, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return path; // display with createSignedUrl(path, 3600) for private buckets
}
```

Bucket-level settings in Supabase (allowed MIME types, max file size) add a second fence. For files above ~6 MB, Supabase recommends its resumable (TUS) endpoint; use a TUS client (`tus-js-client`) with the storage endpoint and the user's access token.

## Code: Flutter

Not run — check before use.
```dart
// lib/media/media_service.dart
import 'dart:io';
import 'package:flutter_image_compress/flutter_image_compress.dart';
import 'package:image_picker/image_picker.dart';
import 'package:http/http.dart' as http;

class MediaService {
  final _picker = ImagePicker();

  Future<File?> pickAndCompress({bool camera = false}) async {
    final x = await _picker.pickImage(
      source: camera ? ImageSource.camera : ImageSource.gallery, // gallery uses the system photo picker on Android
      maxWidth: 2048, maxHeight: 2048, imageQuality: 90,
      requestFullMetadata: false, // avoids asking for library permission on iOS
    );
    if (x == null) return null;
    final out = '${x.path}.jpg';
    final result = await FlutterImageCompress.compressAndGetFile(
      x.path, out, quality: 80, format: CompressFormat.jpeg, keepExif: false, autoCorrectionAngle: true,
    );
    return result == null ? null : File(result.path);
  }

  Future<void> putToSignedUrl(File f, Uri signedUrl) async {
    final res = await http.put(signedUrl, headers: {'Content-Type': 'image/jpeg'}, body: await f.readAsBytes());
    if (res.statusCode >= 300) throw HttpException('upload ${res.statusCode}');
  }
}
```

For lost-data recovery on Android, call `ImagePicker().retrieveLostData()` at startup. For large or many files, stream the body (`http.StreamedRequest`) or use a resumable client, and run long queues with WorkManager ([[Background Work on iOS and Android]]).

## In-app camera and scanning

### Expo `CameraView` QR scanner

Not run — check before use.
```tsx
// app/scan.tsx
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { useRef, useState } from 'react';
import { Button, Text, View, StyleSheet } from 'react-native';
import { router } from 'expo-router';

export default function Scan() {
  const [perm, requestPerm] = useCameraPermissions();
  const handled = useRef(false);
  const [torch, setTorch] = useState(false);

  if (!perm) return null;
  if (!perm.granted) {
    return (
      <View style={styles.center}>
        <Text>Camera access is needed to scan codes.</Text>
        <Button title={perm.canAskAgain ? 'Allow camera' : 'Open Settings'} onPress={requestPerm} />
      </View>
    );
  }

  const onScan = ({ data, type }: BarcodeScanningResult) => {
    if (handled.current) return;           // callbacks fire many times per second
    handled.current = true;
    router.replace({ pathname: '/product/[code]', params: { code: data, type } });
  };

  return (
    <CameraView
      style={StyleSheet.absoluteFill}
      facing="back"
      enableTorch={torch}
      barcodeScannerSettings={{ barcodeTypes: ['qr', 'ean13', 'upc_a'] }}
      onBarcodeScanned={onScan}
    />
  );
}
const styles = StyleSheet.create({ center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 } });
```

**Treat scanned data as untrusted input.** A QR code can contain any URL or text. Validate format, never auto-open arbitrary URLs, and show the destination domain before opening ([[App Security Basics]]).

### When to use `react-native-vision-camera`
Frame processors (real-time ML on frames), high-FPS video, manual exposure/focus, multi-cam, or performance-sensitive capture. It needs a development build and more native setup; check its current major version and the Expo config plugin.

## Server side: validate, process, moderate

The client is untrusted. A presigned URL limits *where* a file goes, not *what* it is.

Pipeline after `/uploads/complete`:
1. **HEAD the object**: size within limit, content type as signed.
2. **Read the first bytes** and check magic numbers (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF....WEBP`, MP4 `....ftyp`).
3. **Decode and re-encode** with a hardened image library (libvips via `sharp` in Node, Pillow with decompression-bomb limits in Python). Cap pixel count (e.g. 50 MP) to stop decompression bombs. Re-encoding strips hidden payloads and metadata.
4. **Generate variants**: thumbnail (256 px), display (1080–1600 px), optionally WebP/AVIF. Or use an image CDN (Cloudflare Images, imgix, Supabase image transformations) on demand.
5. **Moderate** user-generated media: automated nudity/violence classifiers, hash-matching for known child sexual abuse material where available to you (e.g. Microsoft PhotoDNA, Cloudflare's CSAM Scanning Tool for sites on Cloudflare), a report button, and a human review queue. Legal reporting duties exist in several jurisdictions (for example US providers' reporting obligations to NCMEC under 18 U.S.C. § 2258A; the UK Online Safety Act duties; the EU Digital Services Act notice-and-action rules). Get advice for your service's size and region.
6. **Move** from `incoming/` to `media/` and link the row to its owner only after checks pass. Delete stale `pending` uploads with a lifecycle rule (e.g. 24 h).

Not run — check before use.
```ts
// server: process with sharp (Node). Run in a job queue, not the request handler.
import sharp from 'sharp';

export async function processImage(input: Buffer) {
  const img = sharp(input, { limitInputPixels: 50_000_000, failOn: 'error' }).rotate(); // apply EXIF orientation
  const meta = await img.metadata();
  if (!meta.format || !['jpeg', 'png', 'webp', 'heif'].includes(meta.format)) throw new Error('format');
  const display = await img.clone().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 }).toBuffer();          // metadata dropped by default
  const thumb = await img.clone().resize({ width: 256, height: 256, fit: 'cover' }).webp({ quality: 70 }).toBuffer();
  return { display, thumb, width: meta.width, height: meta.height };
}
```

HEIF decoding in `sharp` depends on how libvips was built (prebuilt binaries may not include HEVC-encoded HEIC due to patent licensing). Converting to JPEG on the device avoids the problem.

## Display and caching

- **Expo:** `expo-image` with `cachePolicy="memory-disk"`, `placeholder` (blurhash/thumbhash string from the server), `contentFit="cover"`, `transition={150}`. Request a size close to the rendered size; don't load 2048 px images into 64 px avatars.
- **Flutter:** `cached_network_image`, plus `memCacheWidth` to decode at display size and save memory.
- **Signed URLs** expire; cache by a stable key (the object path) rather than the URL, or use URLs with long expiry for public, non-sensitive images.
- **Lists:** thumbnails only; full images on detail screens. See [[Performance and App Size]].

## Privacy and policy

| Topic | Rule |
|---|---|
| Location in photos | Strip GPS EXIF before upload unless the user turns on "add location" |
| Faces / biometric data | Face recognition triggers biometric laws (EU GDPR special category, Illinois BIPA in the US, UK GDPR). Don't add it casually |
| Store labels | iOS privacy label "Photos or Videos"; Play Data safety "Photos and videos" |
| UGC rules | App Store guideline 1.2 requires filtering, reporting, blocking and contact info for UGC apps; Google Play's UGC policy has similar requirements |
| Retention / deletion | Account deletion must delete media too (and from backups within your stated window) |
| Children | Extra rules (COPPA in the US, UK Age Appropriate Design Code, GDPR-K) if children can upload |

## Checklist
- [ ] System picker used; no `READ_MEDIA_*` in the merged manifest unless declared and justified.
- [ ] Purpose strings specific; unused microphone/camera permissions removed.
- [ ] Resize + re-encode before upload; EXIF stripped by default.
- [ ] Presigned URL per object, short expiry, type and size bound; or storage RLS per user folder.
- [ ] Resumable uploads for big files; retry with backoff; outbox if offline.
- [ ] Server validates magic bytes, pixel limits, re-encodes, makes thumbnails.
- [ ] Moderation and reporting for UGC; human review path.
- [ ] Pending upload cleanup via lifecycle rule.
- [ ] Images displayed at the rendered size with placeholders and disk caching.
- [ ] Media deleted on account deletion.

## What great looks like

| Area | Great | Not good enough |
|---|---|---|
| Permissions | No library permission prompt for pick flows; camera asked at first scan | "Allow access to all photos?" at launch |
| Speed | Photo attached and uploaded in a few seconds on 4G | 12 MB HEIC uploaded raw |
| Reliability | Uploads survive app switch and resume after signal loss; clear progress and retry | Silent failures; duplicates on retry |
| Correctness | Images upright everywhere; colours correct | Sideways photos on web/Android |
| Privacy | GPS removed; private bucket with signed URLs | Public bucket with guessable paths |
| Safety | Validation, re-encode, moderation, report button | Server trusts client MIME type |
| Display | Blurhash placeholder, crisp thumbnails, smooth scrolling | Flicker, jank, memory warnings |

## Worked example: recipe app photos with an offline upload queue (Expo)

**App:** a recipe keeper where users add a photo per recipe, mostly in kitchens with weak Wi-Fi. Pro syncs recipes and photos across devices (Supabase), free keeps photos local.

1. **Capture:** "Add photo" opens an action sheet: *Take photo* (`launchCameraAsync`) or *Choose from library* (system picker). No library permission requested.
2. **Prepare:** `prepare(uri, w, h, 1600)` → ~300 KB JPEG, EXIF stripped. Saved into the app's document directory as `photos/<recipeId>.jpg` so the recipe shows the photo immediately, even offline.
3. **Queue (Pro only):** insert an outbox row `{ id, recipeId, localUri, status: 'pending', attempts: 0 }` ([[Offline-first and Sync]] pattern).
4. **Upload worker:** runs on app open, on connectivity regain (`@react-native-community/netinfo`), and in the periodic background task. For each pending row: `uploadToSupabase(userId, localUri)` with path `uid/recipeId.jpg` and `upsert: true` (re-taking a photo replaces it). On success, update the recipe row's `photo_path` and `photo_version` (to bust caches) and mark the outbox row done. On failure, exponential backoff with jitter; after 5 attempts, show a small "1 photo not synced — Retry" banner.
5. **Other device:** sees `photo_path` and `photo_version` change in sync, downloads via `createSignedUrl`, displays with `expo-image` cached under `recipeId:version`.
6. **Deletion:** deleting a recipe deletes the storage object in a server-side trigger or edge function, so orphaned files don't pile up.

**Numbers on a mid-range Android phone (expected, not measured):** prepare ~200–400 ms, upload ~1–2 s on decent 4G, nothing blocks the UI because the recipe is saved locally first.

## Worked example 2: receipt capture for a small-business expense SaaS (document scanner)

**Product:** a B2B SaaS where employees photograph receipts on their phones; finance reviews them on the web app. Correctness and audit trail matter more than speed.

1. **Capture:** native document scanner for clean, flattened pages: iOS `VNDocumentCameraViewController` (VisionKit), Android ML Kit Document Scanner (`GmsDocumentScanning`) which runs its own UI from Google Play services, so the app doesn't need camera permission on Android. In an Expo app, wrap both in a small local Expo module (or use a maintained community package after checking it). Fallback: `launchCameraAsync`.
2. **Keep the original:** expense audits may require the original image. Store the scanner output at high quality (JPEG 0.85, 2500 px) and keep it immutable; generate display variants server-side.
3. **Upload:** S3 multipart through presigned part URLs for multi-page PDFs; single PUT for images. Object key includes tenant ID: `tenants/<tenantId>/receipts/<uuid>.jpg`. The signing endpoint checks the user belongs to the tenant ([[Multi-Tenant and Team Accounts]]).
4. **Server pipeline:** validate → re-encode a display copy (original kept as uploaded, after malware/format checks) → OCR (on-device ML Kit text recognition as a hint, server OCR or an LLM extraction for totals, see [[Building with AI]]) → create an expense draft with extracted merchant, date, total, tax, each marked "needs review".
5. **Retention:** tax-record retention differs: UK HMRC generally expects business records kept for at least 5 years after the 31 January submission deadline for sole traders (6 years for limited companies); the US IRS generally 3 years (longer in some cases); EU member states vary (often 6–10 years). Make retention a per-tenant setting and don't promise deletion before it ends. Verify the rule for each market.
6. **Access:** private bucket, signed URLs with 10-minute expiry, every view logged for audit.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Requesting `READ_MEDIA_IMAGES` / full library access to let users pick a photo | Use the system photo picker; no permission needed |
| Uploading the original camera file | Resize and re-encode; target the display size |
| Using `MediaTypeOptions.Images` in new Expo code | `mediaTypes: ['images']` (the enum is deprecated) |
| Leaving EXIF GPS in uploaded photos | Re-encode without EXIF; strip server-side too |
| Base64-encoding images into JSON requests | Binary PUT to storage via presigned URL |
| Long-lived or wildcard presigned URLs | One key per URL, ~5 minutes, type/size bound |
| Trusting `Content-Type` from the client | Magic-byte check and decode/re-encode on the server |
| Public bucket with sequential file names | Private bucket, random UUID keys, signed URLs |
| Handling `onBarcodeScanned` without a guard | Use a ref flag; the callback fires repeatedly |
| Auto-opening URLs from QR codes | Validate and confirm the domain first |
| No moderation for user uploads | Classifier + report + block + human queue; required by store UGC rules |

## FAQ

**Do I need any permission to let users choose a photo?** No, on iOS 14+ and Android 11+ (and older Android via the backported picker), the system picker returns only what the user selects.

**HEIC or JPEG?** Convert to JPEG (or WebP) on the device for uploads unless you need originals. Not every browser, server library or CDN handles HEIC.

**How big can I let uploads be?** Decide by use: 8 MB for photos after compression is generous; video needs separate limits and resumable uploads.

**Should thumbnails be made on the phone or the server?** The server, so every client and the web get the same variants and the phone does less work. An on-demand image CDN is the simplest option.

**How do I show upload progress?** `FileSystem.createUploadTask` (legacy API) and `XMLHttpRequest` give progress events in React Native; `fetch` does not. In Flutter, stream the request and count bytes.

**Can I scan QR codes without camera permission?** Not with an in-app camera. Android's ML Kit Document Scanner runs in Play services UI without your app holding camera permission; Google's code scanner (ML Kit `GmsBarcodeScanning`) works similarly for barcodes on Android (check availability).

## Pitfalls
- **Android activity recreated after the picker/camera** loses your state. Use `getPendingResultAsync()` / `retrieveLostData()` and persist the "in-progress attachment" state.
- **Rotated images** when you strip EXIF *without* applying orientation first. Apply rotation, then strip.
- **Camera preview black on some Android devices** when two camera instances exist (e.g. a hidden tab still mounted). Unmount `CameraView` when the screen loses focus (`useIsFocused`).
- **Memory spikes** decoding 48 MP images in lists. Decode at display size.
- **Signed URL expired** during slow uploads. Request the URL just before the PUT; for multipart, sign parts lazily.
- **Orphaned files** from abandoned uploads. Lifecycle rules on `incoming/` and a nightly reconcile job.
- **Moderation late**: images visible before checks complete. Show "processing" to others until approved, or allow instant self-view only.

## Unverified / changes fast
- `expo-image-manipulator` contextual API vs `manipulateAsync`, `expo-camera` config plugin option names, and passing an Expo `File` directly as a `fetch` body in SDK 58: **verify** in the SDK 58 docs.
- Whether `expo-image-picker` re-encoding preserves or drops EXIF orientation by default: **verify** on device.
- Supabase's recommended threshold for switching to resumable uploads (~6 MB) and bucket limits: **verify** current docs.
- `sharp` HEIC support depends on build; **verify** for your deployment.
- Record-retention periods for receipts are summaries; **verify** with HMRC, IRS and the relevant EU member state rules.
- `react-native-vision-camera` and `mobile_scanner` current major versions: **unverified**.

## Real-world references
- [[Reference Repos - Mobile Apps]] — open-source apps with camera and media handling.
- [[Official Documentation Directory]] — Expo, PhotoKit/PHPicker, Android Photo Picker, ML Kit.
- [[Platform Policies and Guidelines Directory]] — Play photo/video permissions policy, App Review UGC rules.
- [[File Storage and CDNs]] — buckets, CDNs and signed URLs.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — leaked buckets and exposed files as a class of incident.
- expo-image-picker: https://docs.expo.dev/versions/latest/sdk/imagepicker/
- Google Play photo and video permissions: https://support.google.com/googleplay/android-developer/answer/14115180
- Android Photo Picker: https://developer.android.com/training/data-storage/shared/photopicker
- Apple PHPicker: https://developer.apple.com/documentation/photosui/phpickerviewcontroller

## Sources
- https://docs.expo.dev/versions/latest/sdk/imagepicker/ — options (`mediaTypes` array, `MediaTypeOptions` deprecated, `selectionLimit`, `legacy`, `getPendingResultAsync`), result shape, config plugin options, iOS video permission note (checked 2026-12-01)
- https://support.google.com/googleplay/android-developer/answer/14115180 — Play photo/video policy scope, core-function rule, 2025-05-28 compliance date, picker availability (checked 2026-12-01)
- https://sharp.pixelplumbing.com/ — `limitInputPixels`, `rotate()`, metadata stripping (general knowledge; not re-fetched 2026-12)
- https://supabase.com/docs/guides/storage — RLS on `storage.objects`, resumable uploads (general knowledge; not re-fetched 2026-12)
- https://developers.google.com/ml-kit/vision/doc-scanner — ML Kit Document Scanner without camera permission (general knowledge; not re-fetched 2026-12)

## Related
- [[App Development MOC]]
- [[Background Work on iOS and Android]] · [[Offline-first and Sync]] · [[Location, Maps and Geofencing in Mobile Apps]]
- [[File Storage and CDNs]] · [[Backend Services and Auth]] · [[Multi-Tenant and Team Accounts]]
- [[App Security Basics]] · [[Shipping to the App Stores]] (UGC rules, privacy labels)
- [[Performance and App Size]] · [[Voice and Vision Features]] · [[Building with AI]]
