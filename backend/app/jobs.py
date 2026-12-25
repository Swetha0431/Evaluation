from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from .auth import member
from .database import database
from .matching import requirements

router = APIRouter()


class Job(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    location: str = Field(default="", max_length=200)
    description: str = Field(default="", max_length=10000)
    criteria: str = Field(default="", max_length=5000)
    technical_skills: str = Field(default="", max_length=2000)
    work_skills: str = Field(default="", max_length=2000)
    related_roles: str = Field(default="", max_length=500)
    preferred_qualifications: str = Field(default="", max_length=2000)
    experience_min: Optional[int] = Field(default=None, ge=0, le=60)
    experience_max: Optional[int] = Field(default=None, ge=0, le=60)


def structured_requirements(data: Job):
    if data.experience_min is not None and data.experience_max is not None:
        if data.experience_min > data.experience_max:
            raise HTTPException(422, "Maximum experience must be at least the minimum.")
    lines = [
        line.strip()
        for group in (data.technical_skills, data.work_skills)
        for line in group.splitlines()
        if line.strip()
    ]
    roles = [line.strip() for line in data.related_roles.splitlines() if line.strip()]
    if roles:
        lines.append("Preferred: " + " | ".join(roles))
    for line in data.preferred_qualifications.splitlines():
        label = line.strip()
        if label:
            lines.append(
                label
                if label.lower().startswith("preferred:")
                else f"Preferred: {label}"
            )
    if data.experience_min is not None and data.experience_min > 0:
        lines.append(f"Minimum experience: {data.experience_min} years")
    if data.experience_max is not None:
        lines.append(f"Experience target maximum: {data.experience_max} years")
    if len(lines) > 24 or any(len(line) > 180 for line in lines):
        raise HTTPException(
            422, "Enter up to 24 screening criteria of 180 characters or fewer."
        )
    return "\n".join(lines) or None


@router.get("/jobs")
def list_jobs(user=Depends(member), db=Depends(database)):
    db.execute(
        "SELECT id,title,criteria,location,description,screening_requirements FROM jobs WHERE org_id=%s ORDER BY id DESC",
        (user["org_id"],),
    )
    return {"organization": user["name"], "jobs": db.fetchall()}


@router.post("/jobs", status_code=201)
def create_job(data: Job, user=Depends(member), db=Depends(database)):
    title = data.title.strip()
    criteria = data.criteria.strip() or data.description.strip()[:5000]
    if not title or not criteria:
        raise HTTPException(422)
    screening = structured_requirements(data)
    db.execute(
        """INSERT INTO jobs(org_id,title,criteria,location,description,screening_requirements)
           VALUES (%s,%s,%s,%s,%s,%s)""",
        (
            user["org_id"],
            title,
            criteria,
            data.location.strip(),
            data.description.strip(),
            screening,
        ),
    )
    return {
        "id": db.lastrowid,
        "title": title,
        "criteria": criteria,
        "location": data.location.strip(),
        "description": data.description.strip(),
        "screening_requirements": screening,
    }


class ScreeningRequirements(BaseModel):
    requirements: str = Field(min_length=1, max_length=5000)


@router.put("/jobs/{job_id}/screening-requirements")
def save_screening_requirements(
    job_id: int, data: ScreeningRequirements, user=Depends(member), db=Depends(database)
):
    text = data.requirements.strip()
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    if (
        len(lines) > 24
        or any(len(line) > 180 for line in lines)
        or not requirements(text, confirmed=True)
    ):
        raise HTTPException(
            422, "Enter up to 24 keyword lines of 180 characters or fewer."
        )
    db.execute(
        "SELECT id FROM jobs WHERE id=%s AND org_id=%s",
        (job_id, user["org_id"]),
    )
    if not db.fetchone():
        raise HTTPException(404, "Job unavailable.")
    db.execute(
        "UPDATE jobs SET screening_requirements=%s WHERE id=%s AND org_id=%s",
        (text, job_id, user["org_id"]),
    )
    return {"screening_requirements": text}
