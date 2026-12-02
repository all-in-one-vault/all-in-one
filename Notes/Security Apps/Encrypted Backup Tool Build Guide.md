---
created: 2026-12-01
updated: 2026-12-01
tags: [security, backup, encryption, deduplication, restic, kopia, borg, ransomware, privacy]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How to build (or wrap) an encrypted, deduplicating backup tool for end users or small servers: repository design with content-defined chunking, keyed chunk ids, packs, indexes and snapshots, key handling, ransomware-resistant append-only and object-lock storage, prune safety, Windows VSS and cloud-placeholder traps, restore testing and alerting, with a C# chunk-encrypt-pack core and a restic-based server backup recipe."
use-when: ["building a desktop or mobile backup app with client-side encryption", "adding encrypted backups or exports to an existing app (notes, game saves, bot database)", "choosing between restic, kopia, borg and a custom format", "making backups survive ransomware or a stolen cloud key", "reviewing an AI-written backup tool for dedup leaks, prune races or untested restores"]
stack: [csharp, dotnet, aes-gcm, hmac, fastcdc, restic, kopia, borg, s3, backblaze-b2, windows-vss, systemd]
level: advanced
verified: 2026-12-01
---

# Encrypted Backup Tool Build Guide

A backup tool is a security app in disguise. It reads every file a person owns, ships them to storage the user does not control, and is only judged on the day everything else has failed. Good encrypted backup tools share one design: split files into content-defined chunks, name each chunk with a **keyed** hash so identical data is stored once, encrypt each chunk, group chunks into large **pack** files, and record **snapshots** as trees of chunk references. The rest of the work is boring and decisive: locks, pruning, open files, cloud placeholders, alerting, and automatic restore tests.

> [!summary] TL;DR
> - **Wrap before you build.** restic **0.20.0** (2026-11-19, BSD-2), kopia **0.23.1** (2026-06-16, Apache-2.0) and borg **1.4.5** (2026-07-18, BSD-3; borg 2.0 still beta, 2.0.0b25 on 2026-09-27) are mature and audited to varying degrees. A GUI, scheduler and alerting around one of them is a sellable product; a new repository format is a multi-year commitment.
> - If you do build: **FastCDC** content-defined chunking (min 256 KiB, average 1 MiB, max 4 MiB is a good desktop default) with a **secret gear table**, chunk id = **HMAC-SHA256(idKey, plaintext)**, compress then encrypt each chunk with an AEAD, pack chunks into **16–64 MiB** pack files, encrypt the index and snapshots too.
> - Unkeyed SHA-256 chunk ids plus fixed chunk boundaries let anyone with repository access **confirm a known file is in the backup**. Keyed ids and a secret chunker seed close that.
> - **Ransomware and stolen-credential defence** is a storage property: append-only REST server, S3/B2 **Object Lock** with a retention period, or credentials that cannot delete. Prune from a separate, trusted machine.
> - A backup that has never been restored is a guess. Run **automatic restore tests** of a random sample and a data-integrity check (`restic check --read-data-subset=5%` style) weekly, and alert when **no successful backup has happened for N days**.

## Use this note when

- You are building a backup app (desktop, mobile, NAS, server) and want the data encrypted before it leaves the device.
- Your app has user data worth backing up (notes, a password vault, game saves, a Discord bot's database, a small SaaS's uploads) and you want encrypted exports or scheduled backups.
- You need to choose a backup engine, or check an AI-written one.
- **Read instead:** database backups, WAL/PITR and DR runbooks for a backend → [[Backups and Disaster Recovery]]; a single encrypted vault file and its local backup copies → [[Encrypted Vault Build Walkthrough - Vault v1 Spec]]; syncing (not backing up) user data between devices → [[Server Sync Design for End-to-End Encrypted Apps]]; file storage and CDNs for app uploads → [[File Storage and CDNs]].

## 1. Backup versus sync versus export

| | Backup | Sync | Export |
|---|---|---|---|
| Goal | Recover past states after loss, corruption or ransomware | Same current state on every device | Move data out once |
| History | Many snapshots, retention policy | Usually only latest (plus short trash) | One point in time |
| Deleting a file locally | Older snapshots still have it | Deletes everywhere (that is the danger) | n/a |
| Ransomware | Older snapshots unaffected if storage is append-only | Encrypted files sync everywhere | n/a |
| Key design | Many chunks, dedup, prune | Per-item revisions, merge | One encrypted archive (age, see [[Vault Formats and Import-Export]]) |

Tell users clearly: "OneDrive / iCloud / Google Drive sync is not a backup."

## 2. Engines compared (checked 2026-12-01)

