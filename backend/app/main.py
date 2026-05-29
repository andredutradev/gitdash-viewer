import hmac
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.database import Base, engine
from app.routers import commits, reports, sync

# ─── Logging ────────────────────────────────────────────────────────────────

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)-8s] %(name)s — %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)

# ─── Database bootstrap ──────────────────────────────────────────────────────

# Create all tables on startup if they don't exist yet.
# In production, prefer a proper migration tool such as Alembic.
Base.metadata.create_all(bind=engine)

# ─── Application ─────────────────────────────────────────────────────────────

app = FastAPI(
    title="GitDash Viewer",
    description=(
        "Personal GitHub Commit Dashboard — aggregate and report on your "
        "contribution history via a REST API."
    ),
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ─── Security middleware — API Key ────────────────────────────────────────────

_OPEN_PATHS = {"/health", "/docs", "/redoc", "/openapi.json"}


@app.middleware("http")
async def require_api_key(request: Request, call_next):
    """
    Validates the ``X-API-Key`` header on every request except the health
    check and documentation paths.

    - If ``settings.api_key`` is empty the check is skipped entirely (dev mode).
    - Uses ``hmac.compare_digest`` to prevent timing-based key enumeration.
    """
    if request.url.path not in _OPEN_PATHS and settings.api_key:
        provided = request.headers.get("X-API-Key", "")
        if not hmac.compare_digest(provided, settings.api_key):
            return JSONResponse(
                status_code=401,
                content={"detail": "Invalid or missing API key."},
            )
    return await call_next(request)


# ─── CORS ─────────────────────────────────────────────────────────────────────

_origins = [o.strip() for o in settings.allowed_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# ─── Routers ─────────────────────────────────────────────────────────────────

app.include_router(sync.router)
app.include_router(commits.router)
app.include_router(reports.router)


# ─── Utility endpoints ───────────────────────────────────────────────────────


@app.get("/health", tags=["Health"], summary="Health check")
def health() -> dict[str, str]:
    """Returns 200 OK when the API is running."""
    return {"status": "ok"}
