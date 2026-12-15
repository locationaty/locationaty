#!/usr/bin/env python3
"""
LOCATIONATY venue finder.

Searches Google Places API (New) for candidate filming locations in Riyadh
and writes them to a CSV that opens cleanly in Excel (Arabic included).

Usage:
  export GOOGLE_MAPS_API_KEY="your-key"
  python3 scrape_places.py                         # all default queries, whole city
  python3 scrape_places.py -q "old villa" -q "rooftop"
  python3 scrape_places.py --grid 4 --photos 3 -o venues.csv

No third-party packages needed (standard library only).
"""

import argparse
import csv
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

SEARCH_URL = "https://places.googleapis.com/v1/places:searchText"

# Fields we ask for. Phone and website put the request in a higher billing tier;
# drop them with --no-contact to pay less.
BASE_FIELDS = [
    "places.id", "places.displayName", "places.formattedAddress", "places.location",
    "places.types", "places.primaryType", "places.primaryTypeDisplayName",
    "places.rating", "places.userRatingCount", "places.googleMapsUri",
    "places.businessStatus", "places.photos",
]
CONTACT_FIELDS = ["places.nationalPhoneNumber", "places.internationalPhoneNumber", "places.websiteUri"]

# Riyadh bounding box (roughly the ring roads plus the northern growth areas).
RIYADH = {"south": 24.45, "west": 46.45, "north": 25.05, "east": 47.00}
RIYADH_CENTER = (24.7136, 46.6753)

# Kinds of places that tend to work as shoot locations.
DEFAULT_QUERIES = [
    "villa", "palace", "traditional house", "farm", "istiraha",
    "cafe", "restaurant", "rooftop", "hotel", "boutique hotel",
    "warehouse", "factory", "workshop", "office", "coworking space",
    "grocery", "barber shop", "gym", "school", "hospital", "clinic",
    "mall", "car showroom", "gas station", "art gallery", "museum",
    "mosque", "park", "event hall", "wedding hall", "studio",
]

# Google place type -> LOCATIONATY category (first match wins).
CATEGORY_MAP = [
    ("cafe", "Café"), ("coffee_shop", "Café"), ("restaurant", "Restaurant"),
    # Supermarkets first: Google tags most of them grocery_store too (checklist OC-202).
    ("supermarket", "Supermarket"), ("hypermarket", "Supermarket"),
    ("grocery_store", "Grocery"), ("convenience_store", "Grocery"),
    ("hotel", "Hotel"), ("lodging", "Hotel"), ("resort_hotel", "Hotel"),
    ("gym", "Gym"), ("fitness_center", "Gym"), ("barber_shop", "Barber"), ("hair_salon", "Salon"),
    ("school", "School"), ("university", "School"), ("hospital", "Hospital"), ("doctor", "Clinic"),
    ("shopping_mall", "Mall"), ("car_dealer", "Showroom"), ("gas_station", "Gas station"),
    ("art_gallery", "Gallery"), ("museum", "Museum"), ("mosque", "Mosque"),
    # Natural and outdoor places (OC-202).
    ("national_park", "Natural landscape"), ("hiking_area", "Natural landscape"), ("campground", "Natural landscape"),
    ("park", "Park"), ("botanical_garden", "Park"), ("garden", "Park"),
    ("event_venue", "Event hall"), ("wedding_venue", "Event hall"), ("banquet_hall", "Event hall"),
    ("farm", "Farm"), ("warehouse_store", "Warehouse"), ("storage", "Warehouse"),
    ("coworking_space", "Office"), ("corporate_office", "Office"),
]

CSV_COLUMNS = [
    "place_id", "name", "category", "zone", "primary_type", "types", "address",
    "lat", "lng", "rating", "reviews", "phone", "phone_intl", "website",
    "maps_url", "status", "photo_count", "photo_files", "found_by_query",
]


def guess_category(types, query):
    for t, cat in CATEGORY_MAP:
        if t in types:
            return cat
    q = query.lower()
    for word, cat in [("villa", "Villa"), ("palace", "Villa"), ("house", "Villa"), ("istiraha", "Farm"),
                      ("farm", "Farm"), ("warehouse", "Warehouse"), ("factory", "Warehouse"),
                      ("workshop", "Warehouse"), ("rooftop", "Rooftop"), ("studio", "Studio")]:
        if word in q:
            return cat
    return "Other"


