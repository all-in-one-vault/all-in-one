"""Command-line layer: parse, call core, print, choose the exit code."""

from __future__ import annotations

import json
import logging
from enum import IntEnum
from pathlib import Path
from typing import Annotated

import typer
from rich.console import Console
from rich.table import Table

from dirstat import __version__, config
from dirstat.core import human_size, scan


class Exit(IntEnum):
    OK = 0
    FAILURE = 1
    USAGE = 2  # Typer/Click already use 2 for bad arguments


app = typer.Typer(no_args_is_help=True, add_completion=True, help="Summarise a folder by file type and size.")
out = Console()  # results -> stdout
err = Console(stderr=True)  # progress, warnings, errors -> stderr
log = logging.getLogger("dirstat")


def _version(value: bool) -> None:
    if value:
        out.print(f"dirstat {__version__}")
        raise typer.Exit()


@app.callback()
def root(
    verbose: Annotated[int, typer.Option("--verbose", "-v", count=True, help="-v info, -vv debug")] = 0,
    version: Annotated[
        bool, typer.Option("--version", callback=_version, is_eager=True, help="Show version and exit")
    ] = False,
) -> None:
    level = logging.WARNING - 10 * min(verbose, 2)
    logging.basicConfig(level=level, format="%(levelname)s %(name)s: %(message)s")


@app.command("scan")
def scan_cmd(
    path: Annotated[
        Path, typer.Argument(help="Folder to scan", exists=True, file_okay=False, resolve_path=True)
    ],
    as_json: Annotated[bool, typer.Option("--json", help="Machine-readable output")] = False,
    top: Annotated[int | None, typer.Option(min=1, max=1000, help="Rows to show")] = None,
    ignore: Annotated[
        list[str] | None, typer.Option("--ignore", "-i", help="Glob to skip (repeatable)")
    ] = None,
    config_file: Annotated[Path | None, typer.Option("--config", help="Config file (TOML)")] = None,
) -> None:
    """Count files and bytes per extension."""
    cfg = config.load(config_file)
    patterns = cfg.ignore + (ignore or [])
    log.info("scanning %s ignoring %s", path, patterns)
    try:
        with err.status("Scanning…", spinner="dots"):
            result = scan(path, patterns)
    except OSError as e:
        err.print(f"[red]error:[/red] {e}")
        raise typer.Exit(Exit.FAILURE) from e

    if as_json:
        out.print_json(json.dumps(result.to_dict()))
        return
    table = Table(title=f"{result.files} files, {human_size(result.bytes)} in {result.root}")
    table.add_column("Type")
    table.add_column("Files", justify="right")
    table.add_column("Size", justify="right")
    for ext, stats in result.top(top or cfg.top):
        table.add_row(ext, str(stats.files), human_size(stats.bytes))
    out.print(table)
    if result.skipped:
        err.print(f"[yellow]warning:[/yellow] {result.skipped} files could not be read")


@app.command("config-path")
def config_path() -> None:
    """Print where the config file is read from."""
    out.print(str(config.default_config_file()))
