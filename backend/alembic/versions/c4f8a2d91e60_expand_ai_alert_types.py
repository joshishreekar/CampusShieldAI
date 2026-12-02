"""expand supported AI alert types

Revision ID: c4f8a2d91e60
Revises: b9e7c2d4f610
"""

from alembic import op
import sqlalchemy as sa


revision = "c4f8a2d91e60"
down_revision = "b9e7c2d4f610"
branch_labels = None
depends_on = None


ALLOWED_ALERT_TYPES = (
    "crowd",
    "fire",
    "smoke",
    "fighting",
    "electrical_hazard",
    "fall",
)


def upgrade() -> None:
    op.drop_constraint(
        "ck_ai_alerts_alert_type",
        "ai_alerts",
        type_="check",
    )

    allowed = ", ".join(
        f"'{alert_type}'" for alert_type in ALLOWED_ALERT_TYPES
    )

    op.create_check_constraint(
        "ck_ai_alerts_alert_type",
        "ai_alerts",
        f"alert_type IN ({allowed})",
    )


def downgrade() -> None:
    connection = op.get_bind()

    non_crowd_count = connection.execute(
        sa.text(
            "SELECT COUNT(*) FROM ai_alerts "
            "WHERE alert_type <> 'crowd'"
        )
    ).scalar_one()

    if non_crowd_count:
        raise RuntimeError(
            "Cannot downgrade: non-crowd AI alerts exist. "
            "Preserve these records before downgrading."
        )

    op.drop_constraint(
        "ck_ai_alerts_alert_type",
        "ai_alerts",
        type_="check",
    )

    op.create_check_constraint(
        "ck_ai_alerts_alert_type",
        "ai_alerts",
        "alert_type IN ('crowd')",
    )
