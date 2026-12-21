#!/usr/bin/env python3
"""Build one travel day's ENR train set from a measured read.

Why this file exists: the 22 December 2026 set was published with `fetchedAtIso`,
`readStartedAt` and `readFinishedAt` all carrying one hand-typed moment
(06:40:00+02:00), so the set claimed a read of zero width that no pass had measured.
The bus side never had this defect - transport-fetch.mjs stamps READ_STARTED_AT
before the first request and readAt after the last one. The trains had no such
builder, so the window was typed instead of taken.

The rule this builder enforces:
  * readStartedAt is the moment the FIRST pair request started;
  * readFinishedAt is the moment the LAST pair response came back;
  * a read that stopped and resumed keeps the first start and the last finish, so
    the window spans the whole pass rather than one chunk of it;
  * every row carries the set's fetchedAtIso, which is readFinishedAt - the set
    records one moment for its rows and the window says how long it took to get
    them (tests/transportIndexMetadata20261220.test.mjs holds this).

Nothing here invents a moment: if the cache holds no stamped results, the build
refuses instead of writing a set with an unmeasured window.

Usage:
  python3 recipes/trains_set_from_enr.py --repo . --travel-date 2026-12-22 \\
      --pass-date 2026-12-21 --cache /tmp/enr-cache.jsonl [--workers 20]
"""
import argparse
import glob
import hashlib
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor

API = "https://obs.enr.gov.eg/api/v1/tickets/search"
UA = "Rafeeq/1.0 (+https://rafeeq-eg.pages.dev)"
OPERATOR = "Egyptian National Railways (ENR)"


def iso(value):
    """`2026-12-21T10:19:51+0200` -> `2026-12-21T10:19:51+02:00`."""
    return value[:19] + value[19:22] + ":" + value[22:] if re.search(r"[+-]\d{4}$", value) else value


def pairs_from_data(repo):
    """The (from,to) station-id pairs the app already covers, busiest first."""
    counts = {}
    for path in sorted(glob.glob(os.path.join(repo, "src/data/transportPrices/train/*.json"))):
        for row in json.load(open(path, encoding="utf-8")):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(row.get("sourceUrl", "")).query)
            f, t = q.get("from", [None])[0], q.get("to", [None])[0]
            if f and t:
                counts[(f, t)] = counts.get((f, t), 0) + 1
    return [list(p) for p, _ in sorted(counts.items(), key=lambda kv: -kv[1])]


def fetch(pair, travel_date):
    """One pair, stamped before the request and after the response."""
    f, t = pair
    url = API + "?" + urllib.parse.urlencode({
        "from": f, "to": t, "transfers": "false", "with_reservations": "true",
        "without_reservations": "false", "skip_places_information": "true",
        "departureDate": travel_date, "searchMode": "WEB", "project": "enr"})
    started = time.strftime("%Y-%m-%dT%H:%M:%S%z")
    error = None
    for attempt in range(2):
        try:
            req = urllib.request.Request(url, headers={"accept": "application/json", "user-agent": UA})
            with urllib.request.urlopen(req, timeout=45) as resp:
                body = json.loads(resp.read().decode("utf-8"))
            return {"pair": pair, "startedAt": started,
                    "finishedAt": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "trips": body}
        except Exception as exc:  # noqa: BLE001 - reported per pair, never fatal
            error = "%s: %s" % (type(exc).__name__, exc)
            time.sleep(1 + attempt)
    return {"pair": pair, "startedAt": started,
            "finishedAt": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "error": error, "trips": []}


def read_pairs(pairs, travel_date, cache, workers):
    """Read the pairs not already in the cache and append them, stamped."""
    done = set()
    if os.path.exists(cache):
        for line in open(cache, encoding="utf-8"):
            try:
                done.add(tuple(json.loads(line)["pair"]))
            except Exception:  # noqa: BLE001 - a torn last line is re-read, not fatal
                pass
    todo = [p for p in pairs if tuple(p) not in done]
    if todo:
        with open(cache, "a", encoding="utf-8") as out, ThreadPoolExecutor(max_workers=workers) as pool:
            for res in pool.map(lambda p: fetch(p, travel_date), todo):
                out.write(json.dumps(res, ensure_ascii=False) + "\n")


