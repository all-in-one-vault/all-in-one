---
created: 2026-12-01
updated: 2026-12-01
tags: [security, file-integrity, ransomware, canary, windows, linux, monitoring]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How to build a file integrity monitor (FIM) and ransomware early-warning tool: hashed baselines with tamper-evident signed manifests, real-time watching per OS (ReadDirectoryChangesW/FileSystemWatcher, inotify/fanotify, FSEvents) and their overflow traps, canary (honey) files, burst and entropy heuristics with false-positive control, safe responses, and how it compares to osquery, Wazuh, AIDE and Windows Controlled Folder Access."
use-when: ["building a desktop tool that warns when ransomware starts encrypting files", "detecting web shells or tampering on a deployed server", "adding canary files to a backup or NAS product", "choosing between writing an FIM and deploying osquery, Wazuh or AIDE", "making a watcher that survives event-buffer overflows"]
stack: [csharp, dotnet, windows, linux, python, osquery]
level: intermediate
verified: 2026-12-01
---

# File Integrity Monitor and Ransomware Canary Build Guide

A file integrity monitor (FIM) answers two questions: "Did any file that should not change, change?" and "Is something changing lots of files right now in a way that looks like ransomware?" The first protects servers and deployed apps (web shells, tampered binaries, config drift). The second protects people's documents and is mostly about speed: noticing in seconds, not after the whole drive is encrypted. This note covers both, with code for a Windows tray canary and a signed deploy manifest checker.

> [!summary] TL;DR
> - **Two modes, two designs.** *Integrity* = hash baseline + periodic full verify + signed manifest stored off-box. *Ransomware early warning* = real-time events + canary files + burst/entropy heuristics + fast alert.
> - **Event APIs lose events.** `FileSystemWatcher` (ReadDirectoryChangesW) drops everything on buffer overflow (`InternalBufferSize` max 64 KB); inotify has `max_user_watches` and `IN_Q_OVERFLOW`. Always treat overflow as "rescan now", and always have a periodic full scan as the source of truth.
> - **Canary files are the highest-signal, lowest-cost detector.** Plant plausible decoy documents (sorted first and last in folders, since many ransomware strains walk alphabetically); any write, rename or delete of a canary is an alarm. Expect zero false positives if your own tool and backups exclude them.
> - **Heuristics need a baseline.** Rename bursts, extension changes to unknown extensions and high-entropy rewrites of formerly low-entropy files are good signals; ZIP, media and already-compressed formats are high entropy by nature, so compare before/after per file.
> - **User-mode tools cannot reliably stop ransomware.** FileSystemWatcher does not tell you which process wrote; stopping needs ETW/minifilter/EDR-level access. Ship *detect + alert + snapshot/backup trigger*, and recommend Windows **Controlled Folder Access** and good backups. Never auto-kill by guesswork.
> - **Before building, check the existing tools:** osquery 5.24.1 (`file_events`), Wazuh 4.14.11 (syscheck FIM), AIDE (Linux baseline), Sysmon (file create/delete events). Build your own when you need a consumer UX, an embedded feature, or a deploy-manifest check.

## Use this note when

- You are building a consumer "ransomware alarm" or a feature inside a backup, sync or NAS product.
- You need to detect tampering of a deployed server, web root, game server or plugin folder.
- You want canary (honey) files or tokens as a cheap intrusion signal.
- **Read instead:** recovering from ransomware is a backup problem: [[Encrypted Backup Tool Build Guide]] (append-only, object lock) and [[Backups and Disaster Recovery]]; code signing and update tampering: [[Secure Auto-Update and Supply-Chain Safety]]; general watch-folder utilities: [[File Utilities Build Guide]].

## 1. What to watch and why

| Target | Threat | Mode | Signal |
|---|---|---|---|
| User documents, photos | Ransomware, wipers | Real-time + canaries | Canary touched; burst of rewrites/renames; entropy jump |
| Web root, PHP/Node server files | Web shells, defacement, injected JS skimmers | Integrity (signed manifest) | Hash mismatch; new executable file in upload dir |
| App install directory (`Program Files`, `/opt/app`) | Tampered binaries, DLL planting | Integrity | Hash/signature mismatch; new DLL next to EXE |
| Config (`/etc`, `appsettings.json`, `.ssh/authorized_keys`) | Persistence, privilege escalation | Integrity + real-time on a few files | Unexpected change outside a deploy window |
| Game server mods/plugins folder | Backdoored plugins | Integrity | New or changed plugin files |
| Backup repository | Deletion or encryption by attacker | Integrity + canary objects | Missing packs, changed immutable objects |

