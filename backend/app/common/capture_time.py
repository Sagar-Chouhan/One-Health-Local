"""PostgreSQL expression shared by raw INSERTs and ORM submissions."""

from datetime import datetime

from sqlalchemy import DateTime, bindparam, text

CAPTURE_TIME_SQL = """
CASE WHEN CAST(:captured_at AS TIMESTAMPTZ) > CURRENT_TIMESTAMP + INTERVAL '5 minutes'
     THEN CURRENT_TIMESTAMP
     ELSE COALESCE(CAST(:captured_at AS TIMESTAMPTZ), CURRENT_TIMESTAMP)
END
"""


def capture_time_expression(value: datetime | None):
    # Unique bind avoids colliding with the ORM column name during INSERT.
    return text(CAPTURE_TIME_SQL).bindparams(
        bindparam("captured_at", value, type_=DateTime(timezone=True), unique=True)
    )
