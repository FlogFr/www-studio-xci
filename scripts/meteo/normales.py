#!/usr/bin/env python3
"""Seasonal normals of Nantes for the /web/meteo/ dashboard.

Source: Open-Meteo's open data on AWS (s3://openmeteo, the files behind its
historical weather API), read at the Nantes point of _data/meteo.yml:
temperature_2m from ERA5-Land (0.1 deg) and precipitation from ERA5
(0.25 deg), hourly, nearest grid cell. That pair is what the API calls
"ERA5-Seamless" (models=era5_seamless), the model the page asks for "last
year", so both comparisons use the same data.

Hours are grouped into local days (Europe/Paris, like the API's daily values:
an hour's precipitation is the amount of the hour before it). The daily
series is kept in data/nantes-1991-2020.csv; the normals go to
assets/showcase/meteo/normales-nantes.json. For each calendar day (MM-DD,
29 February included) they are taken over a 15-day window centred on that
day, in each of the 30 years (450 days):
  tmax, tmin   mean daily maximum / minimum temperature (degC)
  tmean        mean of (tmax + tmin) / 2
  sd           standard deviation of (tmax + tmin) / 2
  rr           mean daily precipitation (mm)
  wet          share of days with at least 1 mm

Usage: python3 normales.py            # compute from the kept CSV
       python3 normales.py --download # read the hourly data again first
Needs: pip install omfiles fsspec s3fs pyyaml (download only: omfiles, fsspec, s3fs)
"""
import csv
import datetime as dt
import json
import math
import sys
from collections import defaultdict
from pathlib import Path
from zoneinfo import ZoneInfo

import yaml

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
CSV = HERE / "data" / "nantes-1991-2020.csv"
OUT = REPO / "assets" / "showcase" / "meteo" / "normales-nantes.json"
FIRST, LAST = 1991, 2020
HALF = 7  # days on each side of the centre: 15-day window
TZ = ZoneInfo("Europe/Paris")
# (model folder, variable, grid step in degrees); grids start at -90 / -180
TEMP = ("copernicus_era5_land", "temperature_2m", 0.1)
RAIN = ("copernicus_era5", "precipitation", 0.25)


def place():
    return yaml.safe_load((REPO / "_data" / "meteo.yml").read_text())["nantes"]


def cell(lat, lon, step):
    return round((lat + 90) / step), round((lon + 180) / step)


def read_point(fs, source, year, lat, lon):
    import omfiles
    model, var, step = source
    i, j = cell(lat, lon, step)
    with fs.open(f"openmeteo/data/{model}/{var}/year_{year}.om", "rb", block_size=1 << 20, cache_type="none") as f:
        values = omfiles.OmFileReader(f)[i, j, :]
    start = dt.datetime(year, 1, 1, tzinfo=dt.timezone.utc)
    return {start + dt.timedelta(hours=h): float(v) for h, v in enumerate(values)}


def download(p):
    import fsspec
    fs = fsspec.filesystem("s3", anon=True)
    temp, rain = {}, {}
    for year in range(FIRST - 1, LAST + 1):  # the end of 1990 holds the first local hour of 1991
        temp.update(read_point(fs, TEMP, year, p["lat"], p["lon"]))
        rain.update(read_point(fs, RAIN, year, p["lat"], p["lon"]))
        print(year, end=" ", flush=True)
    print()
    days = defaultdict(lambda: {"t": [], "r": []})
    for t, v in temp.items():
        days[t.astimezone(TZ).date()]["t"].append(v)
    for t, v in rain.items():
        days[t.astimezone(TZ).date()]["r"].append(v)
    ti, tj = cell(p["lat"], p["lon"], TEMP[2])
    ri, rj = cell(p["lat"], p["lon"], RAIN[2])
    CSV.parent.mkdir(exist_ok=True)
    with CSV.open("w", newline="") as f:
        f.write(f"# Open-Meteo open data (s3://openmeteo), point {p['lat']} {p['lon']}: "
                f"ERA5-Land temperature_2m at {ti * TEMP[2] - 90:.2f} {tj * TEMP[2] - 180:.2f}, "
                f"ERA5 precipitation at {ri * RAIN[2] - 90:.2f} {rj * RAIN[2] - 180:.2f}; "
                "local days (Europe/Paris)\n")
        w = csv.writer(f)
        w.writerow(["date", "tmax", "tmin", "rr"])
        for d in sorted(days):
            if not (FIRST <= d.year <= LAST):
                continue
            t, r = days[d]["t"], days[d]["r"]
            if len(t) < 23 or len(r) < 23:  # 23 and 25 hours on clock-change days
                raise SystemExit(f"{d}: incomplete day ({len(t)} / {len(r)} hours)")
            w.writerow([d.isoformat(), f"{max(t):.1f}", f"{min(t):.1f}", f"{sum(r):.1f}"])
    print(f"{CSV} written")


def read():
    with CSV.open() as f:
        lines = [l for l in f if not l.startswith("#")]
    return {dt.date.fromisoformat(r["date"]): (float(r["tmax"]), float(r["tmin"]), float(r["rr"]))
            for r in csv.DictReader(lines)}


def normals(rows):
    days = {}
    for doy in range(366):
        key_date = dt.date(2020, 1, 1) + dt.timedelta(days=doy)  # a leap year: every MM-DD
        sample = []
        for year in range(FIRST, LAST + 1):
            try:
                centre = key_date.replace(year=year)
            except ValueError:  # 29 February in a common year
                centre = dt.date(year, 2, 28)
            for k in range(-HALF, HALF + 1):
                v = rows.get(centre + dt.timedelta(days=k))
                if v:
                    sample.append(v)
        n = len(sample)
        means = [(s[0] + s[1]) / 2 for s in sample]
        tm = sum(means) / n
        days[key_date.strftime("%m-%d")] = {
            "tmax": round(sum(s[0] for s in sample) / n, 1),
            "tmin": round(sum(s[1] for s in sample) / n, 1),
            "tmean": round(tm, 1),
            "sd": round(math.sqrt(sum((m - tm) ** 2 for m in means) / (n - 1)), 1),
            "rr": round(sum(s[2] for s in sample) / n, 1),
            "wet": round(sum(1 for s in sample if s[2] >= 1.0) / n, 2),
            "n": n,
        }
    return days


def main():
    p = place()
    if "--download" in sys.argv or not CSV.exists():
        download(p)
    rows = read()
    out = {
        "place": p["name"],
        "source": CSV.open().readline().lstrip("# ").strip(),
        "period": f"{FIRST}-{LAST}",
        "window_days": 2 * HALF + 1,
        "days": normals(rows),
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    d = out["days"]
    years = defaultdict(float)
    for day, v in rows.items():
        years[day.year] += v[2]
    print(f"{OUT}: {len(d)} days")
    print(f"  01-15 {d['01-15']}\n  07-15 {d['07-15']}\n  12-26 {d['12-26']}")
    print(f"  mean yearly precipitation {sum(years.values()) / len(years):.0f} mm")


if __name__ == "__main__":
    main()
