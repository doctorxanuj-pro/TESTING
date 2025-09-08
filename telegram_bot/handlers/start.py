from __future__ import annotations
import logging
from typing import List

from telegram import Update
from telegram.constants import ParseMode
from telegram.ext import Application, CommandHandler, ContextTypes, MessageHandler, filters

from ..utils import upsert_user
from .fsub import check_fsub, prompt_to_join

logger = logging.getLogger(__name__)


async def cmd_start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    user = update.effective_user
    chat = update.effective_chat
    if not user or not chat:
        return

    if chat.type == "private":
        # Ensure user record exists
        upsert_user(user.id, user.first_name, user.last_name, user.username)

        ok, _ = await check_fsub(context.application, user.id)
        if not ok:
            await prompt_to_join(update, context)
            return

        # Generate login link via Supabase token if configured
        from telegram import InlineKeyboardButton, InlineKeyboardMarkup
        from ..services.login_link import generate_login_link_for_user
        ok, msg, url = await generate_login_link_for_user(user.id)
        if ok:
            if url:
                keyboard = InlineKeyboardMarkup([[InlineKeyboardButton(text="🌐 Open Website", url=url)]])
                await update.message.reply_html(
                    msg,
                    reply_markup=keyboard,
                    disable_web_page_preview=True,
                )
            else:
                await update.message.reply_html(msg, disable_web_page_preview=True)
        else:
            await update.message.reply_text(msg)
    else:
        # Group start
        from ..utils import upsert_group
        upsert_group(chat.id, chat.title)
        await update.message.reply_text("I am alive ✅")


async def cmd_help(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    text = (
        "🤖 Commands:\n"
        "/start - Start the bot (generates login link after verification)\n"
        "/help - Show this help\n"
        "/broadcast <text> (admin) - Broadcast to users\n"
        "/grp_broadcast <text> (admin) - Broadcast to groups\n"
        "/auth list|add|remove - Manage FSUB channels (admin)\n"
    )
    await update.message.reply_text(text)


def register_start_handlers(application: Application) -> None:
    application.add_handler(CommandHandler("start", cmd_start))
    application.add_handler(CommandHandler("help", cmd_help))

