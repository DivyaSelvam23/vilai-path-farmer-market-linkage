import os
import secrets
from pathlib import Path
from typing import Any

try:
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).resolve().parent.parent / ".env")
except ImportError:
    pass


class Config:
    """Server-side configuration loaded strictly from environment variables."""

    FLASK_ENV: str = os.environ.get("FLASK_ENV", "development")
    FLASK_PORT: int = int(os.environ.get("FLASK_PORT", "5000"))

    # Ephemeral random signing key fallback when AUTH_SECRET_KEY is not set in env
    _ephemeral_secret: str = secrets.token_hex(32)
    AUTH_SECRET_KEY: str = os.environ.get("AUTH_SECRET_KEY") or _ephemeral_secret
    AUTH_SECRET_CONFIGURED: bool = bool(os.environ.get("AUTH_SECRET_KEY", "").strip())
    TOKEN_TTL_SECONDS: int = int(os.environ.get("TOKEN_TTL_SECONDS", "86400"))

    # Allowed browser origins for authenticated CORS requests (comma-separated)
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.environ.get(
            "CORS_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000",
        ).split(",")
        if origin.strip()
    ]

    # Database configuration ("mysql" for production/local MySQL; "sqlite" for isolated unit tests)
    DB_ENGINE: str = os.environ.get("DB_ENGINE", "mysql").strip().lower()
    MYSQL_HOST: str = os.environ.get("MYSQL_HOST", "127.0.0.1").strip()
    MYSQL_PORT: int = int(os.environ.get("MYSQL_PORT", "3306"))
    MYSQL_USER: str = os.environ.get("MYSQL_USER", "").strip()
    MYSQL_PASSWORD: str = os.environ.get("MYSQL_PASSWORD", "")
    MYSQL_DATABASE: str = os.environ.get("MYSQL_DATABASE", "vilaipath_db").strip() or "vilaipath_db"

    # Isolated test database path when DB_ENGINE=sqlite
    SQLITE_PATH: str = os.environ.get(
        "SQLITE_PATH",
        str(Path(__file__).resolve().parent / "database" / "vilaipath_local.db"),
    )

    # Official AGMARKNET (Open Government Data Platform India) integration
    DATA_GOV_API_KEY: str = os.environ.get("DATA_GOV_API_KEY", "").strip()
    AGMARKNET_RESOURCE_ID: str = os.environ.get(
        "AGMARKNET_RESOURCE_ID", "9ef84268-d588-465a-a308-a864a43d0070"
    ).strip()
    AGMARKNET_CACHE_TTL_SECONDS: int = int(
        os.environ.get("AGMARKNET_CACHE_TTL_SECONDS", "21600")
    )
    AGMARKNET_PAGE_SIZE: int = max(
        10, min(int(os.environ.get("AGMARKNET_PAGE_SIZE", "50")), 100)
    )
    AGMARKNET_MAX_PAGES: int = max(
        1, min(int(os.environ.get("AGMARKNET_MAX_PAGES", "5")), 20)
    )

    @classmethod
    def get_safe_status(cls) -> dict[str, Any]:
        """Return safe configuration readiness indicators without exposing secrets."""
        mysql_configured = bool(cls.MYSQL_HOST and cls.MYSQL_USER)
        return {
            "dbEngine": cls.DB_ENGINE,
            "mysqlConfigured": mysql_configured if cls.DB_ENGINE == "mysql" else True,
            "mysqlDatabase": cls.MYSQL_DATABASE if cls.DB_ENGINE == "mysql" else "sqlite_local",
            "agmarknetApiKeyConfigured": bool(cls.DATA_GOV_API_KEY),
            "agmarknetResourceId": cls.AGMARKNET_RESOURCE_ID,
            "cacheTtlSeconds": cls.AGMARKNET_CACHE_TTL_SECONDS,
            "authSecretConfigured": cls.AUTH_SECRET_CONFIGURED,
            "warnings": cls.get_startup_warnings(),
        }

    @classmethod
    def get_startup_warnings(cls) -> list[str]:
        warnings: list[str] = []
        if cls.DB_ENGINE == "mysql" and not cls.MYSQL_USER:
            warnings.append("MYSQL_USER is not configured in environment variables.")
        if not cls.DATA_GOV_API_KEY:
            warnings.append(
                "DATA_GOV_API_KEY is not configured; live AGMARKNET market sync is disabled."
            )
        if cls.FLASK_ENV == "production" and not cls.AUTH_SECRET_CONFIGURED:
            warnings.append(
                "AUTH_SECRET_KEY is not set; using an ephemeral signing key that resets on restart."
            )
        return warnings
