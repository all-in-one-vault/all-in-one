"""repocheck: check a project folder for the basics."""

from importlib.metadata import PackageNotFoundError, version

try:
    __version__ = version("repocheck")
except PackageNotFoundError:  # running from a source checkout without install
    __version__ = "0.0.0"


def main() -> None:
    from repocheck.cli import app

    app()
