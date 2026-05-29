import logging

from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)


class Settings(BaseSettings):
    """Application settings loaded from environment variables / .env file."""

    database_url: str = "sqlite:///./gitdash.db"
    redis_url: str = "redis://localhost:6379"

    # GitHub credentials — stored server-side only, never sent to the browser.
    github_token: str = ""
    github_username: str = ""

    # Shared secret between the browser and this API.
    # Generate with: openssl rand -hex 32
    # If empty, the API key check is skipped (useful for local dev without Docker).
    api_key: str = ""

    # Comma-separated list of allowed CORS origins.
    allowed_origins: str = "http://localhost,http://localhost:5173"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )


# Singleton settings instance used across the application.
settings = Settings()

if not settings.github_token:
    logger.warning(
        "GITHUB_TOKEN is not set — POST /sync will return 503 until configured."
    )
if not settings.api_key:
    logger.warning(
        "API_KEY is not set — API key enforcement is disabled (open access)."
    )
