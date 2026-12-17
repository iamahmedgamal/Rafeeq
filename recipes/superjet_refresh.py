#!/usr/bin/env python3
"""Super Jet OD baseline refresh - Rafeeq transport freshness lane.

Mirror of gobus_refresh.py for the Super Jet API. Reads one travel date for the
(from,to) station pairs the app's Super Jet rows already cover, and writes an
append-only baseline JSON.

Pairs come from the app's own rows: every Super Jet row carries a sourceUrl of
the shape
    https://superjet-eg.com/api/booking/search-trips?station_from_id=<id>&station_to_id=<id>&date=<yyyy-mm-dd>

Rules baked in (same as gobus_refresh.py):
  * one read per pair per pass, retries per pair, failures recorded per pair
  * prices stored RAW as the API returns them (EGP for this operator, as printed)
  * append-only: an existing --out file is never overwritten
  * key = (from, to, depart, degree); sha256_32 over sorted unique key lists
"""
import argparse
import hashlib
import json
import os
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

API = "https://superjet-eg.com/api/booking/search-trips"
UA = "Rafeeq/1.0 (+https://rafeeq-eg.pages.dev)"


def pairs_from_data(root):
    import glob

    pairs = set()
    for path in sorted(glob.glob(os.path.join(root, "src/data/transportPrices/bus/*.json"))):
        for row in json.load(open(path, encoding="utf-8")):
            if not str(row.get("operator", "")).startswith("Super Jet"):
                continue
            q = urllib.parse.parse_qs(urllib.parse.urlparse(row.get("sourceUrl", "")).query)
            f, t = q.get("station_from_id", [None])[0], q.get("station_to_id", [None])[0]
            if f and t:
                pairs.add((f, t))
    return sorted(pairs)


def read_pairs(path):
    out = []
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split("\t") if "\t" in line else line.split()
            out.append((parts[0], parts[1]))
    return out


def fetch(pair, travel_date, delay_ms, retries=3):
    f, t = pair
    url = API + "?" + urllib.parse.urlencode({"station_from_id": f, "station_to_id": t, "date": travel_date})
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"accept": "application/json", "user-agent": UA})
            with urllib.request.urlopen(req, timeout=30) as resp:
                body = json.loads(resp.read().decode("utf-8"))
                status = resp.status
            if delay_ms:
                time.sleep(delay_ms / 1000.0)
            data = body.get("data") if isinstance(body, dict) else body
            return {"pair": [f, t], "status": status, "ok": bool(body.get("status", True)) if isinstance(body, dict) else True,
                    "trips": data if isinstance(data, list) else []}
        except Exception as exc:  # noqa: BLE001 - reported per pair, never fatal
            last = "%s: %s" % (type(exc).__name__, exc)
            time.sleep(1 + attempt)
    return {"pair": [f, t], "status": None, "error": last, "trips": []}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pairs")
    ap.add_argument("--pairs-from-data")
    ap.add_argument("--travel-date", required=True, help="yyyy-mm-dd")
    ap.add_argument("--pass-date", required=True, help="yyyy-mm-dd the read happened")
    ap.add_argument("--out", required=True)
    ap.add_argument("--workers", type=int, default=8)
    ap.add_argument("--delay-ms", type=int, default=40)
    args = ap.parse_args()

    if os.path.exists(args.out):
        sys.exit("refusing to overwrite an existing baseline: %s" % args.out)

    pairs = read_pairs(args.pairs) if args.pairs else pairs_from_data(args.pairs_from_data)

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        results = list(pool.map(lambda p: fetch(p, args.travel_date, args.delay_ms), pairs))

    rows, errors, empty = [], [], []
    for res in results:
        if res.get("error"):
            errors.append({"pair": res["pair"], "error": res["error"]})
            continue
        if not res["trips"]:
            empty.append(res["pair"])
        for trip in res["trips"]:
            rows.append({
                "from": res["pair"][0],
                "to": res["pair"][1],
                "fromStation": trip.get("fromStation"),
                "toStation": trip.get("toStation"),
                "degree": trip.get("degree"),
                "busType": trip.get("bus_type"),
                "depart": trip.get("tripTime"),
                "price": trip.get("price"),
                "seats": trip.get("available_seats"),
            })

    keys = sorted({(r["from"], r["to"], r["depart"], r["degree"]) for r in rows},
                  key=lambda k: tuple(str(x) for x in k))
    digest = hashlib.sha256(
        json.dumps([list(k) for k in keys], ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    ).hexdigest()[:32]

    doc = {
        "passDate": args.pass_date,
        "travelDate": args.travel_date,
        "readAt": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "source": API,
        "fareUnit": "raw as returned by the API (EGP, as printed by this operator)",
        "pairsRequested": len(pairs),
        "pairsWithTrips": len(pairs) - len(empty) - len(errors),
        "pairsEmpty": len(empty),
        "pairsFailed": len(errors),
        "rows": len(rows),
        "uniqueKeys": len(keys),
        "sha256_32": digest,
        "emptyPairs": [list(p) for p in empty],
        "errors": errors,
        "trips": rows,
    }
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump(doc, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print(json.dumps({k: doc[k] for k in ("travelDate", "pairsRequested", "pairsWithTrips",
                                         "pairsEmpty", "pairsFailed", "rows", "uniqueKeys",
                                         "sha256_32")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
