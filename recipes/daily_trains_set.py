#!/usr/bin/env python3
"""Build one day's trains set from an ENR baseline, then guard it.

Mirror of daily_transport_set.py for the trains side. It turns the ENR baseline
into the app's own train chunks plus the trains index entry.

What it writes (nothing else):
  src/data/transportPrices/train/train-<NN>.json   one chunk per origin, compact JSON, no trailing newline
  src/data/transportPrices.index.json              trains.dates/total/origins/note + meta

Station names: the ENR API returns station ids only. The id -> (English, Arabic)
map is taken from the train rows being replaced, so a station that is new today has
no name; those rows are counted in `rowsWithoutName` and skipped rather than
written with an id where a name belongs.

FARE UNIT: this builder does NOT convert. The ENR API answers in piastres and the
app's rows are in EGP (2500 -> 25). Whether the set may carry the divided value is
main's decision, not this script's: pass --fare-divisor 100 only when that decision
is on record, otherwise the build stops with an error that says so.
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
from collections import defaultdict

OPERATOR = "Egyptian National Railways (ENR)"


def load_prev(repo):
    idx_path = os.path.join(repo, "src/data/transportPrices.index.json")
    idx = json.load(open(idx_path, encoding="utf-8"))
    dates = idx.get("trains", {}).get("dates") or []
    prev_date = dates[-1] if dates else None
    rows = []
    if prev_date:
        for origin in idx["trains"].get("origins", []):
            path = os.path.join(repo, "src/data/transportPrices/train", origin["file"])
            if os.path.exists(path):
                rows += json.load(open(path, encoding="utf-8"))
    return idx, idx_path, prev_date, rows


def name_maps(prev_rows):
    """station id -> (English, Arabic) and class id -> Arabic label, from the rows being replaced."""
    stations, classes = {}, {}
    for row in prev_rows:
        q = re.search(r"[?&]from=([^&]+)&to=([^&]+)", row.get("sourceUrl", ""))
        if q:
            stations.setdefault(q.group(1), (row.get("origin"), row.get("originAr")))
            stations.setdefault(q.group(2), (row.get("destination"), row.get("destinationAr")))
        parts = str(row.get("id", "")).split("-")
        if len(parts) > 4 and row.get("serviceClassAr"):
            classes.setdefault(parts[4], row["serviceClassAr"])
    return stations, classes


def hhmm(value):
    m = re.search(r"(\d{2}):(\d{2})", str(value or ""))
    return "%s:%s" % (m.group(1), m.group(2)) if m else None


def read_iso_of(doc):
    """The exact time the baseline was read, as the refresh wrote it, or '' when it did not record one."""
    value = (doc or {}).get("readAt")
    return value.strip() if isinstance(value, str) else ""


def build_rows(doc, travel_date, read_date, stations, classes, divisor):
    rows, missing = [], 0
    for trip in doc.get("trips", []):
        if trip.get("fareRaw") is None or not trip.get("train"):
            continue
        en, ar = stations.get(trip["from"]), stations.get(trip["to"])
        if not en or not ar:
            missing += 1
            continue
        stops = []
        for sid in trip.get("routeIds") or []:
            got = stations.get(sid)
            if got:
                stops.append(got[1])
        if not stops:
            stops = [ar[1], en[1]]
        rows.append({
            "id": "enr-%s-%s-%s-%s-%s" % (trip["train"], trip["from"], trip["to"], trip["class"], travel_date),
            "operator": OPERATOR,
            "origin": en[0],
            "destination": ar[0],
            "originAr": en[1],
            "destinationAr": ar[1],
            "stopsAr": stops,
            "serviceClassAr": classes.get(trip["class"], trip.get("classAr")),
            "durationMinutes": trip.get("duration"),
            "startFrom": trip["fareRaw"] // divisor if divisor != 1 else trip["fareRaw"],
            # Seats exactly as the operator published them for this departure. A trip
            # that came without the field is null, never 0 - 0 means sold out.
            "seatsAvailable": trip.get("seatsAvailable"),
            "priceTravelDate": travel_date,
            "priceFetchedAt": read_date,
            "sourceUrl": doc.get("source") and (
                "https://obs.enr.gov.eg/api/v1/tickets/search?from=%s&to=%s&transfers=false&with_reservations=true"
                "&without_reservations=false&skip_places_information=true&departureDate=%s&searchMode=WEB&project=enr"
                % (trip["from"], trip["to"], travel_date)),
            "trainNumber": trip["train"],
            "departAr": hhmm(trip.get("depart")),
            "arriveAr": hhmm(trip.get("arrive")),
        })
        # The read time of this baseline, with its zone, beside the day the row already publishes. No readAt in
        # the baseline means no ISO field: a time nobody recorded is not published.
        iso = read_iso_of(doc)
        if iso:
            rows[-1]["priceFetchedAtIso"] = iso
    rows.sort(key=lambda r: (r["originAr"] or "", r["destinationAr"] or "", r["trainNumber"] or "", r["departAr"] or ""))
    return rows, missing


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", required=True)
    ap.add_argument("--travel-date", required=True)
    ap.add_argument("--read-date", required=True)
    ap.add_argument("--enr-baseline", required=True)
    ap.add_argument("--fare-divisor", type=int, default=0)
    ap.add_argument("--max-delta-pct", type=int, default=50)
    args = ap.parse_args()

    if args.fare_divisor not in (1, 100):
        sys.exit("fare unit undecided: the ENR API answers in piastres and the app's rows are in EGP "
                 "(2500 -> 25). Pass --fare-divisor 100 only when main has recorded that decision, "
                 "or --fare-divisor 1 to store raw piastres unchanged.")

    doc = json.load(open(args.enr_baseline, encoding="utf-8"))
    if doc.get("travelDate") != args.travel_date:
        sys.exit("baseline is for %s, not %s" % (doc.get("travelDate"), args.travel_date))

    idx, idx_path, prev_date, prev_rows = load_prev(args.repo)
    stations, classes = name_maps(prev_rows)
    rows, missing = build_rows(doc, args.travel_date, args.read_date, stations, classes, args.fare_divisor)
    if not rows:
        sys.exit("no rows built - nothing written")

    train_dir = os.path.join(args.repo, "src/data/transportPrices/train")
    by_origin = defaultdict(list)
    for row in rows:
        by_origin[row["originAr"]].append(row)
    for old in [o["file"] for o in idx["trains"].get("origins", [])]:
        path = os.path.join(train_dir, old)
        if os.path.exists(path):
            os.remove(path)
    origins = []
    for i, origin in enumerate(sorted(by_origin), start=1):
        name = "train-%02d.json" % i
        blob = json.dumps(by_origin[origin], ensure_ascii=False, separators=(",", ":"))
        with open(os.path.join(train_dir, name), "w", encoding="utf-8") as fh:
            fh.write(blob)
        origins.append({"origin": origin, "file": name, "rows": len(by_origin[origin]),
                        "sha256": hashlib.sha256(blob.encode("utf-8")).hexdigest()})

    note = ("قطارات %s: %d صفًّا على %d نقطة قيام، قراءة %s من obs.enr.gov.eg. مجموعة واحدة في الملف، "
            "مش مجموعة لكل يوم زي الأتوبيسات: الشجرة بتحمل قراءة قطارات واحدة، والقراءة الجديدة بتحل مكانها."
            % (args.travel_date, len(rows), len(origins), args.read_date))
    idx["trains"]["dates"] = [args.travel_date]
    idx["trains"]["total"] = len(rows)
    idx["trains"]["origins"] = origins
    idx["trains"]["note"] = note
    meta = idx["meta"]
    meta.setdefault("sets", {})["trains"] = {"travelDate": args.travel_date, "fetchedAt": args.read_date,
                                             "fetchedFrom": args.read_date, "fetchedTo": args.read_date}
    if read_iso_of(doc):
        meta["sets"]["trains"]["fetchedAtIso"] = read_iso_of(doc)
    meta["travelDateTrains"] = args.travel_date
    meta["fetchedAtTrains"] = args.read_date
    meta["trainsNote"] = note
    with open(idx_path, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(idx, ensure_ascii=False, indent=1))
        fh.write("\n")

    status = subprocess.run(["git", "status", "--porcelain"], cwd=args.repo, capture_output=True, text=True).stdout
    bad = [l[3:].strip().strip('"') for l in status.splitlines()
           if not (l[3:].strip().strip('"').startswith("src/data/") or l[3:].strip().strip('"').startswith("tests/"))]
    problems = []
    unit_report = {}
    if bad:
        problems.append("paths outside src/data/ and tests/: %s" % ", ".join(bad[:10]))
    if prev_rows and abs(len(rows) - len(prev_rows)) / float(len(prev_rows)) * 100 > args.max_delta_pct:
        problems.append("row total moved %.1f%% (%d -> %d)" % (abs(len(rows) - len(prev_rows)) / float(len(prev_rows)) * 100,
                                                              len(prev_rows), len(rows)))
    if any(r["startFrom"] is None for r in rows):
        problems.append("null fare in the built rows")
    # unit lock (main, 2026-12-18, revised): the app reads EGP, so a row still carrying
    # piastres is a unit bug, not a fare. No legitimate Egyptian ticket passes 2000 EGP.
    high = [r for r in rows if r["startFrom"] is not None and r["startFrom"] > 2000]
    if high:
        problems.append("%d rows above 2000 EGP after the divisor (max %s) - looks like un-divided piastres"
                        % (len(high), max(r["startFrom"] for r in high)))

    # distribution lock (main, 2026-12-18): a ceiling alone misses the cheap classes, where
    # 65 EGP left in piastres becomes 6500 in one class while the set total still looks sane.
    # Compare each class's min/median/max against the set being replaced and stop when the
    # median moves by more than double in either direction.
    def stats(seq):
        vals = sorted(v for v in seq if v is not None)
        if not vals:
            return None
        mid = len(vals) // 2
        median = vals[mid] if len(vals) % 2 else (vals[mid - 1] + vals[mid]) / 2.0
        return {"min": vals[0], "median": median, "max": vals[-1], "n": len(vals)}

    prev_by_class, new_by_class = defaultdict(list), defaultdict(list)
    for r in prev_rows:
        prev_by_class[r.get("serviceClassAr")].append(r.get("startFrom"))
    for r in rows:
        new_by_class[r.get("serviceClassAr")].append(r.get("startFrom"))
    moved = []
    for cls, vals in new_by_class.items():
        before, after = stats(prev_by_class.get(cls, [])), stats(vals)
        if not before or not after or not before["median"]:
            continue
        ratio = after["median"] / before["median"]
        if ratio > 2 or ratio < 0.5:
            moved.append({"class": cls, "before": before, "after": after, "ratio": round(ratio, 2)})
    if moved:
        problems.append("class median moved more than double: %s"
                        % "; ".join("%s %s->%s (x%.2f)" % (m["class"], m["before"]["median"],
                                                           m["after"]["median"], m["ratio"]) for m in moved[:4]))
        unit_report["classMedians"] = moved

    print(json.dumps({"travelDate": args.travel_date, "rows": len(rows), "origins": len(origins),
                      "seats": {"positive": sum(1 for r in rows if (r["seatsAvailable"] or 0) > 0),
                                "zero": sum(1 for r in rows if r["seatsAvailable"] == 0),
                                "null": sum(1 for r in rows if r["seatsAvailable"] is None)},
                      "rowsWithoutName": missing, "previousRows": len(prev_rows),
                      "fareDivisor": args.fare_divisor, "unitReport": unit_report, "guard": "pass" if not problems else "STOP",
                      "problems": problems}, ensure_ascii=False))
    if problems:
        sys.exit(2)


if __name__ == "__main__":
    main()
