import json
import mailbox
import os
import re
import smtplib
import ssl
import subprocess
import unicodedata
from email.message import EmailMessage
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from pypdf.errors import PdfReadError

from backend.config import HOME, settings

from .auth import member
from .database import database
from .matching import extract
from .storage import StorageBlocked, get

router = APIRouter()
PHONE = re.compile(
    r"(?<![\w@.+-])(?:\+?\d{1,3}[ .-]?)?(?:\(\d{2,4}\)|\d{2,5})[ .-]?\d{3,5}[ .-]?\d{3,5}(?![\w@.+-])"
)
EMAIL = re.compile(
    r"[a-zA-Z0-9_.+%-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,63}"
)


class ReviewUpdate(BaseModel):
    status: str = Field(pattern="^(reviewed|correction)$")
    notes: Optional[str] = Field(default=None, max_length=2000)


class ShortlistUpdate(BaseModel):
    shortlisted: bool


@router.get("/reviews")
def list_reviews(user=Depends(member), db=Depends(database)):
    db.execute(
        """SELECT u.id, u.job_id, (u.provider = 'local') AS resume_downloadable, r.status, r.evidence, r.model, (r.shortlisted AND NOT COALESCE(d.rejected, FALSE)) AS shortlisted,
                  d.rejected, d.decided_at, m.full_name AS decided_by,
                  d.email_status AS rejection_email_status, d.email_updated_at AS rejection_email_updated_at,
                  i.status AS invitation_status, u.created_at AS uploaded
           FROM resume_reviews r JOIN resume_uploads u ON u.id=r.upload_id
           JOIN jobs j ON j.id=u.job_id LEFT JOIN interview_invitations i ON i.upload_id=u.id
           LEFT JOIN candidate_rejections d ON d.upload_id=u.id
           LEFT JOIN members m ON m.id=d.decided_by AND m.org_id=j.org_id
           WHERE j.org_id=%s ORDER BY u.created_at DESC""",
        (user["org_id"],),
    )
    rows = db.fetchall()
    for row in rows:
        evidence = decode_evidence(row.pop("evidence"))
        row["screening_active"] = row.pop("model") == "queued-v1"
        row["decision"] = evidence.get("decision", "pending")
        row["score"] = evidence.get("score")
        row["requirements"] = evidence.get("evidence") or []
        row["experience"] = evidence.get("experience")
        row["legacy_score"] = legacy_score(evidence)
        for field in (
            "candidate_name",
            "ai_summary",
            "explanation",
            "matched",
            "missing",
            "followup",
        ):
            row[field] = evidence.get(field)
    return {"reviews": rows, "aiReady": True, "model": "local-explainable-v1"}


def legacy_score(evidence):
    criteria = evidence.get("evidence") or []
    return (
        isinstance(evidence.get("score"), (int, float))
        and bool(criteria)
        and all("preferred" not in item for item in criteria if isinstance(item, dict))
    )


def decode_evidence(value):
    if isinstance(value, (str, bytes)):
        value = json.loads(value)
    if not isinstance(value, dict):
        return {}
    # Older reviews retain the original generated wording in storage.
    explanation = value.get("explanation")
    if isinstance(explanation, str) and not explanation.isascii():
        explanation = re.sub(
            r"\br[eé]\u0301?sum[eé]\u0301?s?(?![\w\u0301])",
            lambda m: unicodedata.normalize("NFD", m[0]).replace("\u0301", ""),
            explanation,
            flags=re.IGNORECASE,
        )
        return {**value, "explanation": explanation}
    return value


@router.get("/reviews/{review_id}")
def get_review(review_id: int, user=Depends(member), db=Depends(database)):
    db.execute(
        """SELECT u.id, r.status, r.notes, r.evidence, r.model, u.job_id,
                  u.created_at AS uploaded, j.title, j.criteria
           FROM resume_reviews r JOIN resume_uploads u ON u.id=r.upload_id
           JOIN jobs j ON j.id=u.job_id WHERE r.upload_id=%s AND j.org_id=%s""",
        (review_id, user["org_id"]),
    )
    result = db.fetchone()
    if not result:
        raise HTTPException(404, "Review unavailable")
    result["evidence"] = decode_evidence(result["evidence"])
    result["legacy_score"] = legacy_score(result["evidence"])
    return result


