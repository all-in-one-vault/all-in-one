"""Pure logic: no printing, no sys.exit, no env vars. Easy to test."""

from __future__ import annotations

import fnmatch
import os
from collections.abc import Iterable, Iterator
from dataclasses import dataclass, field
from enum import StrEnum
from pathlib import Path


class Status(StrEnum):
    PASS = "pass"  # noqa: S105 - a status name, not a password
    WARN = "warn"
    FAIL = "fail"
    INFO = "info"


@dataclass(frozen=True)
class Check:
    id: str
    title: str
    status: Status
    detail: str
    fix: str = ""


@dataclass
class Report:
    root: str
    files_scanned: int = 0
    checks: list[Check] = field(default_factory=list)

    @property
    def scored(self) -> list[Check]:
        return [c for c in self.checks if c.status is not Status.INFO]

    @property
    def score(self) -> int:
        """0-100: pass = 1, warn = 0.5, fail = 0. Info checks don't count."""
        if not self.scored:
            return 100
        points = sum(
            1.0 if c.status is Status.PASS else 0.5 if c.status is Status.WARN else 0.0 for c in self.scored
        )
        return round(100 * points / len(self.scored))

    def count(self, status: Status) -> int:
        return sum(1 for c in self.checks if c.status is status)

    def to_dict(self) -> dict[str, object]:
        return {
            "root": self.root,
            "score": self.score,
            "files_scanned": self.files_scanned,
            "summary": {s.value: self.count(s) for s in Status},
            "checks": [
                {"id": c.id, "title": c.title, "status": c.status.value, "detail": c.detail, "fix": c.fix}
                for c in self.checks
            ],
        }


CATALOGUE: dict[str, str] = {
    "readme": "README explains the project",
    "license": "Licence file present",
    "gitignore": ".gitignore present",
    "tests": "Tests exist",
    "ci": "CI workflow present",
    "lockfile": "Dependencies locked",
    "secrets": "No secret files exposed",
    "large-files": "No very large files",
    "todos": "TODO / FIXME count",
}

DEFAULT_IGNORE = [
    ".git",
    "node_modules",
    ".venv",
    "venv",
    "__pycache__",
    "dist",
    "build",
    ".next",
    ".astro",
    "target",
]
MANIFESTS: dict[str, list[str]] = {
    "package.json": ["pnpm-lock.yaml", "package-lock.json", "yarn.lock", "bun.lock", "bun.lockb"],
    "pyproject.toml": ["uv.lock", "poetry.lock", "pdm.lock", "requirements.lock"],
    "Cargo.toml": ["Cargo.lock"],
    "go.mod": ["go.sum"],
}
SECRET_PATTERNS = [
    ".env",
    ".env.*",
    "*.pem",
    "*.key",
    "*.pfx",
    "*.p12",
    "id_rsa",
    "id_ed25519",
    "credentials.json",
]
SECRET_SAFE = {".env.example", ".env.sample", ".env.template"}
TEST_PATTERNS = [
    "test_*.py",
    "*_test.py",
    "*.test.ts",
    "*.test.js",
    "*.spec.ts",
    "*.spec.js",
    "*Tests.cs",
    "*_test.go",
]
TEXT_SUFFIXES = {
    ".py",
    ".ts",
    ".tsx",
    ".js",
    ".mjs",
    ".astro",
    ".cs",
    ".go",
    ".rs",
    ".lua",
    ".luau",
    ".md",
    ".css",
}


def iter_files(root: Path, ignore: Iterable[str]) -> Iterator[Path]:
    patterns = list(ignore)
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if not any(fnmatch.fnmatch(d, p) for p in patterns))
        for name in sorted(filenames):
            if not any(fnmatch.fnmatch(name, p) for p in patterns):
                yield Path(dirpath) / name


def read_gitignore(root: Path) -> list[str]:
    file = root / ".gitignore"
    if not file.is_file():
        return []
    lines = file.read_text(encoding="utf-8", errors="replace").splitlines()
    return [ln.strip() for ln in lines if ln.strip() and not ln.lstrip().startswith(("#", "!"))]


def is_git_ignored(rel: str, patterns: list[str]) -> bool:
    """Simplified .gitignore matching (no negation): enough to tell if a secret file is covered."""
    parts = rel.split("/")
    for raw in patterns:
        pat = raw.strip("/")
        if fnmatch.fnmatch(rel, pat) or fnmatch.fnmatch(parts[-1], pat):
            return True
        if any(fnmatch.fnmatch(part, pat) for part in parts[:-1]):
            return True
    return False


def human_size(n: int) -> str:
    size = float(n)
    for unit in ("B", "KB", "MB", "GB"):
        if size < 1024 or unit == "GB":
            return f"{size:.0f} {unit}" if unit == "B" else f"{size:.1f} {unit}"
        size /= 1024
    raise AssertionError("unreachable")


