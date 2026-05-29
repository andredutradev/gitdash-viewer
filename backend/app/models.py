from datetime import datetime

from sqlalchemy import DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Commit(Base):
    """
    Represents a single GitHub commit stored locally.

    Only the fields essential for dashboard reporting are persisted.
    The ``hash`` column is unique, ensuring idempotent synchronisation.
    """

    __tablename__ = "commits"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Full 40-character SHA-1 hash — natural unique key for deduplication.
    hash: Mapped[str] = mapped_column(
        String(40), unique=True, index=True, nullable=False
    )

    # UTC timestamp from the commit author date.
    timestamp: Mapped[datetime] = mapped_column(DateTime, nullable=False, index=True)

    # Full repository name in "owner/repo" format, e.g. "torvalds/linux".
    repo_name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)

    # First 1 000 characters of the commit message.
    message: Mapped[str] = mapped_column(String(1000), nullable=False)

    lines_added: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    lines_removed: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # GitHub login of the commit author (allows multi-user DBs in the future).
    author: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
