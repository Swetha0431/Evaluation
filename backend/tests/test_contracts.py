import unittest

from fastapi.testclient import TestClient
from pydantic import ValidationError

from backend.config import Settings, settings
from backend.main import app


class ContractTests(unittest.TestCase):
    def test_invalid_settings(self):
        for key, value in [
            ("AI_PAID_FALLBACK", "true"),
            ("CACHE_ENABLED", "true"),
            ("DB_PASSWORD_FILE", "../outside"),
            ("SESSION_EXPIRE_SECONDS", 0),
            ("API_BASE_URL", "https://example.org"),
            ("LOG_SENSITIVE_DATA", "true"),
        ]:
            with self.subTest(key=key), self.assertRaises(ValidationError):
                Settings.model_validate({**settings.model_dump(), key: value})

    def test_cross_origin_rejected_before_reading_password(self):
        with TestClient(app) as client:
            result = client.post(
                "/api/v1/session", headers={"Origin": "https://example.org"}, json={}
            )
            self.assertEqual(result.status_code, 403)
            self.assertIn("no-store", result.headers["cache-control"])
            self.assertTrue(result.headers["x-request-id"])

    def test_health_and_correlation(self):
        with TestClient(app) as client:
            responses = [client.get("/api/v1/health") for _ in range(2)]
            self.assertTrue(all(r.json()["service"] == "rolewise" for r in responses))
            self.assertNotEqual(*(r.headers["x-request-id"] for r in responses))

    def test_versioned_contract(self):
        paths = app.openapi()["paths"]
        self.assertEqual(set(paths["/api/v1/jobs"]), {"get", "post"})
        self.assertEqual(set(paths["/api/v1/session"]), {"post", "delete"})
        self.assertNotIn("/api/jobs", paths)
