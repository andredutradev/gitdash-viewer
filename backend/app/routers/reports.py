"""
Report endpoints — heatmap and hourly activity.

Both endpoints cache their results in Redis for 1 hour (``_CACHE_TTL``).
If Redis is unavailable the queries run against the database on every request.
"""

import logging

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.cache import get_cached, set_cached
from app.database import get_db
from app.models import Commit
from app.schemas import HeatmapEntry, HourlyEntry

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/reports", tags=["Reports"])

_HEATMAP_CACHE_KEY = "reports:heatmap"
_HOURLY_CACHE_KEY = "reports:hourly"
_CACHE_TTL = 3600  # seconds (1 hour)


@router.get(
    "/heatmap",
    response_model=list[HeatmapEntry],
    summary="Contribution heatmap data",
    description=(
        "Returns the total number of commits per calendar day, "
        "suitable for rendering a GitHub-style contribution heatmap. "
        "Results are cached in Redis for 1 hour."
    ),
)
def get_heatmap(db: Session = Depends(get_db)) -> list[HeatmapEntry]:
    cached = get_cached(_HEATMAP_CACHE_KEY)
    if cached is not None:
        logger.debug("Cache hit: %s", _HEATMAP_CACHE_KEY)
        return cached

    rows = (
        db.query(
            func.date(Commit.timestamp).label("date"),
            func.count(Commit.id).label("count"),
        )
        .group_by(func.date(Commit.timestamp))
        .order_by(func.date(Commit.timestamp))
        .all()
    )

    data = [{"date": str(row.date), "count": row.count} for row in rows]
    set_cached(_HEATMAP_CACHE_KEY, data, ttl=_CACHE_TTL)
    return data


@router.get(
    "/hourly",
    response_model=list[HourlyEntry],
    summary="Hourly commit activity",
    description=(
        "Returns commit counts grouped by hour of day (0–23 UTC), "
        "allowing identification of peak coding times. "
        "All 24 hours are always present (missing hours have count=0). "
        "Results are cached in Redis for 1 hour.\n\n"
        "**Note:** timestamps are stored in UTC — convert to local time on the client."
    ),
)
def get_hourly(db: Session = Depends(get_db)) -> list[HourlyEntry]:
    cached = get_cached(_HOURLY_CACHE_KEY)
    if cached is not None:
        logger.debug("Cache hit: %s", _HOURLY_CACHE_KEY)
        return cached

    rows = (
        db.query(
            # SQLite strftime('%H', ...) returns a zero-padded string, e.g. "09".
            func.strftime("%H", Commit.timestamp).label("hour"),
            func.count(Commit.id).label("count"),
        )
        .group_by(func.strftime("%H", Commit.timestamp))
        .all()
    )

    # Build a complete 0–23 list so the frontend always gets a full dataset.
    hour_map: dict[int, int] = {int(row.hour): row.count for row in rows}
    data = [{"hour": h, "count": hour_map.get(h, 0)} for h in range(24)]

    set_cached(_HOURLY_CACHE_KEY, data, ttl=_CACHE_TTL)
    return data
