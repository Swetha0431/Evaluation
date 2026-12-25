import secrets
import unittest

import pymysql
from fastapi.testclient import TestClient

from backend.config import HOME, settings
from backend.main import app


class SignupTests(unittest.TestCase):
    def test_workspace_signup(self):
        tag = "signup-test-" + secrets.token_hex(12)
        payload = {
            "company": tag,
            "full_name": "Synthetic Admin",
            "email": tag + "@example.test",
            "password": secrets.token_urlsafe(24),
        }
        with (
            pymysql.connect(
                unix_socket=str(HOME / "mysql.sock"),
                user="root",
                password=(HOME / "root-password").read_text(),
                database="rolewise",
                autocommit=True,
            ) as db,
            db.cursor() as cur,
            TestClient(app) as client,
        ):
            client.headers["Origin"] = settings.SITE_URL
            url = "/api/v1/auth/signup"
            try:
                for changes in (
                    {"email": "invalid"},
                    {"password": "weak"},
                    {"company": " "},
                    {"org_id": 1},
                ):
                    result = client.post(url, json={**payload, **changes})
                    self.assertEqual(result.status_code, 422)
                    self.assertNotIn(payload["password"], result.text)
                result = client.post(url, json=payload)
                self.assertEqual(result.status_code, 201)
                self.assertIn("HttpOnly", result.headers["set-cookie"])
                self.assertEqual(
                    client.get("/api/v1/jobs").json(), {"organization": tag, "jobs": []}
                )
                cur.execute(
                    "SELECT role,email_verified,password_hash FROM members WHERE email=%s",
                    (payload["email"],),
                )
                role, verified, stored = cur.fetchone()
                self.assertEqual(role, "org_admin")
                self.assertFalse(verified)
                self.assertTrue(stored.startswith("$argon2"))
                client.delete("/api/v1/session")
                duplicate = client.post(
                    url, json={**payload, "email": payload["email"].upper()}
                )
                self.assertEqual(duplicate.status_code, 409)
                cur.execute("SELECT COUNT(*) FROM organizations WHERE name=%s", (tag,))
                self.assertEqual(cur.fetchone()[0], 1)
                login = {k: payload[k] for k in ("email", "password")}
                self.assertEqual(
                    client.post("/api/v1/session", json=login).status_code, 200
                )
                self.assertEqual(client.get("/api/v1/jobs").json()["organization"], tag)
            finally:
                cur.execute(
                    "DELETE m FROM members m JOIN organizations o ON o.id=m.org_id WHERE m.email=%s AND o.name=%s",
                    (payload["email"], tag),
                )
                cur.execute("DELETE FROM organizations WHERE name=%s", (tag,))
