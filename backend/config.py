"""Configuration for the private workstation profile only."""

import os
from pathlib import Path
from typing import Literal

from dotenv import dotenv_values
from pydantic import BaseModel, ConfigDict, Field, model_validator

ROOT = Path(__file__).resolve().parents[1]
HOME = ROOT / ".local"


class Settings(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True, hide_input_in_errors=True)
    APP_NAME: Literal["Rolewise"]
    APP_ENV: Literal["development", "test"]
    APP_DEBUG: Literal["false"]
    APP_TIMEZONE: Literal["UTC"]
    FRONTEND_PORT: int = Field(ge=1024, le=65535)
    BACKEND_PORT: int = Field(ge=1024, le=65535)
    SITE_URL: str
    API_BASE_URL: str
    SALES_EMAIL: str = Field(pattern=r"^$|^[\w.+-]+@[\w.-]+\.[A-Za-z]+$")
    DB_ENGINE: Literal["mysql"]
    DB_NAME: str = Field(pattern="^[a-zA-Z0-9_]+$")
    DB_USER: str = Field(pattern="^[a-zA-Z0-9_]+$")
    DB_SOCKET: str
    DB_PASSWORD_FILE: str
    DB_CHARSET: Literal["utf8mb4"]
    SESSION_COOKIE_NAME: str = Field(pattern="^[A-Za-z0-9_-]+$")
    SESSION_EXPIRE_SECONDS: int = Field(ge=60, le=86400)
    SESSION_COOKIE_HTTPONLY: Literal["true"]
    SESSION_COOKIE_SECURE: bool
    SESSION_COOKIE_SAMESITE: Literal["strict"]
    LOGIN_RATE_LIMIT: int = Field(gt=0)
    LOGIN_RATE_WINDOW_SECONDS: int = Field(gt=0)
    LOG_LEVEL: Literal["INFO", "WARNING", "ERROR"]
    LOG_FORMAT: Literal["json"]
    LOG_SENSITIVE_DATA: Literal["false"]
    CACHE_DRIVER: Literal["redis"]
    REDIS_HOST: Literal["127.0.0.1"]
    REDIS_PORT: int = Field(gt=0, le=65535)
    REDIS_DB: int = Field(ge=0)
    CACHE_PREFIX: str
    CACHE_TTL: int = Field(gt=0)
    AI_PROVIDER: Literal["ollama"]
    AI_MODEL: Literal["qwen3:4b"]
    AI_BASE_URL: Literal["http://127.0.0.1:11434"]
    AI_TIMEOUT_SECONDS: int = Field(gt=0)
    AI_MAX_RETRIES: int = Field(ge=0, le=5)
    AI_TEMPERATURE: float = Field(ge=0, le=1)
    STORAGE_DRIVER: Literal["local", "s3"]
    STORAGE_QUOTA_MB: int = Field(gt=0, le=5000)
    AWS_REGION: Literal["ap-south-2"]
    ROLEWISE_AWS_PROFILE: Literal["rolewise"]
    AWS_S3_BUCKET: str = Field(pattern=r"^$|^rolewise-dev-[a-z0-9-]{3,45}$")
    ROLEWISE_AWS_ACCOUNT: str = Field(pattern=r"^$|^[0-9]{12}$")
    STORAGE_PATH: str
    MAX_UPLOAD_SIZE_MB: int = Field(gt=0, le=5)
    ALLOWED_FILE_TYPES: Literal["pdf"]
    AI_PAID_FALLBACK: Literal["false"]
    AI_ENABLED: bool
    CACHE_ENABLED: Literal["false"]
    AUDIT_LOG_ENABLED: Literal["false"]
    LOCAL_TEST_OUTBOX: bool = False
    SMTP_ENABLED: Literal["false"]
    BILLING_ENABLED: Literal["false"]
    WORKER_ENABLED: Literal["false"]
    MONITORING_ENABLED: Literal["false"]
    UPLOAD_ENABLED: bool

    @property
    def origins(self):
        return {
            f"http://{host}:{self.FRONTEND_PORT}" for host in ("127.0.0.1", "localhost")
        }

    @model_validator(mode="after")
    def validate_local(self):
        if (
            self.SITE_URL not in self.origins
            or self.API_BASE_URL != f"http://127.0.0.1:{self.BACKEND_PORT}"
            or self.BACKEND_PORT == self.FRONTEND_PORT
        ):
            raise ValueError("Use distinct matching loopback URLs and ports")
        if self.STORAGE_DRIVER == "s3" and not (
            self.AWS_S3_BUCKET and self.ROLEWISE_AWS_ACCOUNT
        ):
            raise ValueError(
                "Set the verified AWS account and bucket before selecting S3"
            )
        for path in (self.DB_SOCKET, self.DB_PASSWORD_FILE, self.STORAGE_PATH):
            if HOME not in (ROOT / path).resolve().parents:
                raise ValueError("Use project-private paths under .local")
        return self


def load():
    values = dotenv_values(ROOT / ".env.example", interpolate=False)
    values.update(dotenv_values(ROOT / ".env", interpolate=False))
    values.update({k: os.environ[k] for k in Settings.model_fields if k in os.environ})
    return Settings.model_validate(values)


settings = load()
