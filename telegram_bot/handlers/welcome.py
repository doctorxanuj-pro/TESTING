from __future__ import annotations
import logging
from typing import Iterable

from telegram import Update
from telegram.ext import Application, ContextTypes, MessageHandler, filters

from .. import config
from ..utils import upsert_group

logger = logging.getLogger(__name__)


async def on_new_members(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not config.GROUP_WELCOME_ENABLED:
        return
    chat = update.effective_chat
    if not chat or chat.type not in ("group", "supergroup"):
        return

    upsert_group(chat.id, chat.title)

    members = update.message.new_chat_members if update.message else []
    if not members:
        return

    for m in members:
        mention = m.mention_html() if hasattr(m, "mention_html") else (m.first_name or "there")
        await update.effective_message.reply_html(
            config.WELCOME_MESSAGE.format(mention=mention),
            disable_web_page_preview=True,
        )


def register_welcome_handlers(application: Application) -> None:
    application.add_handler(MessageHandler(filters.StatusUpdate.NEW_CHAT_MEMBERS, on_new_members))

