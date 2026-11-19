
"""add configurable crowd threshold to camera sources

Revision ID: 7c2a91e4b6d3
Revises: 501805339282
"""

from alembic import op
import sqlalchemy as sa


revision = "7c2a91e4b6d3"
down_revision = "501805339282"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "camera_sources",
        sa.Column(
            "crowd_threshold",
            sa.Integer(),
            server_default="5",
            nullable=False,
        ),
    )

    op.create_check_constraint(
        "ck_camera_sources_crowd_threshold",
        "camera_sources",
        "crowd_threshold >= 1 AND crowd_threshold <= 500",
    )


def downgrade() -> None:
    op.drop_constraint(
        "ck_camera_sources_crowd_threshold",
        "camera_sources",
        type_="check",
    )

    op.drop_column("camera_sources", "crowd_threshold")
