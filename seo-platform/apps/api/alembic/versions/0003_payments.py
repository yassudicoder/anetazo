"""Payments: the operator's ledger of offline payments (cash, UPI, bank transfer) and the access each bought.

Guarded: a database created by 0001 after this model existed already has the table.

Revision ID: 0003_payments
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0003_payments"
down_revision = "0002_workspace_assets"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if "payments" in sa.inspect(op.get_bind()).get_table_names():
        return
    op.create_table(
        "payments",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("tenant_id", sa.Uuid()),
        sa.Column("workspace_slug", sa.String(64), nullable=False),
        sa.Column("workspace_name", sa.Text(), nullable=False),
        sa.Column("owner_email", sa.Text()),
        sa.Column("amount_inr", sa.Integer(), nullable=False),
        sa.Column("method", sa.String(16), nullable=False),
        sa.Column("reference", sa.Text(), nullable=False),
        sa.Column("plan", sa.String(16), nullable=False),
        sa.Column("months", sa.Integer()),
        sa.Column("period_start", sa.DateTime(timezone=True), nullable=False),
        sa.Column("period_end", sa.DateTime(timezone=True)),
        sa.Column("note", sa.Text(), nullable=False),
        sa.Column("recorded_by", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("payments_created_idx", "payments", ["created_at"])
    op.create_index("payments_tenant_idx", "payments", ["tenant_id"])


def downgrade() -> None:
    op.drop_table("payments")
