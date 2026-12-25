"""Process the durable local screening queue with one worker per database."""

import json
import time

from backend.app.database import connect
from backend.app.matching import analyze
from backend.app.storage import get


def process_one():
    with connect() as connection, connection.cursor() as cursor:
        cursor.execute("SELECT GET_LOCK('rolewise-screening',0) AS acquired")
        if cursor.fetchone()["acquired"] != 1:
            return False
        cursor.execute(
            """SELECT r.upload_id, u.object_key, j.criteria, j.screening_requirements
               FROM resume_reviews r JOIN resume_uploads u ON u.id=r.upload_id
               JOIN jobs j ON j.id=u.job_id WHERE r.model='queued-v1'
               AND u.provider='local' ORDER BY r.upload_id LIMIT 1"""
        )
        row = cursor.fetchone()
        if not row:
            return False
        try:
            confirmed = row["screening_requirements"]
            evidence = analyze(
                get(row["object_key"]),
                confirmed or row["criteria"],
                confirmed=bool(confirmed),
            )
            model = evidence.pop("model", "local-explainable-v1")
        except Exception:
            evidence = {
                "decision": "failed",
                "explanation": "Resume processing failed. Review the original file manually.",
            }
            model = "local-failed"
        cursor.execute(
            "UPDATE resume_reviews SET evidence=%s, model=%s WHERE upload_id=%s",
            (json.dumps(evidence), model, row["upload_id"]),
        )
        connection.commit()
        return True


if __name__ == "__main__":
    while True:
        if not process_one():
            time.sleep(2)
