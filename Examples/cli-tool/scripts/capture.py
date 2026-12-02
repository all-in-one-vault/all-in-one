"""Capture real repocheck output as SVG (Rich) and PNG (Playwright).

Runs the real Typer app in-process with a recording Rich console (Console(record=True)),
saves SVG with save_svg, then screenshots each SVG to PNG with Playwright.

    uv run --with playwright==1.64.0 python scripts/capture.py
"""

from __future__ import annotations

import os
import tempfile
from pathlib import Path

from rich.console import Console
from rich.text import Text

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "screenshots"
WIDTH = 92


def make_messy(base: Path) -> Path:
    root = base / "my-game-site"
    (root / "src").mkdir(parents=True)
    (root / "keys").mkdir()
    (root / "public").mkdir()
    (root / "README.md").write_text("# my game site\n", encoding="utf-8")
    (root / ".gitignore").write_text("node_modules/\ndist/\n", encoding="utf-8")
    (root / "package.json").write_text('{ "name": "my-game-site" }', encoding="utf-8")
    (root / ".env").write_text("STRIPE_KEY=placeholder\n", encoding="utf-8")
    (root / "keys" / "deploy.pem").write_text("-----BEGIN PLACEHOLDER-----\n", encoding="utf-8")
    (root / "src" / "main.ts").write_text(
        "// TODO: real scenes\n// FIXME: audio on iOS\n// TODO: save\n", encoding="utf-8"
    )
    with (root / "public" / "trailer.mp4").open("wb") as f:  # 7 MB sparse-ish file
        f.seek(7 * 1024 * 1024 - 1)
        f.write(b"\0")
    return root


def make_tidy(base: Path) -> Path:
    root = base / "tidy-api"
    (root / "tests").mkdir(parents=True)
    (root / ".github" / "workflows").mkdir(parents=True)
    (root / "README.md").write_text(
        "# tidy-api\n" + "Install, run and test instructions.\n" * 20, encoding="utf-8"
    )
    (root / "LICENSE").write_text("MIT License\n", encoding="utf-8")
    (root / ".gitignore").write_text(".venv/\n.env\n", encoding="utf-8")
    (root / ".env").write_text("DB_URL=placeholder\n", encoding="utf-8")
    (root / ".env.example").write_text("DB_URL=\n", encoding="utf-8")
    (root / "pyproject.toml").write_text('[project]\nname = "tidy-api"\n', encoding="utf-8")
    (root / "uv.lock").write_text("version = 1\n", encoding="utf-8")
    (root / "tests" / "test_health.py").write_text("def test_ok():\n    assert True\n", encoding="utf-8")
    (root / ".github" / "workflows" / "ci.yml").write_text("on: push\n", encoding="utf-8")
    return root


def capture(name: str, title: str, args: list[str], cwd: Path) -> Path:
    """Run the real Typer app in-process with its consoles swapped for one recording console."""
    import typer.rich_utils

    from repocheck import cli

    console = Console(
        record=True, width=WIDTH, force_terminal=True, color_system="truecolor", highlight=False
    )
    cli.out = console
    cli.err = Console(file=Path(os.devnull).open("w", encoding="utf-8"))  # noqa: SIM115 - spinner not recorded
    typer.rich_utils._get_rich_console = lambda stderr=False: console  # --help output too
    console.print(Text.assemble(("$ ", "dim"), ("repocheck " + " ".join(args), "bold")))
    old = Path.cwd()
    os.chdir(cwd)
    try:
        # With standalone_mode=False, Click returns the typer.Exit code instead of calling sys.exit.
        result = cli.app(args, prog_name="repocheck", standalone_mode=False)
        code = result if isinstance(result, int) else 0
    except SystemExit as e:  # typer.Exit -> click exits with the code
        code = int(e.code or 0)
    except Exception as e:  # click.exceptions.Exit when standalone_mode=False
        code = int(getattr(e, "exit_code", 1))
    finally:
        os.chdir(old)
    console.print(Text(f"(exit code {code})", style="dim"))
    svg = OUT / f"{name}.svg"
    console.save_svg(str(svg), title=title)
    print(f"saved {svg.name} (exit {code})")
    return svg


def svg_to_png(svgs: list[Path]) -> None:
    import re

    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(device_scale_factor=2)
        for svg in svgs:
            text = svg.read_text(encoding="utf-8")
            m = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', text)
            w, h = (float(m.group(1)), float(m.group(2))) if m else (1000.0, 600.0)
            page.set_viewport_size({"width": int(w) + 1, "height": int(h) + 1})
            # Rich SVGs have no width/height, so size them explicitly (else they stretch to the viewport).
            sized = text.replace("<svg ", f'<svg width="{w}" height="{h}" style="display:block" ', 1)
            page.set_content(f'<body style="margin:0;background:#1e1e1e">{sized}</body>')
            page.wait_for_load_state("networkidle")
            png = svg.with_suffix(".png")
            page.locator("svg").first.screenshot(path=str(png))
            print(f"saved {png.name}")
        browser.close()


def main() -> None:
    OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp)
        messy, tidy = make_messy(base), make_tidy(base)
        svgs = [
            capture("example-cli-check-fail", "repocheck check my-game-site", ["check", messy.name], base),
            capture("example-cli-check-pass", "repocheck check tidy-api", ["check", tidy.name], base),
            capture("example-cli-help", "repocheck --help", ["--help"], base),
        ]
    svg_to_png(svgs)


if __name__ == "__main__":
    main()