| Engine | Latest release | Licence | Language | Chunking | Encryption | Storage backends | Notes |
|---|---|---|---|---|---|---|---|
| restic | 0.20.0 (2026-11-19) | BSD-2-Clause | Go | Rabin CDC, ~1 MiB average (per-repo polynomial) | AES-256-CTR + Poly1305-AES; key from scrypt | Local, SFTP, REST server, S3, B2, Azure, GCS, rclone | Easy to embed via CLI with `--json` output; `rest-server --append-only` |
| kopia | 0.23.1 (2026-06-16) | Apache-2.0 | Go | Buzhash/Rabin CDC | AES-256-GCM or ChaCha20-Poly1305; keyed HMAC ids | Local, SFTP, WebDAV, S3, B2, Azure, GCS, rclone | Built-in GUI (KopiaUI), policies, server mode; object-lock support |
| borg | 1.4.5 (2026-07-18); 2.0 beta | BSD-3-Clause | Python + C | Buzhash CDC with secret seed | AES-CTR + HMAC (1.x), AEAD in 2.x | SSH only (borg 1.x); more in 2.x | `--append-only` repos; mature on Linux/macOS, weak on Windows |
| Duplicati | 2.x (**unverified** current) | MIT | C# | Fixed blocks | AES-256 (AESCrypt) or GPG | Many | .NET-based; history of slow or failing restores on large sets (**unverified**, check issues) |
| Arq, Backblaze, iDrive (commercial) | n/a | Proprietary | n/a | n/a | Client-side optional | Own or BYO cloud | Study their UX: schedules, budgets, "last backup" status |

### Decision guide

| Situation | Choose |
|---|---|
| Desktop backup app for Windows and macOS, you want to ship this year | Wrap **restic** or **kopia** CLI; build scheduling, VSS, UI, alerts |
| You need a library inside a Go app | kopia's repo packages or restic internals (**unverified** API stability: restic's internal packages are not a public API) |
| Encrypted backup of one app's data (notes app, game saves) | Your app's own export: one age-encrypted archive per run + retention; no dedup needed under ~1 GB |
| Server or bot database | Database-native dump → restic to append-only storage (worked example 2) |
| You want to sell a new storage format | Only with a published spec, test vectors, fuzzing and an external audit |
| Mobile | Rely on the OS backup for app data where it is encrypted end-to-end, or upload an encrypted export; background time limits make full-device dedup backup hard |

## 3. Repository design (if you build your own)

### 3.1 Objects

| Object | Contains | Encrypted | Named by |
|---|---|---|---|
| Key file | Master keys wrapped by a password-derived key (and optional recovery key) | Yes (by the KEK) | Random id |
| Config | Repository version, chunker parameters, **secret chunker seed**, id-key salt | Yes | Fixed name |
| Data blob | One chunk of file content, compressed then encrypted | Yes | `HMAC(idKey, plaintext)` |
| Tree blob | One directory: names, metadata, list of child blob ids | Yes | `HMAC(idKey, plaintext)` |
| Pack | Many blobs + an encrypted header listing them | Yes | Random id or hash of ciphertext |
| Index | Blob id → (pack, offset, length) | Yes | Random id |
| Snapshot | Root tree id, time, host, paths, tags | Yes | Random id |
| Lock | Who is writing / pruning, expiry | Can be plain | Random id |

### 3.2 Content-defined chunking

Fixed-size blocks break dedup when a byte is inserted at the start of a file (every later block shifts). Content-defined chunking (CDC) cuts where a rolling hash of the last ~64 bytes matches a pattern, so boundaries move with the content.

**FastCDC** (Xia et al., USENIX ATC 2016) uses a gear hash `h = (h << 1) + gear[byte]`, skips the first `min` bytes of each chunk, uses a stricter mask before the target average and a looser one after it ("normalised chunking"). Parameters to start with:

| Use | Min | Average | Max | Why |
|---|---|---|---|---|
| Desktop documents, photos | 256 KiB | 1 MiB | 4 MiB | Balances index size and dedup |
| Virtual machine images, databases | 512 KiB | 2–4 MiB | 8–16 MiB | Fewer index entries |
| Small text-heavy repos (notes) | 16 KiB | 64 KiB | 256 KiB | Better dedup of small edits; bigger index |

