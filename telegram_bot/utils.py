import logging
from typing import Iterable, List, Tuple, Union

from telegram import InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import Application, ContextTypes

from . import config
from .database import get_session
from .models import AuthChannel, User, Group

logger = logging.getLogger(__name__)


def is_owner_or_sudo(user_id: int) -> bool:
    if user_id == config.OWNER_ID:
        return True
    return user_id in set(config.SUDO_USERS)


def upsert_user(user_id: int, first_name: str | None, last_name: str | None, username: str | None) -> None:
    with get_session() as s:
        obj = s.query(User).filter(User.chat_id == user_id).one_or_none()
        if obj is None:
            obj = User(chat_id=user_id)
            s.add(obj)
        obj.first_name = first_name
        obj.last_name = last_name
        obj.username = username
        s.commit()


def upsert_group(chat_id: int, title: str | None) -> None:
    with get_session() as s:
        obj = s.query(Group).filter(Group.chat_id == chat_id).one_or_none()
        if obj is None:
            obj = Group(chat_id=chat_id)
            s.add(obj)
        obj.title = title
        s.commit()


def list_auth_channels() -> List[AuthChannel]:
    with get_session() as s:
        return list(s.query(AuthChannel).all())


def add_auth_channel(identifier: Union[str, int], title: str | None = None) -> Tuple[bool, str]:
    try:
        with get_session() as s:
            if isinstance(identifier, int) or (isinstance(identifier, str) and identifier.lstrip("-+").isdigit()):
                cid = int(identifier)
                existing = s.query(AuthChannel).filter(AuthChannel.channel_id == cid).one_or_none()
                if existing:
                    return False, f"Already present: {cid}"
                s.add(AuthChannel(channel_id=cid, title=title))
                s.commit()
                return True, str(cid)
            else:
                uname = str(identifier).strip()
                if not uname.startswith("@"):
                    uname = f"@{uname}"
                existing = s.query(AuthChannel).filter(AuthChannel.username == uname).one_or_none()
                if existing:
                    return False, f"Already present: {uname}"
                s.add(AuthChannel(username=uname, title=title))
                s.commit()
                return True, uname
    except Exception as e:
        logger.exception("add_auth_channel failed")
        return False, str(e)


def remove_auth_channel(identifier: Union[str, int]) -> Tuple[bool, str]:
    try:
        with get_session() as s:
            if isinstance(identifier, int) or (isinstance(identifier, str) and identifier.lstrip("-+").isdigit()):
                cid = int(identifier)
                existing = s.query(AuthChannel).filter(AuthChannel.channel_id == cid).one_or_none()
                if not existing:
                    return False, f"Not found: {cid}"
                s.delete(existing)
                s.commit()
                return True, str(cid)
            else:
                uname = str(identifier).strip()
                if not uname.startswith("@"):
                    uname = f"@{uname}"
                existing = s.query(AuthChannel).filter(AuthChannel.username == uname).one_or_none()
                if not existing:
                    return False, f"Not found: {uname}"
                s.delete(existing)
                s.commit()
                return True, uname
    except Exception as e:
        logger.exception("remove_auth_channel failed")
        return False, str(e)


def enumerate_fsub_identifiers() -> List[Union[str, int]]:
    # Combine DB channels with config channels (DB takes precedence for duplicates)
    db_list = list_auth_channels()
    db_usernames = {a.username for a in db_list if a.username}
    db_ids = {a.channel_id for a in db_list if a.channel_id}

    merged: List[Union[str, int]] = []
    for a in db_list:
        if a.channel_id is not None:
            merged.append(a.channel_id)
        elif a.username is not None:
            merged.append(a.username)

    for item in config.FSUB_CHANNELS:
        if isinstance(item, int) or (isinstance(item, str) and item.lstrip("-+").isdigit()):
            cid = int(item)
            if cid not in db_ids:
                merged.append(cid)
        else:
            uname = str(item)
            if not uname.startswith("@"):
                uname = f"@{uname}"
            if uname not in db_usernames:
                merged.append(uname)

    return merged


def build_join_keyboard(channels: Iterable[tuple[str, str]]) -> InlineKeyboardMarkup:
    # channels: iterable of tuples (title, link)
    rows = [[InlineKeyboardButton(text=f"Join {title}", url=link)] for title, link in channels]
    rows.append([InlineKeyboardButton(text="✅ I AM JOINED - Verify", callback_data="fsub:verify")])
    return InlineKeyboardMarkup(rows)

