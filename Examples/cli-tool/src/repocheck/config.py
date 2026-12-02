"""Config: defaults < user config file < environment < command-line flags."""

from __future__ import annotations

import os
import tomllib
from dataclasses import dataclass, field
from pathlib import Path

from platformdirs import user_config_path

from repocheck.core import DEFAULT_IGNORE

APP = "repocheck"


@dataclass
class Config:
    ignore: list[str] = field(default_factory=lambda: list(DEFAULT_IGNORE))
    max_file_mb: float = 5.0


def default_config_file() -> Path:
    return user_config_path(APP, appauthor=False) / "config.toml"


def load(path: Path | None = None) -> Config:
    cfg = Config()
    file = path or Path(os.environ.get("REPOCHECK_CONFIG", default_config_file()))
    if file.is_file():
        data = tomllib.loads(file.read_text(encoding="utf-8"))
        if isinstance(data.get("ignore"), list):
            cfg.ignore = [str(x) for x in data["ignore"]]
        if isinstance(data.get("max_file_mb"), int | float):
            cfg.max_file_mb = float(data["max_file_mb"])
    if env_max := os.environ.get("REPOCHECK_MAX_FILE_MB"):
        cfg.max_file_mb = float(env_max)
    return cfg