def inspect(
    root: Path, ignore: Iterable[str] = DEFAULT_IGNORE, max_file_bytes: int = 5 * 1024 * 1024
) -> Report:
    if not root.is_dir():
        raise NotADirectoryError(str(root))
    report = Report(root=str(root.resolve()))
    files: list[tuple[str, int]] = []
    for path in iter_files(root, ignore):
        try:
            files.append((path.relative_to(root).as_posix(), path.stat().st_size))
        except OSError:
            continue
    report.files_scanned = len(files)
    names = {rel for rel, _ in files}
    top = {rel for rel in names if "/" not in rel}
    gitignore = read_gitignore(root)

    # README
    readme = next((r for r in sorted(top) if r.lower().startswith("readme")), None)
    size = dict(files).get(readme or "", 0)
    if not readme:
        report.checks.append(
            Check(
                "readme",
                CATALOGUE["readme"],
                Status.FAIL,
                "No README at the top level",
                "Add README.md: what it is, how to run it, how to test it",
            )
        )
    elif size < 300:
        report.checks.append(
            Check(
                "readme",
                CATALOGUE["readme"],
                Status.WARN,
                f"{readme} is only {size} bytes",
                "Add install, usage and test sections",
            )
        )
    else:
        report.checks.append(
            Check("readme", CATALOGUE["readme"], Status.PASS, f"{readme} ({human_size(size)})")
        )

    # Licence
    lic = next((r for r in sorted(top) if r.upper().split(".")[0] in {"LICENSE", "LICENCE", "COPYING"}), None)
    report.checks.append(
        Check("license", CATALOGUE["license"], Status.PASS, lic)
        if lic
        else Check(
            "license",
            CATALOGUE["license"],
            Status.WARN,
            "No LICENSE file",
            "Pick a licence (MIT, Apache-2.0) or state 'All rights reserved'",
        )
    )

    # .gitignore
    report.checks.append(
        Check("gitignore", CATALOGUE["gitignore"], Status.PASS, f"{len(gitignore)} patterns")
        if ".gitignore" in top
        else Check(
            "gitignore",
            CATALOGUE["gitignore"],
            Status.FAIL,
            "No .gitignore",
            "Add one before the first commit (build output, .env, caches)",
        )
    )

    # Tests
    tests = [r for r in names if any(fnmatch.fnmatch(r.rsplit("/", 1)[-1], p) for p in TEST_PATTERNS)]
    report.checks.append(
        Check("tests", CATALOGUE["tests"], Status.PASS, f"{len(tests)} test file{'s' * (len(tests) != 1)}")
        if tests
        else Check(
            "tests",
            CATALOGUE["tests"],
            Status.WARN,
            "No test files found",
            "Add one test for the core logic (pytest, Vitest, xUnit)",
        )
    )

    # CI
    ci = [r for r in names if r.startswith(".github/workflows/") and r.endswith((".yml", ".yaml"))]
    ci += [r for r in top if r == ".gitlab-ci.yml"]
    report.checks.append(
        Check("ci", CATALOGUE["ci"], Status.PASS, ", ".join(sorted(ci)[:2]))
        if ci
        else Check(
            "ci",
            CATALOGUE["ci"],
            Status.WARN,
            "No CI workflow",
            "Add .github/workflows/ci.yml that runs lint + tests on push",
        )
    )

    # Lockfile
    manifests = [m for m in MANIFESTS if m in top]
    missing = [m for m in manifests if not any(lock in top for lock in MANIFESTS[m])]
    if not manifests:
        report.checks.append(
            Check("lockfile", CATALOGUE["lockfile"], Status.INFO, "No package manifest found")
        )
    elif missing:
        report.checks.append(
            Check(
                "lockfile",
                CATALOGUE["lockfile"],
                Status.WARN,
                f"{', '.join(missing)} without a lockfile",
                "Commit the lockfile so installs are reproducible",
            )
        )
    else:
        locks = [lock for m in manifests for lock in MANIFESTS[m] if lock in top]
        report.checks.append(Check("lockfile", CATALOGUE["lockfile"], Status.PASS, ", ".join(locks)))

    # Secrets
    secret_files = [
        r
        for r in sorted(names)
        if r.rsplit("/", 1)[-1] not in SECRET_SAFE
        and any(fnmatch.fnmatch(r.rsplit("/", 1)[-1], p) for p in SECRET_PATTERNS)
    ]
    exposed = [r for r in secret_files if not is_git_ignored(r, gitignore)]
    if exposed:
        report.checks.append(
            Check(
                "secrets",
                CATALOGUE["secrets"],
                Status.FAIL,
                f"Not git-ignored: {', '.join(exposed[:3])}{' …' if len(exposed) > 3 else ''}",
                f"Add {exposed[0].rsplit('/', 1)[-1]} to .gitignore; rotate any key that was committed",
            )
        )
    elif secret_files:
        report.checks.append(
            Check(
                "secrets",
                CATALOGUE["secrets"],
                Status.PASS,
                f"{len(secret_files)} secret file(s) present but git-ignored",
            )
        )
    else:
        report.checks.append(Check("secrets", CATALOGUE["secrets"], Status.PASS, "None found"))

    # Large files
    big = sorted((f for f in files if f[1] > max_file_bytes), key=lambda f: -f[1])
    report.checks.append(
        Check(
            "large-files",
            CATALOGUE["large-files"],
            Status.WARN,
            ", ".join(f"{r} ({human_size(s)})" for r, s in big[:2])
            + (f" +{len(big) - 2} more" if len(big) > 2 else ""),
            "Move binaries to releases/LFS/object storage",
        )
        if big
        else Check(
            "large-files", CATALOGUE["large-files"], Status.PASS, f"All under {human_size(max_file_bytes)}"
        )
    )

    # TODOs (info only)
    todos = 0
    for rel, size in files:
        if Path(rel).suffix.lower() in TEXT_SUFFIXES and size < 1_000_000:
            try:
                text = (root / rel).read_text(encoding="utf-8", errors="ignore")
            except OSError:
                continue
            todos += text.count("TODO") + text.count("FIXME")
    report.checks.append(
        Check("todos", CATALOGUE["todos"], Status.INFO, f"{todos} marker{'s' * (todos != 1)}")
    )
    return report