Make the gear table depend on a **secret seed** stored in the encrypted config. With public chunking parameters, an observer of pack sizes can fingerprint known files by their chunk-size sequence (borg's documentation discusses this, and borg uses a secret seed).

### 3.3 Keyed ids and the confirmation attack

If chunk ids are plain `SHA-256(plaintext)` and an attacker can see ids (for example in an unencrypted index, or by uploading a known file into a shared repository), they can test whether you have a specific file. Use `HMAC-SHA256(idKey, plaintext)` with `idKey` derived from the master key. Never share one repository between users who should not learn about each other's data; cross-user dedup always leaks.

### 3.4 Compression and encryption

- Compress **before** encrypting (zstd level 3 is a good default; .NET has Brotli and ZLib built in). Compression leaks a little information through sizes; for backups this is accepted by restic, kopia and borg.
- Encrypt each blob with an AEAD and a random nonce: AES-256-GCM (12-byte nonce; stay well under 2^32 blobs per key, which is ~4 PiB of 1 MiB chunks) or XChaCha20-Poly1305 (24-byte nonce, no practical limit). Put the blob id in the associated data so a blob cannot be swapped for another.
- Verify after decrypting: recompute `HMAC(idKey, plaintext)` and compare with the id you asked for.

### 3.5 Packs and indexes

Cloud storage charges per request and is slow with millions of tiny objects. Group blobs into packs of 16–64 MiB. The pack ends with an encrypted header (blob ids, offsets, lengths) so the index can be rebuilt from packs alone if index files are lost. Index files are small, encrypted, and loaded into memory at start (100 bytes per blob × 1 M blobs ≈ 100 MB; plan memory for multi-TB repositories).

### 3.6 Snapshots and trees

A tree blob is a directory listing. Each entry: name (bytes, not a normalised string), type, size, mtime, mode or Windows attributes, optional ACL/xattrs, and the ordered list of content blob ids (for files) or a subtree id (for directories). Identical directories produce identical tree ids, so unchanged folders cost nothing.

To skip re-reading unchanged files, keep a **local file cache** keyed by path + size + mtime + inode/file id → list of blob ids. Re-hash anyway every N runs (or when ctime changes) to catch tools that preserve mtime.

### 3.7 Keys

- Master keys (encryption key, id key, chunker seed) are random and stored in a key file wrapped by a KEK from **Argon2id** (see [[Crypto Libraries - Don't Roll Your Own]] for current parameters) over the user's passphrase.
- Offer a **recovery key** (high-entropy, printed) as a second key slot. The key-slot pattern is the same as in [[Password Manager Architecture]].
- Changing the passphrase rewraps the key file only; data is not re-encrypted.
- If the user loses both passphrase and recovery key, the backup is gone. Say so in onboarding and make them type back the recovery key.

## 4. Pruning and locks

Deleting old snapshots requires finding blobs no snapshot uses any more and rewriting packs that are partly unused. It is the riskiest operation in any backup tool.

| Rule | Why |
|---|---|
| Exclusive lock for prune; shared locks for backup; locks expire and are refreshed | Prevents deleting blobs a running backup is about to reference |
| Two-phase delete: mark packs, delete only after a grace period (e.g. 24 h) and a fresh index | A concurrent backup that re-used a blob still finds it |
| Rewrite partly-used packs only above a threshold (e.g. > 10–20% unused) | Saves cloud egress and time |
| Run prune from one trusted host with delete rights; normal clients cannot delete | Ransomware on a client cannot wipe history |
| `check` after prune | Catches bugs before they matter |

Typical retention policy: keep hourly for 48 h, daily for 14 days, weekly for 8 weeks, monthly for 24 months, yearly forever (restic's `forget --keep-hourly 48 --keep-daily 14 --keep-weekly 8 --keep-monthly 24 --keep-yearly 10` style).

## 5. Ransomware and stolen-credential resistance

| Storage | How to make history undeletable from the client |
|---|---|
| restic REST server | `rest-server --append-only`: clients can add but not delete; prune runs locally on the server |
| borg over SSH | `borg serve --append-only` in `authorized_keys` command |
| S3 / compatible | **Object Lock** (compliance or governance mode) with retention ≥ prune grace + backup interval; versioning on; client key without `s3:DeleteObject`/`s3:PutObjectRetention` |
| Backblaze B2 | Object Lock on the bucket; application key without delete capabilities (**unverified** capability names; check B2 docs) |
| Local USB disk | Rotate two disks, one offline; or a NAS snapshot schedule the client cannot change |

Pair with the **3-2-1** rule: three copies, two media, one off-site; many vendors now say 3-2-1-1-0 (one immutable or offline copy, zero errors in restore tests).

## 6. Platform traps

| Platform | Trap | Fix |
|---|---|---|
| Windows | Open files (Outlook PST, databases, browser profiles) are locked or inconsistent | Volume Shadow Copy (VSS) snapshot, back up from the shadow (restic `--use-fs-snapshot`, needs admin) |
| Windows | OneDrive / Dropbox Files On-Demand placeholders: reading them triggers a download of every file | Check `FILE_ATTRIBUTE_RECALL_ON_DATA_ACCESS` / `RECALL_ON_OPEN`; skip or ask |
| Windows | Paths > 260 chars, alternate data streams, reparse points, junction loops | Long-path aware APIs (`\\?\`), do not follow junctions by default, record ADS only if asked |
| macOS | Full Disk Access needed for Mail, Messages, Photos libraries | Onboarding screen that opens System Settings; detect missing access and report it |
| macOS | iCloud Drive "Optimize Mac Storage" dataless files | Detect `SF_DATALESS` and skip or warn |
| macOS | Time Machine local snapshots and APFS clones | Read from a `tmutil localsnapshot`-style snapshot for consistency (**unverified** API path for third-party apps) |
| Linux | Bind mounts and `/proc`, `/sys` | One file system by default (`--one-file-system`) |
| All | Battery and metered networks | Skip on battery below a threshold; respect metered connections; resumable uploads |
| All | Clock changes | Use monotonic time for scheduling; store UTC in snapshots |
| All | Unicode names (NFC vs NFD on macOS) | Store raw bytes; display normalised |

## 7. Scheduling, alerting and restore tests

- **Scheduler:** Windows Task Scheduler (run whether logged on or not, wake to run optional), macOS `launchd` LaunchAgent/LaunchDaemon, Linux `systemd` timers with `Persistent=true` so missed runs happen after boot.
- **Dead-man's switch:** after each successful backup, ping a heartbeat URL (self-hosted or a service such as healthchecks.io). The service alerts when pings stop. This catches the most common real failure: backups silently stopped months ago.
- **In-app status:** "Last successful backup: 2 days ago" in the tray or menu bar, amber after 2 intervals, red after 7 days.
- **Restore test:** weekly, pick N random files from the latest snapshot, restore to a temp folder, compare hashes with the live files (if unchanged since the snapshot), delete. Monthly, read and verify a percentage of all packs.
- **Fire drill:** once per release, restore a full snapshot on a clean VM.

## 8. UX that makes people trust a backup app

| Element | Good pattern |
|---|---|
| Onboarding | Pick folders → pick destination → create passphrase + recovery key (type back) → first backup starts |
| Progress | Files scanned, new data, deduped data, ETA, upload speed; can pause |
| Status | One sentence and a colour ("Protected · last backup 10:42") |
| Errors | Name the file and the reason; "3 files skipped (in use)" with a details link |
| Restore | Browse snapshots like a file manager, search by name, restore to original or new folder, preview before restore |
| Settings | Schedule, retention presets ("Keep a year of history"), bandwidth limit, exclusions with presets (caches, `node_modules`, `.git` objects optional) |
| Honesty | "We cannot recover your backup without your passphrase or recovery key." |

See [[Accessibility and UX of Security Apps]] for warnings people read and [[Tray Utilities and Background Helpers Build Guide]] for the tray shell.

## What great looks like

- [ ] Chunk ids are keyed (HMAC) and the chunker uses a secret seed.
- [ ] Every object (blobs, trees, packs' headers, indexes, snapshots) is encrypted and authenticated; the blob id is in the AD.
- [ ] Decrypted blobs are re-hashed and compared with their id.
- [ ] Index can be rebuilt from pack headers.
- [ ] Prune uses an exclusive lock, a grace period and a post-prune check; clients cannot delete.
- [ ] Destination supports append-only or object lock, and the docs show how to enable it.
- [ ] Open files handled with VSS (Windows) or documented as skipped.
- [ ] Cloud placeholders detected and not mass-downloaded.
- [ ] Heartbeat alert when backups stop; visible last-success time.
- [ ] Automatic sample restore tests and periodic full data reads.
- [ ] Passphrase + recovery key flow with type-back; clear "no recovery without them" copy.
- [ ] Repository format versioned with a spec and test vectors ([[Fuzzing the Vault Parser]] for parsers).

## Code: chunk, id, compress, encrypt, pack (C# / .NET 10, BCL only)

Compiled and ran on 2026-12-01 (.NET SDK 10.0.404, `net10.0`, Release): a 50 MiB random file gave 46 chunks (average ~1.1 MiB), 45 of 46 chunk ids survived a 1-byte insert at the start, and backup → pack → restore was byte-equal across 2 packs. Not reviewed beyond that. This is a teaching core: one writer, no locks, no prune, in-memory index persisted as an encrypted JSON file. It shows the parts that must be right.

```csharp
// BackupCore.cs — net10.0, no packages. AES-GCM + HMAC-SHA256 + Brotli + FastCDC-style chunker.
using System.Buffers.Binary;
using System.IO.Compression;
using System.Runtime.CompilerServices;
using System.Security.Cryptography;
using System.Text.Json;

public sealed record RepoKeys(byte[] EncKey, byte[] IdKey, byte[] ChunkerSeed)
{
    public static RepoKeys CreateRandom() => new(
        RandomNumberGenerator.GetBytes(32), RandomNumberGenerator.GetBytes(32), RandomNumberGenerator.GetBytes(32));
}

/// FastCDC-style chunker with a secret gear table. Bits are tested at the TOP of the 64-bit
/// gear hash, because with h = (h << 1) + gear[b] the high bits depend on the last 64 bytes.
public sealed class Chunker
{
    public const int Min = 256 * 1024, Avg = 1 << 20, Max = 4 << 20;
    private static readonly ulong MaskS = ~0UL << (64 - 22); // stricter: 22 bits before Avg
    private static readonly ulong MaskL = ~0UL << (64 - 18); // looser: 18 bits after Avg
    private readonly ulong[] _gear = new ulong[256];

    public Chunker(byte[] seed)
    {
        Span<byte> counter = stackalloc byte[4];
        for (int i = 0; i < 256; i++)
        {
            BinaryPrimitives.WriteInt32LittleEndian(counter, i);
            byte[] d = HMACSHA256.HashData(seed, counter);
            _gear[i] = BinaryPrimitives.ReadUInt64LittleEndian(d);
        }
    }

    public int NextCut(ReadOnlySpan<byte> data)
    {
        int n = data.Length;
        if (n <= Min) return n;
        if (n > Max) n = Max;
        int normal = Math.Min(Avg, n);
        ulong h = 0;
        int i = Min;
        for (; i < normal; i++) { h = (h << 1) + _gear[data[i]]; if ((h & MaskS) == 0) return i + 1; }
        for (; i < n; i++)      { h = (h << 1) + _gear[data[i]]; if ((h & MaskL) == 0) return i + 1; }
        return n;
    }

    public async IAsyncEnumerable<byte[]> ChunksAsync(Stream s, [EnumeratorCancellation] CancellationToken ct = default)
    {
        var buf = new byte[Max];
        int len = 0;
        bool eof = false;
        while (true)
        {
            while (!eof && len < Max)
            {
                int r = await s.ReadAsync(buf.AsMemory(len, Max - len), ct);
                if (r == 0) eof = true; else len += r;
            }
            if (len == 0) yield break;
            int cut = NextCut(buf.AsSpan(0, len));
            yield return buf.AsSpan(0, cut).ToArray();
            Buffer.BlockCopy(buf, cut, buf, 0, len - cut);
            len -= cut;
        }
    }
}

public static class Blob
{
    private const int NonceLen = 12, TagLen = 16;

    public static byte[] Id(RepoKeys k, ReadOnlySpan<byte> plain) => HMACSHA256.HashData(k.IdKey, plain);

    public static byte[] Seal(RepoKeys k, byte[] id, ReadOnlySpan<byte> plain)
    {
        byte[] compressed = Compress(plain);
        var output = new byte[NonceLen + compressed.Length + TagLen];
        var nonce = output.AsSpan(0, NonceLen);
        RandomNumberGenerator.Fill(nonce);
        using var gcm = new AesGcm(k.EncKey, TagLen);
        gcm.Encrypt(nonce, compressed, output.AsSpan(NonceLen, compressed.Length),
                    output.AsSpan(NonceLen + compressed.Length, TagLen), associatedData: id);
        return output;
    }

    /// Seal metadata (pack headers, index, snapshots) with an explicit AD and no compression.
    public static byte[] SealRaw(RepoKeys k, byte[] ad, ReadOnlySpan<byte> plain)
    {
        var output = new byte[NonceLen + plain.Length + TagLen];
        RandomNumberGenerator.Fill(output.AsSpan(0, NonceLen));
        using var gcm = new AesGcm(k.EncKey, TagLen);
        gcm.Encrypt(output.AsSpan(0, NonceLen), plain, output.AsSpan(NonceLen, plain.Length),
                    output.AsSpan(NonceLen + plain.Length, TagLen), associatedData: ad);
        return output;
    }

    public static byte[] Open(RepoKeys k, byte[] expectedId, ReadOnlySpan<byte> sealedBlob)
    {
        if (sealedBlob.Length < NonceLen + TagLen) throw new CryptographicException("blob too short");
        int ctLen = sealedBlob.Length - NonceLen - TagLen;
        var compressed = new byte[ctLen];
        using var gcm = new AesGcm(k.EncKey, TagLen);
        gcm.Decrypt(sealedBlob[..NonceLen], sealedBlob.Slice(NonceLen, ctLen),
                    sealedBlob.Slice(NonceLen + ctLen, TagLen), compressed, associatedData: expectedId);
        byte[] plain = Decompress(compressed);
        if (!CryptographicOperations.FixedTimeEquals(Id(k, plain), expectedId))
            throw new CryptographicException("blob id mismatch");
        return plain;
    }

    private static byte[] Compress(ReadOnlySpan<byte> data)
    {
        using var ms = new MemoryStream();
        using (var b = new BrotliStream(ms, CompressionLevel.Fastest, leaveOpen: true)) b.Write(data);
        return ms.ToArray();
    }

    private static byte[] Decompress(byte[] data)
    {
        using var input = new MemoryStream(data);
        using var b = new BrotliStream(input, CompressionMode.Decompress);
        using var ms = new MemoryStream();
        // Cap output: a malicious repository must not be able to make us allocate unbounded memory.
        var buffer = new byte[81920];
        int r;
        while ((r = b.Read(buffer)) > 0)
        {
            if (ms.Length + r > Chunker.Max + 1024) throw new InvalidDataException("decompressed blob too large");
            ms.Write(buffer, 0, r);
        }
        return ms.ToArray();
    }
}

public sealed record IndexEntry(string Pack, long Offset, int Length);

/// Writes blobs into pack files of ~32 MiB in `root/data`, keeps an id -> location index.
public sealed class PackWriter : IAsyncDisposable
{
    private const long TargetPackSize = 32L * 1024 * 1024;
    private readonly string _root;
    private readonly RepoKeys _keys;
    private readonly Dictionary<string, IndexEntry> _index;
    private FileStream? _current;
    private string? _currentName;
    private readonly List<(string Id, long Off, int Len)> _currentEntries = new();

    public PackWriter(string root, RepoKeys keys, Dictionary<string, IndexEntry> index)
    { _root = root; _keys = keys; _index = index; Directory.CreateDirectory(Path.Combine(root, "data")); }

    public bool Has(byte[] id) => _index.ContainsKey(Convert.ToHexString(id));

    public async Task AddAsync(byte[] id, byte[] plain, CancellationToken ct = default)
    {
        string hex = Convert.ToHexString(id);
        if (_index.ContainsKey(hex)) return;                    // dedup
        byte[] sealedBlob = Blob.Seal(_keys, id, plain);
        if (_current is null) OpenNewPack();
        long off = _current!.Position;
        await _current.WriteAsync(sealedBlob, ct);
        _currentEntries.Add((hex, off, sealedBlob.Length));
        _index[hex] = new IndexEntry(_currentName!, off, sealedBlob.Length);
        if (_current.Position >= TargetPackSize) await FinishPackAsync(ct);
    }

    private void OpenNewPack()
    {
        _currentName = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
        string tmp = Path.Combine(_root, "data", _currentName + ".tmp");
        _current = new FileStream(tmp, FileMode.CreateNew, FileAccess.Write, FileShare.None, 1 << 20, useAsync: true);
        _currentEntries.Clear();
    }

    private async Task FinishPackAsync(CancellationToken ct)
    {
        if (_current is null) return;
        // Encrypted header at the end: lets us rebuild the index from packs alone.
        byte[] header = JsonSerializer.SerializeToUtf8Bytes(_currentEntries.Select(e => new { e.Id, e.Off, e.Len }));
        byte[] headerId = SHA256.HashData(System.Text.Encoding.ASCII.GetBytes("pack-header:" + _currentName));
        byte[] sealedHeader = Blob.SealRaw(_keys, headerId, header);   // no HMAC-id check: not chunk content
        await _current.WriteAsync(sealedHeader, ct);
        var lenBytes = new byte[4];
        BinaryPrimitives.WriteInt32LittleEndian(lenBytes, sealedHeader.Length);
        await _current.WriteAsync(lenBytes, ct);
        await _current.FlushAsync(ct);
        _current.Flush(flushToDisk: true);
        string tmp = _current.Name;
        await _current.DisposeAsync();
        File.Move(tmp, Path.ChangeExtension(tmp, null), overwrite: false); // atomic publish
        _current = null;
    }

    public async ValueTask DisposeAsync() => await FinishPackAsync(default);
}

public static class BackupFile
{
    /// Returns the ordered list of blob ids that make up this file.
    public static async Task<List<string>> BackupAsync(string path, Chunker chunker, RepoKeys keys, PackWriter packs,
                                                      CancellationToken ct = default)
    {
        var ids = new List<string>();
        await using var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete,
                                            1 << 20, useAsync: true);
        await foreach (byte[] chunk in chunker.ChunksAsync(fs, ct))
        {
            byte[] id = Blob.Id(keys, chunk);
            await packs.AddAsync(id, chunk, ct);
            ids.Add(Convert.ToHexString(id));
        }
        return ids;
    }
}
```

Known gaps in this core: the pack header's AD is derived from the pack name, so renaming a pack breaks it (intended); index and snapshot files, locks and prune are not shown; `NextCut` on a final short tail returns the tail as one chunk.

Tests to add before trusting it ([[Property-Based Testing and Fuzzing]]):

- **Round trip:** random files 0 B to 20 MiB → backup → restore → byte-equal.
- **Shift resistance:** insert 1 byte at the start of a 50 MiB random file; at least 90% of chunk ids are unchanged.
- **Tamper:** flip any byte of any pack → restore of affected blobs throws `CryptographicException`; others still restore.
- **Swap:** copy blob A's sealed bytes over blob B's location → fails (AD binds the id).
- **Wrong key:** different `IdKey` gives different ids for the same data.
- **Bounds:** a pack header claiming a 2 GiB blob is rejected before allocation.

## Worked example 1: encrypted backups of a desktop notes app (wrap restic)

A Markdown notes app (desktop, WPF or Tauri) wants "Back up to my cloud" with client-side encryption. The data is a folder of `.md` files and attachments, a few GB at most. Building a repository format is not worth it; wrapping restic is.

Plan:

1. Bundle a pinned restic binary (check its SHA-256 at build time; sign your installer, see [[Secure Auto-Update and Supply-Chain Safety]]).
2. On setup, generate a random 32-byte repository password, show it as a Base32 **recovery key** (type-back check), store it in the OS keystore (DPAPI / Keychain / libsecret). The user's cloud credentials (S3 or B2 key) go in the keystore too, never in a config file.
3. Run restic with `--json` and parse progress lines; never pass secrets on the command line (visible in process lists): use `RESTIC_PASSWORD_COMMAND` or the `RESTIC_PASSWORD` environment variable for the child process only.

Not run — check before use.

```csharp
// ResticRunner.cs — run `restic backup` with secrets in the child's environment only.
using System.Diagnostics;
using System.Text.Json;

public sealed class ResticRunner(string resticExe, string repoUrl, Func<string> getRepoPassword,
                                 IReadOnlyDictionary<string, string> cloudEnv)
{
    public async Task<int> BackupAsync(string folder, IProgress<double> progress, CancellationToken ct)
    {
        var psi = new ProcessStartInfo(resticExe)
        {
            RedirectStandardOutput = true, RedirectStandardError = true,
            UseShellExecute = false, CreateNoWindow = true,
        };
        foreach (var a in new[] { "backup", folder, "--json", "--exclude-caches",
                                  "--tag", "notes-app", "--host", "this-device" })
            psi.ArgumentList.Add(a);
        psi.Environment["RESTIC_REPOSITORY"] = repoUrl;
        psi.Environment["RESTIC_PASSWORD"] = getRepoPassword();   // child process only
        foreach (var (k, v) in cloudEnv) psi.Environment[k] = v;   // e.g. AWS_ACCESS_KEY_ID / B2_ACCOUNT_KEY

        using var p = Process.Start(psi)!;
        using var reg = ct.Register(() => { try { p.Kill(entireProcessTree: true); } catch { } });
        string? line;
        while ((line = await p.StandardOutput.ReadLineAsync(ct)) is not null)
        {
            using var doc = JsonDocument.Parse(line);
            var root = doc.RootElement;
            if (root.TryGetProperty("message_type", out var mt) && mt.GetString() == "status"
                && root.TryGetProperty("percent_done", out var pct))
                progress.Report(pct.GetDouble());
        }
        string err = await p.StandardError.ReadToEndAsync(ct);
        await p.WaitForExitAsync(ct);
        // restic exit codes (check docs for your version): 0 ok, 1 fatal, 3 some files unreadable.
        if (p.ExitCode is not (0 or 3)) throw new InvalidOperationException($"restic failed ({p.ExitCode}): {Redact(err)}");
        return p.ExitCode;
    }

    private static string Redact(string s) => s.Length > 2000 ? s[..2000] : s; // never log env values
}
```

4. Schedule with Task Scheduler / launchd; after success, store "last success" and ping the heartbeat URL.
5. Weekly: `restic restore latest --target <temp> --include <random sample>` and compare hashes; monthly `restic check --read-data-subset=5%`.
6. Retention: `restic forget --keep-daily 14 --keep-weekly 8 --keep-monthly 24 --prune`, run only from the user's own machine if the bucket uses object lock with a shorter retention than the prune horizon (otherwise prune fails on locked objects; plan the two together).

Product notes: free tier "local disk", paid tier "managed cloud" with your own S3-compatible bucket per customer. The recovery-key screen is the support-load reducer.

## Worked example 2: nightly backups for a game server or Discord bot (restic + append-only)

An indie game's dedicated server (world saves) and a community Discord bot (Postgres) run on one Linux VPS. Threats: disk failure, a bad deploy that corrupts saves, and an attacker who gets root on the VPS and tries to delete backups.

Design:

- A second machine (or a storage box) runs `rest-server --append-only --private-repos`. The VPS can add snapshots but cannot delete them.
- Prune runs **on the backup host**, weekly, with its own credentials.
- Postgres is dumped with `pg_dump -Fc` first (consistent), then restic backs up the dump and the save folder.
- A heartbeat ping goes out only if everything succeeded.

Not run — check before use.

```bash
#!/usr/bin/env bash
# /usr/local/bin/nightly-backup.sh — on the game/bot VPS
set -euo pipefail
umask 077

export RESTIC_REPOSITORY="rest:https://backup-host.example:8000/vps1/"
export RESTIC_PASSWORD_FILE="/etc/backup/restic-password"     # 0600, root only
export RESTIC_CACHE_DIR="/var/cache/restic"
HEARTBEAT_URL_FILE="/etc/backup/heartbeat-url"
WORK="/var/backups/staging"

mkdir -p "$WORK"
# 1) Consistent database dump (custom format, compressed)
sudo -u postgres pg_dump -Fc --file="$WORK/botdb.dump" botdb

# 2) Ask the game server to flush saves (game-specific; e.g. RCON "save-all flush")
/usr/local/bin/game-rcon save-flush || echo "warn: save flush failed" >&2

# 3) Back up dump + saves; exclude logs and caches
restic backup "$WORK" /srv/game/saves \
  --exclude '/srv/game/saves/**/*.log' \
  --tag nightly --host vps1 --one-file-system

# 4) Quick integrity check of metadata (fast); full data reads happen on the backup host
restic check --no-lock

# 5) Heartbeat only on success
curl -fsS -m 10 --retry 3 "$(cat "$HEARTBEAT_URL_FILE")" > /dev/null
rm -f "$WORK/botdb.dump"
```

```ini
# /etc/systemd/system/nightly-backup.service
[Unit]
Description=Nightly encrypted backup
Wants=network-online.target
After=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/local/bin/nightly-backup.sh
Nice=10
IOSchedulingClass=idle

# /etc/systemd/system/nightly-backup.timer
[Unit]
Description=Run nightly backup

[Timer]
OnCalendar=*-*-* 03:30:00
RandomizedDelaySec=15m
Persistent=true

[Install]
WantedBy=timers.target
```

On the backup host (weekly, its own cron/timer): `restic -r /srv/restic/vps1 forget --keep-daily 14 --keep-weekly 8 --keep-monthly 12 --prune` then `restic check --read-data-subset=10%`.

Restore drill (monthly, on a scratch VM): `restic restore latest --target /tmp/r`, `pg_restore --create --dbname=postgres /tmp/r/var/backups/staging/botdb.dump`, boot the game server against the restored saves, run the bot's smoke test. Record the time it took (that is your real RTO). See [[Backups and Disaster Recovery]] for RPO/RTO and [[Deploying Backends Docker PaaS and VPS]].

## Common AI mistakes

| AI-generated mistake | Why it is wrong | Fix |
|---|---|---|
| Chunk ids = `SHA256(plain)` stored in a plaintext index | Confirmation attack: anyone with bucket access can test for known files | HMAC ids, encrypted index |
| Fixed 4 MiB blocks | One inserted byte changes every later block | Content-defined chunking |
| Encrypts the whole backup as one zip with a password (ZipCrypto) | Weak crypto, no dedup, one bad byte ruins everything | AEAD per blob; see archive verdicts in [[Vault Formats and Import-Export]] |
| Same random nonce reused or a counter reset per run with the same key | Catastrophic for GCM | Random nonces (or XChaCha) and a key per repository |
| Prune deletes immediately with no lock | Races with a running backup; data loss | Locks + grace period + check |
| Backup client holds delete-capable cloud keys | Ransomware deletes history | Append-only / object lock; prune elsewhere |
| Reads OneDrive/iCloud placeholders | Downloads the user's whole cloud, fills disk | Detect and skip placeholders |
| Passes the repository password on the command line | Visible in process lists and shell history | Env var for the child or a password command |
| No restore test | Corruption found on the worst day | Scheduled sample restores and data checks |
| Logs full file paths of private documents to a remote error service | Leaks personal data | Hash or truncate paths in telemetry |

## FAQ

**Should I compress before encrypting?** Yes. Encrypted data does not compress. The size leak is small for backups and accepted by mainstream tools.

**How big should packs be?** 16–64 MiB for cloud storage. Smaller packs mean more requests; larger ones mean more rewriting during prune.

**Can users share a repository to save space?** Only if they trust each other with knowledge of each other's files. Cross-user dedup leaks existence of data.

**Is restic's encryption audited?** restic's crypto design was reviewed publicly by Filippo Valsorda in 2017 (**unverified** scope today). Check each engine's current security documentation before marketing claims.

**What about mobile?** iOS and Android limit background work, so full-device dedup backup is impractical. For an app's own data, upload an encrypted export when the app is opened or charging on Wi-Fi ([[Background Work on iOS and Android]]).

**How do I handle GDPR erasure with immutable backups?** Document that backups expire after the retention period and that erased data is not restored into production; this is the usual approach in [[GDPR and Data Protection for Small Apps]].

## Pitfalls

| Pitfall | Fix |
|---|---|
| Backups "succeed" but skip locked files silently | Report skipped files; VSS on Windows |
| Exit code 3 (some files unreadable) treated as success forever | Alert when the skipped count grows |
| Cache directory deleted by a cleaner app | Rebuild cache automatically; it is not data |
| Laptop asleep at the scheduled time | Persistent timers / "run as soon as possible after a missed start" |
| Repository password only in the keystore of a dead laptop | Recovery key printed and type-back verified |
| Object lock retention shorter than backup interval | Locks expire before the next good snapshot exists |
| Prune on a metered connection downloads gigabytes | Prune where the data lives, or with a rewrite threshold |
| Time zone shown wrong in snapshot list | Store UTC; display local |

## Unverified / changes fast

- Versions read on 2026-12-01 from GitHub releases: restic v0.20.0 (2026-11-19), kopia v0.23.1 (2026-06-16), borg 1.4.5 (2026-07-18), borg 2.0.0b25 (2026-09-27, pre-release), borg 1.4.6rc1 (2026-11-16). fastcdc crate 5.0.0 on crates.io.
- restic exit codes and `--use-fs-snapshot` behaviour; restic encryption primitives in the newest repository format; restic's internal packages as a library.
- Duplicati current version and restore reliability; B2 capability names; macOS snapshot APIs for third-party apps; Windows placeholder attribute handling in every sync client.
- The C# core compiled and passed a round-trip and shift test (2026-12-01); tamper, swap and bounds tests listed under it were not run. The `ResticRunner` and shell scripts were not run.

## Real-world references

- Server and database backups, restore tests and DR runbooks: [[Backups and Disaster Recovery]].
- Data loss stories and bad deploys: [[Postmortems - Outages, Data Loss and Bad Deploys]].
- CDC and dedup algorithms: [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]].
- Open-source security apps to study: [[Reference Repos - Security and Password Apps]].

## Sources

- restic releases and docs: https://github.com/restic/restic/releases , https://restic.readthedocs.io — release checked 2026-12-01.
- kopia releases: https://github.com/kopia/kopia/releases — checked 2026-12-01.
- borg releases and internals (secret chunker seed, keyed ids): https://github.com/borgbackup/borg/releases , https://borgbackup.readthedocs.io/en/stable/internals/security.html — releases checked 2026-12-01; internals page not re-fetched.
- FastCDC paper (Xia et al., USENIX ATC 2016): https://www.usenix.org/conference/atc16/technical-sessions/presentation/xia — not re-fetched.
- fastcdc crate: https://crates.io/crates/fastcdc — 5.0.0 checked 2026-12-01.
- .NET `AesGcm`, `HMACSHA256.HashData`, `BrotliStream`: https://learn.microsoft.com/dotnet/api/ — not re-fetched.

## Related

- Added 2026-12-01: [[File Integrity Monitor and Ransomware Canary Build Guide]] (ransomware early warning that pauses backups) · [[Self-Hosted Server Deployment for E2EE Apps]]
- [[Backups and Disaster Recovery]] — backend side
- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] · [[Password Manager Architecture]] (key slots, recovery keys)
- [[Crypto Libraries - Don't Roll Your Own]] · [[Vault Formats and Import-Export]]
- [[Secure Auto-Update and Supply-Chain Safety]] — shipping a bundled restic binary safely
- [[End-to-End Encrypted Messaging Build Guide]] — encrypted chat history backups
- [[Other Security and Privacy App Ideas]] · [[Tray Utilities and Background Helpers Build Guide]]
- [[Security Apps MOC]]
