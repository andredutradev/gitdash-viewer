from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Commit
from app.schemas import CommitOut, PaginatedCommits

router = APIRouter(prefix="/commits", tags=["Commits"])


@router.get(
    "",
    response_model=PaginatedCommits,
    summary="List commits (paginated)",
    description="Returns stored commits ordered by most-recent first. "
    "Supports optional filtering by author and repository name.",
)
def list_commits(
    page: int = Query(default=1, ge=1, description="Page number (1-indexed)."),
    per_page: int = Query(
        default=20, ge=1, le=100, description="Items per page (max 100)."
    ),
    author: Optional[str] = Query(
        default=None, description="Filter by exact GitHub username."
    ),
    repo: Optional[str] = Query(
        default=None, description="Case-insensitive substring match on repository name."
    ),
    db: Session = Depends(get_db),
) -> PaginatedCommits:
    query = db.query(Commit)

    if author:
        query = query.filter(Commit.author == author)
    if repo:
        query = query.filter(Commit.repo_name.ilike(f"%{repo}%"))

    total = query.count()
    items: list[Commit] = (
        query.order_by(Commit.timestamp.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    return PaginatedCommits(total=total, page=page, per_page=per_page, items=items)
