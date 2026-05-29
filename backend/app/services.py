"""
GitHub synchronisation service.

Responsibilities
----------------
* Connect to the GitHub REST API via PyGithub using a Personal Access Token.
* Enumerate repositories **owned** by the target user (forks excluded).
* Iterate commits authored by that user and persist them to the local DB.
* Skip commits whose SHA already exists — making sync fully idempotent.
* Stop early for a given repo when the first already-stored commit is found
  (commits are returned newest-first, so any older ones are already saved).

Performance note
----------------
Retrieving ``lines_added`` / ``lines_removed`` requires one extra GitHub API
call *per commit* because the stats endpoint is separate from the list endpoint.
This makes the initial sync slow for large repos and can exhaust the rate limit
(≈5 000 req/h for authenticated requests).

To skip stats collection and speed things up, set ``FETCH_COMMIT_STATS = False``
below. The sync will still run; both line counters will be stored as 0.
"""

import logging

from github import Github, RateLimitExceededException, UnknownObjectException
from github.GithubException import GithubException
from sqlalchemy.orm import Session

from app.models import Commit

logger = logging.getLogger(__name__)

# Toggle to False to disable per-commit stats fetching and avoid rate-limit issues.
FETCH_COMMIT_STATS: bool = True


def sync_commits(token: str, username: str, db: Session) -> int:
    """
    Synchronise GitHub commits for *username* into the local database.

    Args:
        token:    A valid GitHub Personal Access Token with ``repo`` scope.
        username: The GitHub login name of the target user.
        db:       An active SQLAlchemy ``Session``.

    Returns:
        The number of **new** commits inserted during this run.

    Raises:
        ValueError:   If *username* does not exist on GitHub.
        RuntimeError: On an unrecoverable GitHub API error (e.g. bad token).
    """
    g = Github(token)

    # Validate credentials and resolve the user — raises early on bad input.
    try:
        user = g.get_user(username)
        _ = user.login  # Forces an actual API call; lazy properties won't raise.
    except UnknownObjectException:
        raise ValueError(f"GitHub user '{username}' not found.")
    except GithubException as exc:
        raise RuntimeError(
            f"GitHub API error (status {exc.status}): {exc.data}"
        ) from exc

    new_count = 0

    for repo in user.get_repos(type="owner"):
        # Skip repositories forked from other owners — the commits there
        # belong to the upstream project, not to this user's activity.
        if repo.fork:
            continue

        logger.info("Syncing '%s'…", repo.full_name)

        try:
            for commit in repo.get_commits(author=username):
                # Early-exit optimisation: because commits are ordered newest-first,
                # the first hash already in the DB means all subsequent ones are too.
                if db.query(Commit).filter_by(hash=commit.sha).first():
                    logger.debug(
                        "Commit %s already stored — stopping early for '%s'.",
                        commit.sha[:7],
                        repo.full_name,
                    )
                    break

                lines_added = 0
                lines_removed = 0

                if FETCH_COMMIT_STATS:
                    try:
                        lines_added = commit.stats.additions
                        lines_removed = commit.stats.deletions
                    except Exception:
                        # Stats can occasionally be unavailable (e.g. merge commits,
                        # binary-only changes). Default to 0 and continue.
                        logger.debug(
                            "Stats unavailable for commit %s.", commit.sha[:7]
                        )

                db.add(
                    Commit(
                        hash=commit.sha,
                        timestamp=commit.commit.author.date,
                        repo_name=repo.full_name,
                        message=commit.commit.message[:1000],
                        lines_added=lines_added,
                        lines_removed=lines_removed,
                        author=username,
                    )
                )
                new_count += 1

        except RateLimitExceededException:
            logger.warning(
                "GitHub rate limit exceeded. Committing progress and stopping sync."
            )
            break  # Persist what we have and exit cleanly.

        except GithubException as exc:
            logger.warning(
                "Skipping repo '%s' — GitHub error %s: %s",
                repo.full_name,
                exc.status,
                exc.data,
            )
            continue

    db.commit()
    logger.info("Sync complete — %d new commits stored.", new_count)
    return new_count
