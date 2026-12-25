import json
import logging
import time
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from backend.app import auth, dashboard, jobs, reviews, signup, uploads
from backend.config import settings

app = FastAPI(title=settings.APP_NAME, docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(signup.router, prefix="/api/v1")
app.include_router(uploads.router, prefix="/api/v1")
app.include_router(reviews.router, prefix="/api/v1")
app.include_router(dashboard.router, prefix="/api/v1")
for router in (auth.router, jobs.router):
    app.include_router(router, prefix="/api/v1")
    app.include_router(router, prefix="/api", include_in_schema=False)


@app.get("/api/v1/health")
def health():
    return {"status": "ok", "service": "rolewise"}


@app.middleware("http")
async def audit(request: Request, call_next):
    started = time.monotonic()
    rid = uuid4().hex
    try:
        if (
            request.method not in {"GET", "HEAD"}
            and request.headers.get("origin") not in settings.origins
        ):
            response = JSONResponse({"detail": "Invalid origin"}, 403)
        else:
            response = await call_next(request)
    except Exception:
        response = JSONResponse({"detail": "Unexpected error", "request_id": rid}, 500)
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["X-Request-ID"] = rid
    status = response.status_code
    level = (
        logging.ERROR
        if status >= 500
        else logging.WARNING
        if status >= 400
        else logging.INFO
    )
    if level >= getattr(logging, settings.LOG_LEVEL):
        logging.getLogger("uvicorn.error").log(
            level,
            json.dumps(
                {
                    "event": "request",
                    "request_id": rid,
                    "timestamp": time.time(),
                    "level": logging.getLevelName(level),
                    "method": request.method,
                    "route": getattr(request.scope.get("route"), "path", "unknown"),
                    "status": status,
                    "duration_ms": round((time.monotonic() - started) * 1000, 2),
                }
            ),
        )
    return response


@app.exception_handler(RequestValidationError)
async def invalid_input(request, exc):
    return JSONResponse({"detail": "Check the submitted fields."}, 422)
