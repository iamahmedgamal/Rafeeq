#!/usr/bin/env python3
"""ENR (Egyptian National Railways) OD baseline refresh - Rafeeq transport freshness lane.

Reads one future travel date for a bounded set of ENR origin/destination station-id
pairs and writes an append-only baseline JSON that a later pass can diff against.

Why a bounded set and not every pair: the app's train rows cover 1,243 distinct
(from,to) station pairs, and one search call returns a large document (a single
probe was ~270 KB). Reading all of them every day is not a daily pass; the pair set
is therefore the busiest ODs by row count, and the baseline says so in `scope`.

Rules baked in (do not relax):
  * never read a travel date that is today: a same-day read returns only departures
    past a ~12 h booking cut-off and manufactures fake removals. The recipe refuses
    a travel date <= --pass-date.
  * one read per pair per pass; retries per pair, failures recorded per pair
  * fares are stored RAW as the API returns them (piastres). Never convert, and never
    write a converted fare into the app's price.
  * append-only: an existing --out file is never overwritten
  * key = (train, from, to, class, depart)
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

API = "https://obs.enr.gov.eg/api/v1/tickets/search"
UA = "Rafeeq/1.0 (+https://rafeeq-eg.pages.dev)"


def pairs_from_data(root, max_pairs):
    """Busiest (from,to) station-id pairs taken from the app's own ENR rows."""
    import glob
    from collections import Counter

    counts = Counter()
    class_names = {}
    for path in sorted(glob.glob(os.path.join(root, "src/data/transportPrices/train/*.json"))):
        for row in json.load(open(path, encoding="utf-8")):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(row.get("sourceUrl", "")).query)
            f, t = q.get("from", [None])[0], q.get("to", [None])[0]
            if not (f and t):
                continue
            counts[(f, t)] += 1
            parts = str(row.get("id", "")).split("-")
            if len(parts) > 4 and row.get("serviceClassAr"):
                class_names[parts[4]] = row["serviceClassAr"]
    return [list(p) for p, _ in counts.most_common(max_pairs)], class_names


def read_pairs(path):
    out = []
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split("\t") if "\t" in line else line.split()
            out.append([parts[0], parts[1]])
    return out


def fetch(pair, travel_date, retries=3):
    f, t = pair
    url = API + "?" + urllib.parse.urlencode({
        "from": f, "to": t, "transfers": "false", "with_reservations": "true",
        "without_reservations": "false", "skip_places_information": "true",
        "departureDate": travel_date, "searchMode": "WEB", "project": "enr",
    })
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"accept": "application/json", "user-agent": UA})
            with urllib.request.urlopen(req, timeout=60) as resp:
                return {"pair": pair, "status": resp.status,
                        "trips": json.loads(resp.read().decode("utf-8"))}
        except Exception as exc:  # noqa: BLE001 - reported per pair, never fatal
            last = "%s: %s" % (type(exc).__name__, exc)
            time.sleep(2 + attempt * 2)
    return {"pair": pair, "status": None, "error": last, "trips": []}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pairs")
    ap.add_argument("--pairs-from-data")
    ap.add_argument("--max-pairs", type=int, default=24)
    ap.add_argument("--travel-date", required=True, help="yyyy-mm-dd")
    ap.add_argument("--pass-date", required=True, help="yyyy-mm-dd the read happened")
    ap.add_argument("--out", required=True)
    ap.add_argument("--workers", type=int, default=6)
    args = ap.parse_args()

    if args.travel_date <= args.pass_date:
        sys.exit("refusing a same-day or past travel date (%s <= %s): the API returns only "
                 "departures past the booking cut-off and the diff would invent removals"
                 % (args.travel_date, args.pass_date))
    if os.path.exists(args.out):
        sys.exit("refusing to overwrite an existing baseline: %s" % args.out)

    if args.pairs:
        pairs, class_names = read_pairs(args.pairs), {}
    else:
        pairs, class_names = pairs_from_data(args.pairs_from_data, args.max_pairs)

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        results = list(pool.map(lambda p: fetch(p, args.travel_date), pairs))

    rows, errors, empty = [], [], []
    for res in results:
        if res.get("error"):
            errors.append({"pair": res["pair"], "error": res["error"]})
            continue
        trips = res["trips"] if isinstance(res["trips"], list) else []
        if not trips:
            empty.append(res["pair"])
        for trip in trips:
            steps = trip.get("steps") or [{}]
            train = (steps[0].get("train") or {}).get("name")
            depart = trip.get("timeStart")
            route_ids = [stop.get("id") for stop in (steps[0].get("route") or [])]
            for class_id, cost in (trip.get("classesCostMap") or {}).items():
                rows.append({
                    "train": train,
                    "from": res["pair"][0],
                    "to": res["pair"][1],
                    "class": class_id,
                    "classAr": class_names.get(class_id),
                    "depart": depart,
                    "arrive": trip.get("timeFinish"),
                    "duration": trip.get("duration"),
                    "routeIds": route_ids,
                    "fareRaw": cost,
                    "currency": trip.get("currency"),
                    "seatsAvailable": trip.get("seatsAvailable"),
                })

    keys = sorted({(r["train"], r["from"], r["to"], r["class"], r["depart"]) for r in rows},
                  key=lambda k: tuple(str(x) for x in k))
    digest = hashlib.sha256(
        json.dumps([list(k) for k in keys], ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    ).hexdigest()[:32]

    doc = {
        "passDate": args.pass_date,
        "travelDate": args.travel_date,
        "readAt": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "source": API,
        "scope": ("busiest %d of the (from,to) station pairs the app covers, by app row count; "
                  "not full coverage" % len(pairs)) if not args.pairs else "pair list supplied",
        "fareUnit": "raw as returned by the API (piastres); the app stores EGP, this file does not convert",
        "pairsRequested": len(pairs),
        "pairsWithTrips": len(pairs) - len(empty) - len(errors),
        "pairsEmpty": len(empty),
        "pairsFailed": len(errors),
        "rows": len(rows),
        "uniqueKeys": len(keys),
        "sha256_32": digest,
        "classNames": class_names,
        "emptyPairs": empty,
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
