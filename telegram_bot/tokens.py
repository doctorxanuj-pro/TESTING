from __future__ import annotations
import secrets
import jwt
from datetime import datetime, timedelta, timezone
from typing import Optional

from . import config


def generate_secure_token() -> str:
    return secrets.token_hex(32)


def create_jwt(user_id: int) -> Optional[str]:
    if not config.JWT_SECRET:
        return None
    now = datetime.now(tz=timezone.utc)
    payload = {
        "userId": int(user_id),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=1)).timestamp()),
    }
    return jwt.encode(payload, config.JWT_SECRET, algorithm="HS256")

