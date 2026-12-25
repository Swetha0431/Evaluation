import hashlib
import secrets
import time
from collections import deque
from threading import Lock

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field

from backend.config import settings as cfg

from .database import database

router = APIRouter()
hasher = PasswordHasher()
dummy_hash = hasher.hash(secrets.token_urlsafe())
cookie = cfg.SESSION_COOKIE_NAME
attempts = deque()
lock = Lock()


class Credentials(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=256)


def digest(token: str):
    return hashlib.sha256(token.encode()).digest()


def throttle(attempts):
    # Single-workstation throttle. Replace with a shared limiter for deployment.
    with lock:
        now = time.monotonic()
        while attempts and attempts[0] < now - cfg.LOGIN_RATE_WINDOW_SECONDS:
            attempts.popleft()
        if len(attempts) >= cfg.LOGIN_RATE_LIMIT:
            raise HTTPException(429)
        attempts.append(now)


@router.post("/session")
def login(data: Credentials, response: Response, db=Depends(database)):
    throttle(attempts)
    db.execute(
        "SELECT id,password_hash FROM members WHERE email=%s AND active=1",
        (data.email.strip().lower(),),
    )
    user = db.fetchone()
    try:
        hasher.verify(user["password_hash"] if user else dummy_hash, data.password)
    except VerifyMismatchError:
        raise HTTPException(401, "Invalid credentials") from None
    if not user:
        raise HTTPException(401, "Invalid credentials")
    return issue_session(user["id"], response, db)


def issue_session(member_id: int, response: Response, db):
    token = secrets.token_urlsafe(32)
    db.execute("DELETE FROM sessions WHERE expires_at <= UTC_TIMESTAMP()")
    db.execute(
        "INSERT INTO sessions VALUES (%s,%s,UTC_TIMESTAMP()+INTERVAL %s SECOND)",
        (digest(token), member_id, cfg.SESSION_EXPIRE_SECONDS),
    )
    response.set_cookie(
        cookie,
        token,
        httponly=True,
        samesite="strict",
        secure=cfg.SESSION_COOKIE_SECURE,
        max_age=cfg.SESSION_EXPIRE_SECONDS,
    )
    return {"signedIn": True}


def member(request: Request, db=Depends(database)):
    db.execute(
        """SELECT m.id AS member_id,m.org_id,m.role,o.name FROM sessions s
                  JOIN members m ON m.id=s.member_id JOIN organizations o ON o.id=m.org_id
                  WHERE s.digest=%s AND s.expires_at>UTC_TIMESTAMP() AND m.active=1""",
        (digest(request.cookies.get(cookie, "")),),
    )
    user = db.fetchone()
    if not user:
        raise HTTPException(401)
    if user["role"] not in {"recruiter", "org_admin"}:
        raise HTTPException(403)
    return user


@router.delete("/session")
def logout(request: Request, response: Response, db=Depends(database)):
    db.execute(
        "DELETE FROM sessions WHERE digest=%s",
        (digest(request.cookies.get(cookie, "")),),
    )
    response.delete_cookie(
        cookie, secure=cfg.SESSION_COOKIE_SECURE, httponly=True, samesite="strict"
    )
    return {"signedIn": False}
