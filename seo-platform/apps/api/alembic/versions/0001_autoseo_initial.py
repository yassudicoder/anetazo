"""AutoSEO initial schema (fresh install, e.g. a new Neon database).

Creates every table, index and constraint of the SQLAlchemy models (autoseo.models, which also registers the
workspace brain's tables), so a fresh database matches the code exactly (tests/test_migrations.py checks it).

Rules for the next schema change: add a new revision with explicit op.add_column / op.create_table calls (never
edit this one). Because this revision builds from the models, a brand-new database created after a later model
change already has the new column: guard later revisions with an existence check (see docs/setup/neon.md).

Revision ID: 0001_autoseo
"""

from __future__ import annotations

from alembic import op

revision = "0001_autoseo"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    from autoseo import models  # noqa: F401  (registers every table on Base.metadata)
    from autoseo.core.db import Base

    Base.metadata.create_all(bind=op.get_bind())


def downgrade() -> None:
    from autoseo import models  # noqa: F401
    from autoseo.core.db import Base

    Base.metadata.drop_all(bind=op.get_bind())
