from pathlib import Path

import pytest

from repocheck.core import Status, human_size, inspect, is_git_ignored


def by_id(path: Path) -> dict[str, Status]:
    return {c.id: c.status for c in inspect(path).checks}


def healthy(root: Path) -> None:
    (root / "README.md").write_text(
        "# Demo\n" + "Install, run and test instructions.\n" * 20, encoding="utf-8"
    )
    (root / "LICENSE").write_text("MIT", encoding="utf-8")
    (root / ".gitignore").write_text("node_modules/\n.env\n", encoding="utf-8")
    (root / "package.json").write_text("{}", encoding="utf-8")
    (root / "pnpm-lock.yaml").write_text("", encoding="utf-8")
    (root / "src").mkdir()
    (root / "src" / "sum.test.ts").write_text("// TODO more cases\n", encoding="utf-8")
    (root / ".github" / "workflows").mkdir(parents=True)
    (root / ".github" / "workflows" / "ci.yml").write_text("on: push\n", encoding="utf-8")


def test_healthy_project_scores_100(tmp_path: Path) -> None:
    healthy(tmp_path)
    (tmp_path / ".env").write_text("TOKEN=x", encoding="utf-8")  # present but ignored -> pass
    report = inspect(tmp_path)
    assert report.score == 100
    assert {c.id: c.detail for c in report.checks}["todos"] == "1 marker"


def test_empty_folder_fails_the_basics(tmp_path: Path) -> None:
    s = by_id(tmp_path)
    assert s["readme"] is Status.FAIL
    assert s["gitignore"] is Status.FAIL
    assert s["license"] is Status.WARN
    assert s["lockfile"] is Status.INFO


def test_exposed_secret_and_missing_lockfile(tmp_path: Path) -> None:
    healthy(tmp_path)
    (tmp_path / "pnpm-lock.yaml").unlink()
    (tmp_path / "deploy.pem").write_text("-----BEGIN", encoding="utf-8")
    (tmp_path / ".env.example").write_text("TOKEN=", encoding="utf-8")  # safe by name
    s = by_id(tmp_path)
    assert s["secrets"] is Status.FAIL
    assert s["lockfile"] is Status.WARN


def test_large_files_and_ignored_dirs(tmp_path: Path) -> None:
    healthy(tmp_path)
    (tmp_path / "node_modules").mkdir()
    (tmp_path / "node_modules" / "huge.bin").write_bytes(b"0" * 2048)
    (tmp_path / "video.mp4").write_bytes(b"0" * 2048)
    report = inspect(tmp_path, max_file_bytes=1024)
    big = next(c for c in report.checks if c.id == "large-files")
    assert big.status is Status.WARN
    assert "video.mp4" in big.detail
    assert "huge.bin" not in big.detail


@pytest.mark.parametrize(
    ("rel", "patterns", "ignored"),
    [
        (".env", [".env"], True),
        ("config/.env", [".env"], True),
        ("keys/a.pem", ["keys/"], True),
        ("a.pem", ["*.key"], False),
    ],
)
def test_gitignore_matching(rel: str, patterns: list[str], ignored: bool) -> None:
    assert is_git_ignored(rel, patterns) is ignored


def test_rejects_a_file(tmp_path: Path) -> None:
    f = tmp_path / "x.txt"
    f.write_text("x", encoding="utf-8")
    with pytest.raises(NotADirectoryError):
        inspect(f)


def test_human_size() -> None:
    assert human_size(0) == "0 B"
    assert human_size(5 * 1024 * 1024) == "5.0 MB"