def guess_zone(lat, lng):
    """Rough Riyadh zone from the city centre, matching the prototype's North/Central/... zones."""
    dlat, dlng = lat - RIYADH_CENTER[0], lng - RIYADH_CENTER[1]
    if abs(dlat) < 0.04 and abs(dlng) < 0.04:
        return "Central"
    if abs(dlat) >= abs(dlng):
        return "North" if dlat > 0 else "South"
    return "East" if dlng > 0 else "West"


def grid_tiles(box, n):
    """Split the box into n x n rectangles. Each query returns at most 60 places per
    area, so smaller tiles find more places (and cost more requests)."""
    lat_step = (box["north"] - box["south"]) / n
    lng_step = (box["east"] - box["west"]) / n
    for i in range(n):
        for j in range(n):
            yield {
                "low": {"latitude": box["south"] + i * lat_step, "longitude": box["west"] + j * lng_step},
                "high": {"latitude": box["south"] + (i + 1) * lat_step, "longitude": box["west"] + (j + 1) * lng_step},
            }


def post_json(url, body, headers, retries=4):
    data = json.dumps(body).encode("utf-8")
    for attempt in range(retries):
        req = urllib.request.Request(url, data=data, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", "replace")
            if e.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                time.sleep(2 ** attempt)
                continue
            raise SystemExit(f"Google API error {e.code}: {detail}")
        except urllib.error.URLError as e:
            if attempt < retries - 1:
                time.sleep(2 ** attempt)
                continue
            raise SystemExit(f"Network error: {e.reason}")


def search(api_key, query, rect, fields, language, max_pages=3):
    """One query in one tile, following up to 3 pages (Google's 60-result cap)."""
    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": api_key,
        "X-Goog-FieldMask": ",".join(fields + ["nextPageToken"]),
    }
    body = {
        "textQuery": f"{query} in Riyadh",
        "pageSize": 20,
        "languageCode": language,
        "regionCode": "SA",
        "locationRestriction": {"rectangle": rect},
    }
    for _ in range(max_pages):
        res = post_json(SEARCH_URL, body, headers)
        for place in res.get("places", []):
            yield place
        token = res.get("nextPageToken")
        if not token:
            break
        body["pageToken"] = token
        time.sleep(0.5)


def download_photos(api_key, place, out_dir, limit):
    saved = []
    for k, photo in enumerate(place.get("photos", [])[:limit]):
        url = f"https://places.googleapis.com/v1/{photo['name']}/media?" + urllib.parse.urlencode(
            {"maxWidthPx": 1600, "key": api_key})
        dest = out_dir / f"{place['id']}_{k + 1}.jpg"
        if dest.exists():
            saved.append(dest.name)
            continue
        try:
            with urllib.request.urlopen(url, timeout=60) as resp:
                dest.write_bytes(resp.read())
            saved.append(dest.name)
        except urllib.error.URLError as e:
            print(f"  photo skipped for {place['id']}: {e}", file=sys.stderr)
    return saved


def to_row(place, query):
    types = place.get("types", [])
    loc = place.get("location", {})
    lat, lng = loc.get("latitude"), loc.get("longitude")
    return {
        "place_id": place.get("id", ""),
        "name": place.get("displayName", {}).get("text", ""),
        "category": guess_category(types, query),
        "zone": guess_zone(lat, lng) if lat is not None else "",
        "primary_type": place.get("primaryTypeDisplayName", {}).get("text", place.get("primaryType", "")),
        "types": "|".join(types),
        "address": place.get("formattedAddress", ""),
        "lat": lat, "lng": lng,
        "rating": place.get("rating", ""),
        "reviews": place.get("userRatingCount", ""),
        "phone": place.get("nationalPhoneNumber", ""),
        "phone_intl": place.get("internationalPhoneNumber", ""),
        "website": place.get("websiteUri", ""),
        "maps_url": place.get("googleMapsUri", ""),
        "status": place.get("businessStatus", ""),
        "photo_count": len(place.get("photos", [])),
        "photo_files": "",
        "found_by_query": query,
    }


