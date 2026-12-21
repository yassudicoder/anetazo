"""Alembic environment (async engine).

URL precedence: an explicit URL set by the caller (tests, restore drills) > DATABASE_URL_DIRECT (Neon's non-pooled
connection, preferred for DDL) > DATABASE_URL > alembic.ini. Neon connection strings are used as copied from the
console: autoseo.core.db.normalize_url adapts them for asyncpg (SSL, pooler-safe statements)."""

from __future__ import annotations

import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy.ext.asyncio import create_async_engine

from autoseo import models  # noqa: F401  (register tables)
from autoseo.core.db import Base, migration_url, normalize_url

config = context.config
if config.config_file_name is not None and config.attributes.get("configure_logger", True):
    fileConfig(config.config_file_name, disable_existing_loggers=False)

target_metadata = Base.metadata


def _url() -> str:
    return config.attributes.get("url") or migration_url() or config.get_main_option("sqlalchemy.url")


def run_migrations_offline() -> None:
    url, _ = normalize_url(_url())
    context.configure(url=url, target_metadata=target_metadata, literal_binds=True, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()


# The initial revision was renamed when the product became AutoSEO. A database migrated before the rename is still
# stamped with the old id; point it at the new one so `upgrade head` does not fail with "Can't locate revision".
_RENAMED_REVISIONS = {"0001_" + "aentazo": "0001_autoseo"}


def _restamp_renamed(connection) -> None:
    from sqlalchemy import inspect, text

    if "alembic_version" in inspect(connection).get_table_names():
        for old, new in _RENAMED_REVISIONS.items():
            connection.execute(text("UPDATE alembic_version SET version_num = :new WHERE version_num = :old"), {"old": old, "new": new})
    # always end the transaction inspect() opened, so Alembic starts (and commits) its own
    connection.commit()


def _do_run(connection) -> None:
    _restamp_renamed(connection)
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        render_as_batch=connection.dialect.name == "sqlite",
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online() -> None:
    url, connect_args = normalize_url(_url())
    if url.startswith("sqlite"):
        from pathlib import Path

        path = url.split("///", 1)[-1]
        if path and path != ":memory:":
            Path(path).parent.mkdir(parents=True, exist_ok=True)
    engine = create_async_engine(url, connect_args=connect_args)
    async with engine.connect() as connection:
        await connection.run_sync(_do_run)
    await engine.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_migrations_online())
