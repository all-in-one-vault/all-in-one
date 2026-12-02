---
created: 2026-12-01
updated: 2026-12-01
tags: [desktop, python, pyside6, qt, packaging, pyinstaller, nuitka, windows, macos, linux]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Building a shippable desktop app in Python with PySide6 (Qt for Python 6.12): when Python is the right call, project layout with uv, Widgets vs QML, threads and asyncio without freezing the UI, theming and dark mode, settings, tray and single instance, testing with pytest-qt, packaging with pyside6-deploy, Nuitka or PyInstaller, signing, antivirus false positives, LGPL compliance and installers."
use-when: ["building a desktop tool or internal app in Python with a real GUI", "an automation script needs a window, tray icon or settings screen", "packaging a PySide6 app into an exe or app bundle that doesn't trip antivirus", "keeping a Python GUI responsive while doing slow work", "checking PySide6 LGPL obligations before selling an app", "deciding whether to stay in Python or port to C#, Rust or Tauri"]
stack: [python, pyside6, qt, qml, uv, pyinstaller, nuitka, pytest-qt]
level: intermediate
verified: 2026-12-01
---

# Python Desktop Apps with PySide6

> [!summary] TL;DR
> - **PySide6 6.12.1** (released 2026-12-01, Python **3.10–3.15**, LGPLv3 / GPL, commercial licence available) is the official Qt for Python binding and the best Python choice for a real desktop app on Windows, macOS and Linux. Qt 6.12 is an LTS line.
> - **Python fits** internal tools, data/automation front-ends, hardware and lab tools, and prototypes. It's a weaker fit for tiny always-on tray apps (RAM, start-up) and paid consumer apps (packaging size, antivirus flags). Plan for that before you start ([[Windows Desktop Stack Picks]]).
> - **Never block the UI thread.** Use `QThreadPool` + `QRunnable` or a worker `QObject` moved to a `QThread`, talk back with **signals** only; or use `QtAsyncio` for asyncio code. Never touch widgets from another thread.
> - **Package with folder builds, not onefile:** `pyside6-deploy` (Nuitka-based) or Nuitka `--standalone`, or PyInstaller `--onedir`; then an installer (Inno Setup, MSIX, Velopack) and **code signing**. Onefile self-extracting exes are the top cause of antivirus false positives ([[Antivirus False Positives]]).
> - **LGPL compliance** for closed-source apps: ship PySide6/Qt as separate shared libraries users can replace, include the licence texts and a notice, and don't statically link Qt. Folder builds make this straightforward.

## Use this note when
- A Python script has grown to need a GUI, tray icon, or settings window.
- You're building an internal tool, a lab/hardware control panel, a data viewer, or a Discord/Twitch bot control panel and the team knows Python.
- Your packaged Python app is flagged by antivirus, starts slowly, or is huge.
- **Read instead:**
  - Python language and scripting basics → [[Python for Tools and Automation]] and [[Cookbook - Python Automation Recipes]].
  - When a script should become an app → [[Automation Scripts and When to Graduate]].
  - Framework choice across languages → [[Cross-Platform Desktop Frameworks Compared]].
  - Signing, SmartScreen and installers in depth → [[Code Signing and SmartScreen]] and [[Packaging and Installers]].
  - Mac and Linux distribution details → [[macOS and Linux Packaging Basics]] and [[Mac and Linux Versions of Desktop Tools]].

## Should this be Python at all?

| Factor | Python + PySide6 | C# + WPF/WinUI | Tauri 2 (Rust + web) |
|---|---|---|---|
| Time to first working tool for a Python team | **Fastest** | Slower | Medium |
| Installed size (typical) | 60–150 MB (Qt + Python runtime) | 15–80 MB (framework-dependent smaller) | 5–15 MB |
| Idle RAM (simple window) | ~60–120 MB | ~40–80 MB | ~30–80 MB (WebView) |
| Cold start | 0.7–2 s (Nuitka faster than PyInstaller) | 0.3–1 s | 0.3–0.8 s |
| Cross-platform | **Yes** (Win, macOS, Linux) | Windows only (WPF/WinUI) | Yes |
| Antivirus false positives | **Highest risk** (packers) | Low | Low |
| Ecosystem for data/science/hardware | **Best** (NumPy, pandas, serial, OpenCV) | Good | Through Rust crates or sidecars |
| Native look | Good with Fusion/native styles | Best on Windows | Web look |

All figures are rough ranges for small apps; **measure** your build.

**Rule:** internal or technical-user tools → Python is great. Paid mass-market utility → prototype in Python if it's fastest, but budget for a port or for serious packaging/signing work.

## Project layout with uv

Not run — check before use.
```text
bot-panel/
├─ pyproject.toml
├─ uv.lock
├─ src/
│  └─ botpanel/
│     ├─ __init__.py
│     ├─ __main__.py          # python -m botpanel
│     ├─ app.py               # QApplication setup, theme, single instance
│     ├─ main_window.py
│     ├─ workers.py           # QRunnable / QThread workers
│     ├─ settings.py          # QSettings wrapper with typed accessors
│     ├─ resources/
│     │  ├─ icons/app.svg
│     │  └─ style.qss
│     └─ ui/                  # optional .ui files from Qt Designer
├─ tests/
│  └─ test_main_window.py
└─ packaging/
   ├─ pysidedeploy.spec
   ├─ installer.iss            # Inno Setup script
   └─ app.ico
```

