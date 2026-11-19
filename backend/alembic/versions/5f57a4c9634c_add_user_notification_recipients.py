
"""add user notification recipients

Revision ID: 5f57a4c9634c
Revises: 9ce164f6e07e
Create Date: 2026-11-18 00:27:59.114859
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "5f57a4c9634c"
down_revision: Union[str, Sequence[str], None] = "9ce164f6e07e"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "notifications",
        sa.Column("user_id", sa.Integer(), nullable=True),
    )

    op.alter_column(
        "notifications",
        "department_id",
        existing_type=sa.INTEGER(),
        nullable=True,
    )

    op.create_index(
        "ix_notifications_user_read",
        "notifications",
        ["user_id", "is_read"],
        unique=False,
    )

    op.create_foreign_key(
        "fk_notifications_user_id_users",
        "notifications",
        "users",
        ["user_id"],
        ["id"],
        ondelete="CASCADE",
    )


def downgrade() -> None:
    op.drop_constraint(
        "fk_notifications_user_id_users",
        "notifications",
        type_="foreignkey",
    )

    op.drop_index(
        "ix_notifications_user_read",
        table_name="notifications",
    )

    op.alter_column(
        "notifications",
        "department_id",
        existing_type=sa.INTEGER(),
        nullable=False,
    )

    op.drop_column("notifications", "user_id")