Integrity mode assumes the attacker may have admin rights on the box, so the **baseline must be verifiable off-box** (signed manifest; key not on the server). Early-warning mode assumes ransomware runs as the user, so the watcher can run as the same user or as a service.

## 2. Real-time event APIs per OS

| OS | API | Gives you | Limits and traps |
|---|---|---|---|
| Windows | `ReadDirectoryChangesW` (.NET `FileSystemWatcher`) | Path, change type (created, changed, deleted, renamed) | **No process ID**; buffer overflow drops all pending events (`.Error` event with `InternalBufferOverflowException`); `InternalBufferSize` 4 KB default, 64 KB max for network paths; duplicate "Changed" events; long paths need care |
| Windows | USN change journal (`FSCTL_READ_USN_JOURNAL`) | Every change on an NTFS volume with reasons and file reference numbers, survives restarts | Needs admin to read volume-wide; still no process ID; journal wraps |
| Windows | ETW kernel file provider / Sysmon (event IDs 11 FileCreate, 23 FileDelete, 26 FileDeleteDetected) | Process ID and image path | Admin, more complexity; Sysmon is a Microsoft Sysinternals tool with its own config |
| Windows | File system minifilter driver | Can block writes before they happen | Kernel driver: signing, WHQL/attestation, real risk of blue-screens; EDR territory |
| Linux | inotify | Per-directory watches, events with names | One watch per directory; `fs.inotify.max_user_watches` limit; `IN_Q_OVERFLOW`; no recursive watch; no process ID |
| Linux | fanotify (`FAN_MARK_FILESYSTEM`, `FAN_REPORT_FID`/`FAN_REPORT_DFID_NAME`) | Whole filesystem, process ID of writer; permission events can block | Needs `CAP_SYS_ADMIN`; kernel-version-dependent features |
| Linux | auditd rules (`-w /etc -p wa`) | Process, user, syscall | Noisy; performance cost at scale |
| macOS | FSEvents | Directory-level (or file-level with flag) change stream, history since an event ID | Coalesced; no process ID; Endpoint Security framework gives process info but needs an entitlement from Apple |
| Any | Periodic scan | Ground truth | Slow on big trees; use size+mtime pre-check, then hash changed candidates |

**Design rule:** events are hints; scans are truth. On overflow, on startup and on a schedule (for example every 6 hours, or every hour for small server trees), run a full scan and reconcile.

## 3. Baselines

Store per file: path (normalised, case rules per OS), size, mtime, mode/ACL hash (optional), content hash, and for executables the signer. Use **SHA-256** (hardware-accelerated almost everywhere) or **BLAKE3** (faster on large files, needs a library). Hash large files in streams.

Scan optimisation:

1. Walk the tree; for each file compare `(size, mtime, inode/file-id)` to the baseline.
2. If unchanged, skip hashing on frequent scans; on a weekly deep scan, hash everything anyway (mtime can be forged with `touch -d` or `SetFileTime`).
3. Hash changed candidates; report added, removed, changed, metadata-only changes.

Tamper-evidence for server integrity:

- Build the manifest at **build/deploy time** in CI (where the files are known-good), sign it with a key that lives only in CI, and ship the manifest + signature with the deploy.
- The verifier on the server holds only the **public key**. An attacker with root can change files and the verifier, so also run the verifier **from outside** (a CI job or monitoring host that pulls hashes over SSH, or compares against object storage) on a schedule.
- Send results off-box (log host, webhook). An FIM whose only alert channel is a log on the compromised host is decorative.

## 4. Ransomware early warning

### Canary files

| Practice | Why |
|---|---|
| Put canaries in every top-level user folder (Documents, Desktop, Pictures, mapped drives) | Ransomware usually walks user folders first |
| Name them to sort first and last (`!!!_Budget_2026.xlsx`, `~zz_Tax_Return.docx`) | Many strains enumerate alphabetically, some reverse; covering both ends catches either |
| Make them plausible and valid (real small Office/PDF/JPEG files) | Some families skip tiny or invalid files |
| Mark them hidden? Usually **no** | Many strains skip hidden/system files; visible decoys get hit; but users may open or delete them — explain in the UI and offer "hide from me" with a different trade-off |
| Exclude them from your own backups/sync and from indexers if possible | Avoid self-triggered alarms |
| Treat read as a weak signal, write/rename/delete as a strong one | Search indexers and antivirus read files; writes are rare |

