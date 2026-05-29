"""
Redis cache helpers with graceful degradation.

If Redis is unavailable, all operations are no-ops and the API continues to
work without caching — callers never need to handle Redis errors explicitly.
"""

import json
import logging
from typing import Any, Optional

import redis

from app.config import settings

logger = logging.getLogger(__name__)

# Module-level client; lazily initialised on first use.
_redis_client: Optional[redis.Redis] = None


def _get_client() -> Optional[redis.Redis]:
    """Returns the Redis client, or None if the connection cannot be established."""
    global _redis_client
    if _redis_client is None:
        try:
            client: redis.Redis = redis.from_url(
                settings.redis_url, decode_responses=True
            )
            client.ping()  # Fail fast if Redis is not reachable.
            _redis_client = client
            logger.info("Redis connection established at %s", settings.redis_url)
        except Exception as exc:
            logger.warning("Redis unavailable — cache disabled: %s", exc)
    return _redis_client


def get_cached(key: str) -> Optional[Any]:
    """
    Fetches a JSON-decoded value from cache.

    Returns None on a cache miss, a serialisation error, or if Redis is down.
    """
    client = _get_client()
    if client is None:
        return None
    try:
        raw = client.get(key)
        return json.loads(raw) if raw is not None else None
    except Exception as exc:
        logger.warning("Cache read error for key '%s': %s", key, exc)
        return None


def set_cached(key: str, value: Any, ttl: int = 3600) -> None:
    """
    Stores a JSON-serialised value in cache with the given TTL (seconds).

    Silently no-ops if Redis is unavailable.
    """
    client = _get_client()
    if client is None:
        return
    try:
        # `default=str` handles datetime objects that may appear in value.
        client.setex(key, ttl, json.dumps(value, default=str))
    except Exception as exc:
        logger.warning("Cache write error for key '%s': %s", key, exc)


def invalidate(*keys: str) -> None:
    """Deletes one or more cache keys. Silently no-ops if Redis is unavailable."""
    client = _get_client()
    if client is None or not keys:
        return
    try:
        client.delete(*keys)
        logger.debug("Cache invalidated: %s", keys)
    except Exception as exc:
        logger.warning("Cache invalidation error: %s", exc)
