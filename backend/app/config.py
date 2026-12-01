"""SPIDER-SENSE Backend Configuration."""
from functools import lru_cache
from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # App
    app_name: str = "SPIDER-SENSE"
    app_version: str = "1.0.0"
    debug: bool = True
    secret_key: str = "spidersense-dev-secret-change-in-production"

    # Database - defaults to SQLite for local dev. Set DATABASE_URL to Postgres for prod.
    database_url: str = "sqlite:///./spidersense.db"

    # CORS
    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    # AI Provider (configurable; no hardcoded keys)
    ai_provider: str = "gemini"  # none | openai | anthropic | gemini | local
    openai_api_key: Optional[str] = None
    openai_model: str = "gpt-4o-mini"
    anthropic_api_key: Optional[str] = None
    anthropic_model: str = "claude-3-5-sonnet-20241022"
    gemini_api_key: Optional[str] = None
    gemini_model: str = "gemini-3.8-flash"
    gemini_live_model: str = "gemini-3.8-flash-live"
    aimlapi_api_key: Optional[str] = None
    aimlapi_base_url: str = "https://api.aimlapi.com/v1"
    aimlapi_model: str = "alibaba/qwen3.7-max"

    # Background worker
    worker_enabled: bool = True
    worker_interval_seconds: int = 300  # 5 minutes

    # Notification
    telegram_bot_token: Optional[str] = None
    telegram_chat_id: Optional[str] = None
    smtp_host: Optional[str] = None
    smtp_port: int = 587
    smtp_user: Optional[str] = None
    smtp_password: Optional[str] = None
    smtp_from: Optional[str] = None

    # Demo mode
    demo_mode: bool = True

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache()
def get_settings() -> Settings:
    return Settings()
