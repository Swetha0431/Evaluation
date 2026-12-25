import pymysql
from fastapi import HTTPException

from backend.config import ROOT
from backend.config import settings as cfg


def connect():
    return pymysql.connect(
        unix_socket=str(ROOT / cfg.DB_SOCKET),
        user=cfg.DB_USER,
        password=(ROOT / cfg.DB_PASSWORD_FILE).read_text().strip(),
        database=cfg.DB_NAME,
        charset=cfg.DB_CHARSET,
        autocommit=True,
        connect_timeout=3,
        read_timeout=10,
        write_timeout=10,
        cursorclass=pymysql.cursors.DictCursor,
    )


def database():
    try:
        with connect() as db, db.cursor() as cursor:
            yield cursor
    except (OSError, pymysql.MySQLError):
        raise HTTPException(503, "Workspace unavailable") from None
