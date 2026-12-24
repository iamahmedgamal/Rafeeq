#!/usr/bin/env python3
"""GoBus OD baseline refresh (Rafeeq transport freshness lane).

Reads one travel date for a list of GoBus origin/destination station-code pairs
and writes an append-only baseline JSON that a later pass can diff against.

The pair list is derived from the app's own GoBus rows: every row in
src/data/transportPrices/bus/*.json carries a sourceUrl of the shape
    https://go-bus.com/api/getTrips?from=<code>&to=<code>&tripDate=DD%2FMM%2FYYYY
so the unique (from, to) codes are the pairs the app itself covers. Regenerate
the TSV with --pairs-from-data <dir>.

Usage
    python3 recipes/gobus_refresh.py --pairs-from-data /tmp/d17 \\
        --travel-date 2026-12-18 --pass-date 2026-12-17 --out /tmp/gobus_baseline_2026-12-17.json

Rules baked in (do not relax):
  * one read per pair per pass; 3 workers, 400 ms between a worker's fetches (lowered on 24 December 2026:
    ten workers at 40 ms is about 1,500 requests a minute, and that rate is what produced a burst of 500s)
  * prices are stored raw as the API returns them (never converted)
  * the baseline is append-only: an existing --out file is never overwritten
  * key = (origin, dest, depart, service); `depart` carries the travel date, so
    two baselines on different travel dates are NOT a like-for-like key diff
  * sha256_32 = sha256 over json.dumps(sorted unique key lists, ensure_ascii=False,
    separators=(',', ':'))[:32]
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

API = "https://go-bus.com/api/getTrips"
UA = "Rafeeq/1.0 (+https://rafeeq-eg.pages.dev)"


def pairs_from_data(root):
    """Unique (from, to) station codes taken from the app's GoBus rows."""
    import glob

    pairs = set()
    for path in sorted(glob.glob(os.path.join(root, "src/data/transportPrices/bus/*.json"))):
        for row in json.load(open(path, encoding="utf-8")):
            if row.get("operator") != "Go Bus":
                continue
            q = urllib.parse.parse_qs(urllib.parse.urlparse(row.get("sourceUrl", "")).query)
            f, t = q.get("from", [None])[0], q.get("to", [None])[0]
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


def fetch(pair, travel_date, delay_ms, retries=6):
    f, t = pair
    dd_mm_yyyy = travel_date[8:10] + "/" + travel_date[5:7] + "/" + travel_date[0:4]
    url = API + "?" + urllib.parse.urlencode({"from": f, "to": t, "tripDate": dd_mm_yyyy})
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"accept": "application/json", "user-agent": UA})
            with urllib.request.urlopen(req, timeout=30) as resp:
                body = resp.read().decode("utf-8")
                status = resp.status
            trips = json.loads(body)
            if delay_ms:
                time.sleep(delay_ms / 1000.0)
            return {"pair": [f, t], "status": status, "trips": trips}
        except Exception as exc:  # noqa: BLE001 - reported per pair, never fatal
            # A 500 from this API is not a fact about the route: on 24 December 2026 Go Bus answered 500 for 17 of
            # the 33 unread origins on both dates, while 16 others answered 200 with real trips. Three attempts a
            # second apart is not enough to tell a burst limit from an outage, so the backoff grows (1, 2, 4, 8, 16s)
            # and a pair is only given up after six.
            last = "%s: %s" % (type(exc).__name__, exc)
            time.sleep(min(2 ** attempt, 16))
    return {"pair": [f, t], "status": None, "error": last, "trips": []}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pairs")
    ap.add_argument("--pairs-from-data")
    ap.add_argument("--travel-date", required=True, help="yyyy-mm-dd")
    ap.add_argument("--pass-date", required=True, help="yyyy-mm-dd the read happened")
    ap.add_argument("--out", required=True)
    # Ten workers at 40ms is about 1,500 requests a minute against a small operator's public API, which is the
    # rate that produced a burst of 500s on 24 December 2026. Three workers at 400ms is about 450 a minute and
    # still reads a day in minutes.
    ap.add_argument("--workers", type=int, default=3)
    ap.add_argument("--delay-ms", type=int, default=400)
    args = ap.parse_args()

    if os.path.exists(args.out):
        sys.exit("refusing to overwrite an existing baseline: %s" % args.out)

    pairs = read_pairs(args.pairs) if args.pairs else pairs_from_data(args.pairs_from_data)

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        results = list(pool.map(lambda p: fetch(p, args.travel_date, args.delay_ms), pairs))

    rows = []
    errors = []
    empty = []
    for res in results:
        if res.get("error"):
            errors.append({"pair": res["pair"], "error": res["error"]})
            continue
        trips = res["trips"] if isinstance(res["trips"], list) else []
        if not trips:
            empty.append(res["pair"])
        for trip in trips:
            rows.append({
                "origin": res["pair"][0],
                "dest": res["pair"][1],
                "originAr": trip.get("TripOfficeFrom_NameA"),
                "destAr": trip.get("TripOfficeTo_NameA"),
                "depart": trip.get("TripDateTime"),
                "service": trip.get("TripServKind_Code"),
                "serviceName": trip.get("TripServKind_NameA"),
                "price": trip.get("TripPrice"),
                "company": trip.get("CompanyID"),
                "tripSubDataId": trip.get("TripSubData_Id"),
                "seatsLeft": trip.get("RemainChairs"),
            })

    keys = sorted({(r["origin"], r["dest"], r["depart"], r["service"]) for r in rows},
                  key=lambda k: (str(k[0]), str(k[1]), str(k[2]), str(k[3])))
    digest = hashlib.sha256(
        json.dumps([list(k) for k in keys], ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    ).hexdigest()[:32]

    doc = {
        "passDate": args.pass_date,
        "travelDate": args.travel_date,
        "readAt": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "source": API,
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
