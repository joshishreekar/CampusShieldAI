
"""add incident assignment source

Revision ID: b9e7c2d4f610
Revises: a8d4c1e6f902
"""

from alembic import op
import sqlalchemy as sa


revision = "b9e7c2d4f610"
down_revision = "a8d4c1e6f902"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "incidents",
        sa.Column(
            "assignment_source",
            sa.String(length=20),
            nullable=True,
        ),
    )


def downgrade() -> None:
    op.drop_column("incidents", "assignment_source")
