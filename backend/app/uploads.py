import hashlib
import subprocess
import sys
from pathlib import Path

from botocore.exceptions import BotoCoreError, ClientError
from fastapi import APIRouter, Depends, HTTPException, Request
from starlette.concurrency import run_in_threadpool

from backend.config import settings

from .auth import member
from .database import database
from .storage import StorageBlocked, put

router = APIRouter(prefix="/jobs/{job_id}/resumes")
MB = 1_000_000


def check_job(db, org, job_id):
    db.execute("SELECT id FROM jobs WHERE id=%s AND org_id=%s", (job_id, org))
    if not db.fetchone():
        raise HTTPException(404, "Job unavailable")


def usage(db, org, job_id):
    db.execute(
        """SELECT COALESCE(SUM(r.bytes_used),0) AS used,
               COALESCE(SUM(r.job_id=%s),0) AS files
               FROM resume_uploads r JOIN jobs j ON j.id=r.job_id WHERE j.org_id=%s""",
        (job_id, org),
    )
    row = db.fetchone()
    return {
        "files": int(row["files"]),
        "used": int(row["used"]),
        "quota": settings.STORAGE_QUOTA_MB * MB,
        "limit": settings.MAX_UPLOAD_SIZE_MB * MB,
        "enabled": settings.UPLOAD_ENABLED,
    }


@router.get("")
def summary(job_id: int, user=Depends(member), db=Depends(database)):
    check_job(db, user["org_id"], job_id)
    return usage(db, user["org_id"], job_id)


def validate(data):
    if data.startswith(b"%PDF-") and b"%%EOF" in data[-1024:]:
        try:
            result = subprocess.run(
                [sys.executable, "-I", str(Path(__file__).with_name("pdf_check.py"))],
                input=data,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=6,
                check=False,
                env={},
            )
            if result.returncode == 0:
                return
        except subprocess.TimeoutExpired:
            pass
    raise HTTPException(422, "Use an unlocked PDF of 1 to 100 pages.")


def store(db, org, job_id, data, reviewer_id):
    check_job(db, org, job_id)
    validate(data)
    digest = hashlib.sha256(data).digest()
    lock = f"rw-resume-{org}"
    db.execute("SELECT GET_LOCK(%s,10) AS acquired", (lock,))
    if db.fetchone()["acquired"] != 1:
        raise HTTPException(503, "Workspace busy. Retry later.")
    try:
        check_job(db, org, job_id)
        db.execute(
            "SELECT id FROM resume_uploads WHERE job_id=%s AND checksum=%s",
            (job_id, digest),
        )
        if db.fetchone():
            return {"status": "duplicate", **usage(db, org, job_id)}
        current = usage(db, org, job_id)
        if current["used"] + len(data) > current["quota"]:
            raise HTTPException(409, "Workspace storage limit reached.")
        key = f"quarantine/{org}/{job_id}/{digest.hex()}.pdf"
        try:
            put(key, data, settings)
        except (StorageBlocked, BotoCoreError, ClientError, OSError) as exc:
            raise HTTPException(
                503, "Storage unavailable. Check storage settings."
            ) from exc
        db.execute(
            """INSERT INTO resume_uploads(job_id,checksum,bytes_used,provider,object_key)
        VALUES (%s,%s,%s,%s,%s)""",
            (job_id, digest, len(data), settings.STORAGE_DRIVER, key),
        )
        upload_id = db.lastrowid
        evidence, model = '{"decision":"staged"}', "staged-v1"
        if settings.STORAGE_DRIVER == "s3":
            model = "local-pending"
        db.execute(
            """INSERT INTO resume_reviews(upload_id,status,evidence,model,reviewer_id)
               VALUES (%s,'ready',%s,%s,%s)""",
            (upload_id, evidence, model, reviewer_id),
        )
        return {"status": "stored", **usage(db, org, job_id)}
    finally:
        db.execute("SELECT RELEASE_LOCK(%s)", (lock,))


@router.post("")
async def upload(
    job_id: int, request: Request, user=Depends(member), db=Depends(database)
):
    if not settings.UPLOAD_ENABLED:
        raise HTTPException(403, "Uploads disabled.")
    if request.headers.get("content-type") != "application/pdf":
        raise HTTPException(415, "Choose a PDF file.")
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > settings.MAX_UPLOAD_SIZE_MB * MB:
            raise HTTPException(413, "PDF exceeds the upload limit.")
        data.extend(chunk)
    return await run_in_threadpool(
        store, db, user["org_id"], job_id, bytes(data), user["member_id"]
    )


@router.post("/screen")
def start_screening(
    job_id: int, rescreen: bool = False, user=Depends(member), db=Depends(database)
):
    check_job(db, user["org_id"], job_id)
    if settings.STORAGE_DRIVER != "local":
        raise HTTPException(503, "The screening worker requires local storage.")
    db.execute(
        """UPDATE resume_reviews r JOIN resume_uploads u ON u.id=r.upload_id
           SET r.model='queued-v1', r.evidence='{}'
           WHERE u.job_id=%s AND u.provider='local'
             AND (r.model='staged-v1' OR (%s AND r.model NOT IN ('queued-v1','local-pending')))""",
        (job_id, rescreen),
    )
    return {"queued": db.rowcount}
