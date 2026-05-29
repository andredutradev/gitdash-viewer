from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field


# ─── Response schemas ────────────────────────────────────────────────────────


class SyncResponse(BaseModel):
    """Response returned by ``POST /sync``."""

    message: str
    commits_added: int


class CommitOut(BaseModel):
    """Output representation of a single commit row."""

    id: int
    hash: str
    timestamp: datetime
    repo_name: str
    message: str
    lines_added: int
    lines_removed: int
    author: str

    model_config = {"from_attributes": True}


class PaginatedCommits(BaseModel):
    """Paginated list of commits returned by ``GET /commits``."""

    total: int = Field(..., description="Total number of commits matching the query.")
    page: int = Field(..., description="Current page number (1-indexed).")
    per_page: int = Field(..., description="Number of items per page.")
    items: list[CommitOut]


# ─── Report schemas ──────────────────────────────────────────────────────────


class HeatmapEntry(BaseModel):
    """One data point in the contribution heatmap."""

    date: str = Field(..., description="Calendar date in YYYY-MM-DD format.")
    count: int = Field(..., ge=0, description="Number of commits on that date.")


class HourlyEntry(BaseModel):
    """One data point in the hourly activity chart."""

    hour: int = Field(..., ge=0, le=23, description="Hour of the day (0–23, UTC).")
    count: int = Field(..., ge=0, description="Number of commits in that hour.")
