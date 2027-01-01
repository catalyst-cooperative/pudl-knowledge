"""Write just the September 2025 AECI rows from a local PUDL Parquet release."""
import json
import sys
from datetime import datetime

import pyarrow.parquet as pq

# Use the hour labels as stored. Avoid local-day conversion or a one-hour shift.
# Both files encode datetime_utc as a timezone-naive Arrow timestamp in UTC.
rows = pq.read_table(
    sys.argv[1],
    columns=["datetime_utc", "demand_reported_mwh", "demand_forecast_mwh"],
    filters=[
        ("balancing_authority_code_eia", "=", "AECI"),
        ("datetime_utc", ">=", datetime(2025, 9, 1)),  # noqa: DTZ001
        ("datetime_utc", "<", datetime(2025, 10, 1)),  # noqa: DTZ001
    ],
)
# Preserve nulls. Never coerce an absent reading to zero.
json.dump(
    [
        {
            "t": r["datetime_utc"].isoformat() + "Z",
            "actual": r["demand_reported_mwh"],
            "forecast": r["demand_forecast_mwh"],
        }
        for r in rows.to_pylist()
    ],
    sys.stdout,
    allow_nan=False,
)
