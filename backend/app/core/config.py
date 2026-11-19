from pathlib import Path

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "CampusShield API"
    app_env: str = "development"
    secret_key: str = "development-only-change-me"
    access_token_expire_minutes: int = 60
    database_url: str = (
        "postgresql+psycopg://postgres:postgres@localhost:5432/campusshield"
    )
    frontend_origins: list[str] = ["http://localhost:5173"]
    trusted_hosts: list[str] = [
        "localhost",
        "127.0.0.1",
        "testserver",
    ]
    upload_dir: str = "uploads"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @model_validator(mode="after")
    def validate_production_settings(self):
        if self.app_env.strip().lower() != "production":
            return self

        if (
            self.secret_key == "development-only-change-me"
            or len(self.secret_key) < 32
        ):
            raise ValueError(
                "Production requires a custom SECRET_KEY "
                "with at least 32 characters."
            )

        if not self.frontend_origins or any(
            not origin.startswith("https://")
            for origin in self.frontend_origins
        ):
            raise ValueError(
                "Production FRONTEND_ORIGINS must contain HTTPS origins only."
            )

        if not self.trusted_hosts or any(
            host.strip() in ("*", "localhost", "127.0.0.1", "testserver")
            for host in self.trusted_hosts
        ):
            raise ValueError(
                "Production TRUSTED_HOSTS must contain actual deployment "
                "hostnames and must not contain development hosts or '*'."
            )

        if not Path(self.upload_dir).is_absolute():
            raise ValueError(
                "Production UPLOAD_DIR must be an absolute filesystem path."
            )

        return self


settings = Settings()