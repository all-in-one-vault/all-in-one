"""Config: defaults < user config file < environment < command-line flags."""

from __future__ import annotations

import os
import tomllib
from dataclasses import dataclass, field
from pathlib import Path

from platformdirs import user_config_path

APP = "dirstat"


@dataclass
class Config:
    ignore: list[str] = field(default_factory=lambda: [".git", "node_modules", "__pycache__", ".venv"])
    top: int = 10


def default_config_file() -> Path:
    return user_config_path(APP, appauthor=False) / "config.toml"


def load(path: Path | None = None) -> Config:
    cfg = Config()
    file = path or Path(os.environ.get("DIRSTAT_CONFIG", default_config_file()))
    if file.is_file():
        data = tomllib.loads(file.read_text(encoding="utf-8"))
        if isinstance(data.get("ignore"), list):
            cfg.ignore = [str(x) for x in data["ignore"]]
        if isinstance(data.get("top"), int):
            cfg.top = data["top"]
    if env_top := os.environ.get("DIRSTAT_TOP"):
        cfg.top = int(env_top)
    return cfg
