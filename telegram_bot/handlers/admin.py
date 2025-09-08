from __future__ import annotations
import asyncio
import logging
from typing import List

from telegram import Update
from telegram.constants import ParseMode
from telegram.error import Forbidden, BadRequest
from telegram.ext import Application, CommandHandler, ContextTypes

from .. import config
from ..database import get_session
from ..models import User, Group
from ..utils import is_owner_or_sudo, add_auth_channel, remove_auth_channel, list_auth_channels
from .fsub import check_fsub

logger = logging.getLogger(__name__)


async def _ensure_admin(update: Update) -> bool:
    user = update.effective_user
    if not user:
        return False
    if not is_owner_or_sudo(user.id):
        await update.effective_message.reply_text("You are not authorized to use this command.")
        return False
    return True


async def cmd_broadcast(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not await _ensure_admin(update):
        return

    # Text from args or message being replied to
    reply = update.message.reply_to_message if update.message else None
    text = " ".join(context.args).strip() if context.args else None

    if not text and not reply:
        await update.effective_message.reply_text("Usage: /broadcast <text> or reply to a message with /broadcast")
        return

    # Collect user chat IDs
    with get_session() as s:
        chat_ids: List[int] = [row[0] for row in s.query(User.chat_id).all()]

    sent = 0
    failed = 0

    for idx, chat_id in enumerate(chat_ids, start=1):
        try:
            if reply:
                await context.bot.copy_message(chat_id=chat_id, from_chat_id=reply.chat_id, message_id=reply.message_id)
            else:
                await context.bot.send_message(chat_id, text, disable_web_page_preview=True)
            sent += 1
        except (Forbidden, BadRequest):
            failed += 1
        except Exception:
            failed += 1
        if idx % config.BROADCAST_BATCH_SIZE == 0:
            await asyncio.sleep(0.5)

    await update.effective_message.reply_text(f"Broadcast complete. Sent: {sent} | Failed: {failed}")


async def cmd_group_broadcast(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not await _ensure_admin(update):
        return

    reply = update.message.reply_to_message if update.message else None
    text = " ".join(context.args).strip() if context.args else None

    if not text and not reply:
        await update.effective_message.reply_text("Usage: /grp_broadcast <text> or reply to a message with /grp_broadcast")
        return

    with get_session() as s:
        chat_ids: List[int] = [row[0] for row in s.query(Group.chat_id).all()]

    sent = 0
    failed = 0

    for idx, chat_id in enumerate(chat_ids, start=1):
        try:
            if reply:
                await context.bot.copy_message(chat_id=chat_id, from_chat_id=reply.chat_id, message_id=reply.message_id)
            else:
                await context.bot.send_message(chat_id, text, disable_web_page_preview=True)
            sent += 1
        except (Forbidden, BadRequest):
            failed += 1
        except Exception:
            failed += 1
        if idx % config.BROADCAST_BATCH_SIZE == 0:
            await asyncio.sleep(0.5)

    await update.effective_message.reply_text(f"Group broadcast complete. Sent: {sent} | Failed: {failed}")


async def cmd_auth(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not await _ensure_admin(update):
        return

    parts = (update.message.text or "").split()
    if len(parts) < 2:
        await update.effective_message.reply_text("Usage: /auth list | /auth add <@chan|-100id>... | /auth remove <@chan|-100id>...")
        return

    sub = parts[1].lower()

    if sub == "list":
        items = list_auth_channels()
        if not items:
            await update.effective_message.reply_text("No FSUB channels configured.")
            return
        lines = ["Configured FSUB channels:"]
        for a in items:
            if a.username:
                lines.append(f"• {a.username}  {('('+a.title+')') if a.title else ''}")
            else:
                lines.append(f"• {a.channel_id}  {('('+a.title+')') if a.title else ''}")
        await update.effective_message.reply_text("\n".join(lines))
        return

    if sub in ("add", "remove"):
        if len(parts) < 3:
            await update.effective_message.reply_text(f"Usage: /auth {sub} <@chan|-100id> [more...]")
            return
        results = []
        for item in parts[2:]:
            if sub == "add":
                ok, msg = add_auth_channel(item)
                results.append(("ADD", item, ok, msg))
            else:
                ok, msg = remove_auth_channel(item)
                results.append(("REM", item, ok, msg))
        lines = [f"/auth {sub} results:"]
        for op, item, ok, msg in results:
            lines.append(f"• {op} {item}: {'OK' if ok else 'ERR'} - {msg}")
        await update.effective_message.reply_text("\n".join(lines))
        return

    await update.effective_message.reply_text("Unknown subcommand. Use: list, add, remove")


def register_admin_handlers(application: Application) -> None:
    application.add_handler(CommandHandler("broadcast", cmd_broadcast))
    application.add_handler(CommandHandler(["grp_broadcast", "gcast"], cmd_group_broadcast))
    application.add_handler(CommandHandler("auth", cmd_auth))