@router.put("/reviews/{review_id}/shortlist")
def shortlist(
    review_id: int, data: ShortlistUpdate, user=Depends(member), db=Depends(database)
):
    db.execute(
        """UPDATE resume_reviews r JOIN resume_uploads u ON u.id=r.upload_id
           JOIN jobs j ON j.id=u.job_id LEFT JOIN candidate_rejections d ON d.upload_id=u.id
           SET r.shortlisted=%s WHERE r.upload_id=%s AND j.org_id=%s AND NOT COALESCE(d.rejected,FALSE)""",
        (data.shortlisted, review_id, user["org_id"]),
    )
    if not db.rowcount:
        get_review(review_id, user, db)
        db.execute(
            "SELECT rejected FROM candidate_rejections WHERE upload_id=%s", (review_id,)
        )
        if (db.fetchone() or {}).get("rejected"):
            raise HTTPException(
                409, "Reopen this candidate before changing the shortlist."
            )
    return {"shortlisted": data.shortlisted}


@router.patch("/reviews/{review_id}")
def update_review(
    review_id: int, data: ReviewUpdate, user=Depends(member), db=Depends(database)
):
    db.execute(
        """UPDATE resume_reviews r JOIN resume_uploads u ON u.id=r.upload_id
           JOIN jobs j ON j.id=u.job_id SET r.status=%s,r.notes=COALESCE(%s,r.notes),r.reviewer_id=%s
           WHERE r.upload_id=%s AND j.org_id=%s""",
        (
            data.status,
            data.notes.strip() if data.notes is not None else None,
            user["member_id"],
            review_id,
            user["org_id"],
        ),
    )
    if db.rowcount != 1:
        raise HTTPException(404, "Review unavailable")
    return {"status": data.status, "notes": get_review(review_id, user, db)["notes"]}


class InvitationConfirmation(BaseModel):
    recipient: str = Field(max_length=254)
    subject: Optional[str] = Field(
        default=None, min_length=1, max_length=180, pattern=r"^[^\r\n]+$"
    )
    body: Optional[str] = Field(default=None, min_length=1, max_length=10000)


def mail_settings():
    return {
        "test_outbox": settings.LOCAL_TEST_OUTBOX,
        "enabled": settings.LOCAL_TEST_OUTBOX
        or bool(os.getenv("ROLEWISE_SMTP_HOST") and os.getenv("ROLEWISE_SMTP_FROM")),
    }


def invitation_preview(review_id, user, db):
    db.execute(
        """SELECT u.object_key, u.provider, j.title, j.location, i.status, i.updated_at
           FROM resume_reviews r JOIN resume_uploads u ON u.id=r.upload_id
           JOIN jobs j ON j.id=u.job_id
           LEFT JOIN interview_invitations i ON i.upload_id=u.id
           WHERE u.id=%s AND j.org_id=%s AND r.shortlisted=TRUE
             AND NOT EXISTS (SELECT 1 FROM candidate_rejections d WHERE d.upload_id=u.id AND d.rejected)""",
        (review_id, user["org_id"]),
    )
    row = db.fetchone()
    if not row:
        raise HTTPException(404, "Shortlisted candidate unavailable.")
    contact = resume_contact(row)
    title = " ".join(row["title"].split())
    return {
        **contact,
        "subject": f"Interview invitation · {title}",
        "body": (
            f"We would like to invite you to interview for {title}.\n"
            + (f"Job location: {row['location']}\n" if row["location"] else "")
            + "\nPlease reply with your availability so we can coordinate the interview."
        ),
        "status": row["status"],
        "updated_at": row["updated_at"],
        **mail_settings(),
    }