Canary *tokens* (a different idea) are files or URLs that phone home when opened, for detecting snooping on servers or shared drives; useful for intrusion detection, not ransomware speed.

### Heuristics

| Signal | Typical ransomware pattern | False positives | Mitigation |
|---|---|---|---|
| Rename burst | Hundreds of renames to a new extension within seconds | Photo importers, build tools, `git checkout` | Per-directory exclusion lists (`node_modules`, `.git`, build output); require unknown target extension |
| Write burst of existing files | Many modify events across many folders | Sync clients (OneDrive, Dropbox), IDE indexing | Count distinct folders touched; weigh user-document extensions |
| Entropy jump | `.docx` (already compressed, high entropy) → still high; `.txt`, `.csv`, `.bmp`, `.psd` → jump to ~8 bits/byte | Compressing files yourself, encrypting with a legit tool | Compare before/after for the same file; only count formats that are normally low-entropy, or check format magic bytes |
| Magic bytes broken | `%PDF-`, `PK\x03\x04`, `\xFF\xD8\xFF` header gone after write | Rare | Strong signal |
| Ransom note creation | Same new `.txt`/`.html` in many folders | Rare | Strong signal |
| Shadow copy deletion | `vssadmin delete shadows`, `wmic shadowcopy delete` | Admin maintenance | Needs process telemetry (Sysmon/EDR) |

Combine into a score with a short sliding window (for example 10 seconds) and two thresholds: *warn* and *alarm*. Any canary write = immediate alarm.

### Responses

| Response | Safe for a user-mode tool? | Notes |
|---|---|---|
| Loud alert (toast + sound + full-screen) | Yes | Tell the user to disconnect from network and power off if they don't recognise the activity |
| Trigger a backup snapshot / pause sync | Yes | Pausing sync stops encrypted files from propagating; an immutable snapshot helps recovery |
| Disconnect mapped drives | Possible | Can stop spread to shares; needs care |
| Kill the offending process | Only with reliable attribution (ETW/Sysmon/fanotify PID) and user confirmation | Wrong guess kills Explorer or a sync client; ransomware may run as many processes |
| Suspend the process (`NtSuspendProcess`) | Risky; admin | EDR territory |
| Block writes | Minifilter / fanotify permission events / Controlled Folder Access | Use the OS feature, don't write a driver |

Recommend **Windows Controlled Folder Access** (Microsoft Defender) to users: it blocks untrusted apps from writing to protected folders. Your tool can check whether it is on and explain how to enable it, but changing that setting is the user's decision.

## 5. Code: Windows canary watcher (C#, .NET 10)

Not run — check before use. A user-mode watcher with canaries, overflow-aware rescans, a burst score and entropy checks. No process attribution (FileSystemWatcher cannot provide it).

