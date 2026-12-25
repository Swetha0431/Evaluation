import io
import secrets
import unittest
from datetime import datetime, timedelta, timezone
from tempfile import TemporaryDirectory
from unittest.mock import patch

import pymysql
from fastapi.testclient import TestClient
from pypdf import PdfWriter

from backend.app.auth import cookie, digest
from backend.app.storage import StorageBlocked, require_free
from backend.config import HOME, settings
from backend.main import app


def synthetic(index):
    pdf = PdfWriter()
    pdf.add_blank_page(width=300, height=400)
    pdf.add_metadata({"/Title": f"Synthetic {index}"})
    buf = io.BytesIO()
    pdf.write(buf)
    return buf.getvalue()


class IntakeTests(unittest.TestCase):
    def test_plan_guard(self):
        plan = {
            "accountId": "fixture",
            "accountPlanType": "FREE",
            "accountPlanStatus": "ACTIVE",
            "accountPlanExpirationDate": datetime.now(timezone.utc) + timedelta(days=1),
            "accountPlanRemainingCredits": {"unit": "USD", "amount": 20},
        }
        require_free(plan, "fixture")
        for override in (
            {"accountId": "other"},
            {"accountPlanType": "PAID"},
            {"accountPlanStatus": "EXPIRED"},
            {"accountPlanRemainingCredits": {}},
            {"accountPlanExpirationDate": None},
        ):
            with self.assertRaises(StorageBlocked):
                require_free({**plan, **override}, "fixture")

    def test_local_intake(self):
        with (
            TemporaryDirectory(dir=HOME) as folder,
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
            token = secrets.token_hex()
            cur.execute("INSERT INTO organizations(name) VALUES (%s)", (token,))
            org = cur.lastrowid
            try:
                cur.execute(
                    "INSERT INTO members(org_id,email,password_hash,role) VALUES(%s,%s,'unused','recruiter')",
                    (org, token + "@example.test"),
                )
                cur.execute(
                    "INSERT INTO sessions VALUES (%s,%s,UTC_TIMESTAMP()+INTERVAL 1 HOUR)",
                    (digest(token), cur.lastrowid),
                )
                cur.execute(
                    "INSERT INTO jobs(org_id,title,criteria) VALUES(%s,'Synthetic','SQL')",
                    (org,),
                )
                job = cur.lastrowid
                client.cookies.set(cookie, token)
                client.headers.update(
                    {"Origin": settings.SITE_URL, "Content-Type": "application/pdf"}
                )
                path = f"/api/v1/jobs/{job}/resumes"
                cfg = settings.model_copy(
                    update={
                        "UPLOAD_ENABLED": True,
                        "STORAGE_DRIVER": "local",
                        "STORAGE_PATH": folder,
                    }
                )
                with patch("backend.app.uploads.settings", cfg):
                    self.assertEqual(client.post(path, content=b"bad").status_code, 422)
                    self.assertEqual(
                        client.post(path, content=b"x" * 5000001).status_code, 413
                    )
                    data = synthetic(1)
                    self.assertEqual(
                        client.post(path, content=data).json()["status"], "stored"
                    )
                    result = client.post(path, content=data).json()
                    self.assertEqual(result["status"], "duplicate")
                    self.assertEqual(result["files"], 1)
                    self.assertEqual(result["used"], len(data))
                    summary = client.get("/api/v1/dashboard/summary").json()
                    self.assertEqual(summary["candidates"], 1)
                    self.assertEqual(summary["recentJobs"][0]["id"], job)
                    reviews = client.get("/api/v1/reviews").json()["reviews"]
                    self.assertEqual(len(reviews), 1)
                    resume = f"/api/v1/reviews/{reviews[0]['id']}/resume"
                    with patch("backend.app.reviews.get", return_value=data) as read:
                        download = client.get(resume)
                        self.assertEqual(download.status_code, 200)
                        self.assertEqual(download.content, data)
                        self.assertIn(
                            "attachment", download.headers["content-disposition"]
                        )
                        self.assertEqual(
                            download.headers["cache-control"], "private, no-store"
                        )
                        read.assert_called_once()
                    shortlist = f"/api/v1/reviews/{reviews[0]['id']}/shortlist"
                    headers = {"Content-Type": "application/json"}
                    for selected in (True, True, False):
                        response = client.put(
                            shortlist, json={"shortlisted": selected}, headers=headers
                        )
                        self.assertEqual(response.status_code, 200)
                        rows = client.get("/api/v1/reviews").json()["reviews"]
                        self.assertEqual(bool(rows[0]["shortlisted"]), selected)
                    cur.execute("UPDATE members SET org_id=1 WHERE org_id=%s", (org,))
                    self.assertEqual(client.get(path).status_code, 404)
                    with patch("backend.app.reviews.get") as read:
                        self.assertEqual(client.get(resume).status_code, 404)
                        read.assert_not_called()
                    self.assertEqual(
                        client.put(
                            shortlist, json={"shortlisted": True}, headers=headers
                        ).status_code,
                        404,
                    )
            finally:
                cur.execute(
                    "DELETE r FROM resume_uploads r JOIN jobs j ON j.id=r.job_id WHERE j.org_id=%s",
                    (org,),
                )
                cur.execute("DELETE FROM jobs WHERE org_id=%s", (org,))
                cur.execute(
                    "DELETE FROM members WHERE email=%s", (token + "@example.test",)
                )
                cur.execute("DELETE FROM organizations WHERE id=%s", (org,))