Not run — check before use.
```toml
# pyproject.toml
[project]
name = "botpanel"
version = "1.2.0"
requires-python = ">=3.12,<3.15"
dependencies = [
  "PySide6-Essentials>=6.12,<6.13",   # smaller than full PySide6 if you don't need Addons (WebEngine, Charts, 3D…)
  "httpx>=0.28",
  "platformdirs>=4",
]

[project.gui-scripts]
botpanel = "botpanel.app:main"

[dependency-groups]
dev = ["pytest>=8", "pytest-qt>=4", "ruff>=0.8", "mypy>=1.13"]

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"
```

- `PySide6-Essentials` vs `PySide6-Addons` vs `PySide6` (both): use Essentials unless you need Addons modules (QtWebEngine, QtCharts, QtMultimedia, Qt3D…). Smaller builds, faster packaging (module split per Qt's packaging; **verify** which module you need lives where).
- Pin the Python minor version you package with (a newer Python than your packager supports breaks builds). PyInstaller 6.22.3 supports Python 3.8–3.15 (not 3.10.0 itself); Nuitka 4.4.1 supports up to 3.15 (PyPI, checked 2026-12-01).
- Commands: `uv sync`, `uv run python -m botpanel`, `uv run pytest`.

## Widgets or QML?

| | Qt Widgets | Qt Quick / QML |
|---|---|---|
| Best for | Forms, tables, tools, data-heavy desktop UIs | Animated, touch-friendly, custom-styled UIs |
| Look | Native-ish (Windows/Fusion styles), stylesheets (QSS) | Fully custom; Qt Quick Controls styles (Fusion, Material, Universal, native styles) |
| Python integration | Direct: subclass widgets in Python | Python backend objects exposed to QML via `QObject` properties/signals (`@QmlElement`) |
| Tables/trees | `QTableView` + `QAbstractTableModel` (virtualised, fast) | `TableView` in QML (fine; more work) |
| Learning curve for Python devs | Lower | Higher (QML + JS-like language) |

**Default for tools: Widgets.** Pick QML when the UI is the product (kiosk, media app, custom dashboards).

## A minimal, correct app

Not run — check before use.
```python
# src/botpanel/app.py
from __future__ import annotations

import sys
import logging
from PySide6.QtCore import Qt, QCoreApplication
from PySide6.QtGui import QIcon, QGuiApplication
from PySide6.QtWidgets import QApplication

from .main_window import MainWindow
from .single_instance import SingleInstance
from .logging_setup import setup_logging

APP_ID = "com.example.botpanel"


def main() -> int:
    QCoreApplication.setOrganizationName("Example")
    QCoreApplication.setOrganizationDomain("example.com")
    QCoreApplication.setApplicationName("Bot Panel")
    QGuiApplication.setHighDpiScaleFactorRoundingPolicy(Qt.HighDpiScaleFactorRoundingPolicy.PassThrough)

    app = QApplication(sys.argv)
    app.setStyle("Fusion")                       # consistent across OSes; follows light/dark colour scheme
    app.setWindowIcon(QIcon(":/icons/app.svg") if QIcon.hasThemeIcon("x") else QIcon(str(_res("icons/app.svg"))))

    setup_logging()
    log = logging.getLogger("botpanel")

    instance = SingleInstance(APP_ID)
    if not instance.try_become_primary(sys.argv[1:]):
        log.info("Another instance is running; forwarded args and exiting")
        return 0

    win = MainWindow()
    instance.message_received.connect(win.handle_forwarded_args)
    win.show()
    return app.exec()


def _res(rel: str):
    from importlib.resources import files
    return files("botpanel.resources").joinpath(rel)


if __name__ == "__main__":
    raise SystemExit(main())
```

The icon line is deliberately simple-minded; in a real app load icons one way (Qt resource system via `pyside6-rcc`, or `importlib.resources` files) and stick to it.

### Global exception handling

Unhandled exceptions in Qt slots print to stderr and may leave the app in a broken state (and in a packaged windowed app, stderr goes nowhere).

Not run — check before use.
```python
# src/botpanel/logging_setup.py
import logging, sys, traceback
from logging.handlers import RotatingFileHandler
from pathlib import Path
from platformdirs import user_log_dir


def setup_logging() -> Path:
    log_dir = Path(user_log_dir("Bot Panel", "Example"))
    log_dir.mkdir(parents=True, exist_ok=True)
    handler = RotatingFileHandler(log_dir / "app.log", maxBytes=2_000_000, backupCount=5, encoding="utf-8")
    logging.basicConfig(level=logging.INFO, handlers=[handler],
                        format="%(asctime)s %(levelname)s %(name)s: %(message)s")

    def excepthook(exc_type, exc, tb):
        logging.getLogger("crash").critical("Unhandled exception", exc_info=(exc_type, exc, tb))
        from PySide6.QtWidgets import QMessageBox, QApplication
        if QApplication.instance():
            QMessageBox.critical(None, "Something went wrong",
                                 "An unexpected error occurred. Details were saved to the log.\n\n"
                                 + "".join(traceback.format_exception_only(exc_type, exc)).strip())
    sys.excepthook = excepthook
    return log_dir
```

Add Sentry (`sentry-sdk`) with user consent for crash reports from the field ([[Logging and Telemetry for Desktop Apps]]).

## Keeping the UI responsive

The Qt event loop runs on the main thread. Anything over ~50 ms there (network, disk, parsing, `time.sleep`) freezes the window.

| Approach | Use when | Notes |
|---|---|---|
| `QThreadPool` + `QRunnable` | Many short independent jobs | Simple; emit results through a `QObject` signals holder |
| Worker `QObject` + `moveToThread(QThread)` | Long-lived worker with state (serial port, bot process, file tailer) | Communicate only via signals/slots (queued across threads) |
| `QtAsyncio` (PySide6 6.6+) | Your logic is asyncio (`httpx`, `websockets`, discord.py) | Runs asyncio on the Qt event loop; check feature coverage for your use (**verify** completeness) |
| `concurrent.futures.ProcessPoolExecutor` | CPU-heavy Python work (GIL-bound) | Results back via a signal; pickling costs |
| `QProcess` | Running external programs/CLIs | Async stdout/stderr signals, no threads needed |

Not run — check before use.
```python
# src/botpanel/workers.py — QRunnable with signals and cancellation
from __future__ import annotations
from PySide6.QtCore import QObject, QRunnable, Signal, Slot
import threading, traceback


class JobSignals(QObject):
    progress = Signal(int)          # 0..100
    result = Signal(object)
    error = Signal(str)
    finished = Signal()


class Job(QRunnable):
    def __init__(self, fn, *args, **kwargs):
        super().__init__()
        self.fn, self.args, self.kwargs = fn, args, kwargs
        self.signals = JobSignals()
        self.cancel_event = threading.Event()
        self.setAutoDelete(True)

    @Slot()
    def run(self) -> None:
        try:
            out = self.fn(*self.args, progress=self.signals.progress.emit, cancel=self.cancel_event, **self.kwargs)
            if not self.cancel_event.is_set():
                self.signals.result.emit(out)
        except Exception:
            self.signals.error.emit(traceback.format_exc())
        finally:
            self.signals.finished.emit()
```

Not run — check before use.
```python
# Using it from the window
from PySide6.QtCore import QThreadPool

def start_export(self):
    job = Job(export_logs, self.selected_path)          # export_logs(path, progress, cancel) -> int
    job.signals.progress.connect(self.progress_bar.setValue)
    job.signals.result.connect(lambda n: self.statusBar().showMessage(f"Exported {n} lines", 5000))
    job.signals.error.connect(self.show_error)
    job.signals.finished.connect(lambda: self.export_button.setEnabled(True))
    self.cancel_button.clicked.connect(job.cancel_event.set)
    self.export_button.setEnabled(False)
    QThreadPool.globalInstance().start(job)
```

Keep a reference to `JobSignals` alive until `finished` (the `Job` holds it; `autoDelete` deletes the runnable after `run`, but the signals `QObject` lives in Python until no references remain — connecting slots to it keeps it alive in practice). If you see "Signal source has been deleted" errors, store active jobs in a set and discard on `finished`.

### Long-lived worker on a QThread

Not run — check before use.
```python
# A bot-process supervisor that streams logs (worker object pattern)
from PySide6.QtCore import QObject, QThread, Signal, Slot, QProcess

class BotSupervisor(QObject):
    log_line = Signal(str)
    state_changed = Signal(str)   # "stopped" | "starting" | "running" | "crashed"

    def __init__(self, python_exe: str, bot_dir: str):
        super().__init__()
        self._python, self._dir = python_exe, bot_dir
        self._proc: QProcess | None = None

    @Slot()
    def start(self):
        if self._proc and self._proc.state() != QProcess.ProcessState.NotRunning:
            return
        self._proc = QProcess(self)
        self._proc.setWorkingDirectory(self._dir)
        self._proc.setProcessChannelMode(QProcess.ProcessChannelMode.MergedChannels)
        self._proc.readyReadStandardOutput.connect(self._read)
        self._proc.finished.connect(self._on_finished)
        self.state_changed.emit("starting")
        self._proc.start(self._python, ["-u", "-m", "bot"])   # -u: unbuffered output
        self._proc.started.connect(lambda: self.state_changed.emit("running"))

    @Slot()
    def stop(self):
        if self._proc:
            self._proc.terminate()                 # graceful on POSIX; on Windows use your own stop signal or kill()
            if not self._proc.waitForFinished(5000):
                self._proc.kill()

    def _read(self):
        data = bytes(self._proc.readAllStandardOutput()).decode("utf-8", errors="replace")
        for line in data.splitlines():
            self.log_line.emit(line)

    def _on_finished(self, code, status):
        self.state_changed.emit("crashed" if status == QProcess.ExitStatus.CrashExit or code != 0 else "stopped")
```

`QProcess` is already asynchronous, so this object can live on the main thread; move it to a `QThread` only if you add blocking work. On Windows, `terminate()` sends `WM_CLOSE` to GUI apps and does nothing useful for console processes; give the child a stop command (stdin line, local socket, or a file flag) for graceful shutdown.

## Data in tables: use models, not widgets

`QTableWidget` with 50,000 items is slow and memory-hungry. `QTableView` + a `QAbstractTableModel` is virtualised and fast ([[Large Lists, Virtualisation and Data Grids in Desktop Apps]] covers the concepts).

Not run — check before use.
```python
from PySide6.QtCore import QAbstractTableModel, QModelIndex, Qt

class LogModel(QAbstractTableModel):
    HEADERS = ("Time", "Level", "Message")

    def __init__(self):
        super().__init__()
        self._rows: list[tuple[str, str, str]] = []

    def rowCount(self, parent=QModelIndex()): return 0 if parent.isValid() else len(self._rows)
    def columnCount(self, parent=QModelIndex()): return 3

    def data(self, index, role=Qt.ItemDataRole.DisplayRole):
        if role == Qt.ItemDataRole.DisplayRole:
            return self._rows[index.row()][index.column()]
        return None

    def headerData(self, section, orientation, role=Qt.ItemDataRole.DisplayRole):
        if role == Qt.ItemDataRole.DisplayRole and orientation == Qt.Orientation.Horizontal:
            return self.HEADERS[section]
        return None

    def append_batch(self, rows: list[tuple[str, str, str]], max_rows: int = 200_000):
        if not rows: return
        overflow = len(self._rows) + len(rows) - max_rows
        if overflow > 0:
            self.beginRemoveRows(QModelIndex(), 0, overflow - 1)
            del self._rows[:overflow]
            self.endRemoveRows()
        start = len(self._rows)
        self.beginInsertRows(QModelIndex(), start, start + len(rows) - 1)
        self._rows.extend(rows)
        self.endInsertRows()
```

Set `view.setUniformRowHeights(True)` on tree/list views (or fixed `verticalHeader().setDefaultSectionSize(22)` with `ResizeMode.Fixed` on tables) to keep scrolling fast. Use `QSortFilterProxyModel` for sorting/filtering moderate data; for very large data filter in a worker and swap models.

## Look and feel

- **Style:** `Fusion` is consistent and supports dark mode; the native `windows11` style (added in Qt 6.7) gives a Windows 11 look on Windows (**verify** maturity in 6.12).
- **Dark mode:** Qt 6.5+ follows the OS colour scheme with Fusion; read `QGuiApplication.styleHints().colorScheme()` and listen to `colorSchemeChanged` to adjust custom colours. Qt 6.8 added `setColorScheme` to override (**verify**).
- **Stylesheets (QSS):** fine for accents and spacing; heavy QSS on large views slows rendering. Prefer palette changes for colours.
- **Icons:** SVG icons via `QIcon` scale cleanly on high DPI. Use a consistent icon set ([[Icon Libraries]]).
- **Fonts:** respect system fonts; on Windows "Segoe UI Variable" via the default font.
- **Spacing:** use layouts (`QVBoxLayout`, `QFormLayout`) with consistent margins (e.g. 12/16 px); never absolute positioning.
- Polish bar: [[Sleek Desktop App UI References]] and [[Premium UI Polish Pass - Checklist per Platform]].

## Settings, tray and single instance

Not run — check before use.
```python
# Typed settings over QSettings (registry on Windows, plist on macOS, ini on Linux)
from PySide6.QtCore import QSettings

class Settings:
    def __init__(self):
        self._s = QSettings()   # uses organisation/application names set at startup

    @property
    def start_minimised(self) -> bool:
        return self._s.value("ui/startMinimised", False, type=bool)

    @start_minimised.setter
    def start_minimised(self, v: bool) -> None:
        self._s.setValue("ui/startMinimised", v)

    @property
    def bot_dir(self) -> str:
        return self._s.value("bot/dir", "", type=str)

    @bot_dir.setter
    def bot_dir(self, v: str) -> None:
        self._s.setValue("bot/dir", v)
```

**Never store tokens in QSettings** (plain registry/ini). Use the OS credential store via `keyring` (Windows Credential Manager, macOS Keychain, Secret Service) ([[Local Data Storage and Encryption]]).

Not run — check before use.
```python
# src/botpanel/single_instance.py — QLocalServer-based single instance with argument forwarding
from PySide6.QtCore import QObject, Signal
from PySide6.QtNetwork import QLocalServer, QLocalSocket
import getpass, json

class SingleInstance(QObject):
    message_received = Signal(list)

    def __init__(self, app_id: str):
        super().__init__()
        self._name = f"{app_id}-{getpass.getuser()}"   # per-user so two users on one PC don't collide
        self._server: QLocalServer | None = None

    def try_become_primary(self, args: list[str]) -> bool:
        sock = QLocalSocket()
        sock.connectToServer(self._name)
        if sock.waitForConnected(300):
            sock.write(json.dumps(args).encode()); sock.flush(); sock.waitForBytesWritten(300)
            sock.disconnectFromServer()
            return False
        QLocalServer.removeServer(self._name)          # clean a stale socket after a crash (POSIX)
        self._server = QLocalServer(self)
        self._server.setSocketOptions(QLocalServer.SocketOption.UserAccessOption)
        self._server.newConnection.connect(self._on_conn)
        return self._server.listen(self._name)

    def _on_conn(self):
        conn = self._server.nextPendingConnection()
        conn.readyRead.connect(lambda: self._read(conn))

    def _read(self, conn: QLocalSocket):
        try:
            self.message_received.emit(json.loads(bytes(conn.readAll()).decode()))
        except ValueError:
            pass
        conn.disconnectFromServer()
```

**Tray:** `QSystemTrayIcon` with a `QMenu` (Show, Start/Stop, Quit). On Windows, closing the window should hide to tray only if the user opted in, and the first time show a balloon/notification saying it's still running ([[Tray Startup Single Instance and Hotkeys]] has the UX rules). Start-at-login: Windows `HKCU\...\Run` value or a Startup-folder shortcut written by your installer/settings; macOS `SMAppService` needs native code (or a LaunchAgent plist); Linux an XDG autostart `.desktop` file.

## Testing with pytest-qt

Not run — check before use.
```python
# tests/test_main_window.py
import pytest
from PySide6.QtCore import Qt
from botpanel.main_window import MainWindow

@pytest.fixture
def win(qtbot):
    w = MainWindow(supervisor_factory=lambda: FakeSupervisor())
    qtbot.addWidget(w)
    return w

def test_start_button_starts_bot(win, qtbot):
    with qtbot.waitSignal(win.supervisor.state_changed, timeout=1000) as blocker:
        qtbot.mouseClick(win.start_button, Qt.MouseButton.LeftButton)
    assert blocker.args == ["running"]
    assert win.status_label.text() == "Running"

def test_log_lines_appear(win, qtbot):
    win.supervisor.log_line.emit("Logged in as TestBot")
    qtbot.waitUntil(lambda: win.log_model.rowCount() == 1, timeout=1000)
```

- Inject dependencies (supervisor, HTTP client, settings) so tests use fakes ([[Test Doubles Mocking and OS Seams]]).
- CI on Linux needs a virtual display: `QT_QPA_PLATFORM=offscreen` works for most widget tests; `xvfb` for tests needing a real X server.
- Keep business logic in plain Python modules tested without Qt ([[Testing TypeScript, Python and Rust Code]]).

## Packaging

| Tool | Output | Start-up | Size | AV risk | Notes |
|---|---|---|---|---|---|
| **pyside6-deploy** | Nuitka-compiled standalone folder or onefile | Fast | Medium | Low–medium (folder) | Official Qt tool; reads `pysidedeploy.spec`; handles Qt plugins |
| **Nuitka** `--standalone` | Compiled C + folder | **Fastest** | Medium | Low–medium | Longer builds; needs a C compiler (MSVC on Windows). PyPI lists Nuitka 4.4.1 (2026-12-01) under **AGPLv3+ with a runtime exception** — check the licence text for your use |
| **PyInstaller** `--onedir` | Bundled interpreter + folder | Medium | Medium–large | Medium | 6.22.3 (2026-09-12); mature, huge hook ecosystem |
| PyInstaller / Nuitka `--onefile` | Self-extracting exe | Slow first start (extracts to temp) | Single file | **High** | Avoid for distribution |
| Briefcase (BeeWare) | Platform installers (MSI, .app, AppImage/Flatpak) | Medium | Medium | Medium | Opinionated; supports PySide6 template (**verify**) |

### pyside6-deploy

Not run — check before use.
```bash
# Generates pysidedeploy.spec on first run, then builds with Nuitka
uv run pyside6-deploy src/botpanel/__main__.py --name "Bot Panel"
# Edit packaging/pysidedeploy.spec: icon, mode (standalone vs onefile), extra Nuitka args, Qt plugins/QML modules
uv run pyside6-deploy -c packaging/pysidedeploy.spec
```

Set `mode = standalone` in the spec for a folder build (spec key names: **verify** for 6.12).

### Nuitka directly

Not run — check before use.
```bash
uv run python -m nuitka src/botpanel/__main__.py ^
  --standalone ^
  --enable-plugin=pyside6 ^
  --windows-console-mode=disable ^
  --windows-icon-from-ico=packaging/app.ico ^
  --company-name="Example" --product-name="Bot Panel" ^
  --file-version=1.2.0 --product-version=1.2.0 ^
  --include-package-data=botpanel ^
  --output-dir=dist --output-filename=BotPanel.exe
```

(`^` is the cmd line continuation; use `\` in bash.) Option names change between Nuitka versions; run `python -m nuitka --help` (**verify**).

### PyInstaller

Not run — check before use.
```bash
uv run pyinstaller --noconfirm --windowed --onedir ^
  --name "BotPanel" --icon packaging/app.ico ^
  --collect-data botpanel ^
  --version-file packaging/version_info.txt ^
  src/botpanel/__main__.py
```

- `--windowed` (no console). A **version resource** (company, product, version) reduces "unknown publisher" suspicion and helps antivirus reputation.
- Don't use `--key` bytecode encryption (removed in PyInstaller 6) or UPX compression (raises AV flags).

### Installers, updates and signing

| Platform | Installer | Signing | Update |
|---|---|---|---|
| Windows | Inno Setup (per-user, no admin) or MSIX | Sign **every** exe/dll you produce and the installer with Artifact Signing or an OV certificate ([[Code Signing and SmartScreen]]) | Velopack (packs any app folder; has SDKs for several languages, Python SDK availability **verify**), or a custom check + download of the new installer ([[Auto-Update Options]]) |
| macOS | `.app` in a signed, notarised DMG | Developer ID + hardened runtime + notarisation | Sparkle (native), or download-and-replace |
| Linux | AppImage, Flatpak, or `.deb` | Optional (GPG for repos) | Flatpak/Flathub updates; AppImageUpdate |

Not run — check before use.
```ini
; packaging/installer.iss — per-user install, no admin prompt
[Setup]
AppId={{8D2E6C1B-0000-4000-8000-00000000BEEF}
AppName=Bot Panel
AppVersion=1.2.0
AppPublisher=Example
DefaultDirName={localappdata}\Programs\Bot Panel
PrivilegesRequired=lowest
OutputBaseFilename=BotPanel-1.2.0-Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
SetupIconFile=app.ico
UninstallDisplayIcon={app}\BotPanel.exe
; SignTool=artifactsigning $f   ; configure a sign tool in the Inno Setup IDE/CLI

[Files]
Source: "..\dist\BotPanel\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{userprograms}\Bot Panel"; Filename: "{app}\BotPanel.exe"

[Run]
Filename: "{app}\BotPanel.exe"; Description: "Launch Bot Panel"; Flags: nowait postinstall skipifsilent
```

### Antivirus false positives
Python packagers produce patterns AV engines associate with malware droppers (self-extraction, embedded interpreters, unsigned exes). Mitigation, in order of impact:
1. **Folder build**, not onefile.
2. **Code sign** everything; build reputation with a consistent publisher.
3. **Version resource** with real company/product names.
4. **No UPX**, no obfuscators.
5. Build the PyInstaller bootloader from source if flagged (a known community mitigation).
6. Submit false positives to vendors (Microsoft's WDSI portal and others) before release.
Full detail: [[Antivirus False Positives]].

## LGPL compliance (PySide6 / Qt under LGPLv3)

This is general information, not legal advice.

| Obligation | Practical step |
|---|---|
| Users can replace the LGPL libraries with modified versions | Ship Qt/PySide6 as separate shared libraries (folder builds do this). Onefile builds make replacement harder; document how to extract/replace or avoid onefile |
| Provide the licence text | Include LGPLv3 and GPLv3 texts (LGPLv3 incorporates GPLv3 terms) in a `licenses/` folder and in About → Licences |
| Notice of use | State that the app uses Qt for Python under LGPLv3, with a link to the source |
| Source of the LGPL library | Point to the exact version's source (Qt's public repositories) or offer it |
| No restrictions preventing reverse engineering for debugging modifications | Don't forbid it in your EULA for the LGPL parts |
| "Installation information" for user products (LGPLv3 anti-tivoisation) | Relevant for locked-down consumer devices; usually not an issue for desktop PCs |
| Qt modules under GPL only | Some Qt add-on modules are GPL/commercial only; check each module's licence before using it in closed-source apps |

If these terms don't fit (e.g. locked-down devices, static linking), Qt sells commercial licences.

Other licences in your bundle: Python itself (PSF licence, permissive), your dependencies (check each with `pip-licenses` or `uv`-compatible tools) — see [[Dependency and Supply-Chain Hygiene]].

## Checklist
- [ ] Python chosen deliberately (internal/technical users, or prototype with a port plan).
- [ ] `PySide6-Essentials` unless Addons needed; versions pinned; Python minor pinned for packaging.
- [ ] No blocking work on the UI thread; workers communicate by signals.
- [ ] Global excepthook + rotating file log; opt-in crash reporting.
- [ ] Tables use models (`QTableView`), not item widgets, for big data.
- [ ] Dark mode and high DPI checked; SVG icons.
- [ ] Settings via QSettings; secrets via keyring.
- [ ] Single instance + tray behaviour per platform conventions.
- [ ] pytest-qt tests run in CI with `offscreen`.
- [ ] Folder build (pyside6-deploy/Nuitka/PyInstaller onedir), version resource, no UPX.
- [ ] Installer per platform; everything signed (and notarised on macOS).
- [ ] LGPL notices and licence texts included; Qt module licences checked.
- [ ] Antivirus scan (VirusTotal or similar) before release; false positives reported.

## What great looks like

| Area | Great | Not good enough |
|---|---|---|
| Responsiveness | Window never freezes; long jobs show progress and cancel | "Not responding" during network calls |
| Start-up | Window visible in about 1 s on a mid-range PC | 5+ s onefile extraction every launch |
| Install | Signed per-user installer, no admin prompt, clean uninstall | Zip of files, unsigned exe, SmartScreen warning |
| Look | Matches OS light/dark, crisp icons, consistent spacing | Default grey Qt look with clipped text at 150% scaling |
| Reliability | Crashes logged with stack traces; recoverable errors shown nicely | Silent exits in packaged builds |
| Compliance | Licence screen lists Qt/PySide6/Python and dependencies | No notices |

## Worked example: a Discord bot control panel (Windows tray app)

**Tool:** a small desktop panel for running a Python Discord bot locally ([[Discord Bots Build Guide]]): start/stop the bot, view live logs, edit config, see status in the tray.

1. **Architecture:** the bot is a separate process (`python -m bot`) supervised by `BotSupervisor` (QProcess). The panel never imports the bot's code, so a bot crash can't take down the panel, and the bot can still run headless on a server.
2. **Token handling:** the Discord bot token is entered once in Settings and stored with `keyring` (Windows Credential Manager). The supervisor passes it to the child through an environment variable at start, never writing it to disk or logs. Log lines are scrubbed of anything resembling a token before display.
3. **UI:** main window with a status badge (Stopped/Starting/Running/Crashed), Start/Stop/Restart buttons, a `QTableView` log with level filters and search (model batched every 200 ms), and a config form (`QFormLayout`) that validates input before saving.
4. **Tray:** icon colour reflects status; menu with Start/Stop and Open; optional start-at-login; crash shows a notification "Bot stopped unexpectedly — Restart?".
5. **Auto-restart:** if the bot crashes, restart with backoff (5 s, 15 s, 60 s), stop after 5 failures in 10 minutes and notify.
6. **Packaging:** Nuitka standalone folder → Inno Setup per-user installer → signed. The bot itself runs with a bundled Python (the same embedded runtime) or the user's chosen interpreter path (setting).
7. **Tests:** fake supervisor emits states/log lines; pytest-qt checks buttons and badges; the backoff policy is a plain function with unit tests.

## Worked example 2: a lab instrument data viewer (cross-platform, scientific users)

**Tool:** a viewer that connects to a USB serial instrument, streams readings at 200 Hz, plots them live, and exports CSV/Parquet — used by researchers on Windows, macOS and Linux.

1. **Serial I/O:** `pyserial` in a worker `QObject` on a `QThread` reading in a loop with a short timeout; it parses frames and emits batches (`Signal(object)` with a NumPy array) every 50 ms. The UI never touches the port.
2. **Plotting:** `pyqtgraph` (works with PySide6, fast for streaming) with a ring buffer of the last 60 s; or `QtCharts` (Addons) for simpler charts. Downsample for display; keep full-rate data in the recording buffer.
3. **Recording:** writes chunks to a temp file every second and finalises with an atomic rename on Stop ([[Document Files - Open, Save, Recent Files and Autosave]]), so a crash keeps everything up to the last second.
4. **Permissions:** Linux users need serial access (`dialout` group or udev rule) — the app detects `PermissionError` and shows the exact fix; macOS needs no extra permission for USB serial; Windows needs the vendor driver for some chips.
5. **Distribution:** institution IT wants an MSI on Windows (built with WiX or Briefcase), a notarised DMG on macOS, and an AppImage on Linux. All three come from one CI matrix (GitHub Actions runners per OS) running pyside6-deploy/Nuitka.
6. **Licences:** pyqtgraph (MIT), NumPy (BSD), pyserial (BSD), PySide6 (LGPLv3) — listed in About → Licences; source link for PySide6.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `time.sleep()` or `requests.get()` in a button handler | Worker thread/QRunnable, or QtAsyncio + async HTTP |
| Updating widgets from a `threading.Thread` | Emit a signal; update in the slot on the main thread |
| Using PyQt5/PyQt6 snippets with PySide6 without changes | Adjust imports, enums (fully qualified in Qt 6), `Signal`/`Slot` names |
| `QTableWidget` for 100k rows | `QTableView` + `QAbstractTableModel` |
| `--onefile` for distribution | Folder build + installer + signing |
| UPX compression to shrink the exe | Don't; it triggers antivirus |
| Storing API tokens in QSettings or a JSON file | `keyring` |
| No `excepthook` in a windowed build | Log + dialog in `sys.excepthook` |
| Mixing `asyncio.run()` with `app.exec()` | `QtAsyncio.run()` or keep asyncio in a worker thread |
| Forgetting LGPL notices | Licence texts and notice in the app and installer |
| Assuming the same build runs on all OSes | Build per OS (no cross-compiling with these tools) |

## FAQ

**PySide6 or PyQt6?** Both bind Qt 6. PySide6 is Qt's official binding under LGPL; PyQt6 is GPL or commercial (Riverbank). For closed-source apps without buying a licence, PySide6 is the usual choice.

**Can I cross-compile a Windows exe from Linux?** Not reliably with PyInstaller or Nuitka. Build on each target OS (CI matrix).

**How do I reduce size?** `PySide6-Essentials`, exclude unused Qt plugins/translations in the spec, avoid importing heavy libraries you don't need (pandas pulls a lot), and use Nuitka's anti-bloat plugin.

**Does PySide6 support the free-threaded (no-GIL) Python build?** Check the PySide6 release notes for your version; free-threaded support in extension modules is still evolving (**unverified** for 6.12).

**Can I make a mobile app with PySide6?** Qt for Python has Android deployment support (`pyside6-android-deploy`) with limitations; for mobile apps see [[Choosing an App Stack]].

**Is QML worth it for a tool?** Usually not. Widgets are faster to build for forms and tables; use QML for highly custom or animated UIs.

## Pitfalls
- **Garbage-collected widgets/windows:** a window created without a Python reference disappears immediately. Keep references (e.g. `self._settings_window`).
- **Signals on deleted objects:** connecting to lambdas capturing deleted widgets causes crashes; disconnect or parent objects properly.
- **Qt plugins missing in builds** (platform plugin "windows" not found, image formats, SQL drivers): use pyside6-deploy/Nuitka's PySide6 plugin, or add PyInstaller hooks.
- **High-DPI blurriness on Windows** if the process isn't DPI aware; Qt 6 handles per-monitor DPI by default — don't force old attributes from Qt 5 tutorials.
- **Paths inside the bundle:** use `importlib.resources` or `Path(__file__).parent` patterns that work when frozen; Nuitka and PyInstaller differ (`sys._MEIPASS` is PyInstaller-only).
- **Windows console windows flashing** when launching subprocesses: pass `creationflags=subprocess.CREATE_NO_WINDOW` or use `QProcess`.
- **macOS app translocation and Gatekeeper** for unsigned apps: sign and notarise.

## Unverified / changes fast
- **Nuitka's licence changed (checked on PyPI 2026-12-01):** Nuitka 4.x is listed as AGPL-3.0-or-later; older releases were Apache-2.0. Read the current LICENSE (and any exception covering compiled output) before shipping a commercial build made with it, or use PyInstaller instead.
- PySide6 6.12.1 (2026-12-01, Python 3.10–3.15), PyInstaller 6.22.3 (2026-09-12, Python 3.8–3.15), Nuitka 4.4.1 (2026-12-01) were read from PyPI on 2026-12-01.
- Nuitka's licence: PyPI showed **AGPLv3+ with a runtime exception** on 2026-12-01; earlier Nuitka releases were Apache-2.0. Read the current `LICENSE` and `LICENSE-RUNTIME` texts before relying on it for commercial builds.
- `pysidedeploy.spec` key names, `windows11` style maturity, `setColorScheme` availability, QtAsyncio completeness, free-threaded Python support: **verify** in Qt for Python 6.12 docs.
- Velopack Python SDK availability: **unverified**.
- Size, RAM and start-up figures are rough estimates; measure your build.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — open-source Python/Qt desktop apps to study.
- [[Python for Tools and Automation]] · [[Cookbook - Python Automation Recipes]] — Python foundations and recipes.
- [[Automation Scripts and When to Graduate]] — when a script becomes an app.
- [[Errors and Fixes - Git, CI and Windows Packaging]] — PyInstaller/Nuitka packaging errors.
- Qt for Python docs: https://doc.qt.io/qtforpython-6/
- pyside6-deploy: https://doc.qt.io/qtforpython-6/deployment/deployment-pyside6-deploy.html
- PyInstaller docs: https://pyinstaller.org/
- Nuitka user manual: https://nuitka.net/user-documentation/
- Qt licensing (LGPL obligations): https://www.qt.io/licensing/open-source-lgpl-obligations

## Sources
- https://pypi.org/project/PySide6/ — 6.12.1 released 2026-12-01, Python >=3.10,<3.16, LGPL-3.0-only OR GPL-2.0/3.0, commercial option (checked 2026-12-01)
- https://pypi.org/project/pyinstaller/ — 6.22.3 released 2026-09-12, Python 3.8–3.15, 3.10.0 unsupported (checked 2026-12-01)
- https://pypi.org/project/Nuitka/ — 4.4.1 released 2026-12-01, Python up to 3.15, AGPLv3+ with runtime exception (checked 2026-12-01)
- https://doc.qt.io/qtforpython-6/ — QtAsyncio, pyside6-deploy, module split (general knowledge; not re-fetched 2026-12)
- https://www.qt.io/licensing/open-source-lgpl-obligations — LGPL obligations summary (general knowledge; not re-fetched 2026-12)

## Related
- [[Desktop App Engineering MOC]]
- [[Windows Desktop Stack Picks]] · [[Cross-Platform Desktop Frameworks Compared]] · [[Python for Tools and Automation]]
- [[Packaging and Installers]] · [[Code Signing and SmartScreen]] · [[Antivirus False Positives]] · [[Auto-Update Options]]
- [[macOS and Linux Packaging Basics]] · [[Mac and Linux Versions of Desktop Tools]]
- [[Tray Startup Single Instance and Hotkeys]] · [[Logging and Telemetry for Desktop Apps]] · [[Local Data Storage and Encryption]]
- [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] · [[Document Files - Open, Save, Recent Files and Autosave]]
- [[Discord Bots Build Guide]] · [[Automation Scripts and When to Graduate]]
