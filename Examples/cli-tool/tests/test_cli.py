import json
from pathlib import Path

import pytest
from typer.testing import CliRunner

from repocheck.cli import app

runner = CliRunner()


@pytest.fixture(autouse=True)
def isolated_config(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("REPOCHECK_CONFIG", str(tmp_path / "missing.toml"))
    monkeypatch.delenv("REPOCHECK_MAX_FILE_MB", raising=False)


def make_ok(root: Path) -> None:
    (root / "README.md").write_text("# x\n" + "words " * 100, encoding="utf-8")
    (root / ".gitignore").write_text(".env\n", encoding="utf-8")


def test_json_output_is_parseable(tmp_path: Path) -> None:
    make_ok(tmp_path)
    result = runner.invoke(app, ["check", str(tmp_path), "--json"])
    assert result.exit_code == 0, result.output
    data = json.loads(result.stdout)
    assert data["summary"]["fail"] == 0
    assert {c["id"] for c in data["checks"]} >= {"readme", "secrets", "todos"}


def test_failure_exits_1(tmp_path: Path) -> None:
    result = runner.invoke(app, ["check", str(tmp_path)])
    assert result.exit_code == 1
    assert "Fix next" in result.stdout


def test_strict_turns_warnings_into_failure(tmp_path: Path) -> None:
    make_ok(tmp_path)  # no licence/tests/CI -> warnings
    assert runner.invoke(app, ["check", str(tmp_path)]).exit_code == 0
    assert runner.invoke(app, ["check", str(tmp_path), "--strict"]).exit_code == 1


def test_missing_folder_is_usage_error(tmp_path: Path) -> None:
    result = runner.invoke(app, ["check", str(tmp_path / "nope")])
    assert result.exit_code == 2


def test_version_flag() -> None:
    result = runner.invoke(app, ["--version"])
    assert result.exit_code == 0
    assert result.stdout.startswith("repocheck ")
