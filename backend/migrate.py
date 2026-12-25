"""Forward-only migrations for the local development instance."""

import hashlib
from pathlib import Path

import pymysql

from backend.config import HOME, ROOT, settings


def migrate():
    if settings.DB_NAME != "rolewise":
        raise SystemExit("Only the local rolewise database is supported")
    with (
        pymysql.connect(
            unix_socket=str(ROOT / settings.DB_SOCKET),
            user="root",
            password=(HOME / "root-password").read_text().strip(),
            database="rolewise",
            autocommit=True,
        ) as db,
        db.cursor() as cur,
    ):
        cur.execute("SELECT @@datadir")
        if Path(cur.fetchone()[0]).resolve() != HOME / "mysql":
            raise SystemExit("Wrong database instance")
        cur.execute("SELECT GET_LOCK('rolewise_migrate', 5)")
        if cur.fetchone()[0] != 1:
            raise SystemExit("Migration lock unavailable")
        cur.execute("""CREATE TABLE IF NOT EXISTS schema_migrations (
            version VARCHAR(128) PRIMARY KEY, checksum CHAR(64) NOT NULL,
            applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)""")
        for file in sorted((ROOT / "backend/migrations").glob("*.sql")):
            sql = file.read_text()
            checksum = hashlib.sha256(sql.encode()).hexdigest()
            cur.execute(
                "SELECT checksum FROM schema_migrations WHERE version=%s", (file.name,)
            )
            row = cur.fetchone()
            if row:
                if row[0] != checksum:
                    raise SystemExit(f"Changed migration: {file.name}")
                continue
            if file.name == "002_session_expiry.sql":
                cur.execute(
                    "SHOW INDEX FROM sessions WHERE Key_name='idx_sessions_expiry'"
                )
                existing = cur.fetchall()
                if existing and (len(existing) != 1 or existing[0][4] != "expires_at"):
                    raise SystemExit("Unexpected session index")
                if existing:
                    sql = ""
            for statement in sql.split(";"):
                if statement.strip():
                    cur.execute(statement)
            cur.execute(
                "INSERT INTO schema_migrations(version,checksum) VALUES (%s,%s)",
                (file.name, checksum),
            )
            print("Applied", file.name)


if __name__ == "__main__":
    migrate()
