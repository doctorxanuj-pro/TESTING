from __future__ import annotations
import logging
from typing import Optional

from supabase import create_client, Client

from . import config

logger = logging.getLogger(__name__)

_client: Optional[Client] = None


def get_client() -> Optional[Client]:
    global _client
    if _client is not None:
        return _client
    if not config.SUPABASE_URL or not config.SUPABASE_SERVICE_ROLE_KEY:
        logger.warning("Supabase not configured: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set")
        return None
    try:
        _client = create_client(config.SUPABASE_URL, config.SUPABASE_SERVICE_ROLE_KEY)
        return _client
    except Exception:
        logger.exception("Failed to initialize Supabase client")
        return None


def insert_login_token(user_id: int, token: str, expiry_iso: str) -> bool:
    client = get_client()
    if client is None:
        return False
    try:
        data = {
            "user_id": int(user_id),
            "token": token,
            "expiry": expiry_iso,
            "used": False,
        }
        res = client.table(config.SUPABASE_TABLE_LOGIN_TOKENS).insert(data).execute()
        # Basic success check
        return bool(res.data) and isinstance(res.data, list)
    except Exception:
        logger.exception("Supabase insert_login_token failed")
        return False

