"""
Application configuration using Pydantic Settings.
Loads from environment variables with sensible defaults.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional


class Settings(BaseSettings):
    """
    Application settings loaded from environment variables.

    Example .env file:
        REDIS_URL=redis://redis:6379
        GOOGLE_API_KEY=your_key_here
        SESSION_TTL_SECONDS=3600
        LOG_LEVEL=INFO
    """

    # Redis Configuration
    redis_url: str = "redis://localhost:6379"
    session_ttl_seconds: int = 3600  # 1 hour
    max_history_length: int = 50

    # Neo4j Configuration
    neo4j_uri: str = "bolt://localhost:7687"
    neo4j_user: str = "neo4j"
    neo4j_password: str = "molshield123"

    # Google Generative AI Configuration
    google_api_key: Optional[str] = None
    model_name: str = "gemini-1.5-flash"
    model_temperature: float = 0.7
    model_max_tokens: int = 2048
    model_timeout_seconds: int = 30

    # API Configuration
    api_title: str = "MolShield AI Agent API"
    api_version: str = "2.0.0"
    api_debug: bool = False
    cors_origins: list[str] = ["*"]

    # Logging Configuration
    log_level: str = "INFO"
    log_format: str = "json"  # "json" or "text"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )


# Singleton settings instance
settings = Settings()