def resume_contact(row):
    addresses = {}
    phones = {}
    if row["provider"] == "local":
        try:
            resume = extract(get(row["object_key"]))
            for address in EMAIL.findall(resume):
                if len(address) <= 254:
                    addresses.setdefault(address.casefold(), address)
            if len(addresses) != 1:
                for candidate in PHONE.findall(resume):
                    digits = re.sub(r"\D", "", candidate)
                    if 10 <= len(digits) <= 15:
                        prefix = "+" if candidate.startswith("+") else ""
                        phones.setdefault(digits, prefix + digits)
        except (OSError, ValueError, PdfReadError, subprocess.TimeoutExpired):
            pass
    return {
        "recipient": next(iter(addresses.values())) if len(addresses) == 1 else None,
        "phone": next(iter(phones.values())) if len(phones) == 1 else None,
        "multiple_phones": len(phones) > 1,
    }


@router.get("/reviews/{review_id}/invitation")
def preview_invitation(review_id: int, user=Depends(member), db=Depends(database)):
    return invitation_preview(review_id, user, db)


@router.post("/reviews/{review_id}/invitation")
def send_invitation(
    review_id: int,
    confirmation: InvitationConfirmation,
    user=Depends(member),
    db=Depends(database),
):
    preview = invitation_preview(review_id, user, db)
    message = confirmed_message(preview, confirmation)

    db.execute(
        "INSERT IGNORE INTO interview_invitations(upload_id,status) VALUES (%s,'sending')",
        (review_id,),
    )
    if not db.rowcount:
        db.execute(
            "UPDATE interview_invitations SET status='sending' WHERE upload_id=%s AND status='failed'",
            (review_id,),
        )
        if not db.rowcount:
            raise HTTPException(
                409,
                "An invitation already exists. Refresh its status before taking further action.",
            )

    status = deliver_message(message)
    db.execute(
        "UPDATE interview_invitations SET status=%s WHERE upload_id=%s",
        (status, review_id),
    )
    return {"status": status}


def confirmed_message(preview, confirmation):
    if not preview["enabled"]:
        raise HTTPException(503, "Email is unavailable. Configure an SMTP sender.")
    if not preview["recipient"] or preview["recipient"] != confirmation.recipient:
        raise HTTPException(
            422, "Verify the address against the resume before sending."
        )
    subject = (confirmation.subject or preview["subject"]).strip()
    body = (confirmation.body or preview["body"]).strip()
    if not subject or not body:
        raise HTTPException(422, "Enter an email subject and message.")
    message = EmailMessage()
    message["From"] = (
        "recruiting@example.test"
        if settings.LOCAL_TEST_OUTBOX
        else os.environ["ROLEWISE_SMTP_FROM"]
    )
    message["To"] = preview["recipient"]
    message["Subject"] = subject
    message.set_content(body)
    return message


def deliver_message(message):
    status = "failed"
    try:
        if settings.LOCAL_TEST_OUTBOX:
            directory = HOME / "test-outbox"
            directory.mkdir(mode=0o700, exist_ok=True)
            for part in ("tmp", "new", "cur"):
                (directory / part).mkdir(mode=0o700, exist_ok=True)
            outbox = mailbox.Maildir(directory, create=False)
            outbox.add(message)
            return "captured"
        with smtplib.SMTP_SSL(
            os.environ["ROLEWISE_SMTP_HOST"],
            timeout=10,
            context=ssl.create_default_context(),
        ) as smtp:
            username = os.getenv("ROLEWISE_SMTP_USER")
            if username:
                smtp.login(username, os.environ["ROLEWISE_SMTP_PASSWORD"])
            status = "uncertain"
            smtp.send_message(message)
            status = "accepted"
    except (
        smtplib.SMTPRecipientsRefused,
        smtplib.SMTPSenderRefused,
        smtplib.SMTPDataError,
    ):
        status = "failed"
    except (OSError, smtplib.SMTPException, KeyError):
        pass
    return status


class RejectionDecision(BaseModel):
    rejected: bool