def load_existing(path):
    """Resume support: keep rows already in the output file and skip those places."""
    if not path.exists():
        return {}
    with path.open(encoding="utf-8-sig", newline="") as f:
        return {r["place_id"]: r for r in csv.DictReader(f) if r.get("place_id")}


def write_csv(path, rows):
    tmp = path.with_suffix(".tmp")
    with tmp.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=CSV_COLUMNS, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows.values())
    tmp.replace(path)


def main():
    p = argparse.ArgumentParser(description="Find candidate filming locations in Riyadh via Google Places API.")
    p.add_argument("-q", "--query", action="append", help="Search term (repeatable). Default: built-in list.")
    p.add_argument("--queries-file", help="Text file with one search term per line.")
    p.add_argument("-o", "--out", default="venues.csv", help="Output CSV (default: venues.csv). Re-running adds to it.")
    p.add_argument("--grid", type=int, default=3, help="Split Riyadh into N x N tiles (default 3). Bigger = more results, more cost.")
    p.add_argument("--photos", type=int, default=0, help="Download up to N photos per place into photos/ (default 0).")
    p.add_argument("--language", default="en", help="Result language: en or ar (default en).")
    p.add_argument("--no-contact", action="store_true", help="Skip phone/website to stay in a cheaper billing tier.")
    p.add_argument("--min-reviews", type=int, default=0, help="Drop places with fewer reviews than this.")
    p.add_argument("--include-closed", action="store_true", help="Keep permanently/temporarily closed places.")
    p.add_argument("--max-searches", type=int, default=300, help="Safety cap on searches per run, each up to 3 API calls (default 300).")
    p.add_argument("--dry-run", action="store_true", help="Show how many searches would run, without calling the API.")
    args = p.parse_args()

    queries = list(args.query or [])
    if args.queries_file:
        queries += [l.strip() for l in Path(args.queries_file).read_text(encoding="utf-8").splitlines()
                    if l.strip() and not l.startswith("#")]
    queries = queries or DEFAULT_QUERIES
    tiles = list(grid_tiles(RIYADH, args.grid))
    searches = len(queries) * len(tiles)

    print(f"{len(queries)} queries x {len(tiles)} tiles = {searches} searches (up to {searches * 3} requests)")
    if args.dry_run:
        return

    api_key = os.environ.get("GOOGLE_MAPS_API_KEY")
    if not api_key:
        raise SystemExit("Set GOOGLE_MAPS_API_KEY first, e.g.  export GOOGLE_MAPS_API_KEY=\"your-key\"")

    fields = BASE_FIELDS + ([] if args.no_contact else CONTACT_FIELDS)
    out = Path(args.out)
    rows = load_existing(out)
    start_count = len(rows)
    photo_dir = out.parent / "photos"
    if args.photos:
        photo_dir.mkdir(exist_ok=True)

    searches_made = 0
    try:
        for qi, query in enumerate(queries, 1):
            new_here = 0
            for rect in tiles:
                if searches_made >= args.max_searches:
                    print(f"Stopped at --max-searches {args.max_searches}.")
                    raise KeyboardInterrupt
                for place in search(api_key, query, rect, fields, args.language):
                    pid = place.get("id")
                    if not pid or pid in rows:
                        continue
                    if not args.include_closed and place.get("businessStatus", "OPERATIONAL") != "OPERATIONAL":
                        continue
                    if place.get("userRatingCount", 0) < args.min_reviews:
                        continue
                    row = to_row(place, query)
                    if args.photos:
                        row["photo_files"] = "|".join(download_photos(api_key, place, photo_dir, args.photos))
                    rows[pid] = row
                    new_here += 1
                searches_made += 1
            print(f"[{qi}/{len(queries)}] {query!r}: +{new_here} new (total {len(rows)})")
            write_csv(out, rows)  # save after every query so a crash loses little
    except KeyboardInterrupt:
        pass
    finally:
        write_csv(out, rows)
        print(f"Saved {len(rows)} places to {out} ({len(rows) - start_count} new this run).")


if __name__ == "__main__":
    main()