```csharp
using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Threading.Channels;

public sealed record Alarm(string Reason, string Path, DateTimeOffset At);

public sealed class RansomwareWatcher : IAsyncDisposable
{
    private readonly string _root;
    private readonly HashSet<string> _canaries;
    private readonly Channel<(WatcherChangeTypes Kind, string Path, string? OldPath)> _events =
        Channel.CreateBounded<(WatcherChangeTypes, string, string?)>(new BoundedChannelOptions(50_000)
        { FullMode = BoundedChannelFullMode.DropOldest });
    private readonly FileSystemWatcher _fsw;
    private readonly TimeProvider _clock;
    private readonly ConcurrentQueue<DateTimeOffset> _window = new();
    private readonly HashSet<string> _excludedDirs = new(StringComparer.OrdinalIgnoreCase) { ".git", "node_modules", "bin", "obj" };
    private readonly Dictionary<string, double> _entropyBefore = new(StringComparer.OrdinalIgnoreCase);
    private readonly CancellationTokenSource _cts = new();
    private readonly Task _pump;

    public event Action<Alarm>? OnAlarm;
    public event Action? OnRescanNeeded;

    public RansomwareWatcher(string root, IEnumerable<string> canaryPaths, TimeProvider? clock = null)
    {
        _root = Path.GetFullPath(root);
        _canaries = new HashSet<string>(canaryPaths.Select(Path.GetFullPath), StringComparer.OrdinalIgnoreCase);
        _clock = clock ?? TimeProvider.System;

        _fsw = new FileSystemWatcher(_root)
        {
            IncludeSubdirectories = true,
            InternalBufferSize = 64 * 1024,     // maximum; still overflowable
            NotifyFilter = NotifyFilters.FileName | NotifyFilters.DirectoryName | NotifyFilters.LastWrite | NotifyFilters.Size,
        };
        _fsw.Created += (_, e) => Enqueue(WatcherChangeTypes.Created, e.FullPath, null);
        _fsw.Changed += (_, e) => Enqueue(WatcherChangeTypes.Changed, e.FullPath, null);
        _fsw.Deleted += (_, e) => Enqueue(WatcherChangeTypes.Deleted, e.FullPath, null);
        _fsw.Renamed += (_, e) => Enqueue(WatcherChangeTypes.Renamed, e.FullPath, e.OldFullPath);
        _fsw.Error += (_, e) => OnRescanNeeded?.Invoke();   // overflow: events lost, reconcile with a scan
        _pump = Task.Run(() => PumpAsync(_cts.Token));
        _fsw.EnableRaisingEvents = true;
    }

    // Keep the FileSystemWatcher callback tiny: the OS buffer fills while handlers run.
    private void Enqueue(WatcherChangeTypes kind, string path, string? oldPath) => _events.Writer.TryWrite((kind, path, oldPath));

    private async Task PumpAsync(CancellationToken ct)
    {
        await foreach (var (kind, path, oldPath) in _events.Reader.ReadAllAsync(ct))
        {
            if (IsExcluded(path)) continue;

            if (_canaries.Contains(path) || (oldPath is not null && _canaries.Contains(oldPath)))
            {
                Raise($"Canary file {kind.ToString().ToLowerInvariant()}", oldPath ?? path);
                continue;
            }

            double weight = kind switch
            {
                WatcherChangeTypes.Renamed when ExtensionChangedToUnknown(oldPath!, path) => 3,
                WatcherChangeTypes.Renamed => 1,
                WatcherChangeTypes.Changed => await EntropyJumpAsync(path, ct) ? 3 : 0.5,
                WatcherChangeTypes.Deleted => 0.5,
                _ => 0.2,
            };
            AddScore(weight, path);
        }
    }

    private bool IsExcluded(string path)
    {
        var rel = Path.GetRelativePath(_root, path);
        return rel.Split(Path.DirectorySeparatorChar).Any(_excludedDirs.Contains);
    }

    private static readonly HashSet<string> KnownExtensions = new(StringComparer.OrdinalIgnoreCase)
    { ".docx", ".xlsx", ".pptx", ".pdf", ".jpg", ".jpeg", ".png", ".txt", ".csv", ".md", ".zip", ".mp4", ".mp3", ".psd", ".tmp" };

    private static bool ExtensionChangedToUnknown(string oldPath, string newPath)
    {
        var a = Path.GetExtension(oldPath); var b = Path.GetExtension(newPath);
        return !string.Equals(a, b, StringComparison.OrdinalIgnoreCase) && !KnownExtensions.Contains(b);
    }

    private async Task<bool> EntropyJumpAsync(string path, CancellationToken ct)
    {
        double? now = await SampleEntropyAsync(path, ct);
        if (now is null) return false;
        bool jumped = _entropyBefore.TryGetValue(path, out var before) && before < 6.0 && now > 7.5;
        _entropyBefore[path] = now.Value;           // bounded in a real tool (LRU)
        return jumped;
    }

    /// Shannon entropy in bits/byte of the first 64 KiB; null if the file is locked or gone.
    internal static async Task<double?> SampleEntropyAsync(string path, CancellationToken ct)
    {
        try
        {
            await using var fs = new FileStream(path, FileMode.Open, FileAccess.Read,
                FileShare.ReadWrite | FileShare.Delete, 4096, useAsync: true);
            var buf = new byte[64 * 1024];
            int n = await fs.ReadAtLeastAsync(buf, 1, throwOnEndOfStream: false, ct);
            if (n < 512) return null;               // too small to judge
            Span<int> counts = stackalloc int[256];
            foreach (var b in buf.AsSpan(0, n)) counts[b]++;
            double h = 0;
            foreach (var c in counts) { if (c == 0) continue; double p = (double)c / n; h -= p * Math.Log2(p); }
            return h;
        }
        catch (IOException) { return null; }
        catch (UnauthorizedAccessException) { return null; }
    }

    private double _score;
    private void AddScore(double weight, string path)
    {
        var now = _clock.GetUtcNow();
        _window.Enqueue(now);
        _score += weight;
        while (_window.TryPeek(out var t) && now - t > TimeSpan.FromSeconds(10)) { _window.TryDequeue(out _); _score *= 0.9; }
        if (_score >= 60) { Raise("Many files changed or renamed in a few seconds", path); _score = 0; }
    }

    private void Raise(string reason, string path) => OnAlarm?.Invoke(new Alarm(reason, path, _clock.GetUtcNow()));

    public async ValueTask DisposeAsync()
    {
        _fsw.EnableRaisingEvents = false;
        _fsw.Dispose();
        _cts.Cancel();
        _events.Writer.TryComplete();
        try { await _pump; } catch (OperationCanceledException) { }
    }
}

public static class Canaries
{
    /// Creates two decoy files per folder that sort first and last. Content: a real tiny file copied from resources.
    public static IReadOnlyList<string> Plant(string folder, byte[] decoyXlsx, byte[] decoyDocx)
    {
        var first = Path.Combine(folder, "!!!_Budget_2026.xlsx");
        var last = Path.Combine(folder, "~zz_Tax_Return_2025.docx");
        foreach (var (path, bytes) in new[] { (first, decoyXlsx), (last, decoyDocx) })
            if (!File.Exists(path)) File.WriteAllBytes(path, bytes);
        return [first, last];
    }

    public static string Fingerprint(string path)
    {
        using var s = File.OpenRead(path);
        return Convert.ToHexString(SHA256.HashData(s));
    }
}
```

