"""Pure logic: no printing, no sys.exit, no global state. Easy to test."""

from __future__ import annotations

import fnmatch
import os
from collections.abc import Iterable, Iterator
from dataclasses import dataclass, field
from pathlib import Path


@dataclass
class TypeStats:
    files: int = 0
    bytes: int = 0


@dataclass
class ScanResult:
    root: str
    files: int = 0
    bytes: int = 0
    skipped: int = 0
    by_type: dict[str, TypeStats] = field(default_factory=dict)

    def top(self, n: int) -> list[tuple[str, TypeStats]]:
        return sorted(self.by_type.items(), key=lambda kv: (-kv[1].bytes, kv[0]))[:n]

    def to_dict(self) -> dict[str, object]:
        return {
            "root": self.root,
            "files": self.files,
            "bytes": self.bytes,
            "skipped": self.skipped,
            "by_type": {k: {"files": v.files, "bytes": v.bytes} for k, v in sorted(self.by_type.items())},
        }


def iter_files(root: Path, ignore: Iterable[str], follow_symlinks: bool = False) -> Iterator[Path]:
    patterns = list(ignore)
    for dirpath, dirnames, filenames in os.walk(root, followlinks=follow_symlinks):
        dirnames[:] = sorted(d for d in dirnames if not any(fnmatch.fnmatch(d, p) for p in patterns))
        for name in sorted(filenames):
            if not any(fnmatch.fnmatch(name, p) for p in patterns):
                yield Path(dirpath) / name


def scan(root: Path, ignore: Iterable[str] = (), follow_symlinks: bool = False) -> ScanResult:
    if not root.is_dir():
        raise NotADirectoryError(str(root))
    result = ScanResult(root=str(root.resolve()))
    for path in iter_files(root, ignore, follow_symlinks):
        try:
            size = path.stat().st_size
        except OSError:  # deleted mid-scan, permission denied, broken link
            result.skipped += 1
            continue
        ext = path.suffix.lower() or "(none)"
        stats = result.by_type.setdefault(ext, TypeStats())
        stats.files += 1
        stats.bytes += size
        result.files += 1
        result.bytes += size
    return result


def human_size(n: int) -> str:
    size = float(n)
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if size < 1024 or unit == "TB":
            return f"{size:.0f} {unit}" if unit == "B" else f"{size:.1f} {unit}"
        size /= 1024
    raise AssertionError("unreachable")
