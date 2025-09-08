import asyncio
import logging
from typing import List, Union

from telegram import Update
from telegram.ext import Application, ApplicationBuilder, CallbackQueryHandler, ChatMemberHandler, CommandHandler, ContextTypes, MessageHandler, filters

from . import config
from .database import init_db, get_session
from .models import AuthChannel
from .handlers.start import register_start_handlers
from .handlers.fsub import register_fsub_handlers
from .handlers.welcome import register_welcome_handlers
from .handlers.admin import register_admin_handlers


def _setup_logging():
    logging.basicConfig(
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
        level=getattr(logging, config.LOG_LEVEL.upper(), logging.INFO),
    )
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("telegram").setLevel(logging.INFO)


async def _seed_auth_channels(app: Application) -> None:
    # Seed initial FSUB channels from config into DB (no duplicates)
    from .database import get_session
    from .models import AuthChannel

    if not config.FSUB_CHANNELS:
        return

    async def _fetch_title(identifier: Union[str, int]) -> str | None:
        try:
            chat = await app.bot.get_chat(identifier)
            return chat.title
        except Exception:
            return None

    with get_session() as s:
        existing_usernames = {a.username for a in s.query(AuthChannel).filter(AuthChannel.username.isnot(None)).all()}
        existing_ids = {a.channel_id for a in s.query(AuthChannel).filter(AuthChannel.channel_id.isnot(None)).all()}

        to_add: List[AuthChannel] = []
        for item in config.FSUB_CHANNELS:
            if isinstance(item, int) or (isinstance(item, str) and item.lstrip("-+").isdigit()):
                try:
                    cid = int(item)
                except Exception:
                    continue
                if cid in existing_ids:
                    continue
                title = await _fetch_title(cid)
                to_add.append(AuthChannel(channel_id=cid, title=title))
            else:
                uname = str(item).strip()
                if not uname:
                    continue
                if not uname.startswith("@"):
                    uname = f"@{uname}"
                if uname in existing_usernames:
                    continue
                title = await _fetch_title(uname)
                to_add.append(AuthChannel(username=uname, title=title))

        if to_add:
            s.add_all(to_add)
            s.commit()


def main() -> None:
    _setup_logging()

    # Basic validation
    if not config.BOT_TOKEN or config.BOT_TOKEN == "PASTE_BOT_TOKEN_HERE":
        raise SystemExit("Please set BOT_TOKEN in telegram_bot/config.py (or env var BOT_TOKEN)")
    if not config.OWNER_ID:
        raise SystemExit("Please set OWNER_ID in telegram_bot/config.py (or env var OWNER_ID)")

    # Init DB
    init_db()

    # Build application
    application: Application = (
        ApplicationBuilder()
        .token(config.BOT_TOKEN)
        .build()
    )

    # Register handlers
    register_start_handlers(application)
    register_fsub_handlers(application)
    register_welcome_handlers(application)
    register_admin_handlers(application)


    # Start bot
    if config.USE_WEBHOOK and config.WEBHOOK_URL:
        # Webhook mode (Render web service). Not required; polling is the default.
        try:
            import asyncio as _asyncio
            _asyncio.run(application.bot.set_webhook(url=config.WEBHOOK_URL))
        except Exception:
            logging.exception("Failed to set webhook; continuing")
        application.run_webhook(
            listen="0.0.0.0",
            port=config.PORT,
            url_path="",
            secret_token=None,
        )
    else:
        # Polling mode (Render worker or local)
        logging.info("Starting bot in polling mode…")
        application.run_polling(allowed_updates=Update.ALL_TYPES)