Tuning notes: the score thresholds (weights 0.2-3, alarm at 60 in 10 s with decay) are illustrative and **must be tuned** against recorded traces of real activity (OneDrive first sync, photo import, `npm install` outside excluded folders, a Windows Update) and against a ransomware simulator in a VM. The entropy check reads files right after they change — a busy ransomware process may hold them; `FileShare.ReadWrite | Delete` helps but reads can still fail.

Tests: canary rename raises an alarm; overflow raises `OnRescanNeeded` (simulate by calling the handler); entropy of 64 KiB of `RandomNumberGenerator.GetBytes` > 7.9; entropy of ASCII text < 5; burst of 100 renames to `.locked` within 2 s with `FakeTimeProvider` triggers; same burst to `.jpg` (photo import rename) does not; excluded `node_modules` events ignored.

## 6. Code: signed deploy manifest for servers (Python)

Not run — check before use. Python 3.12+, `cryptography` package. Build in CI, verify on the server and from a monitoring host.

```python
"""fim_manifest.py: build, sign and verify file manifests.

  python fim_manifest.py build  ROOT manifest.json --exclude uploads --exclude cache
  python fim_manifest.py sign   manifest.json signing_key.pem        (CI only)
  python fim_manifest.py verify ROOT manifest.json public_key.pem    (server / monitor)
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import stat
import sys
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey, Ed25519PublicKey
from cryptography.hazmat.primitives.serialization import load_pem_private_key, load_pem_public_key
from cryptography.exceptions import InvalidSignature

CHUNK = 1 << 20


def sha256_file(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        while chunk := f.read(CHUNK):
            h.update(chunk)
    return h.hexdigest()


def walk(root: Path, excludes: set[str]) -> dict[str, dict]:
    entries: dict[str, dict] = {}
    for dirpath, dirnames, filenames in os.walk(root, followlinks=False):
        rel_dir = Path(dirpath).relative_to(root)
        dirnames[:] = sorted(d for d in dirnames if (rel_dir / d).as_posix() not in excludes)
        for name in sorted(filenames):
            p = Path(dirpath) / name
            rel = (rel_dir / name).as_posix()
            st = p.lstat()
            if stat.S_ISLNK(st.st_mode):
                entries[rel] = {"type": "symlink", "target": os.readlink(p)}
            elif stat.S_ISREG(st.st_mode):
                entries[rel] = {"type": "file", "size": st.st_size, "mode": oct(st.st_mode & 0o7777),
                                "sha256": sha256_file(p)}
    return entries


def canonical(doc: dict) -> bytes:
    return json.dumps(doc, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


def cmd_build(a) -> int:
    root = Path(a.root).resolve()
    doc = {"version": 1, "root": root.name, "excludes": sorted(a.exclude or []),
           "files": walk(root, set(a.exclude or []))}
    Path(a.manifest).write_text(json.dumps(doc, indent=1, sort_keys=True))
    print(f"{len(doc['files'])} entries")
    return 0


def cmd_sign(a) -> int:
    doc = json.loads(Path(a.manifest).read_text())
    doc.pop("signature", None)
    key = load_pem_private_key(Path(a.key).read_bytes(), password=None)
    assert isinstance(key, Ed25519PrivateKey)
    doc["signature"] = key.sign(canonical(doc)).hex()
    Path(a.manifest).write_text(json.dumps(doc, indent=1, sort_keys=True))
    return 0


def cmd_verify(a) -> int:
    doc = json.loads(Path(a.manifest).read_text())
    sig = bytes.fromhex(doc.pop("signature", ""))
    pub = load_pem_public_key(Path(a.pubkey).read_bytes())
    assert isinstance(pub, Ed25519PublicKey)
    try:
        pub.verify(sig, canonical(doc))
    except InvalidSignature:
        print("MANIFEST SIGNATURE INVALID", file=sys.stderr)
        return 2

    actual = walk(Path(a.root).resolve(), set(doc["excludes"]))
    expected = doc["files"]
    added = sorted(set(actual) - set(expected))
    removed = sorted(set(expected) - set(actual))
    changed = sorted(k for k in set(actual) & set(expected) if actual[k] != expected[k])

    for k in added:
        print(f"ADDED    {k}")
    for k in removed:
        print(f"REMOVED  {k}")
    for k in changed:
        print(f"CHANGED  {k}")
    return 1 if (added or removed or changed) else 0


def main() -> int:
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("build"); b.add_argument("root"); b.add_argument("manifest"); b.add_argument("--exclude", action="append")
    s = sub.add_parser("sign"); s.add_argument("manifest"); s.add_argument("key")
    v = sub.add_parser("verify"); v.add_argument("root"); v.add_argument("manifest"); v.add_argument("pubkey")
    a = ap.parse_args()
    return {"build": cmd_build, "sign": cmd_sign, "verify": cmd_verify}[a.cmd](a)


if __name__ == "__main__":
    raise SystemExit(main())
```

