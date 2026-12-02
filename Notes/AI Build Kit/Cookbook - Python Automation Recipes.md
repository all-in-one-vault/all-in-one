---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, cookbook, python, automation, windows]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "62 paste-ready Python 3.12+ automation recipes: uv projects and single-file scripts, pathlib, argparse and Typer CLIs, subprocess, requests/httpx with retries, JSON/CSV/YAML/TOML, Excel with openpyxl, Pillow image batches, file watching, scheduling, Windows registry/known folders/COM/single-instance, logging, asyncio and process pools, PyInstaller caveats, plus SQLite storage, keyring secrets, Discord webhooks, paginated API pulls and pytest for scripts."
use-when: ["writing a Python script or small tool to automate files, images, spreadsheets or web calls", "turning a script into a CLI with Typer or argparse", "calling APIs with timeouts and retries", "doing Windows-specific automation (registry, startup, Office COM)", "packaging a script with uv or PyInstaller"]
stack: [python, uv, typer, httpx, requests, openpyxl, pillow, pywin32]
level: intermediate
---

# Cookbook - Python Automation Recipes

> [!summary] TL;DR
> - Use **uv** for everything: `uv init`, `uv add`, `uv run`, and PEP 723 inline dependencies for single-file scripts. Target Python **3.12+** (3.13/3.14 are current; check `uv python list`).
> - `pathlib.Path` for all paths, `encoding="utf-8"` on every `open()`, `newline=""` for CSV. Windows defaults otherwise bite.
> - `subprocess.run([...], check=True, capture_output=True, text=True, timeout=...)` with a list, never `shell=True` with user input.
> - HTTP: always set a timeout. `requests` + urllib3 `Retry` or `httpx` + `tenacity`.
> - On Windows, `zoneinfo` needs the `tzdata` package, `ProcessPoolExecutor` needs an `if __name__ == "__main__":` guard, and PyInstaller one-file builds trigger antivirus more often.
> - **5 recipes added on 2026-11-28** (SQLite, keyring, Discord webhook, paginated API, pytest) are in [[#Storage, secrets, notifications and tests]]; like the rest of this note they are not run.

## Use this note when
- You need a correct snippet for a script that moves files, edits spreadsheets, resizes images, calls APIs or pokes Windows.
- Wrong note? Language overview and when to choose Python: [[Python for Tools and Automation]]. When a script should become a real app: [[Automation Scripts and When to Graduate]]. CLI product design: [[CLI Tools Build Guide]]. Node equivalents: [[Cookbook - TypeScript and Node Everyday Tasks]].

## Contents
1. [[#Project setup and packaging]] (5)
2. [[#Files and paths]] (8)
3. [[#CLIs]] (3)
4. [[#Running other programs]] (3)
5. [[#HTTP]] (4)
6. [[#Data formats and config]] (6)
7. [[#Excel with openpyxl]] (2)
8. [[#Images with Pillow]] (3)
9. [[#Watching and scheduling]] (4)
10. [[#Windows-specific]] (6)
11. [[#Logging]] (2)
12. [[#Concurrency]] (5)
13. [[#Odds and ends]] (6)
14. [[#Storage, secrets, notifications and tests]] (5): [[#Small local database with sqlite3]] · [[#Keep secrets in the OS keyring]] · [[#Post to a Discord webhook]] · [[#Pull every page from a paginated API]] · [[#Test a script with pytest]]

---

## Project setup and packaging

### New project with uv
Use when starting any tool that will grow beyond one file.

Not run — check before use.
```bash
uv init --package my-tool      # src/my_tool layout with an entry point
cd my-tool
uv python pin 3.13
uv add httpx typer rich
uv add --dev pytest ruff
uv run my-tool --help           # runs in the project's .venv, creating it if needed
uv run pytest
uv lock --upgrade               # refresh pinned versions
```
- Commit `pyproject.toml`, `uv.lock` and `.python-version`. Don't commit `.venv`.
- `uv sync` recreates the exact environment on another machine.

### Single-file script with inline dependencies
Use when a script needs packages but you don't want a project.

Not run — check before use.
```python
# /// script
# requires-python = ">=3.12"
# dependencies = ["httpx>=0.27", "rich"]
# ///
"""Print the status of a few URLs."""
import httpx
from rich import print

for url in ["https://example.com", "https://www.python.org"]:
    r = httpx.get(url, timeout=10, follow_redirects=True)
    print(f"[bold]{url}[/bold] -> {r.status_code}")
```

Not run — check before use.
```bash
uv run check_sites.py
uv add --script check_sites.py pyyaml   # adds to the header for you
```
- This is PEP 723. uv caches the environment, so the second run starts instantly.

### Console entry point
Use when `uv run my-tool` or an installed command should call your function.

Not run — check before use.
```toml
# pyproject.toml
[project]
name = "my-tool"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = ["typer>=0.12"]

[project.scripts]
my-tool = "my_tool.cli:app"

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"
```
- `uv tool install .` installs it globally on your PATH in its own environment.

### Build a Windows exe with PyInstaller
Use when sharing a tool with someone who has no Python.

Not run — check before use.
```bash
uv run --with pyinstaller pyinstaller --onedir --noconsole --name MyTool ^
  --add-data "assets;assets" src/my_tool/__main__.py
# output: dist/MyTool/MyTool.exe
```
- Prefer `--onedir` over `--onefile`: one-file unpacks to a temp folder on each start (slow) and is flagged by antivirus far more often. See [[Antivirus False Positives]].
- Build on the OS you target (no cross-compiling). Unsigned exes get SmartScreen warnings; see [[Code Signing and SmartScreen]] and [[Packaging and Installers]].
- PyInstaller does not hide your code; it is easy to extract. Never embed API keys.

### Find bundled files at runtime
Use when a PyInstaller build must load assets.

Not run — check before use.
```python
import sys
from pathlib import Path


def resource_path(relative: str) -> Path:
    """Works in dev and inside a PyInstaller bundle."""
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
    return base / relative


icon = resource_path("assets/icon.png")
```
- `--add-data` uses `;` as the separator on Windows in older PyInstaller versions and `:` elsewhere; recent versions accept `:` everywhere (**unverified** per version).

---

## Files and paths

### pathlib basics
Use when building, reading or inspecting any path.

Not run — check before use.
```python
from pathlib import Path

home = Path.home()
downloads = home / "Downloads"
report = downloads / "report.txt"

report.parent.mkdir(parents=True, exist_ok=True)
report.write_text("hello\n", encoding="utf-8")
text = report.read_text(encoding="utf-8")

print(report.name, report.stem, report.suffix)   # report.txt report .txt
print(report.with_suffix(".md"))
print(report.exists(), report.is_file(), report.stat().st_size)
report.unlink(missing_ok=True)
```
- Always pass `encoding="utf-8"`. On Windows the default can still be the ANSI code page unless UTF-8 mode is on (Python 3.15 is planned to default to UTF-8, **unverified**).

### Find files with glob and rglob
Use when collecting files by pattern.

Not run — check before use.
```python
from pathlib import Path

root = Path("photos")
jpgs = sorted(p for p in root.rglob("*") if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg"})
recent = [p for p in root.rglob("*.png") if p.stat().st_mtime > 1_764_000_000]
top_level_txt = list(root.glob("*.txt"))
```
- Matching is case-sensitive on Linux and macOS, case-insensitive on Windows. Lower-case the suffix yourself for portable code.
- `rglob` follows into every folder, including `.git` and `node_modules`. Filter or use `os.walk` and prune `dirnames`.

### Write a file atomically
Use when saving state or config that must never be half-written.

Not run — check before use.
```python
import os
import tempfile
from pathlib import Path


def write_atomic(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=f".{path.name}.", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="") as f:
            f.write(text)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, path)  # atomic on the same drive, overwrites on Windows too
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise
```
- Use `os.replace`, not `os.rename`; `rename` fails on Windows if the target exists.
- If antivirus or Excel holds the target open, `os.replace` raises `PermissionError`. Retry a few times.

### Temporary files and folders
Use when you need scratch space that cleans itself up.

Not run — check before use.
```python
import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory(prefix="mytool-") as tmp:
    work = Path(tmp)
    (work / "data.json").write_text("{}", encoding="utf-8")
    # folder and contents are deleted when the block ends
```

### Per-user app folders
Use when storing settings, caches or logs in the right OS location.

Not run — check before use.
```python
from pathlib import Path
from platformdirs import user_cache_path, user_config_path, user_log_path

APP = "MyTool"
config_dir = user_config_path(APP, appauthor=False, ensure_exists=True)  # %APPDATA%\MyTool on Windows
cache_dir = user_cache_path(APP, appauthor=False, ensure_exists=True)    # %LOCALAPPDATA%\MyTool\Cache
log_dir = user_log_path(APP, appauthor=False, ensure_exists=True)
settings = config_dir / "settings.toml"
```
- Never write next to the exe; `Program Files` is read-only for normal users. Folder reference: [[Windows Paths Registry and Protocol Handlers Reference]].

### Hash a file
Use when checking integrity or detecting changed files.

Not run — check before use.
```python
import hashlib
from pathlib import Path


def sha256_file(path: Path) -> str:
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()  # Python 3.11+
```

### Find duplicate files
Use when cleaning up photo or download folders.

Not run — check before use.
```python
from collections import defaultdict
from pathlib import Path


def find_duplicates(root: Path) -> list[list[Path]]:
    by_size: dict[int, list[Path]] = defaultdict(list)
    for p in root.rglob("*"):
        if p.is_file():
            by_size[p.stat().st_size].append(p)

    by_hash: dict[str, list[Path]] = defaultdict(list)
    for same_size in by_size.values():
        if len(same_size) < 2:
            continue  # unique size, cannot be a duplicate
        for p in same_size:
            by_hash[sha256_file(p)].append(p)
    return [group for group in by_hash.values() if len(group) > 1]


for group in find_duplicates(Path.home() / "Downloads"):
    print("Duplicates:", *group, sep="\n  ")
```
- Grouping by size first avoids hashing most files. Report first; delete only after the user reviews, and prefer the Recycle Bin (`send2trash`).

### Bulk rename with a dry run
Use when renaming many files by a rule.

Not run — check before use.
```python
import re
from pathlib import Path


def bulk_rename(folder: Path, pattern: str, replacement: str, apply: bool = False) -> None:
    rx = re.compile(pattern)
    planned: list[tuple[Path, Path]] = []
    for p in sorted(folder.iterdir()):
        if not p.is_file():
            continue
        new_name = rx.sub(replacement, p.name)
        if new_name != p.name:
            planned.append((p, p.with_name(new_name)))

    targets = [dst for _, dst in planned]
    if len(set(targets)) != len(targets):
        raise SystemExit("Two files would get the same name; aborting")

    for src, dst in planned:
        print(f"{src.name}  ->  {dst.name}")
        if apply:
            if dst.exists():
                raise SystemExit(f"{dst} already exists")
            src.rename(dst)
    if not apply:
        print(f"\n{len(planned)} files would be renamed. Run with apply=True to do it.")


bulk_rename(Path("shots"), r"^IMG_(\d+)", r"holiday-\1")
```
- Regex help: [[Regex and Text Processing Cheat Sheet]].

---

## CLIs

### argparse (no dependency)
Use when a script needs flags and you want only the standard library.

Not run — check before use.
```python
import argparse
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser(description="Resize images in a folder.")
    parser.add_argument("folder", type=Path, help="folder with images")
    parser.add_argument("-w", "--width", type=int, default=1280, help="max width in pixels (default 1280)")
    parser.add_argument("-o", "--out", type=Path, default=Path("out"))
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("-v", "--verbose", action="count", default=0)
    args = parser.parse_args()

    if not args.folder.is_dir():
        parser.error(f"{args.folder} is not a folder")  # exits with code 2
    print(args.folder, args.width, args.out, args.dry_run, args.verbose)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### Typer CLI with subcommands
Use when the tool has several commands and you want help text and validation for free.

Not run — check before use.
```python
from pathlib import Path
from typing import Annotated

import typer

app = typer.Typer(help="Photo tools.", no_args_is_help=True)


@app.command()
def resize(
    folder: Annotated[Path, typer.Argument(exists=True, file_okay=False, help="Folder with images")],
    width: Annotated[int, typer.Option("--width", "-w", min=16, help="Max width")] = 1280,
    dry_run: Annotated[bool, typer.Option(help="Show what would happen")] = False,
) -> None:
    """Resize every image in FOLDER."""
    typer.echo(f"Resizing {folder} to {width}px (dry run: {dry_run})")


@app.command()
def dedupe(folder: Annotated[Path, typer.Argument(exists=True, file_okay=False)]) -> None:
    """List duplicate files in FOLDER."""
    typer.echo(f"Scanning {folder}")


if __name__ == "__main__":
    app()
```
- With only one `@app.command()`, Typer runs it directly without a subcommand name. Add a second command or `@app.callback()` to force subcommands.
- Exit with an error: `raise typer.Exit(code=1)`.

### Progress bar with rich
Use when a loop takes more than a few seconds.

Not run — check before use.
```python
from rich.progress import track

for path in track(files, description="Processing…"):
    process(path)
```
- `tqdm` is the alternative: `for p in tqdm(files): ...`.

---

## Running other programs

### Run a command and capture output
Use when calling git, ffmpeg, PowerShell or any CLI.

Not run — check before use.
```python
import subprocess
import sys

NO_WINDOW = subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0

result = subprocess.run(
    ["git", "status", "--short"],
    cwd="C:/Projects/my-repo",
    capture_output=True,
    encoding="utf-8",
    errors="replace",
    timeout=30,
    check=True,            # raises CalledProcessError on non-zero exit
    creationflags=NO_WINDOW,
)
print(result.stdout)
```
- Pass a list. `shell=True` with any user text is command injection.
- `CREATE_NO_WINDOW` stops a console window flashing when a GUI or `pythonw` script runs a console program.

### Stream output line by line
Use when a long command should show progress as it runs.

Not run — check before use.
```python
import subprocess

cmd = ["ffmpeg", "-y", "-i", "in.mp4", "out.webm"]
with subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding="utf-8", errors="replace", bufsize=1) as proc:
    assert proc.stdout is not None
    for line in proc.stdout:
        print(line, end="")
if proc.returncode != 0:
    raise SystemExit(f"ffmpeg failed with code {proc.returncode}")
```
- Merging stderr into stdout (`stderr=STDOUT`) avoids a deadlock where one full pipe blocks the child.

### Run PowerShell and open files
Use when Windows automation is easier in PowerShell, or you want to open a file with its default app.

Not run — check before use.
```python
import os
import subprocess
from pathlib import Path

ps = subprocess.run(
    ["powershell", "-NoProfile", "-NonInteractive", "-Command", "Get-Date -Format o"],
    capture_output=True, encoding="utf-8", check=True, timeout=30,
)
print(ps.stdout.strip())

report = Path("report.xlsx").resolve()
os.startfile(report)                                        # open in Excel (Windows only)
subprocess.run(["explorer", f"/select,{report}"])           # show it selected in Explorer
```
- `explorer` returns exit code 1 even on success, so don't use `check=True` with it.

---

## HTTP

### requests session with retries
Use when calling REST APIs in a sync script.

Not run — check before use.
```python
import os

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry


def make_session() -> requests.Session:
    retry = Retry(
        total=5,
        backoff_factor=0.5,                       # 0.5, 1, 2, 4 s ...
        status_forcelist=(429, 500, 502, 503, 504),
        allowed_methods=frozenset({"GET", "HEAD", "PUT", "DELETE", "OPTIONS"}),
        respect_retry_after_header=True,
    )
    s = requests.Session()
    s.mount("https://", HTTPAdapter(max_retries=retry))
    s.headers.update({"User-Agent": "my-tool/1.0", "Authorization": f"Bearer {os.environ['API_TOKEN']}"})
    return s


session = make_session()
resp = session.get("https://api.example.com/items", params={"page": 1}, timeout=(5, 30))  # (connect, read)
resp.raise_for_status()
items = resp.json()
```
- requests has **no default timeout**. Always pass `timeout=`.
- POST is left out of `allowed_methods` on purpose; retrying it can create duplicates.

### httpx client with timeouts
Use when you want one library for sync and async, or HTTP/2.

Not run — check before use.
```python
import httpx

timeout = httpx.Timeout(10.0, connect=5.0)
transport = httpx.HTTPTransport(retries=3)  # retries connection errors only, not 5xx

with httpx.Client(base_url="https://api.example.com", timeout=timeout, transport=transport, follow_redirects=True) as client:
    r = client.get("/items", params={"page": 1})
    r.raise_for_status()
    data = r.json()
```
- httpx does have a default timeout (5 s), unlike requests. It does not follow redirects unless you ask.

### Retry anything with tenacity
Use when retrying on status codes or custom errors.

Not run — check before use.
```python
import httpx
from tenacity import retry, retry_if_exception, stop_after_attempt, wait_exponential_jitter

RETRYABLE = {429, 500, 502, 503, 504}


def _is_retryable(exc: BaseException) -> bool:
    if isinstance(exc, httpx.TransportError):
        return True
    return isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code in RETRYABLE


@retry(stop=stop_after_attempt(5), wait=wait_exponential_jitter(initial=0.5, max=20), retry=retry_if_exception(_is_retryable), reraise=True)
def get_json(client: httpx.Client, url: str) -> dict:
    r = client.get(url)
    r.raise_for_status()
    return r.json()
```
- `reraise=True` raises the original error after the last try instead of `RetryError`.

### Stream a big download to disk
Use when downloading files larger than memory.

Not run — check before use.
```python
from pathlib import Path

import httpx


def download(url: str, dest: Path) -> None:
    part = dest.with_suffix(dest.suffix + ".part")
    with httpx.stream("GET", url, timeout=60, follow_redirects=True) as r:
        r.raise_for_status()
        with part.open("wb") as f:
            for chunk in r.iter_bytes(chunk_size=1 << 16):
                f.write(chunk)
    part.replace(dest)
```
- Only download from sources you trust, and never run what you download without checking it.

---

## Data formats and config

### JSON read and write
Use when saving settings or API data.

Not run — check before use.
```python
import json
from pathlib import Path

path = Path("data.json")
data = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
data["runs"] = data.get("runs", 0) + 1
write_atomic(path, json.dumps(data, indent=2, ensure_ascii=False) + "\n")
```
- `json` cannot write `datetime`, `Path` or `set`. Pass `default=str` or convert first.

### CSV read and write
Use when handling spreadsheets exported as CSV.

Not run — check before use.
```python
import csv
from pathlib import Path

with Path("in.csv").open(newline="", encoding="utf-8-sig") as f:   # utf-8-sig strips Excel's BOM
    rows = list(csv.DictReader(f))

for row in rows:
    row["total"] = f"{float(row['price']) * int(row['qty']):.2f}"

with Path("out.csv").open("w", newline="", encoding="utf-8-sig") as f:  # BOM so Excel shows £ and accents
    writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()) if rows else ["price", "qty", "total"])
    writer.writeheader()
    writer.writerows(rows)
```
- Forgetting `newline=""` gives blank lines between rows on Windows.
- Excel in some European locales (German, French and others) may save CSV with `;`. Use `csv.Sniffer().sniff(sample)` if unsure.

### YAML safely
Use when reading human-edited config.

Not run — check before use.
```python
from pathlib import Path

import yaml

config = yaml.safe_load(Path("config.yaml").read_text(encoding="utf-8")) or {}
Path("out.yaml").write_text(yaml.safe_dump(config, sort_keys=False, allow_unicode=True), encoding="utf-8")
```
- Never use `yaml.load` without `SafeLoader`; it can build arbitrary objects. YAML also turns `no` into `False` and `1:30` oddities; quote strings.

### TOML read and write
Use when using `pyproject`-style config files.

Not run — check before use.
```python
import tomllib  # standard library, read-only, Python 3.11+
from pathlib import Path

import tomli_w  # pip/uv add tomli-w for writing

with Path("settings.toml").open("rb") as f:   # tomllib needs binary mode
    settings = tomllib.load(f)

settings.setdefault("ui", {})["theme"] = "dark"
write_atomic(Path("settings.toml"), tomli_w.dumps(settings))
```
- `tomli_w` drops comments. If users hand-edit the file, use `tomlkit` to keep comments and order.

### Validate config with pydantic
Use when a config file must have the right shape and you want clear errors.

Not run — check before use.
```python
import tomllib
from pathlib import Path

from pydantic import BaseModel, Field, HttpUrl, ValidationError


class Target(BaseModel):
    name: str
    url: HttpUrl


class Config(BaseModel):
    output_dir: Path = Path("out")
    concurrency: int = Field(default=4, ge=1, le=32)
    targets: list[Target] = Field(min_length=1)


def load_config(path: Path) -> Config:
    try:
        with path.open("rb") as f:
            return Config.model_validate(tomllib.load(f))
    except ValidationError as e:
        raise SystemExit(f"Bad config in {path}:\n{e}") from e
```
- Pydantic v2 API: `model_validate`, `model_dump`, `model_dump_json`. v1's `parse_obj`/`dict()` are gone or deprecated.

### Settings from environment variables
Use when a tool needs secrets and options from env vars or a `.env` file.

Not run — check before use.
```python
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="MYTOOL_", env_file=".env", env_file_encoding="utf-8")

    api_token: SecretStr               # MYTOOL_API_TOKEN, required
    base_url: str = "https://api.example.com"
    debug: bool = False


settings = Settings()  # raises a clear error if MYTOOL_API_TOKEN is missing
headers = {"Authorization": f"Bearer {settings.api_token.get_secret_value()}"}
```
- `SecretStr` prints as `**********` in logs and reprs. Keep `.env` out of git.

---

## Excel with openpyxl

### Read rows from a workbook
Use when pulling data out of `.xlsx` files.

Not run — check before use.
```python
from pathlib import Path

from openpyxl import load_workbook

wb = load_workbook(Path("sales.xlsx"), read_only=True, data_only=True)  # data_only: cached formula results
try:
    ws = wb["Sales"]
    header = [c.value for c in next(ws.iter_rows(min_row=1, max_row=1))]
    rows = [dict(zip(header, values)) for values in ws.iter_rows(min_row=2, values_only=True) if any(values)]
finally:
    wb.close()  # read-only mode keeps the file open until closed
```
- `data_only=True` returns `None` for formulas if the file was never opened and saved in Excel (no cached values).
- openpyxl cannot read `.xls` (old format). Convert first or use `xlrd` for `.xls`.

### Write a formatted report
Use when producing a spreadsheet people will open in Excel.

Not run — check before use.
```python
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

rows = [("Alice", 12, 19.99), ("Bob", 3, 5.50)]

wb = Workbook()
ws = wb.active
assert ws is not None
ws.title = "Report"
ws.append(["Name", "Qty", "Price", "Total"])
for i, (name, qty, price) in enumerate(rows, start=2):
    ws.append([name, qty, price, f"=B{i}*C{i}"])

header_fill = PatternFill("solid", fgColor="1F4E78")
for cell in ws[1]:
    cell.font = Font(bold=True, color="FFFFFF")
    cell.fill = header_fill
    cell.alignment = Alignment(horizontal="center")

for row in ws.iter_rows(min_row=2, min_col=3, max_col=4):
    for cell in row:
        cell.number_format = "£#,##0.00"   # or "$#,##0.00", "#,##0.00 €" for your currency

for col_idx, column in enumerate(ws.columns, start=1):
    width = max(len(str(c.value or "")) for c in column)
    ws.column_dimensions[get_column_letter(col_idx)].width = min(width + 2, 60)

ws.freeze_panes = "A2"
ws.auto_filter.ref = ws.dimensions
wb.save(Path("report.xlsx"))
```
- Colours in openpyxl are hex without `#` (`1F4E78`). Formulas are saved as text; Excel calculates them on open.
- Saving fails with `PermissionError` if the file is open in Excel. Tell the user to close it.

---

## Images with Pillow

### Resize and convert one image
Use when making thumbnails or web-sized copies.

Not run — check before use.
```python
from pathlib import Path

from PIL import Image, ImageOps


def resize_image(src: Path, dst: Path, max_size: int = 1280) -> None:
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im)            # respect phone rotation
        im.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)  # keeps aspect ratio, never upsizes
        if dst.suffix.lower() in {".jpg", ".jpeg"} and im.mode not in ("RGB", "L"):
            im = im.convert("RGB")                  # JPEG has no alpha
        dst.parent.mkdir(parents=True, exist_ok=True)
        im.save(dst, quality=85, optimize=True)
```
- Without `exif_transpose`, phone photos come out sideways.
- Saving as JPEG strips EXIF unless you pass `exif=...`, which is usually good for privacy (location data).

### Batch convert to WebP in parallel
Use when converting hundreds of images using all CPU cores.

Not run — check before use.
```python
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path

from PIL import Image, ImageOps


def to_webp(src: Path, out_dir: Path) -> Path:
    dst = out_dir / (src.stem + ".webp")
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im)
        im.thumbnail((1920, 1920))
        im.save(dst, "WEBP", quality=80, method=6)
    return dst


def main() -> None:
    src_dir, out_dir = Path("photos"), Path("webp")
    out_dir.mkdir(exist_ok=True)
    files = [p for p in src_dir.iterdir() if p.suffix.lower() in {".jpg", ".jpeg", ".png"}]
    with ProcessPoolExecutor() as pool:
        futures = {pool.submit(to_webp, f, out_dir): f for f in files}
        for fut in as_completed(futures):
            try:
                print("ok", fut.result().name)
            except Exception as e:
                print("failed", futures[fut].name, e)


if __name__ == "__main__":   # required on Windows: child processes re-import this file
    main()
```

### Add a text watermark
Use when stamping images with a name or date.

Not run — check before use.
```python
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def watermark(src: Path, dst: Path, text: str) -> None:
    with Image.open(src).convert("RGBA") as base:
        layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
        draw = ImageDraw.Draw(layer)
        size = max(16, base.width // 30)
        try:
            font = ImageFont.truetype("arial.ttf", size)  # found in C:\Windows\Fonts
        except OSError:
            font = ImageFont.load_default(size=size)      # Pillow 10.1+
        left, top, right, bottom = draw.textbbox((0, 0), text, font=font)
        x = base.width - (right - left) - 20
        y = base.height - (bottom - top) - 20
        draw.text((x, y), text, font=font, fill=(255, 255, 255, 160))
        Image.alpha_composite(base, layer).convert("RGB").save(dst, quality=90)
```

---

## Watching and scheduling

### Watch a folder for new files
Use when auto-processing files dropped into an inbox folder.

Not run — check before use.
```python
from pathlib import Path

from watchfiles import Change, watch

INBOX = Path("inbox")
INBOX.mkdir(exist_ok=True)

for changes in watch(INBOX, debounce=800):       # groups bursts of events
    for change, raw_path in changes:
        path = Path(raw_path)
        if change == Change.added and path.suffix.lower() == ".csv":
            print("new file:", path.name)
```
- `watchdog` is the other common choice (Observer plus event handler classes). Both can miss events on network drives; poll those instead.

### Wait until a file has finished copying
Use when a watcher fires before a big file is fully written.

Not run — check before use.
```python
import time
from pathlib import Path


def wait_until_stable(path: Path, checks: int = 3, interval: float = 1.0, timeout: float = 300) -> bool:
    deadline = time.monotonic() + timeout
    last, stable = -1, 0
    while time.monotonic() < deadline:
        try:
            size = path.stat().st_size
            with path.open("rb"):
                pass  # on Windows, opening fails while another process holds it exclusively
        except (FileNotFoundError, PermissionError):
            stable = 0
        else:
            stable = stable + 1 if size == last else 0
            last = size
            if stable >= checks:
                return True
        time.sleep(interval)
    return False
```

### In-process schedule
Use when a long-running script should do jobs at set times.

Not run — check before use.
```python
import time

import schedule


def daily_report() -> None:
    print("building report")


schedule.every().day.at("09:00", "Europe/London").do(daily_report)
schedule.every(15).minutes.do(lambda: print("heartbeat"))

while True:
    schedule.run_pending()
    time.sleep(30)
```
- If the machine sleeps, missed jobs don't run. For jobs that must happen, use the OS scheduler (next) or APScheduler with a job store.
- The time-zone argument needs `pytz` or a recent `schedule` release (**unverified** which).

### Windows Task Scheduler
Use when a script must run daily even if nothing else is running.

Not run — check before use.
```bat
:: Run daily at 09:00 as the current user, hidden (pythonw has no console)
schtasks /Create /SC DAILY /ST 09:00 /TN "MyTool\DailyReport" ^
  /TR "\"C:\Users\me\my-tool\.venv\Scripts\pythonw.exe\" \"C:\Users\me\my-tool\report.py\""

schtasks /Run /TN "MyTool\DailyReport"
schtasks /Delete /TN "MyTool\DailyReport" /F
```
- Tasks start in `C:\Windows\System32`. Use absolute paths or `Path(__file__).parent` in the script.
- `pythonw` swallows errors silently; log to a file (see Logging).

---

## Windows-specific

### Read and write the registry (HKCU)
Use when storing small per-user settings or reading Windows config.

Not run — check before use.
```python
import winreg

KEY = r"Software\MyTool"


def set_setting(name: str, value: str) -> None:
    with winreg.CreateKeyEx(winreg.HKEY_CURRENT_USER, KEY, 0, winreg.KEY_WRITE) as k:
        winreg.SetValueEx(k, name, 0, winreg.REG_SZ, value)


def get_setting(name: str) -> str | None:
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, KEY) as k:
            value, _kind = winreg.QueryValueEx(k, name)
            return str(value)
    except FileNotFoundError:
        return None
```
- Stick to `HKEY_CURRENT_USER`; writing `HKEY_LOCAL_MACHINE` needs admin. Prefer a settings file for anything big.

### Start with Windows (Run key)
Use when a tray tool should launch at sign-in, after the user opts in.

Not run — check before use.
```python
import sys
import winreg

RUN = r"Software\Microsoft\Windows\CurrentVersion\Run"
NAME = "MyTool"


def set_autostart(enabled: bool) -> None:
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN, 0, winreg.KEY_SET_VALUE) as k:
        if enabled:
            winreg.SetValueEx(k, NAME, 0, winreg.REG_SZ, f'"{sys.executable}" --minimised')
        else:
            try:
                winreg.DeleteValue(k, NAME)
            except FileNotFoundError:
                pass
```
- Make it an opt-in setting, never a silent default. In a PyInstaller build `sys.executable` is your exe; in dev it is python.exe and you must add the script path.

### Get real known folders (Downloads, Documents)
Use when a user has moved Downloads or Documents to another drive or OneDrive.

Not run — check before use.
```python
import ctypes
import uuid
from ctypes import wintypes
from pathlib import Path


class GUID(ctypes.Structure):
    _fields_ = [("Data1", wintypes.DWORD), ("Data2", wintypes.WORD), ("Data3", wintypes.WORD), ("Data4", ctypes.c_ubyte * 8)]


FOLDERID_DOWNLOADS = uuid.UUID("{374DE290-123F-4565-9164-39C4925E467B}")
FOLDERID_DOCUMENTS = uuid.UUID("{FDD39AD0-238F-46AF-ADB4-6C85480369C7}")


def known_folder(folder_id: uuid.UUID) -> Path:
    guid = GUID.from_buffer_copy(folder_id.bytes_le)
    out = ctypes.c_wchar_p()
    hr = ctypes.windll.shell32.SHGetKnownFolderPath(ctypes.byref(guid), 0, None, ctypes.byref(out))
    if hr != 0:
        raise OSError(f"SHGetKnownFolderPath failed: {hr:#x}")
    try:
        return Path(out.value or "")
    finally:
        ctypes.windll.ole32.CoTaskMemFree(out)


print(known_folder(FOLDERID_DOWNLOADS))
```
- `Path.home() / "Downloads"` is wrong for users with OneDrive folder backup or a moved Downloads folder.

### Allow only one running copy
Use when a tray app or watcher must not start twice.

Not run — check before use.
```python
import ctypes
import sys
from ctypes import wintypes

ERROR_ALREADY_EXISTS = 183
kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
kernel32.CreateMutexW.restype = wintypes.HANDLE
kernel32.CreateMutexW.argtypes = [ctypes.c_void_p, wintypes.BOOL, wintypes.LPCWSTR]

_mutex = kernel32.CreateMutexW(None, False, "Local\\MyTool_SingleInstance")
if ctypes.get_last_error() == ERROR_ALREADY_EXISTS:
    sys.exit("MyTool is already running.")
# keep _mutex referenced for the life of the process; Windows frees it on exit
```

### Automate Excel or Outlook with pywin32
Use when a task needs the real Office app (refresh pivots, run macros, draft emails).

Not run — check before use.
```python
from pathlib import Path

import win32com.client as win32

excel = win32.DispatchEx("Excel.Application")  # new instance, doesn't hijack the user's open Excel
excel.Visible = False
excel.DisplayAlerts = False
try:
    wb = excel.Workbooks.Open(str(Path("dashboard.xlsx").resolve()))
    wb.RefreshAll()
    excel.CalculateUntilAsyncQueriesDone()
    wb.Save()
    wb.Close(SaveChanges=False)
finally:
    excel.Quit()

outlook = win32.Dispatch("Outlook.Application")
mail = outlook.CreateItem(0)  # 0 = olMailItem
mail.To = "someone@example.com"
mail.Subject = "Weekly report"
mail.Body = "Report attached."
mail.Attachments.Add(str(Path("dashboard.xlsx").resolve()))
mail.Display()  # shows the draft; the user presses Send
```
- COM needs absolute Windows paths as strings. Always `Quit()` in `finally`, or invisible Excel processes pile up.
- Office COM is unsupported for unattended server use. Use `openpyxl` when you only need the file.

### Copy text to the clipboard
Use when a script's result should be pasteable.

Not run — check before use.
```python
import subprocess

def copy_to_clipboard(text: str) -> None:
    subprocess.run(["clip"], input=text.encode("utf-16-le"), check=True)  # clip.exe reads UTF-16 correctly
```
- Cross-platform: `pyperclip.copy(text)`.

---

## Logging

### Console plus rotating file log
Use when any script runs unattended.

Not run — check before use.
```python
import logging
import sys
from logging.handlers import RotatingFileHandler
from pathlib import Path


def setup_logging(log_file: Path, level: int = logging.INFO) -> None:
    log_file.parent.mkdir(parents=True, exist_ok=True)
    fmt = logging.Formatter("%(asctime)s %(levelname)-8s %(name)s: %(message)s", "%Y-%m-%d %H:%M:%S")

    file_handler = RotatingFileHandler(log_file, maxBytes=5_000_000, backupCount=3, encoding="utf-8")
    file_handler.setFormatter(fmt)

    console = logging.StreamHandler(sys.stderr)
    console.setFormatter(fmt)

    root = logging.getLogger()
    root.setLevel(level)
    root.handlers[:] = [file_handler, console]
    logging.getLogger("httpx").setLevel(logging.WARNING)  # quiet chatty libraries


setup_logging(Path("logs/my-tool.log"))
log = logging.getLogger(__name__)
log.info("started")
```
- Under `pythonw.exe`, `sys.stderr` is `None`; skip the console handler when it is.

### Log exceptions with tracebacks
Use when a failure must be diagnosable later.

Not run — check before use.
```python
log = logging.getLogger(__name__)

try:
    process_all()
except Exception:
    log.exception("process_all failed")   # logs at ERROR with the full traceback
    raise SystemExit(1)

log.info("processed %d files in %.1fs", count, elapsed)  # lazy formatting, not f-strings
```
- Never log tokens or passwords. Log the user ID, not the secret.

---

## Concurrency

### Many HTTP calls with asyncio and a limit
Use when fetching hundreds of URLs without hammering the server.

Not run — check before use.
```python
import asyncio

import httpx


async def fetch_all(urls: list[str], limit: int = 10) -> list[dict | BaseException]:
    sem = asyncio.Semaphore(limit)
    async with httpx.AsyncClient(timeout=15, follow_redirects=True) as client:

        async def one(url: str) -> dict:
            async with sem:
                r = await client.get(url)
                r.raise_for_status()
                return r.json()

        return await asyncio.gather(*(one(u) for u in urls), return_exceptions=True)


results = asyncio.run(fetch_all(["https://api.example.com/a", "https://api.example.com/b"]))
ok = [r for r in results if not isinstance(r, BaseException)]
```
- Reuse one `AsyncClient`; creating one per request throws away connection pooling.

### TaskGroup with an overall timeout
Use when several async jobs must all succeed within a time limit.

Not run — check before use.
```python
import asyncio


async def main() -> None:
    async with asyncio.timeout(30):              # Python 3.11+
        async with asyncio.TaskGroup() as tg:
            users = tg.create_task(load_users())
            orders = tg.create_task(load_orders())
    print(len(users.result()), len(orders.result()))


asyncio.run(main())
```
- If one task fails, the group cancels the others and raises an `ExceptionGroup`. Catch with `except* ValueError:`.

### Call blocking code from async
Use when an async program needs a sync library (openpyxl, Pillow, requests).

Not run — check before use.
```python
import asyncio

result = await asyncio.to_thread(resize_image, src, dst, 1280)
```

### Thread pool for I/O-bound work
Use when a sync script downloads or copies many files.

Not run — check before use.
```python
from concurrent.futures import ThreadPoolExecutor, as_completed

with ThreadPoolExecutor(max_workers=8) as pool:
    futures = {pool.submit(download, url, dest): url for url, dest in jobs}
    for fut in as_completed(futures):
        url = futures[fut]
        try:
            fut.result()
            print("done", url)
        except Exception as e:
            print("failed", url, e)
```
- Threads help with waiting (network, disk). For CPU-heavy work use processes (the WebP recipe) because of the GIL; free-threaded builds (3.13t/3.14t) change this but most libraries are not ready (**unverified** for 2026-11).

### Run a job with a timeout
Use when a sync function might hang.

Not run — check before use.
```python
from concurrent.futures import ThreadPoolExecutor, TimeoutError

pool = ThreadPoolExecutor(max_workers=1)
future = pool.submit(slow_call)
try:
    value = future.result(timeout=10)
except TimeoutError:
    print("gave up after 10 s")  # the thread keeps running in the background
finally:
    pool.shutdown(wait=False, cancel_futures=True)
```
- Python cannot kill a thread. If the call must really stop, run it in a subprocess and kill that.

---

## Odds and ends

### Dates and time zones
Use when scheduling, timestamping or showing local times. The example uses `Europe/London`; swap in your users' zone (`America/New_York`, `Europe/Berlin`, `Asia/Tokyo`) — the code is the same.

Not run — check before use.
```python
from datetime import UTC, datetime, timedelta
from zoneinfo import ZoneInfo

LONDON = ZoneInfo("Europe/London")   # on Windows: uv add tzdata

now_utc = datetime.now(UTC)
now_uk = now_utc.astimezone(LONDON)
stamp = now_utc.isoformat()           # store this
parsed = datetime.fromisoformat("2026-11-28T09:30:00+00:00")
tomorrow_9am = (now_uk + timedelta(days=1)).replace(hour=9, minute=0, second=0, microsecond=0)
print(now_uk.strftime("%d %b %Y %H:%M"))  # 28 Nov 2026 14:05
```
- Never use naive `datetime.now()` for stored times. `datetime.utcnow()` is deprecated since 3.12.

### Environment variables and .env
Use when a script needs a token without hard-coding it.

Not run — check before use.
```python
import os

from dotenv import load_dotenv

load_dotenv()                                  # reads .env if present; real env vars win
token = os.environ.get("API_TOKEN")
if not token:
    raise SystemExit("Set API_TOKEN (in the environment or a .env file)")
```

### Zip and unzip
Use when archiving outputs or extracting downloads.

Not run — check before use.
```python
import shutil
import zipfile
from pathlib import Path

shutil.make_archive("backup-2026-11-28", "zip", root_dir="data")   # creates backup-2026-11-28.zip

dest = Path("extracted").resolve()
with zipfile.ZipFile("archive.zip") as zf:
    for member in zf.infolist():
        target = (dest / member.filename).resolve()
        if not target.is_relative_to(dest):
            raise SystemExit(f"Unsafe path in zip: {member.filename}")  # zip-slip guard
    zf.extractall(dest)
```
- Extract untrusted archives into a fresh empty folder and never run what's inside.

### Dataclass for records
Use when passing structured data around a script.

Not run — check before use.
```python
from dataclasses import asdict, dataclass, field
from datetime import date


@dataclass(slots=True, frozen=True)
class Invoice:
    number: str
    customer: str
    amount_pence: int                       # money in integer minor units (pence, cents), never floats
    issued: date = field(default_factory=date.today)


inv = Invoice("INV-001", "Acme", 12_999)
print(asdict(inv))
```

### Retry decorator with no dependency
Use when you need a quick retry without tenacity.

Not run — check before use.
```python
import functools
import random
import time
from collections.abc import Callable
from typing import ParamSpec, TypeVar

P = ParamSpec("P")
R = TypeVar("R")


def retry(attempts: int = 4, base: float = 0.5, exceptions: tuple[type[BaseException], ...] = (Exception,)):
    def decorator(fn: Callable[P, R]) -> Callable[P, R]:
        @functools.wraps(fn)
        def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
            for attempt in range(1, attempts + 1):
                try:
                    return fn(*args, **kwargs)
                except exceptions:
                    if attempt == attempts:
                        raise
                    time.sleep(base * 2 ** (attempt - 1) + random.random() * 0.3)
            raise AssertionError("unreachable")
        return wrapper
    return decorator


@retry(attempts=5, exceptions=(ConnectionError, TimeoutError))
def flaky() -> str:
    ...
```

### Ask before doing something destructive
Use when a script deletes, overwrites or sends something.

Not run — check before use.
```python
import sys


def confirm(prompt: str) -> bool:
    if not sys.stdin.isatty():
        return False  # never assume yes when unattended
    return input(f"{prompt} [y/N] ").strip().lower() in {"y", "yes"}


if confirm(f"Delete {len(dupes)} duplicate files?"):
    from send2trash import send2trash
    for p in dupes:
        send2trash(p)  # Recycle Bin, recoverable
```

---

## Storage, secrets, notifications and tests

Added 2026-11-28. Same style as the rest of the note.

### Small local database with sqlite3
Use when a script needs to remember things between runs (seen items, sales rows, job history) and a CSV is getting awkward.

Not run — check before use.
```python
import sqlite3
from contextlib import closing
from pathlib import Path

DB = Path("data/sales.db")

def connect() -> sqlite3.Connection:
    DB.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB, timeout=10)          # wait up to 10 s if another process holds a lock
    con.row_factory = sqlite3.Row                  # rows behave like dicts: row["amount_pence"]
    con.execute("PRAGMA journal_mode=WAL")         # readers don't block the writer
    con.execute("PRAGMA foreign_keys=ON")
    con.execute("""
        CREATE TABLE IF NOT EXISTS sales (
            order_id     TEXT PRIMARY KEY,
            sold_at      TEXT NOT NULL,            -- ISO 8601 UTC, e.g. 2026-11-28T14:05:00Z
            product      TEXT NOT NULL,
            amount_pence INTEGER NOT NULL
        ) STRICT
    """)
    return con

def save_sales(rows: list[dict]) -> int:
    with closing(connect()) as con, con:           # inner "con" = one transaction, commit or rollback
        cur = con.executemany(
            "INSERT OR IGNORE INTO sales (order_id, sold_at, product, amount_pence) "
            "VALUES (:order_id, :sold_at, :product, :amount_pence)",
            rows,
        )
        return cur.rowcount                        # new rows only; duplicates are ignored

def total_for_day(day_iso: str) -> int:
    with closing(connect()) as con:
        row = con.execute(
            "SELECT COALESCE(SUM(amount_pence), 0) AS total FROM sales WHERE substr(sold_at, 1, 10) = ?",
            (day_iso,),
        ).fetchone()
        return int(row["total"])
```
- `with con:` commits on success and rolls back on an exception, but does **not** close the connection; `closing()` does.
- Always `?`/named parameters, never f-strings in SQL.
- `STRICT` tables need SQLite 3.37+ (Python 3.12 on Windows ships a newer one); drop the keyword on very old systems.
- Money as integer minor units — pence, cents ([[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]).

### Keep secrets in the OS keyring
Use when a script needs an API token and you don't want it in a file or the repo.

Not run — check before use.
```python
# /// script
# requires-python = ">=3.12"
# dependencies = ["keyring"]
# ///
import getpass
import keyring

SERVICE = "sales-report"      # any stable name for your tool

def get_token(name: str = "store_api") -> str:
    token = keyring.get_password(SERVICE, name)
    if token is None:
        token = getpass.getpass(f"Paste the {name} token (stored in Windows Credential Manager): ")
        keyring.set_password(SERVICE, name, token)
    return token

# keyring.delete_password(SERVICE, "store_api")  # to rotate
```
- Windows stores it in Credential Manager (per user); macOS in Keychain; Linux needs a Secret Service backend (GNOME Keyring/KWallet) or it fails.
- In CI there is no keyring; read from an environment variable instead (`os.environ["STORE_API_TOKEN"]`) and set it as a CI secret.
- Never print or log the token; redact it in error messages.

### Post to a Discord webhook
Use when a script should report results (nightly job done, error, sales total) to a Discord channel without running a bot.

Not run — check before use.
```python
import httpx

def post_discord(webhook_url: str, title: str, lines: list[str], ok: bool = True) -> None:
    payload = {
        "username": "Report bot",
        "allowed_mentions": {"parse": []},                 # never ping @everyone by accident
        "embeds": [{
            "title": title[:256],
            "description": "\n".join(lines)[:4096],
            "color": 0x2ECC71 if ok else 0xE74C3C,          # green / red as integers
        }],
    }
    r = httpx.post(webhook_url, json=payload, timeout=10)
    if r.status_code == 429:                               # rate limited: Discord says how long to wait
        retry_after = float(r.json().get("retry_after", 1))
        raise RuntimeError(f"Discord rate limit, retry after {retry_after:.1f} s")
    r.raise_for_status()                                   # 204 No Content on success
```
- The webhook URL is a secret (anyone with it can post); keep it in the keyring or an env var.
- Limits: 10 embeds per message, 6,000 characters across all embeds; the code trims the common fields.
- For two-way interaction (slash commands), build a bot instead: [[Template - Discord Bot]] and [[Discord Bots Build Guide]].

### Pull every page from a paginated API
Use when an API returns results in pages (`?page=2`, `next` links or cursors) and you need all of them, politely.

Not run — check before use.
```python
import time
from collections.abc import Iterator

import httpx

def fetch_all(client: httpx.Client, url: str, params: dict | None = None,
              min_interval: float = 0.5) -> Iterator[dict]:
    """Yield items from a cursor-paginated API: {"items": [...], "next_cursor": "abc" | null}."""
    cursor: str | None = None
    last = 0.0
    while True:
        wait = min_interval - (time.monotonic() - last)
        if wait > 0:
            time.sleep(wait)                                # stay under the API's rate limit
        query = dict(params or {})
        if cursor:
            query["cursor"] = cursor
        r = client.get(url, params=query)
        last = time.monotonic()
        if r.status_code == 429:
            time.sleep(float(r.headers.get("Retry-After", "5")))
            continue
        r.raise_for_status()
        body = r.json()
        yield from body["items"]
        cursor = body.get("next_cursor")
        if not cursor:
            return

# with httpx.Client(base_url="https://api.example.com", timeout=20,
#                   headers={"Authorization": f"Bearer {get_token()}"}) as c:
#     for order in fetch_all(c, "/v1/orders", {"since": "2026-11-27"}):
#         ...
```
- APIs paginate differently (page numbers, `Link` headers, offset/limit); change only the loop's "next" logic.
- Write each page to SQLite as you go so a crash halfway doesn't mean starting over.
- `Retry-After` can also be an HTTP date; handle that if your API sends one.

### Test a script with pytest
Use when a script has grown logic you'd hate to break: parsing, totals, renaming rules.

Not run — check before use.
```python
# tests/test_report.py   run with:  uv run --with pytest pytest -q
from pathlib import Path

import pytest

from report import parse_sales_csv, total_pence   # your functions, kept separate from the CLI code

def test_parse_sales_csv_reads_pence(tmp_path: Path) -> None:
    csv_file = tmp_path / "sales.csv"
    csv_file.write_text("order_id,amount\nA1,4.99\nA2,10.00\n", encoding="utf-8")

    rows = parse_sales_csv(csv_file)

    assert [r["amount_pence"] for r in rows] == [499, 1000]

def test_total_pence_of_nothing_is_zero() -> None:
    assert total_pence([]) == 0

def test_missing_token_fails_clearly(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("STORE_API_TOKEN", raising=False)
    with pytest.raises(SystemExit, match="STORE_API_TOKEN"):
        from report import token_from_env
        token_from_env()
```
- `tmp_path` gives each test its own empty folder; `monkeypatch` changes env vars and attributes and undoes it afterwards.
- Keep I/O at the edges (CLI, HTTP) and logic in plain functions so tests don't need the network. Mock HTTP with `respx` (for httpx) if you must.
- See [[Testing TypeScript, Python and Rust Code]] for coverage and CI setup.

## Worked example

**Goal:** a nightly job for a small online shop (any store with a CSV or JSON export): pull yesterday's orders, store them, and post a summary to the team's Discord channel. Runs from Windows Task Scheduler.

1. **Single-file script** with PEP 723 dependencies (`httpx`, `keyring`) — [[#Single-file script with inline dependencies]].
2. **Token** from [[#Keep secrets in the OS keyring]] on a dev PC, or the `STORE_API_TOKEN` env var on a server.
3. **Pull** with [[#Pull every page from a paginated API]], converting amounts to integer minor units (pence, cents).
4. **Store** with [[#Small local database with sqlite3]] (`INSERT OR IGNORE` makes reruns safe).
5. **Report** with [[#Post to a Discord webhook]]: order count and total for yesterday in the shop's own time zone (via [[#Dates and time zones]]).
6. **Log** to a rotating file ([[#Console plus rotating file log]]) and post a red embed on failure.
7. **Schedule** with [[#Windows Task Scheduler]] using absolute paths (the working directory is `System32`).
8. **Test** the parsing and totals with [[#Test a script with pytest]].

Main flow (Not run — check before use.):
```python
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo
import logging
import os
import sys

import httpx

SHOP_TZ = ZoneInfo("Europe/London")   # the shop's own zone, e.g. "America/New_York"
CURRENCY = "£"                        # or "$", "€"
log = logging.getLogger("nightly")

def main() -> int:
    yesterday: date = datetime.now(SHOP_TZ).date() - timedelta(days=1)
    webhook = os.environ["DISCORD_WEBHOOK_URL"]
    try:
        with httpx.Client(base_url="https://api.example-store.test", timeout=20,
                          headers={"Authorization": f"Bearer {get_token()}"}) as client:
            rows = [
                {"order_id": o["id"], "sold_at": o["created_at"], "product": o["sku"],
                 "amount_pence": round(float(o["total"]) * 100)}
                for o in fetch_all(client, "/v1/orders", {"date": yesterday.isoformat()})
            ]
        added = save_sales(rows)
        total = total_for_day(yesterday.isoformat())
        post_discord(webhook, f"Sales for {yesterday:%a %d %b %Y}",
                     [f"Orders: {len(rows)} ({added} new)", f"Total: {CURRENCY}{total / 100:,.2f}"])
        return 0
    except Exception as exc:                       # top-level boundary: log, report, non-zero exit
        log.exception("Nightly job failed")
        post_discord(webhook, "Nightly sales job failed", [type(exc).__name__], ok=False)
        return 1

if __name__ == "__main__":
    sys.exit(main())
```
`round(float(...) * 100)` is fine for prices with two decimals from an API; for anything with more precision, parse with `decimal.Decimal`. `sold_at` dates are assumed UTC ISO strings, so "yesterday in the shop's zone" and the stored UTC day can differ around midnight — compare in one zone consistently ([[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]).

## What great looks like
Added 2026-12-01. What a finished script built from these recipes should have:

- [ ] Runs with `uv run script.py` (inline `# /// script` metadata or a `pyproject.toml` + `uv.lock`), so dependencies are pinned and reproducible.
- [ ] A real CLI (`argparse` or Typer): `--help`, `--dry-run` for anything destructive, non-zero exit codes on failure.
- [ ] Paths via `pathlib`, text files opened with an explicit `encoding="utf-8"`, writes done atomically (temp then `replace`).
- [ ] HTTP with timeouts, retries with backoff on 429/5xx, and pagination handled.
- [ ] Logging (not `print`) to stderr with levels; secrets from env or `keyring`, never in the script.
- [ ] `ruff check`, `ruff format` and a few `pytest` tests for the pure functions.
- [ ] Idempotent: running twice does no harm; a state file or checks prevent duplicate work.
- [ ] Scheduled runs documented (Task Scheduler / cron / GitHub Actions) with where logs go.
- [ ] When it outgrows a script (users, a UI, a server), it moves to a template: [[Template - Python FastAPI Service]] for an API, [[Template - discord.py Bot]] for a bot ([[Automation Scripts and When to Graduate]]).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `pip install` into the global Python | Breaks other tools; not reproducible | `uv add` / inline script metadata |
| `requests.get(url)` with no timeout | Hangs forever | `timeout=10` (or `httpx` with a `Timeout`) |
| `open(path)` without `encoding` | Mojibake on Windows (cp1252 default before UTF-8 mode) | `encoding="utf-8"` |
| `os.system` / `subprocess.run(cmd, shell=True)` with user input | Command injection | `subprocess.run([exe, arg], check=True)` |
| Bare `except:` or `except Exception: pass` | Hides failures | Catch specific exceptions; log and re-raise |
| String paths with backslashes | Escape bugs, not portable | `pathlib.Path` |
| Overwriting the input file in place | Data loss on crash | Write to a temp file, then `Path.replace` |
| `time.sleep` polling for file changes | Slow and wasteful | `watchfiles` / OS notifications |
| Python 2 or 3.8-era idioms (`typing.List`, `%` formatting) | Noise, lint errors | Built-in generics (`list[str]`), f-strings, `match` |

## Pitfalls
- **Missing encodings.** `open()` without `encoding="utf-8"` corrupts `£` and emoji on Windows. CSV also needs `newline=""`.
- **No timeouts.** `requests.get(url)` can hang forever.
- **`shell=True`** with any outside text: command injection.
- **Hard-coded `C:\Users\Name` paths** or `Path.home() / "Downloads"`. Use `platformdirs` and known folders.
- **Running from Task Scheduler** with relative paths. The working directory is `System32`.
- **ProcessPool without `__main__` guard** on Windows: infinite spawning or a crash.
- **Floats for money.** Use integer minor units (pence, cents) or `decimal.Decimal`.
- **Deleting without review.** Dry-run first, then Recycle Bin via `send2trash`.
- **Global `pip install`.** Breaks other tools. Use `uv` projects, `uv run --with`, or `uv tool install`.
- **Tokens and webhook URLs in the script file.** They leak through Git and screenshots. Keyring or env vars.
- **No `allowed_mentions` on webhooks.** A message containing `@everyone` pings the whole server.

## FAQ

**uv, pip or Poetry?** uv for new work: one fast tool for Python versions, venvs, dependencies, scripts and tools. pip still works inside a venv; Poetry is fine in repos that already use it.

**When should a script become a proper project?** When it has more than one file, tests, or other people run it. `uv init --package` and an entry point ([[#Console entry point]]); see [[Automation Scripts and When to Graduate]].

**requests or httpx?** httpx for new code (sync and async, HTTP/2, timeouts by default); requests is fine and everywhere. Always set a timeout with either.

**How do I run a script at Windows start-up or on a schedule?** Task Scheduler for "every night at 02:00" or "at log on" ([[#Windows Task Scheduler]]); the Run key for "start with Windows" ([[#Start with Windows (Run key)]]).

**Why does my PyInstaller exe get flagged by antivirus?** One-file builds unpack to a temp folder, which looks like malware behaviour. Prefer one-folder builds, sign the exe, or ship as `uv tool install`. See [[Antivirus False Positives]].

**Where should a script keep its data?** Per-user app folders via `platformdirs` ([[#Per-user app folders]]), not next to the script and never in `Program Files`.

**How do I handle local time correctly?** `zoneinfo.ZoneInfo("Europe/London")` or whichever zone your users are in (plus the `tzdata` package on Windows), store UTC, convert for display. See [[#Dates and time zones]].

**Is Python fast enough for image batches?** Yes with Pillow and a process pool ([[#Batch convert to WebP in parallel]]); the work happens in C. Pure-Python loops over pixels are the slow path.

## Unverified / changes fast
- Current Python versions (3.14 released 2025-10; 3.15 planned 2026-10) and Python 3.15 UTF-8 default mode — **unverified** for 2026-11.
- uv command flags (`uv init --package`, `uv python pin`, `uv add --script`) — stable as of mid-2025 from knowledge; **unverified** for 2026-11.
- PyInstaller `--add-data` separator behaviour across versions — **unverified**.
- `schedule` library time-zone support requirements — **unverified**.
- Free-threaded Python library readiness — changes fast; **unverified**.
- Package majors (httpx 0.28/1.0, pydantic 2.x, Pillow 11/12, openpyxl 3.1) — **unverified**.
- Discord webhook limits (10 embeds, 6,000 characters total, `retry_after` in the 429 body) are from knowledge, **unverified** for 2026-11. `keyring` backend availability on headless Linux varies.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Python CLIs and automation tools to learn from.
- [[Official Documentation Directory]] — Python, uv and library doc roots.
- [[Standards, RFCs and Specs Every App Developer Meets]] — ISO 8601, CSV (RFC 4180) and HTTP rules these scripts touch.
- Python `sqlite3` docs — https://docs.python.org/3/library/sqlite3.html
- keyring project — https://github.com/jaraco/keyring
- Discord webhook API — https://discord.com/developers/docs/resources/webhook
- pytest docs (fixtures such as `tmp_path`, `monkeypatch`) — https://docs.pytest.org/

## Sources
- Python docs, https://docs.python.org/3/library/ — `pathlib`, `subprocess` (`CREATE_NO_WINDOW`), `tomllib`, `hashlib.file_digest`, `asyncio.TaskGroup`/`timeout`, `zoneinfo`, `winreg` (from knowledge, not re-checked 2026-11).
- uv docs, https://docs.astral.sh/uv/ — projects, scripts with inline metadata, tools (from knowledge).
- PEP 723, https://peps.python.org/pep-0723/ — inline script metadata format.
- urllib3 Retry, https://urllib3.readthedocs.io/en/stable/reference/urllib3.util.html — `allowed_methods`, `respect_retry_after_header` (from knowledge).
- httpx docs, https://www.python-httpx.org/advanced/ — timeouts, transport retries (from knowledge).
- openpyxl docs, https://openpyxl.readthedocs.io — read-only mode, styles (from knowledge).
- Pillow docs, https://pillow.readthedocs.io — `ImageOps.exif_transpose`, `thumbnail`, `load_default(size)` (from knowledge).
- PyInstaller docs, https://pyinstaller.org/en/stable/ — `_MEIPASS`, one-dir vs one-file (from knowledge).
- Microsoft KNOWNFOLDERID list, https://learn.microsoft.com/windows/win32/shell/knownfolderid — Downloads and Documents GUIDs (from knowledge).

## Related
- [[Python for Tools and Automation]]
- [[Automation Scripts and When to Graduate]]
- [[CLI Tools Build Guide]]
- [[Windows Paths Registry and Protocol Handlers Reference]]
- [[Packaging and Installers]]
- [[Antivirus False Positives]]
- [[Code Signing and SmartScreen]]
- [[Regex and Text Processing Cheat Sheet]]
- [[Terminal and PowerShell Productivity]]
- [[Cookbook - TypeScript and Node Everyday Tasks]]
- [[Note Standard - AI Reference Format]]
- [[Template - Python CLI Package]] — turn a script into a publishable, tested CLI
