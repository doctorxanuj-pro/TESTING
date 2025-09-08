from __future__ import annotations
import asyncio
import logging
from typing import Any, List, Tuple, Union

from telegram import InlineKeyboardMarkup, InlineKeyboardButton, Update
from telegram.constants import ParseMode
from telegram.ext import Application, CallbackQueryHandler, CommandHandler, ContextTypes, ChatJoinRequestHandler

from .. import config
from ..utils import enumerate_fsub_identifiers, build_join_keyboard, upsert_user

logger = logging.getLogger(__name__)


async def _channel_title_and_link(app: Application, identifier: Union[str, int]) -> Tuple[str, str]:
    # Try to fetch a request-to-join invite link if possible; otherwise fallback to public link
    try:
        chat = await app.bot.get_chat(identifier)
        title = chat.title or "Channel"
        # If username exists, fallback link is public t.me link
        public_link = f"https://t.me/{chat.username}" if getattr(chat, "username", None) else None
        link = public_link or ""
        if config.REQUEST_TO_JOIN:
            try:
                inv = await app.bot.create_chat_invite_link(chat.id, creates_join_request=True)
                link = inv.invite_link
            except Exception:
                # Not admin or cannot create invite link; keep fallback link if available
                pass
        if not link and isinstance(identifier, str) and identifier.startswith("@"):
            link = f"https://t.me/{identifier[1:]}"
        return title, link
    except Exception:
        # As a last resort, show identifier as title and a generic link if possible
        title = str(identifier)
        link = f"https://t.me/{identifier[1:]}" if isinstance(identifier, str) and identifier.startswith("@") else "https://t.me/"
        return title, link


async def approve_pending_requests(app: Application, user_id: int) -> None:
    """Try to approve pending join requests for the user in all FSUB channels.
    Safe to call even if no pending request exists.
    """
    required = enumerate_fsub_identifiers()
    for ident in required:
        try:
            await app.bot.approve_chat_join_request(ident, user_id)
        except Exception:
            # No pending request or insufficient rights
            pass


async def check_fsub(app: Application, user_id: int) -> Tuple[bool, List[Tuple[str, str, bool]]]:
    required = enumerate_fsub_identifiers()
    if not required:
        return True, []

    results: List[Tuple[str, str, bool]] = []
    for ident in required:
        try:
            member = await app.bot.get_chat_member(ident, user_id)
            is_member = member.status in ("member", "administrator", "creator")
        except Exception:
            is_member = False
        title, link = await _channel_title_and_link(app, ident)
        results.append((title, link, is_member))

    all_ok = all(is_member for _, _, is_member in results)
    return all_ok, results


async def prompt_to_join(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    app = context.application
    user = update.effective_user
    assert user is not None

    ok, details = await check_fsub(app, user.id)
    if ok:
        await update.effective_message.reply_text("You're already verified ✅")
        return

    join_rows = [(title, link) for (title, link, is_member) in details if not is_member]
    keyboard = build_join_keyboard(join_rows)

    text = [
        f"👋 Hi {user.mention_html()}!",
        "You need to join all required channels to use this bot.",
        "Join them below, then tap 'I AM JOINED - Verify'.",
    ]
    # Show status list
    for title, _link, is_member in details:
        text.append(f"{'✅' if is_member else '❌'} {title}")

    await update.effective_message.reply_html("\n".join(text), reply_markup=keyboard, disable_web_page_preview=True)


async def on_verify_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    app = context.application
    query = update.callback_query
    if not query:
        return
    await query.answer()

    user = query.from_user
    # First, try to auto-approve pending join requests across FSUB channels
    await approve_pending_requests(app, user.id)

    ok, _ = await check_fsub(app, user.id)
    if ok:
        upsert_user(user.id, user.first_name, user.last_name, user.username)
        # Generate login link and show
        from telegram import InlineKeyboardButton, InlineKeyboardMarkup
        from ..services.login_link import generate_login_link_for_user
        ok2, msg, url = await generate_login_link_for_user(user.id)
        if ok2:
            if url:
                keyboard = InlineKeyboardMarkup([[InlineKeyboardButton(text="🌐 Open Website", url=url)]])
                await query.edit_message_text(
                    text=msg,
                    parse_mode=ParseMode.HTML,
                    reply_markup=keyboard
                )
            else:
                await query.edit_message_text(text=msg, parse_mode=ParseMode.HTML)
        else:
            await query.edit_message_text(text=msg)
    else:
        await query.answer("Please join all required channels first.", show_alert=True)


async def on_chat_join_request(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    r = update.chat_join_request
    if not r:
        return
    # Only auto-approve if this chat is one of our FSUB channels
    idents = set(enumerate_fsub_identifiers())
    chat = r.chat
    chat_ident_matches = (chat.id in idents) or (
        isinstance(chat.username, str) and (f"@{chat.username}" in idents)
    )
    if chat_ident_matches:
        try:
            await context.bot.approve_chat_join_request(chat_id=chat.id, user_id=r.from_user.id)
        except Exception:
            pass


def register_fsub_handlers(application: Application) -> None:
    application.add_handler(CallbackQueryHandler(on_verify_callback, pattern=r"^fsub:verify$"))
    application.add_handler(ChatJoinRequestHandler(on_chat_join_request))

