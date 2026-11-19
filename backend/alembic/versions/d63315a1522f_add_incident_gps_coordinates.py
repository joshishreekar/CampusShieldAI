
"""add incident GPS coordinates

Revision ID: d63315a1522f
Revises: 3e6e658b5320
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d63315a1522f"
down_revision: Union[str, Sequence[str], None] = "3e6e658b5320"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "incidents",
        sa.Column("latitude", sa.Float(), nullable=True),
    )
    op.add_column(
        "incidents",
        sa.Column("longitude", sa.Float(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("incidents", "longitude")
    op.drop_column("incidents", "latitude")
