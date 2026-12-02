"""dirstat: summarise a folder by file type and size."""

from importlib.metadata import PackageNotFoundError, version

try:
    __version__ = version("dirstat")
except PackageNotFoundError:  # running from a source checkout without install
    __version__ = "0.0.0"


def main() -> None:
    from dirstat.cli import app

    app()
