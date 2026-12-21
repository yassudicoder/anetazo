"""Onboarding state: when the one-time setup was completed and when the client allowed the site to be crawled.

Additive only (two nullable columns, no data rewritten). Every existing workspace starts as "setup not completed":
crawl consent is now required setup data and none was ever recorded, so nobody is marked complete without it. The
setup opens pre-filled with the answers a workspace already saved, and is asked once.

Revision ID: 0004_onboarding_state
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0004_onboarding_state"
down_revision = "0003_payments"
branch_labels = None
depends_on = None


def _columns() -> set[str]:
    return {c["name"] for c in sa.inspect(op.get_bind()).get_columns("tenants")}


def upgrade() -> None:
    cols = _columns()
    if "onboarding_completed_at" not in cols:
        op.add_column("tenants", sa.Column("onboarding_completed_at", sa.DateTime(timezone=True), nullable=True))
    if "crawl_consent_at" not in cols:
        op.add_column("tenants", sa.Column("crawl_consent_at", sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    cols = _columns()
    if "crawl_consent_at" in cols:
        op.drop_column("tenants", "crawl_consent_at")
    if "onboarding_completed_at" in cols:
        op.drop_column("tenants", "onboarding_completed_at")
