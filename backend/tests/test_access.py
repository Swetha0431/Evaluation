"""Use a rollback-only fixture on the private development instance."""

import secrets
import unittest

import pymysql
from fastapi.testclient import TestClient

from backend.app.auth import cookie, digest
from backend.app.database import database
from backend.config import HOME as home
from backend.config import settings
from backend.main import app


class AccessTest(unittest.TestCase):
    def test_job_boundaries(self):
        with pymysql.connect(
            unix_socket=str(home / "mysql.sock"),
            user="root",
            password=(home / "root-password").read_text(),
            database="rolewise",
            autocommit=False,
            cursorclass=pymysql.cursors.DictCursor,
        ) as db:
            with db.cursor() as cur, TestClient(app) as client:
                app.dependency_overrides[database] = lambda: cur
                try:
                    client.headers["Origin"] = settings.SITE_URL
                    for org in ("Alpha", "Beta"):
                        cur.execute(
                            "INSERT INTO organizations(name) VALUES (%s)", (org,)
                        )
                        token = secrets.token_urlsafe()
                        cur.execute(
                            """INSERT INTO members(org_id,email,password_hash,role)
                                       VALUES (%s,%s,'unused','recruiter')""",
                            (cur.lastrowid, token + "@example.test"),
                        )
                        member_id = cur.lastrowid
                        cur.execute(
                            "INSERT INTO sessions VALUES (%s,%s,UTC_TIMESTAMP()+INTERVAL 1 HOUR)",
                            (digest(token), member_id),
                        )
                        client.cookies.set(cookie, token)
                        self.assertEqual(client.get("/api/v1/jobs").json()["jobs"], [])
                        data = {"title": org, "criteria": "SQL", "org_id": 1}
                        self.assertEqual(
                            client.post("/api/v1/jobs", json=data).status_code, 201
                        )
                        jobs = client.get("/api/v1/jobs").json()["jobs"]
                        self.assertEqual([j["title"] for j in jobs], [org])
                    cur.execute(
                        "UPDATE members SET role='reviewer' WHERE id=%s", (member_id,)
                    )
                    self.assertEqual(client.get("/api/v1/jobs").status_code, 403)
                    self.assertEqual(
                        client.post("/api/v1/jobs", json=data).status_code, 403
                    )
                    cur.execute("UPDATE members SET active=0 WHERE id=%s", (member_id,))
                    self.assertEqual(client.get("/api/v1/jobs").status_code, 401)
                finally:
                    app.dependency_overrides.clear()
                    db.rollback()
