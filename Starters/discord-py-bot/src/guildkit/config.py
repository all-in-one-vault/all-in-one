from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="BOT_", extra="ignore")

    token: SecretStr
    dev_guild_id: int | None = None  # set in development: commands sync instantly to this guild
    database_path: str = "data/bot.db"
    log_level: str = "INFO"
