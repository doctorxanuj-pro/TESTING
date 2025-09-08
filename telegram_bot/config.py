"""
Fill these values and save the file. You can also override any value via environment variables.
If an env var is present, it takes precedence over the hard-coded value below.

Required to fill before running:
- BOT_TOKEN
- OWNER_ID

Optional but recommended:
- FSUB_CHANNELS (for Multi FSub support)
"""
import os
from typing import List, Union

# Helper to read env with fallback to file values
_env = os.getenv

def _parse_int_list(value: str) -> List[int]:
    out = []
    for part in value.split(","):
        part = part.strip()
        if not part:
            continue
        try:
            out.append(int(part))
        except ValueError:
            continue
    return out

def _parse_str_list(value: str) -> List[str]:
    return [p.strip() for p in value.split(",") if p.strip()]

# --- Core bot settings ---
BOT_TOKEN: str = _env("BOT_TOKEN") or ""
OWNER_ID: int = int(_env("OWNER_ID") or 0)
# Users allowed to use admin-only commands along with OWNER_ID
SUDO_USERS: List[int] = _parse_int_list(_env("SUDO_USERS") or "") or []

# Multi FSub: channels users must join. You can use @username or numeric IDs (-100xxxxxxxxxx)
# Example: ["@yourchannel1", -1001234567890]
FSUB_CHANNELS: List[Union[str, int]] = []
_fs_env = _env("FSUB_CHANNELS")
if _fs_env:
    # Allow usernames and IDs in env: e.g. "@chan1, -100123456" -> strings preserved, ints parsed below
    parsed = []
    for item in [p.strip() for p in _fs_env.split(",") if p.strip()]:
        if item.startswith("@"):
            parsed.append(item)
        else:
            try:
                parsed.append(int(item))
            except ValueError:
                parsed.append(item)
    FSUB_CHANNELS = parsed

# Welcome message settings
GROUP_WELCOME_ENABLED: bool = (_env("GROUP_WELCOME_ENABLED") or "true").lower() in ("1","true","yes","y")
WELCOME_MESSAGE: str = (
    _env("WELCOME_MESSAGE")
    or "👋 Welcome {mention}! Enjoy the group. Please make sure you've joined our required channels."
)

# Database settings
# By default uses a local SQLite DB inside telegram_bot/data/bot.sqlite3
DATABASE_URL: str = _env("DATABASE_URL") or "sqlite:///telegram_bot/data/bot.sqlite3"

# Supabase settings (for token storage)
SUPABASE_URL: str = _env("SUPABASE_URL") or ""
SUPABASE_SERVICE_ROLE_KEY: str = _env("SUPABASE_SERVICE_ROLE_KEY") or ""
SUPABASE_TABLE_LOGIN_TOKENS: str = _env("SUPABASE_TABLE_LOGIN_TOKENS") or "login_tokens"

# Website settings (login link)
WEBSITE_URL: str = _env("WEBSITE_URL") or "https://tester-anuj.netlify.app/"

# JWT secret (optional, if you want to mint JWTs alongside random tokens)
JWT_SECRET: str = _env("JWT_SECRET") or ""
TOKEN_EXP_MINUTES: int = int(_env("TOKEN_EXP_MINUTES") or 60)

# URL shortener (optional). If enabled, token URLs will be sent through a shortener.
# SHORTENER_PROVIDER supports: tinyurl (default), bitly, cuttly
SHORTEN_URLS: bool = (_env("SHORTEN_URLS") or "true").lower() in ("1","true","yes","y")
SHORTENER_PROVIDER: str = (_env("SHORTENER_PROVIDER") or "tinyurl").lower()
URL_SHORTENER_API_KEY: str = _env("URL_SHORTENER_API_KEY") or ""

# Request-to-join links when possible (bot must be admin in the channel)
REQUEST_TO_JOIN: bool = (_env("REQUEST_TO_JOIN") or "true").lower() in ("1","true","yes","y")

# Polling vs webhook
USE_WEBHOOK: bool = (_env("USE_WEBHOOK") or "false").lower() in ("1","true","yes","y")
WEBHOOK_URL: str = _env("WEBHOOK_URL") or ""
PORT: int = int(_env("PORT") or 8000)

# Misc
LOG_LEVEL: str = _env("LOG_LEVEL") or "INFO"
BROADCAST_BATCH_SIZE: int = int(_env("BROADCAST_BATCH_SIZE") or 40)

