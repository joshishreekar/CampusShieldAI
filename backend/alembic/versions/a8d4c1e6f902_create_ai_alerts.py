"""create AI alert verification table

Revision ID: a8d4c1e6f902
Revises: 7c2a91e4b6d3
"""

from alembic import op
import sqlalchemy as sa


revision = "a8d4c1e6f902"
down_revision = "7c2a91e4b6d3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "ai_alerts",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("camera_id", sa.Integer(), nullable=False),
        sa.Column("notification_id", sa.Integer(), nullable=True),
        sa.Column("incident_id", sa.Integer(), nullable=True),
        sa.Column(
            "alert_type",
            sa.String(length=50),
            server_default="crowd",
            nullable=False,
        ),
        sa.Column("detected_count", sa.Integer(), nullable=False),
        sa.Column("threshold", sa.Integer(), nullable=False),
        sa.Column("snapshot_filename", sa.String(length=100), nullable=True),
        sa.Column(
            "status",
            sa.String(length=30),
            server_default="pending",
            nullable=False,
        ),
        sa.Column("reviewed_by_id", sa.Integer(), nullable=True),
        sa.Column("verification_notes", sa.Text(), nullable=True),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "alert_type IN ('crowd')",
            name="ck_ai_alerts_alert_type",
        ),
        sa.CheckConstraint(
            "status IN ('pending', 'confirmed', 'false_positive', 'escalated')",
            name="ck_ai_alerts_status",
        ),
        sa.ForeignKeyConstraint(
            ["camera_id"],
            ["camera_sources.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["notification_id"],
            ["notifications.id"],
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["incident_id"],
            ["incidents.id"],
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["reviewed_by_id"],
            ["users.id"],
            ondelete="SET NULL",
        ),
        sa.UniqueConstraint(
            "notification_id",
            name="uq_ai_alerts_notification_id",
        ),
    )

    op.create_index(
        "ix_ai_alerts_id",
        "ai_alerts",
        ["id"],
        unique=False,
    )

    op.create_index(
        "ix_ai_alerts_status_created",
        "ai_alerts",
        ["status", "created_at"],
        unique=False,
    )

    op.create_index(
        "ix_ai_alerts_camera_created",
        "ai_alerts",
        ["camera_id", "created_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        "ix_ai_alerts_camera_created",
        table_name="ai_alerts",
    )
    op.drop_index(
        "ix_ai_alerts_status_created",
        table_name="ai_alerts",
    )
    op.drop_index(
        "ix_ai_alerts_id",
        table_name="ai_alerts",
    )
    op.drop_table("ai_alerts")
