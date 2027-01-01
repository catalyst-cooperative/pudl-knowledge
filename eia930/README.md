# EIA-930 • Why the release matters for forecast evaluation

A forecast can move from an exact match to an underforecast even if the
forecast itself never changed. Pin both the load and forecast series when
comparing runs of an evaluation.

For example, consider Associated Electric Cooperative (AECI) at the stored
UTC timestamp 2025-09-15 05:00. In PUDL v2025.11.0 the reported demand and
forecast are both 2,374 MWh. In v2026.12.0 the reported demand is 2,375 MWh
and the forecast is still 2,374 MWh. The signed error (forecast minus reported
demand) moves from 0 to −1 MWh.

## Reproduce the comparison

Download the two versions of Catalyst Cooperative's
[Public Utility Data Liberation Project](https://catalyst.coop/pudl/)
table `core_eia930__hourly_operations` (about 187 MB total). From this
directory run the following in a shell with Python 3, PyArrow and Node.js.
Tested with Python 3.12, PyArrow 27 and Node 24. No npm packages are needed.

~~~sh
base=https://s3.us-west-2.amazonaws.com/pudl.catalyst.coop
curl -fL "$base/v2025.11.0/core_eia930__hourly_operations.parquet" -o old.parquet
curl -fL "$base/v2026.12.0/core_eia930__hourly_operations.parquet" -o new.parquet
python3 slice.py old.parquet > old.json
python3 slice.py new.parquet > new.json
node compare.cjs old.json new.json
~~~

Both releases are filtered to `balancing_authority_code_eia = AECI` and
the same half-open interval of `datetime_utc`, from 2025-09-01 00:00
inclusive to 2025-10-01 00:00 exclusive. No local-time or hour-label
conversion is applied. The comparison pairs each stored label once and
rejects missing hours, duplicates and null readings. It uses
`demand_reported_mwh` and `demand_forecast_mwh`. Substituting adjusted
or imputed demand answers a different question.

| Count across 720 UTC labels | v2025.11.0 | v2026.12.0 |
| --- | ---: | ---: |
| Forecast exactly matches reported demand | 12 | 8 |
| Forecast below reported demand | 409 | 413 |

Reported demand increased by 1 MWh at 65 labels. No forecasts changed.
Four exact matches became underforecasts. The script prints their timestamps.
As a control, pass the same file twice and expect zero changes.

The comparison cannot establish why the values differ, which values were
available when a forecast was issued or which release is more accurate.
These counts apply only to this series and UTC window.
