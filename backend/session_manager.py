"""
Redis-backed session manager for persistent chat history storage.
"""
import json
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta

import redis.asyncio as redis
from pydantic import BaseModel

logger = logging.getLogger(__name__)


class ChatMessage(BaseModel):
    """Represents a single chat message in the conversation history."""
    role: str  # "user" or "model"
    content: str
    timestamp: datetime = datetime.utcnow()


class SessionManager:
    """
    Async Redis-backed session manager for multi-worker persistent state.

    Handles:
    - Chat history persistence across server restarts
    - Session TTL management
    - Thread-safe operations in multi-worker environments
    """

    def __init__(
        self,
        redis_url: str = "redis://localhost:6379",
        ttl_seconds: int = 3600,
        max_history_length: int = 50
    ):
        """
        Initialize Redis connection pool.

        Args:
            redis_url: Redis connection string
            ttl_seconds: Session expiration time (default 1 hour)
            max_history_length: Maximum messages to store per session
        """
        self.redis_url = redis_url
        self.ttl_seconds = ttl_seconds
        self.max_history_length = max_history_length
        self._client: Optional[redis.Redis] = None

    async def connect(self) -> None:
        """Establish Redis connection pool."""
        try:
            self._client = await redis.from_url(
                self.redis_url,
                encoding="utf-8",
                decode_responses=True,
                max_connections=20
            )
            # Test connection
            await self._client.ping()
            logger.info(f"✓ Connected to Redis at {self.redis_url}")
        except Exception as e:
            logger.error(f"✗ Failed to connect to Redis: {e}")
            raise

    async def disconnect(self) -> None:
        """Close Redis connection pool gracefully."""
        if self._client:
            await self._client.close()
            logger.info("Redis connection closed")

    def _session_key(self, session_id: str) -> str:
        """Generate Redis key for session."""
        return f"session:{session_id}"

    async def add_message(
        self,
        session_id: str,
        role: str,
        content: str
    ) -> None:
        """
        Append a message to session history.

        Args:
            session_id: Unique session identifier
            role: "user" or "model"
            content: Message text
        """
        if not self._client:
            raise RuntimeError("SessionManager not connected. Call connect() first.")

        message = ChatMessage(role=role, content=content)
        key = self._session_key(session_id)

        try:
            # Serialize message
            message_json = json.dumps({
                "role": message.role,
                "content": message.content,
                "timestamp": message.timestamp.isoformat()
            })

            # Append to list with trimming to max length
            async with self._client.pipeline(transaction=True) as pipe:
                await pipe.rpush(key, message_json)
                await pipe.ltrim(key, -self.max_history_length, -1)
                await pipe.expire(key, self.ttl_seconds)
                await pipe.execute()

            logger.debug(f"Added message to session {session_id[:8]}... (role={role})")

        except Exception as e:
            logger.error(f"Failed to add message to session {session_id}: {e}")
            raise

    async def get_history(self, session_id: str) -> List[Dict[str, Any]]:
        """
        Retrieve full conversation history for a session.

        Args:
            session_id: Unique session identifier

        Returns:
            List of message dictionaries with role, content, timestamp
        """
        if not self._client:
            raise RuntimeError("SessionManager not connected. Call connect() first.")

        key = self._session_key(session_id)

        try:
            messages_raw = await self._client.lrange(key, 0, -1)

            if not messages_raw:
                logger.debug(f"No history found for session {session_id[:8]}...")
                return []

            # Deserialize messages
            messages = [json.loads(msg) for msg in messages_raw]

            # Refresh TTL on access
            await self._client.expire(key, self.ttl_seconds)

            logger.debug(f"Retrieved {len(messages)} messages for session {session_id[:8]}...")
            return messages

        except Exception as e:
            logger.error(f"Failed to retrieve history for session {session_id}: {e}")
            raise

    async def clear_session(self, session_id: str) -> None:
        """
        Delete a session and its history.

        Args:
            session_id: Unique session identifier
        """
        if not self._client:
            raise RuntimeError("SessionManager not connected. Call connect() first.")

        key = self._session_key(session_id)

        try:
            deleted = await self._client.delete(key)
            if deleted:
                logger.info(f"Cleared session {session_id[:8]}...")
            else:
                logger.debug(f"Session {session_id[:8]}... not found (already expired)")

        except Exception as e:
            logger.error(f"Failed to clear session {session_id}: {e}")
            raise

    async def session_exists(self, session_id: str) -> bool:
        """
        Check if a session exists in Redis.

        Args:
            session_id: Unique session identifier

        Returns:
            True if session exists, False otherwise
        """
        if not self._client:
            raise RuntimeError("SessionManager not connected. Call connect() first.")

        key = self._session_key(session_id)
        return await self._client.exists(key) > 0

    async def get_active_sessions_count(self) -> int:
        """
        Get count of active sessions.

        Returns:
            Number of active sessions in Redis
        """
        if not self._client:
            raise RuntimeError("SessionManager not connected. Call connect() first.")

        keys = await self._client.keys("session:*")
        return len(keys)
