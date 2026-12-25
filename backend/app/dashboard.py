from fastapi import APIRouter, Depends

from .auth import member
from .database import database

router = APIRouter()


@router.get("/dashboard/summary")
def summary(user=Depends(member), db=Depends(database)):
    db.execute(
        """SELECT
        (SELECT COUNT(*) FROM jobs WHERE org_id=%s) AS jobs,
        (SELECT COUNT(*) FROM resume_uploads u JOIN jobs j ON j.id=u.job_id WHERE j.org_id=%s) AS candidates,
        (SELECT COUNT(*) FROM resume_reviews r JOIN resume_uploads u ON u.id=r.upload_id JOIN jobs j ON j.id=u.job_id WHERE j.org_id=%s AND r.status='ready' AND JSON_UNQUOTE(JSON_EXTRACT(r.evidence,'$.decision')) IN ('matched','not_matched')) AS ready,
        (SELECT COUNT(*) FROM resume_reviews r JOIN resume_uploads u ON u.id=r.upload_id JOIN jobs j ON j.id=u.job_id WHERE j.org_id=%s AND r.model='queued-v1') AS screening,
        (SELECT COUNT(*) FROM resume_reviews r JOIN resume_uploads u ON u.id=r.upload_id JOIN jobs j ON j.id=u.job_id WHERE j.org_id=%s AND JSON_UNQUOTE(JSON_EXTRACT(r.evidence,'$.decision'))='matched') AS matched""",
        (user["org_id"],) * 5,
    )
    row = db.fetchone()
    db.execute(
        """SELECT COUNT(CASE WHEN r.status='reviewed' THEN 1 END) AS reviewed,
                  COUNT(CASE WHEN r.status='correction' THEN 1 END) AS corrections,
                  COUNT(CASE WHEN r.shortlisted AND NOT COALESCE(d.rejected,FALSE) THEN 1 END) AS shortlisted,
                  COUNT(CASE WHEN JSON_UNQUOTE(JSON_EXTRACT(r.evidence,'$.decision'))
                            IN ('failed','insufficient_evidence') THEN 1 END) AS screening_issues
           FROM resume_reviews r JOIN resume_uploads u ON u.id=r.upload_id
           JOIN jobs j ON j.id=u.job_id LEFT JOIN candidate_rejections d ON d.upload_id=u.id
           WHERE j.org_id=%s""",
        (user["org_id"],),
    )
    outcomes = db.fetchone()
    db.execute(
        """SELECT COUNT(CASE WHEN i.status='accepted' THEN 1 END) AS accepted,
                  COUNT(CASE WHEN i.status='failed' THEN 1 END) AS failed,
                  COUNT(CASE WHEN i.status IN ('sending','uncertain') THEN 1 END) AS unconfirmed,
                  COUNT(CASE WHEN r.model='staged-v1' THEN 1 END) AS staged,
                  COUNT(CASE WHEN JSON_UNQUOTE(JSON_EXTRACT(r.evidence,'$.decision'))
                            IN ('matched','not_matched') THEN 1 END) AS scored
           FROM resume_uploads u JOIN jobs j ON j.id=u.job_id
           JOIN resume_reviews r ON r.upload_id=u.id
           LEFT JOIN interview_invitations i ON i.upload_id=u.id WHERE j.org_id=%s""",
        (user["org_id"],),
    )
    activity = db.fetchone()
    db.execute(
        """SELECT j.id, j.title, COUNT(u.id) AS resumes,
                  COUNT(CASE WHEN r.model='queued-v1' THEN 1 END) AS screening,
                  COUNT(CASE WHEN r.status='reviewed' THEN 1 END) AS reviewed,
                  COUNT(CASE WHEN r.shortlisted AND NOT COALESCE(d.rejected,FALSE) THEN 1 END) AS shortlisted,
                  MAX(u.created_at) AS last_upload
           FROM jobs j LEFT JOIN resume_uploads u ON u.job_id=j.id
           LEFT JOIN resume_reviews r ON r.upload_id=u.id
           LEFT JOIN candidate_rejections d ON d.upload_id=u.id
           WHERE j.org_id=%s GROUP BY j.id, j.title
           ORDER BY MAX(u.created_at) DESC, j.id DESC LIMIT 8""",
        (user["org_id"],),
    )
    return {
        "activeJobs": row["jobs"],
        "candidates": row["candidates"],
        "readyForReview": row["ready"],
        "matched": row["matched"],
        "screening": row["screening"],
        "activity": activity,
        "recentJobs": db.fetchall(),
        "outcomes": outcomes,
    }
