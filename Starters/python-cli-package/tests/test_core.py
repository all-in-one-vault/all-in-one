from pathlib import Path

import pytest

from dirstat.core import human_size, scan


def make_tree(root: Path) -> None:
    (root / "a.txt").write_text("hello", encoding="utf-8")
    (root / "b.TXT").write_text("hi", encoding="utf-8")
    (root / "img.png").write_bytes(b"\x89PNG" + b"0" * 96)
    (root / "node_modules").mkdir()
    (root / "node_modules" / "big.js").write_bytes(b"x" * 10_000)
    (root / "README").write_text("r", encoding="utf-8")


def test_scan_groups_by_lowercase_extension_and_ignores(tmp_path: Path) -> None:
    make_tree(tmp_path)
    r = scan(tmp_path, ignore=["node_modules"])
    assert r.files == 4
    assert r.by_type[".txt"].files == 2
    assert r.by_type[".txt"].bytes == 7
    assert "(none)" in r.by_type
    assert ".js" not in r.by_type
    assert r.top(1)[0][0] == ".png"


def test_scan_rejects_file(tmp_path: Path) -> None:
    f = tmp_path / "x.txt"
    f.write_text("x", encoding="utf-8")
    with pytest.raises(NotADirectoryError):
        scan(f)


@pytest.mark.parametrize(
    ("n", "s"), [(0, "0 B"), (1023, "1023 B"), (1024, "1.0 KB"), (5 * 1024**3, "5.0 GB")]
)
def test_human_size(n: int, s: str) -> None:
    assert human_size(n) == s
