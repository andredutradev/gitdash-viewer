import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.cache import invalidate
from app.config import settings
from app.database import get_db
from app.schemas import SyncResponse
from app.services import sync_commits

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/sync", tags=["Sync"])

# Cache keys that become stale after new data is written.
_REPORT_KEYS = ("reports:heatmap", "reports:hourly")


@router.post(
    "",
    response_model=SyncResponse,
    status_code=status.HTTP_200_OK,
    summary="Trigger GitHub commit synchronisation",
    description=(
        "Fetches all commits authored by the configured GitHub user and persists them "
        "to the local database. Already-stored commits are skipped (idempotent). "
        "Report caches are invalidated on success. "
        "GitHub credentials are read from server environment variables — "
        "no sensitive data is accepted from the request body."
    ),
)
def trigger_sync(db: Session = Depends(get_db)) -> SyncResponse:
    if not settings.github_token or not settings.github_username:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "GitHub credentials are not configured on the server. "
                "Set GITHUB_TOKEN and GITHUB_USERNAME environment variables."
            ),
        )

    try:
        added = sync_commits(
            token=settings.github_token,
            username=settings.github_username,
            db=db,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))
    except Exception as exc:
        logger.exception("Unexpected error during sync")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred during synchronisation.",
        ) from exc

    # Bust cached report data so the next read reflects the newly added commits.
    invalidate(*_REPORT_KEYS)

    return SyncResponse(message="Sync completed successfully.", commits_added=added)
