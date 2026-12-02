"""Command-line layer: parse, call core, print, choose the exit code."""

from __future__ import annotations

import json
import logging
import time
from enum import IntEnum
from pathlib import Path
from typing import Annotated

import typer
from rich.console import Console
from rich.table import Table

from repocheck import __version__, config
from repocheck.core import CATALOGUE, Report, Status, inspect


class Exit(IntEnum):
    OK = 0
    FAILURE = 1  # a check failed (or warned, with --strict), or the scan itself failed
    USAGE = 2  # Typer/Click already use 2 for bad arguments


app = typer.Typer(
    no_args_is_help=True,
    add_completion=True,
    rich_markup_mode="rich",
    help="Check a project folder for the basics: README, licence, tests, CI, lockfile, secrets.\n\n"
    "[dim]Examples:[/]  repocheck check .  ·  repocheck check ../app --json  ·  repocheck check . --strict",
)
out = Console(highlight=False)  # results -> stdout
err = Console(stderr=True, highlight=False)  # progress, warnings, errors -> stderr
log = logging.getLogger("repocheck")

# Terminal and TUI Interface Design: symbols always come with words; ANSI colours follow the user's theme.
STYLE = {Status.PASS: "green", Status.WARN: "yellow", Status.FAIL: "red", Status.INFO: "cyan"}
UNICODE = {Status.PASS: "✓", Status.WARN: "!", Status.FAIL: "✗", Status.INFO: "·"}
ASCII = {Status.PASS: "+", Status.WARN: "!", Status.FAIL: "x", Status.INFO: "-"}


def symbol(status: Status, console: Console) -> str:
    return (UNICODE if console.encoding.lower().startswith("utf") else ASCII)[status]


def _version(value: bool) -> None:
    if value:
        out.print(f"repocheck {__version__}")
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


def render(report: Report, elapsed: float, console: Console) -> None:
    passed, scored = report.count(Status.PASS), len(report.scored)
    worst = (
        Status.FAIL
        if report.count(Status.FAIL)
        else Status.WARN
        if report.count(Status.WARN)
        else Status.PASS
    )
    name = Path(report.root).name
    console.print(
        f"[{STYLE[worst]}]{symbol(worst, console)}[/] [bold]{name}[/] · {passed} of {scored} checks passed · "
        f"score [bold]{report.score}[/]"
    )
    table = Table(box=None, show_header=True, header_style="dim", pad_edge=False, padding=(0, 2, 0, 0))
    table.add_column("STATUS", no_wrap=True)
    table.add_column("CHECK", no_wrap=True)
    table.add_column("DETAIL", style="dim", overflow="fold")
    for c in report.checks:
        table.add_row(
            f"[{STYLE[c.status]}]{symbol(c.status, console)} {c.status.value}[/]", c.title, c.detail
        )
    console.print(table)

    todo = [c for c in report.checks if c.fix and c.status in (Status.FAIL, Status.WARN)]
    if todo:
        console.print("\n[bold]Fix next[/]")
        for c in sorted(todo, key=lambda c: c.status is not Status.FAIL):
            console.print(f"  [{STYLE[c.status]}]{symbol(c.status, console)}[/] {c.fix}")
    console.print(f"\n[dim]Scanned {report.files_scanned} files in {elapsed:.2f}s[/]")


@app.command("check")
def check_cmd(
    path: Annotated[
        Path, typer.Argument(help="Project folder to check", exists=True, file_okay=False, resolve_path=True)
    ] = Path(),
    as_json: Annotated[
        bool, typer.Option("--json", help="Machine-readable output (no colour, no table)")
    ] = False,
    strict: Annotated[bool, typer.Option("--strict", help="Exit 1 on warnings too (for CI)")] = False,
    max_file_mb: Annotated[
        float | None, typer.Option(min=0.1, help="Flag files bigger than this (default 5 MB)")
    ] = None,
    ignore: Annotated[
        list[str] | None, typer.Option("--ignore", "-i", help="Folder or file glob to skip (repeatable)")
    ] = None,
    config_file: Annotated[Path | None, typer.Option("--config", help="Config file (TOML)")] = None,
) -> None:
    """Run every check on a project folder and print a scored report."""
    cfg = config.load(config_file)
    patterns = cfg.ignore + (ignore or [])
    limit = int((max_file_mb or cfg.max_file_mb) * 1024 * 1024)
    log.info("checking %s ignoring %s", path, patterns)
    started = time.perf_counter()
    try:
        with err.status("Checking…", spinner="dots"):
            report = inspect(path, patterns, limit)
    except OSError as e:
        err.print(f"[red]✗ Couldn't read {path}[/]\n  {e}\n\n  Fix: check the path and your permissions")
        raise typer.Exit(Exit.FAILURE) from e
    elapsed = time.perf_counter() - started

    if as_json:
        print(json.dumps(report.to_dict(), indent=2))  # plain print: stable, no Rich wrapping or colour
    else:
        render(report, elapsed, out)

    failed = report.count(Status.FAIL) or (strict and report.count(Status.WARN))
    raise typer.Exit(Exit.FAILURE if failed else Exit.OK)


@app.command("list-checks")
def list_checks() -> None:
    """List every check repocheck runs."""
    table = Table(box=None, header_style="dim", pad_edge=False, padding=(0, 2, 0, 0))
    table.add_column("ID")
    table.add_column("WHAT IT LOOKS FOR")
    for cid, title in CATALOGUE.items():
        table.add_row(f"[bold]{cid}[/]", title)
    out.print(table)


@app.command("config-path")
def config_path() -> None:
    """Print where the config file is read from."""
    out.print(str(config.default_config_file()))