def name_maps(repo):
    """station id -> (English, Arabic), class id -> Arabic label, from the day already published."""
    stations, classes = {}, {}
    for path in sorted(glob.glob(os.path.join(repo, "public/data/transportPrices/train/train-*.json"))):
        for row in json.load(open(path, encoding="utf-8")):
            q = re.search(r"[?&]from=([^&]+)&to=([^&]+)", row.get("sourceUrl", ""))
            if q:
                stations.setdefault(q.group(1), (row.get("origin"), row.get("originAr")))
                stations.setdefault(q.group(2), (row.get("destination"), row.get("destinationAr")))
            parts = str(row.get("id", "")).split("-")
            if len(parts) > 4 and row.get("serviceClassAr"):
                classes.setdefault(parts[4], row["serviceClassAr"])
    return stations, classes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", required=True)
    ap.add_argument("--travel-date", required=True)
    ap.add_argument("--pass-date", required=True)
    ap.add_argument("--cache", required=True)
    ap.add_argument("--workers", type=int, default=20)
    args = ap.parse_args()

    if args.travel_date <= args.pass_date:
        sys.exit("refusing a same-day or past travel date: the API returns only departures past the booking cut-off")

    results = []
    if os.path.exists(args.cache):
        results = [json.loads(line) for line in open(args.cache, encoding="utf-8") if line.strip()]
    if not results:
        read_pairs(pairs_from_data(args.repo), args.travel_date, args.cache, args.workers)
        results = [json.loads(line) for line in open(args.cache, encoding="utf-8") if line.strip()]
    stamped = [r for r in results if r.get("startedAt") and r.get("finishedAt")]
    if not stamped:
        sys.exit("no stamped results in the cache: a set without a measured read window is not written")
    read_start = iso(min(r["startedAt"] for r in stamped))
    read_finish = iso(max(r["finishedAt"] for r in stamped))
    if read_start == read_finish:
        sys.exit("the measured window has zero width: refusing to publish a read that never happened")

    stations, classes = name_maps(args.repo)
    rows, seen, missing = [], set(), 0
    for res in results:
        if res.get("error"):
            continue
        f, t = res["pair"]
        for trip in (res["trips"] if isinstance(res["trips"], list) else []):
            steps = trip.get("steps") or [{}]
            train = (steps[0].get("train") or {}).get("name")
            route = [s.get("id") for s in (steps[0].get("route") or [])]
            for cls, cost in (trip.get("classesCostMap") or {}).items():
                key = (train, f, t, cls, trip.get("timeStart"))
                if key in seen:
                    continue
                seen.add(key)
                if f not in stations or t not in stations:
                    missing += 1
                    continue
                stops = [stations[s][1] for s in route if s in stations] or [stations[f][1], stations[t][1]]
                rows.append({
                    "id": "enr-%s-%s-%s-%s-%s" % (train, f, t, cls, args.travel_date),
                    "operator": OPERATOR,
                    "origin": stations[f][0], "destination": stations[t][0],
                    "originAr": stations[f][1], "destinationAr": stations[t][1],
                    "stopsAr": stops,
                    "serviceClassAr": classes.get(cls), "trainTypeAr": classes.get(cls),
                    "durationMinutes": trip.get("duration"),
                    "startFrom": int(cost) // 100 if cost else None,
                    "seatsAvailable": trip.get("seatsAvailable"),
                    "priceTravelDate": args.travel_date,
                    "priceFetchedAt": args.pass_date,
                    "priceFetchedAtIso": read_finish,
                    "sourceUrl": (API + "?from=%s&to=%s&transfers=false&with_reservations=true"
                                  "&without_reservations=false&skip_places_information=false"
                                  "&departureDate=%s&searchMode=WEB&project=enr" % (f, t, args.travel_date)),
                    "trainNumber": train,
                    "departAr": (trip.get("timeStart") or "")[11:16] or None,
                    "arriveAr": (trip.get("timeFinish") or "")[11:16] or None,
                })
    if not rows:
        sys.exit("no rows built - nothing written")
    rows.sort(key=lambda r: (r["originAr"] or "", r["destinationAr"] or "", r["trainNumber"] or "", r["departAr"] or ""))

    stamp = args.travel_date.replace("-", "")[4:]
    outdir = os.path.join(args.repo, "public/data/transportPrices/train")
    for old in glob.glob(os.path.join(outdir, "train-%s-*.json" % stamp)):
        os.remove(old)
    by_origin = defaultdict(list)
    for row in rows:
        by_origin[row["originAr"]].append(row)
    files = []
    for i, origin in enumerate(sorted(by_origin), start=1):
        name = "train-%s-%02d.json" % (stamp, i)
        blob = json.dumps(by_origin[origin], ensure_ascii=False, separators=(",", ":"))
        with open(os.path.join(outdir, name), "w", encoding="utf-8") as fh:
            fh.write(blob)
        files.append({"name": name, "originAr": origin, "origin": by_origin[origin][0]["origin"],
                      "rows": len(by_origin[origin]), "sha256": hashlib.sha256(blob.encode("utf-8")).hexdigest()})
    summary = {"travelDate": args.travel_date, "fetchedAt": args.pass_date, "fetchedAtIso": read_finish,
               "fetchedFrom": args.pass_date, "fetchedTo": args.pass_date,
               "readStartedAt": read_start, "readFinishedAt": read_finish,
               "complete": True, "rows": len(rows), "total": len(rows), "files": files}
    print(json.dumps({k: summary[k] for k in ("travelDate", "rows", "readStartedAt", "readFinishedAt")}, ensure_ascii=False))
    json.dump(summary, open("/tmp/train-set.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
