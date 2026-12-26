# Météo glisse — Nantes normals

The seasonal normals the `/web/meteo/` dashboard compares today's weather
with (`assets/showcase/meteo/normales-nantes.json`). Excluded from the Jekyll
build (`scripts/` is in `exclude`).

| File | Role |
|------|------|
| `normales.py` | reads the hourly 1991–2020 series at the Nantes point of `_data/meteo.yml`, writes the daily CSV and the normals JSON |
| `data/nantes-1991-2020.csv` | daily max / min temperature and precipitation, local days (Europe/Paris); its first line names the source and the grid cells |

## Source

Open-Meteo's open data on AWS (`s3://openmeteo`, read anonymously with
`omfiles` + `fsspec`): `copernicus_era5_land/temperature_2m` (0.1°) and
`copernicus_era5/precipitation` (0.25°), yearly files, nearest grid cell, no
altitude correction. That pair is what the historical API calls ERA5-Seamless
(`models=era5_seamless`), the model the page asks for "last year". The API
itself (`archive-api.open-meteo.com`) would do too, but the cloud sessions
share an IP that is often over its free daily quota; the open data has no
quota.

## Method

For each calendar day, the mean over a 15-day window centred on it, in each
of the 30 years (450 days; 443 to 449 from 25 December to 7 January, whose
windows run past 1991–2020):
`tmax`, `tmin`, `tmean` = mean of (tmax + tmin) / 2, `sd` = its standard
deviation, `rr` = mean precipitation (mm), `wet` = share of days with at
least 1 mm, `n` = number of days. The page calls a day « de saison » within
0.5 `sd` of `tmean`, « bien plus doux / frais » beyond 1.5 `sd`.

## Commands

```
pip install omfiles fsspec s3fs pyyaml
python3 scripts/meteo/normales.py              # recompute the JSON from the CSV
python3 scripts/meteo/normales.py --download   # read the hourly data again (~2 min)
```

Rerun with `--download` after moving the Nantes point in `_data/meteo.yml`.