Exit codes (0 clean, 1 drift, 2 bad signature) make it easy to wire into cron, systemd timers, CI or a monitoring check. Excluded directories (uploads, caches) need their own rule: "no executable files" (`*.php`, `*.phtml`, `*.js` served as scripts) in upload folders is a separate check worth adding.

## 7. Existing tools and when to use them

| Tool | Version seen 2026-12-01 | Strength | Use when |
|---|---|---|---|
| osquery | 5.24.1 (2026-10-29) | SQL over OS state; `file_events` (inotify/FSEvents), `ntfs_journal_events` on Windows; `hash` table | Fleet of machines, you want queries not a product |
| Wazuh | 4.14.11 (2026-11-25) | Open-source SIEM/XDR; syscheck FIM with real-time and who-data (auditd/Windows audit) | Small business wanting central alerts |
| AIDE | Distro package | Classic Linux baseline + check | Single Linux servers, cron-based |
| Sysmon | Sysinternals | Process-attributed file events on Windows | Feeding a SIEM; attributing writes |
| Windows Controlled Folder Access | Built into Defender | Blocks untrusted writers to protected folders | Every Windows user; recommend it |
| Tripwire / Samhain | Commercial / open | Mature FIM | Compliance-driven environments |

Build your own when: you need a polished consumer UI, the feature is part of your product (backup app, NAS, game-server panel), or you need a deploy-manifest model tied to your CI.

## Decision guide

| If you need | Do |
|---|---|
| Ransomware warning for a home user | Canaries + burst/entropy watcher + "pause sync and snapshot" + nudge to enable Controlled Folder Access |
| Proof that a deployed server matches the release | Signed manifest from CI + verify on server + verify from outside |
| Know *which process* modified files | Sysmon/ETW (Windows), fanotify/auditd (Linux), Endpoint Security (macOS) — or an EDR |
| Block writes | Use OS features (Controlled Folder Access, read-only mounts, immutable attributes `chattr +i`), not a homemade driver |
| Many machines | osquery or Wazuh rather than a custom agent |

## What great looks like

- [ ] Events are treated as hints; overflow, startup and a schedule all trigger a reconciling scan.
- [ ] The baseline is built from known-good files (CI), signed with a key not on the monitored host, and verified from off-box too.
- [ ] Alerts leave the machine (push, email, webhook, SIEM) and include path, rule and time.
- [ ] Canaries exist in every protected top-level folder, sort first and last, are valid files, and are excluded from your own sync/backup/indexing.
- [ ] Heuristics are tuned against recorded benign traces (sync first run, photo import, builds) and a ransomware simulator in an isolated VM.
- [ ] Responses are safe: alert, pause sync, snapshot; no auto-kill without reliable attribution.
- [ ] Exclusions are explicit and reviewed; upload folders have a "no executables" rule.
- [ ] CPU and I/O impact measured: idle CPU near zero, scans throttled, hashing streamed.
- [ ] The UI explains canaries so users don't delete or "tidy" them.

