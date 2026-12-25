"""Local self-service signup. A new account can only create a new organization."""

import re
from collections import deque

import pymysql
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator

from backend.config import settings

from .auth import hasher, issue_session, throttle
from .database import database

router = APIRouter()
attempts = deque()


class Registration(BaseModel):
    model_config = ConfigDict(extra="forbid")
    company: str = Field(min_length=1, max_length=160)
    full_name: str = Field(min_length=1, max_length=160)
    email: str = Field(max_length=254)
    password: str = Field(min_length=15, max_length=256)

    @field_validator("company", "full_name", "email", mode="before")
    @classmethod
    def trim(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("email")
    @classmethod
    def normalize(cls, value):
        address = value.lower()
        local, _, domain = address.partition("@")
        if (
            not re.fullmatch(r"[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}", local)
            or local.startswith(".")
            or local.endswith(".")
            or ".." in local
            or "." not in domain
            or any(
                not re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", label)
                for label in domain.split(".")
            )
        ):
            raise ValueError("Invalid work email")
        return address

    @field_validator("password")
    @classmethod
    def validate_password(cls, value):
        if not value.strip():
            raise ValueError("Blank password")
        return value


@router.post("/auth/signup", status_code=201)
def signup(data: Registration, response: Response, db=Depends(database)):
    if settings.APP_ENV not in {"development", "test"}:
        raise HTTPException(403)
    throttle(attempts)
    password_hash = hasher.hash(data.password)
    connection = db.connection
    connection.begin()
    try:
        db.execute("INSERT INTO organizations(name) VALUES (%s)", (data.company,))
        db.execute(
            """INSERT INTO members(org_id,full_name,email,password_hash,role,created_at)
                      VALUES (%s,%s,%s,%s,'org_admin',UTC_TIMESTAMP())""",
            (db.lastrowid, data.full_name, data.email, password_hash),
        )
        result = issue_session(db.lastrowid, response, db)
        connection.commit()
        return result
    except pymysql.IntegrityError as exc:
        connection.rollback()
        if exc.args[0] == 1062:
            raise HTTPException(
                409, "Unable to register this email. Try signing in."
            ) from None
        raise
    except Exception:
        connection.rollback()
        raise
