import json
from pathlib import Path

import pytest
from typer.testing import CliRunner

from dirstat.cli import app

runner = CliRunner()


@pytest.fixture(autouse=True)
def isolated_config(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DIRSTAT_CONFIG", str(tmp_path / "missing.toml"))
    monkeypatch.delenv("DIRSTAT_TOP", raising=False)


def test_json_output_is_parseable(tmp_path: Path) -> None:
    (tmp_path / "a.py").write_text("print(1)\n", encoding="utf-8")
    result = runner.invoke(app, ["scan", str(tmp_path), "--json"])
    assert result.exit_code == 0, result.output
    data = json.loads(result.stdout)
    assert data["files"] == 1
    assert data["by_type"][".py"]["files"] == 1


def test_missing_folder_is_usage_error(tmp_path: Path) -> None:
    result = runner.invoke(app, ["scan", str(tmp_path / "nope")])
    assert result.exit_code == 2


def test_config_file_ignores(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    cfg = tmp_path / "c.toml"
    cfg.write_text('ignore = ["*.log"]\ntop = 3\n', encoding="utf-8")
    data_dir = tmp_path / "d"
    data_dir.mkdir()
    (data_dir / "x.log").write_text("x", encoding="utf-8")
    (data_dir / "y.md").write_text("y", encoding="utf-8")
    result = runner.invoke(app, ["scan", str(data_dir), "--json", "--config", str(cfg)])
    assert result.exit_code == 0
    assert set(json.loads(result.stdout)["by_type"]) == {".md"}


def test_version_flag() -> None:
    result = runner.invoke(app, ["--version"])
    assert result.exit_code == 0
    assert result.stdout.startswith("dirstat ")