## Worked example A: ransomware alarm inside a desktop backup app

**Situation:** A Windows backup app (tray utility) already uploads changed files every 15 minutes to a restic-style repository. Add early warning.

1. **Plant canaries** on first run in Documents, Desktop, Pictures and each configured backup source root: one `!!!_...xlsx` and one `~zz_...docx`. Record their SHA-256 in the app's settings. Explain in onboarding: "Two decoy files help detect ransomware. Please don't move or edit them."
2. **Exclude canaries** from the backup set and from the app's own file scanner.
3. **Start the watcher** (§5) per root. Wire `OnRescanNeeded` to a throttled background scan that compares size+mtime with the last backup index (which already exists) and feeds changed paths into the same scorer.
4. **On alarm:** immediately **pause uploads** (so encrypted versions don't replace good ones in the latest snapshot), take an extra snapshot reference ("pre-alarm") of the last good state, show a full-screen alert with three buttons: "This is me (resume)", "Show what changed", "I don't recognise this (keep paused)". The third shows instructions: disconnect network, shut down, restore from the pre-alarm snapshot on a clean system.
5. **Server side:** the repository is append-only for the client's credentials (see [[Encrypted Backup Tool Build Guide]]), so even if ransomware steals the backup credentials, it cannot delete history.
6. **Measure false positives** during a 2-week beta with telemetry limited to "alarm fired / user chose This is me" counts and the rule that fired, nothing about file names. Adjust weights.
7. **Tell users about Controlled Folder Access:** the settings page reads its state via `Get-MpPreference` (PowerShell) and links to the Windows Security page, without changing it.

## Worked example B: tamper detection for a web/SaaS deploy and a game server plugins folder

**Situation:** A small SaaS runs a Node app and a PHP marketing site on one VPS; the same team runs a Minecraft-style game server with community plugins on another box.

1. **CI builds the manifest** for each release artefact (`fim_manifest.py build dist/ manifest.json --exclude uploads --exclude .cache`) and signs it with an Ed25519 key stored as a CI environment secret (see [[Developer Secrets Manager and Encrypted .env Build Guide]]). The manifest ships in the release tarball.
2. **On the server**, a systemd timer runs `verify` every 15 minutes; non-zero exit posts to the team's alert webhook. The public key is in `/etc/fim/public_key.pem`, owned by root, `chattr +i`.
3. **From outside**, a monitoring job (GitHub Actions schedule or a small monitoring VPS) SSHes in with a read-only account, streams `sha256sum` of the web root, and compares with the manifest from the release bucket. This catches a root-level attacker who also edited the local verifier.
4. **Uploads folder rule:** a second check lists any file in `uploads/` whose name or magic bytes indicate PHP or other executable content; the web server config also denies execution there (defence in depth).
5. **Game server plugins:** plugins change only during maintenance. The admin panel's "update plugins" button regenerates and signs the plugins manifest with an admin key held in the panel's HSM-less form (password-wrapped key, admin enters the password), so a plugin swapped outside that flow raises an alarm at the next verify. Community plugins are a common backdoor route; see [[Secure Auto-Update and Supply-Chain Safety]] (backdoored free models and plugins).
6. **Drill:** in staging, append `<script src="https://example.invalid/skimmer.js">` to a built HTML file; the next verify reports `CHANGED  index.html` and the webhook fires within 15 minutes.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Doing work inside `FileSystemWatcher` event handlers | Handlers block the buffer; overflow drops events | Queue events, process elsewhere |
| Ignoring the `Error` event | Silent event loss | Rescan on overflow |
| Assuming `FileSystemWatcher` tells you the process | It doesn't | Sysmon/ETW if attribution is needed |
| Storing the baseline (and its key) on the monitored server only | Root attacker updates both | Sign in CI, verify off-box |
| Flagging all high-entropy files | `.zip`, `.jpg`, `.mp4`, `.docx` are always high | Compare before/after per file, or magic-byte checks |
| Auto-killing "suspicious" processes | Kills sync clients, Explorer, the user's work | Alert, pause, snapshot; human decides |
| Hidden canary files | Many ransomware families skip hidden files | Visible, plausible decoys with clear onboarding |
| Hashing every file on every event | CPU and disk thrash | size+mtime pre-check; hash candidates |
| Writing a kernel minifilter for a small product | Driver signing, BSOD risk, maintenance | OS features or EDR |

## FAQ

**Can a canary-based tool stop ransomware?** It detects early; stopping needs attribution and privileges. Its main value is limiting damage: pausing sync, snapshotting, and getting a human to pull the plug within seconds.

**How many files will be encrypted before the alarm?** Depends on folder order and the ransomware's speed. Canaries sorted first in each top-level folder often fire within the first few files of that folder; burst detection fires within seconds. Measure with a simulator in a VM.

**Is mtime trustworthy?** No; it can be set to anything. Use it only as a scan optimisation and do full hash scans periodically.

**SHA-256 or BLAKE3?** SHA-256 for compatibility and hardware acceleration (SHA-NI, ARMv8 crypto extensions); BLAKE3 when hashing very large trees on CPUs without SHA extensions. MD5 and SHA-1 are not acceptable for tamper detection.

**Can I monitor network shares?** Yes with `FileSystemWatcher` on UNC paths, but the 64 KB buffer limit applies and events from other clients may be delayed or missing; rely more on scans.

## Pitfalls

- **inotify watch limits:** large trees exceed `fs.inotify.max_user_watches`; raise it via `sysctl` with care, or use fanotify filesystem marks.
- **Case and Unicode normalisation:** macOS (NFD) vs others (NFC) and case-insensitive Windows paths make baseline keys mismatch; normalise consistently.
- **Long paths on Windows:** use `\\?\` prefixes or the long-path manifest setting; otherwise deep files are skipped silently.
- **Antivirus interactions:** some AV products flag decoy creation or high-rate file reads as suspicious; sign your binaries and document exclusions.
- **Sync clients' placeholders** (OneDrive Files On-Demand) trigger downloads when you read files for hashing; skip offline placeholders (`FILE_ATTRIBUTE_RECALL_ON_DATA_ACCESS`) or you will download the user's whole cloud drive.

## Unverified / changes fast

- Ransomware family behaviours (alphabetical enumeration, skipping hidden or small files) vary and change; treat as heuristics, not rules.
- Exact current fanotify feature flags per kernel version; macOS Endpoint Security entitlement process.
- Wazuh and osquery table/option names beyond those listed.
- C# and Python code in this note was not compiled or run; thresholds are illustrative.
- Versions seen 2026-12-01: osquery 5.24.1 (2026-10-29), Wazuh v4.14.11 (2026-11-25).

## Real-world references

- Microsoft documentation for `FileSystemWatcher.InternalBufferSize` and `ReadDirectoryChangesW` (buffer and overflow behaviour).
- osquery `file_events` and Wazuh syscheck documentation for production FIM designs.
- Web skimming (Magecart-style injected JS) incidents are the classic case for deploy manifests; supply-chain incidents in [[Postmortems - Supply Chain and Update Failures]].
- Backup-side defences: [[Encrypted Backup Tool Build Guide]] (append-only repositories, object lock).

## Sources

- GitHub releases for osquery/osquery (5.24.1, 2026-10-29) and wazuh/wazuh (v4.14.11, 2026-11-25), checked 2026-12-01.
- .NET API docs for `FileSystemWatcher` (`InternalBufferSize`, `Error` event, 64 KB maximum), as known; not re-fetched 2026-12-01: https://learn.microsoft.com/dotnet/api/system.io.filesystemwatcher
- Linux man pages inotify(7), fanotify(7), as known; not re-fetched: https://man7.org/linux/man-pages/man7/inotify.7.html
- Microsoft Defender Controlled Folder Access documentation, as known; not re-fetched: https://learn.microsoft.com/defender-endpoint/controlled-folders

## Related

- [[Encrypted Backup Tool Build Guide]] · [[Backups and Disaster Recovery]] · [[File Utilities Build Guide]]
- [[Secure Auto-Update and Supply-Chain Safety]] · [[Developer Secrets Manager and Encrypted .env Build Guide]] (signing key in CI)
- [[Security Mistakes, Incidents and Threat Model]] · [[Other Security and Privacy App Ideas]] (network monitor, shredder) · [[Self-Hosted Server Deployment for E2EE Apps]]
- [[Security Apps MOC]]
