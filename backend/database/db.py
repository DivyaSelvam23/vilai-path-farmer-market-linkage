import re
import sqlite3
from contextlib import contextmanager
from typing import Any, Generator

from backend.config import Config

try:
    import mysql.connector
    from mysql.connector import Error as MySQLError
except ImportError:
    mysql = None  # type: ignore[assignment]
    MySQLError = Exception  # type: ignore[assignment,misc]

_VALID_DB_NAME_RE = re.compile(r"^[A-Za-z0-9_]{1,64}$")


def _translate_sql_for_sqlite(sql: str) -> str:
    """Translate %s placeholders to ? for isolated SQLite test execution."""
    return sql.replace("%s", "?")


def _safe_mysql_identifier(name: str) -> str:
    cleaned = name.strip()
    if not _VALID_DB_NAME_RE.match(cleaned):
        raise ValueError("MYSQL_DATABASE contains invalid characters.")
    return cleaned


def ensure_mysql_database_exists() -> None:
    """Ensure the configured MySQL database exists before connecting with database=."""
    if Config.DB_ENGINE != "mysql":
        return
    if mysql is None:
        raise RuntimeError(
            "mysql-connector-python is not installed. Run: pip install -r backend/requirements.txt"
        )
    if not Config.MYSQL_USER:
        raise RuntimeError(
            "MYSQL_USER is not configured. Set MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, and MYSQL_DATABASE."
        )

    db_name = _safe_mysql_identifier(Config.MYSQL_DATABASE)
    conn = mysql.connector.connect(
        host=Config.MYSQL_HOST,
        port=Config.MYSQL_PORT,
        user=Config.MYSQL_USER,
        password=Config.MYSQL_PASSWORD,
        charset="utf8mb4",
    )
    try:
        cursor = conn.cursor()
        cursor.execute(
            f"CREATE DATABASE IF NOT EXISTS `{db_name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        )
        conn.commit()
    finally:
        conn.close()


class DBConnectionWrapper:
    """Unified parameterized cursor wrapper supporting MySQL (primary) and SQLite (tests)."""

    def __init__(self, conn: Any, engine: str) -> None:
        self._conn = conn
        self.engine = engine

    def execute(self, sql: str, params: tuple[Any, ...] = ()) -> Any:
        if self.engine == "sqlite":
            cursor = self._conn.cursor()
            cursor.execute(_translate_sql_for_sqlite(sql), params)
            return cursor
        cursor = self._conn.cursor(dictionary=True)
        cursor.execute(sql, params)
        return cursor

    def fetch_all(self, sql: str, params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
        cursor = self.execute(sql, params)
        rows = cursor.fetchall()
        if self.engine == "sqlite":
            return [dict(row) for row in rows]
        return list(rows)

    def fetch_one(self, sql: str, params: tuple[Any, ...] = ()) -> dict[str, Any] | None:
        cursor = self.execute(sql, params)
        row = cursor.fetchone()
        if row is None:
            return None
        return dict(row)

    def insert(self, sql: str, params: tuple[Any, ...] = ()) -> int:
        cursor = self.execute(sql, params)
        return int(cursor.lastrowid or 0)

    def commit(self) -> None:
        self._conn.commit()

    def rollback(self) -> None:
        self._conn.rollback()


@contextmanager
def get_db() -> Generator[DBConnectionWrapper, None, None]:
    """Yield a parameterized database connection using environment credentials."""
    engine = Config.DB_ENGINE

    if engine == "sqlite":
        conn = sqlite3.connect(Config.SQLITE_PATH)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        wrapper = DBConnectionWrapper(conn, "sqlite")
        try:
            yield wrapper
            wrapper.commit()
        except Exception:
            wrapper.rollback()
            raise
        finally:
            conn.close()
        return

    if mysql is None:
        raise RuntimeError(
            "mysql-connector-python is not installed. Run: pip install -r backend/requirements.txt"
        )
    if not Config.MYSQL_USER:
        raise RuntimeError(
            "MYSQL_USER is not configured in environment variables."
        )

    db_name = _safe_mysql_identifier(Config.MYSQL_DATABASE)
    conn = mysql.connector.connect(
        host=Config.MYSQL_HOST,
        port=Config.MYSQL_PORT,
        user=Config.MYSQL_USER,
        password=Config.MYSQL_PASSWORD,
        database=db_name,
        charset="utf8mb4",
    )
    wrapper = DBConnectionWrapper(conn, "mysql")
    try:
        yield wrapper
        wrapper.commit()
    except Exception:
        wrapper.rollback()
        raise
    finally:
        conn.close()


def check_db_connection() -> dict[str, Any]:
    """Verify live database connectivity without exposing credentials."""
    if Config.DB_ENGINE == "mysql" and not Config.MYSQL_USER:
        return {
            "connected": False,
            "engine": Config.DB_ENGINE,
            "database": Config.MYSQL_DATABASE,
            "configured": False,
            "error": "MYSQL_USER is not configured in environment variables.",
        }

    try:
        with get_db() as db:
            row = db.fetch_one("SELECT 1 AS ok")
            return {
                "connected": bool(row and row.get("ok") == 1),
                "engine": Config.DB_ENGINE,
                "database": Config.MYSQL_DATABASE if Config.DB_ENGINE == "mysql" else "sqlite_local",
                "configured": True,
            }
    except Exception as exc:
        return {
            "connected": False,
            "engine": Config.DB_ENGINE,
            "database": Config.MYSQL_DATABASE if Config.DB_ENGINE == "mysql" else "sqlite_local",
            "configured": True,
            "error": str(exc),
        }
