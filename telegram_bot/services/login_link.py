from __future__ import annotations
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple

import httpx

from .. import config
from ..tokens import generate_secure_token, create_jwt
from ..supabase_client import insert_login_token

logger = logging.getLogger(__name__)


async def _shorten(url: str) -> str:
    if not config.SHORTEN_URLS:
        return url
    provider = (config.SHORTENER_PROVIDER or "tinyurl").lower()
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            if provider == "tinyurl":
                r = await client.get("https://tinyurl.com/api-create.php", params={"url": url})
                if r.status_code == 200 and r.text.startswith("http"):
                    return r.text.strip()
            elif provider == "bitly" and config.URL_SHORTENER_API_KEY:
                r = await client.post(
                    "https://api-ssl.bitly.com/v4/shorten",
                    headers={"Authorization": f"Bearer {config.URL_SHORTENER_API_KEY}", "Content-Type": "application/json"},
                    json={"long_url": url},
                )
                if r.status_code in (200, 201):
                    data = r.json()
                    link = data.get("link")
                    if link:
                        return link
            elif provider == "cuttly" and config.URL_SHORTENER_API_KEY:
                # API: https://cutt.ly/cuttly-api
                r = await client.get("https://cutt.ly/api/api.php", params={"key": config.URL_SHORTENER_API_KEY, "short": url})
                if r.status_code == 200:
                    data = r.json()
                    # Status 7 means link created
                    if data.get("url", {}).get("status") == 7:
                        link = data.get("url", {}).get("shortLink")
                        if link:
                            return link
            else:
                # Unknown provider or missing API key -> fallback to original URL
                pass
    except Exception:
        logger.exception("URL shortening failed")
    return url


async def generate_login_link_for_user(user_id: int) -> Tuple[bool, str, Optional[str]]:
    """
    Returns (ok, message, url)
    - Inserts a random token into Supabase with 1-minute expiry
    - Builds login URL: WEBSITE_URL/login?token=<token>
    - Optionally shortens
    """
    if not config.SUPABASE_URL or not config.SUPABASE_SERVICE_ROLE_KEY:
        return False, "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.", None

    token = generate_secure_token()
    now = datetime.now(timezone.utc)
    expiry = now + timedelta(minutes=config.TOKEN_EXP_MINUTES)

    ok = insert_login_token(user_id=user_id, token=token, expiry_iso=expiry.isoformat())
    if not ok:
        return False, "Error generating login token. Please try again later.", None

    if not config.WEBSITE_URL:
        # Provide raw token if website URL not configured
        msg = (
            "Your login token is generated.\n"
            f"Token: <code>{token}</code>\n"
            f"Expires in {config.TOKEN_EXP_MINUTES} minute(s)."
        )
        return True, msg, None

    url = f"{config.WEBSITE_URL.rstrip('/')}/login?token={token}"
    url = await _shorten(url)

    msg = (
        "🎉 Verification successful!\n"
        f"⏰ Token expires in {config.TOKEN_EXP_MINUTES} minute(s).\n"
        "Tap the button below to open the website."
    )
    return True, msg, url

