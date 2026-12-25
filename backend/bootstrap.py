"""Initialize the private development database once. Run from repository root."""

from pathlib import Path
from secrets import token_urlsafe

import pymysql
from argon2 import PasswordHasher

home = Path(".local").resolve()
if not (home / "mysql/auto.cnf").exists() or (home / "app-password").exists():
    raise SystemExit("Expected a fresh project-local MySQL instance")
home.chmod(0o700)
with pymysql.connect(
    unix_socket=str(home / "mysql.sock"), user="root", autocommit=True
) as db:
    with db.cursor() as cur:
        cur.execute("SELECT @@datadir")
        if Path(cur.fetchone()[0]).resolve() != home / "mysql":
            raise SystemExit("Wrong database instance")
        cur.execute("CREATE DATABASE rolewise CHARACTER SET utf8mb4")
        cur.execute("USE rolewise")
        for sql in Path("backend/migrations/001_initial.sql").read_text().split(";"):
            if sql.strip():
                cur.execute(sql)
        for name in ("app", "root", "login"):
            path = home / (name + "-password")
            path.touch(mode=0o600, exist_ok=False)
            path.write_text(token_urlsafe(24))
        cur.execute(
            "CREATE USER 'rolewise'@'localhost' IDENTIFIED BY %s",
            ((home / "app-password").read_text(),),
        )
        cur.execute(
            "GRANT SELECT, INSERT, DELETE ON rolewise.sessions TO 'rolewise'@'localhost'"
        )
        cur.execute("GRANT SELECT, INSERT ON rolewise.jobs TO 'rolewise'@'localhost'")
        for table in ("members", "organizations"):
            cur.execute(f"GRANT SELECT ON rolewise.{table} TO 'rolewise'@'localhost'")
        cur.execute("INSERT INTO organizations(name) VALUES ('Local workspace')")
        cur.execute(
            "INSERT INTO members(org_id,email,password_hash,role) VALUES (1,'hr@example.test',%s,'recruiter')",
            (PasswordHasher().hash((home / "login-password").read_text()),),
        )
        cur.execute(
            "ALTER USER 'root'@'localhost' IDENTIFIED BY %s",
            ((home / "root-password").read_text(),),
        )
