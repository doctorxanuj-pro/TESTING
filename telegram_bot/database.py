import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

from . import __version__
from . import config

# Ensure local data directory exists for SQLite
BASE_DIR = os.path.dirname(__file__)
DATA_DIR = os.path.join(BASE_DIR, "data")
if config.DATABASE_URL.startswith("sqlite"):
    os.makedirs(DATA_DIR, exist_ok=True)

engine = create_engine(
    config.DATABASE_URL,
    echo=(config.LOG_LEVEL.upper() == "DEBUG"),
    future=True,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)
Base = declarative_base()


def init_db():
    from . import models  # noqa: F401 - ensure models are registered
    Base.metadata.create_all(bind=engine)


def get_session():
    return SessionLocal()