@router.put("/reviews/{review_id}/rejection")
def update_rejection(
    review_id: int,
    data: RejectionDecision,
    user=Depends(member),
    db=Depends(database),
):
    get_review(review_id, user, db)
    if data.rejected:
        db.execute(
            """INSERT INTO candidate_rejections(upload_id,rejected,decided_by)
               VALUES (%s,TRUE,%s) ON DUPLICATE KEY UPDATE
                 decided_at=IF(rejected,decided_at,CURRENT_TIMESTAMP),
                 decided_by=IF(rejected,decided_by,%s), rejected=TRUE""",
            (review_id, user["member_id"], user["member_id"]),
        )
    else:
        db.execute(
            """UPDATE candidate_rejections SET rejected=FALSE, decided_by=%s,
                 decided_at=CURRENT_TIMESTAMP
               WHERE upload_id=%s AND rejected AND COALESCE(email_status,'') <> 'sending'""",
            (user["member_id"], review_id),
        )
        if not db.rowcount:
            db.execute(
                "SELECT rejected FROM candidate_rejections WHERE upload_id=%s",
                (review_id,),
            )
            if (db.fetchone() or {}).get("rejected"):
                raise HTTPException(
                    409, "Wait for the current email attempt to finish."
                )
    return {"rejected": data.rejected}


@router.get("/reviews/{review_id}/rejection-email")
def rejection_email_preview(review_id: int, user=Depends(member), db=Depends(database)):
    db.execute(
        """SELECT u.object_key,u.provider,j.title,d.email_status AS status,d.email_updated_at AS updated_at
           FROM candidate_rejections d JOIN resume_uploads u ON u.id=d.upload_id
           JOIN jobs j ON j.id=u.job_id
           WHERE u.id=%s AND j.org_id=%s AND d.rejected""",
        (review_id, user["org_id"]),
    )
    row = db.fetchone()
    if not row:
        raise HTTPException(404, "Rejected candidate unavailable.")
    title = " ".join(row["title"].split())
    return {
        **resume_contact(row),
        "subject": f"Update on your application for {title}"[:180],
        "body": (
            f"Thank you for your interest in the {title} role at {user['name']}. "
            "We’ve decided not to move forward with your application for this position.\n\n"
            "If you’ve agreed to let us retain your resume, we’ll keep it on file and may "
            "contact you about future roles that align with your experience.\n\n"
            "Thank you for your time, and we wish you the best in your job search."
        ),
        "status": row["status"],
        "updated_at": row["updated_at"],
        **mail_settings(),
    }


@router.post("/reviews/{review_id}/rejection-email")
def send_rejection_email(
    review_id: int,
    confirmation: InvitationConfirmation,
    user=Depends(member),
    db=Depends(database),
):
    preview = rejection_email_preview(review_id, user, db)
    message = confirmed_message(preview, confirmation)
    db.execute(
        """UPDATE candidate_rejections SET email_status='sending',email_updated_at=CURRENT_TIMESTAMP
           WHERE upload_id=%s AND rejected AND (email_status IS NULL OR email_status='failed')""",
        (review_id,),
    )
    if not db.rowcount:
        raise HTTPException(
            409, "Refresh the decision and email status before sending again."
        )
    status = deliver_message(message)
    db.execute(
        "UPDATE candidate_rejections SET email_status=%s,email_updated_at=CURRENT_TIMESTAMP WHERE upload_id=%s",
        (status, review_id),
    )
    return {"status": status}


@router.get("/reviews/{review_id}/resume")
def download_resume(review_id: int, user=Depends(member), db=Depends(database)):
    db.execute(
        """SELECT u.object_key FROM resume_uploads u JOIN jobs j ON j.id=u.job_id
           WHERE u.id=%s AND j.org_id=%s AND u.provider='local'""",
        (review_id, user["org_id"]),
    )
    row = db.fetchone()
    if not row:
        raise HTTPException(404, "Resume unavailable.")
    try:
        data = get(
            row["object_key"], settings.model_copy(update={"STORAGE_DRIVER": "local"})
        )
    except (OSError, ValueError, StorageBlocked):
        raise HTTPException(404, "Resume file unavailable.") from None
    return Response(
        data,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="resume-{review_id}.pdf"',
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )
