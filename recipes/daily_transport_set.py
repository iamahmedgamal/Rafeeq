#!/usr/bin/env python3
"""Build one day's bus set from the GoBus and Super Jet baselines, then guard it.

This is the daily step of the transport freshness lane: it turns the two read
baselines into the app's own chunk files plus the index, recomputes the derived
files, and refuses to leave a tree that touches anything outside src/data/ and
tests/.

What it writes (nothing else):
  src/data/transportPrices/bus/bus-<MMDD>-<NN>.json   one chunk per origin
  src/data/transportPrices.index.json                 one set, one travel date
  src/data/busFareCoverage.js                         Go Bus coverage, recomputed
  src/data/transportOperators.json                    operators per set

Guards (any hit = exit 2, tree left untouched by the caller):
  * a changed path outside src/data/ and tests/
  * row total moving more than --max-delta-pct against the set it replaces
    (a partial read or a refusing source looks exactly like that)
  * a baseline whose travel date is not the requested one
  * zero rows

Names: the app stores Go Bus station names in English and the operator's API only
returns station codes, so the code -> English map is taken from the set being
replaced. A pair that is new today has no English name yet; it is written with the
Arabic name and counted in the report as `rowsWithoutEnglishName`, so the gap is
visible instead of silent.
"""
import argparse
import datetime as dt
import glob
import json
import os
import re
import subprocess
import sys
from collections import defaultdict

GB = "Go Bus"
GB_AR = "جو باص"
SJ = "Super Jet (Arab Union for Land Transport)"
SJ_AR = "سوبر جيت"

# The operator API names its degrees in prose ("Five stars"); the app stores the class
# labels it already shows ("5stars"). Map them so a rebuilt row keeps the same serviceClass
# as the row it replaces - otherwise every Super Jet row would look changed.
SJ_CLASS = {"Five stars": "5stars", "Royal Stars": "RoyalStars", "VIP": "VIP"}


def load_set(repo):
    idx_path = os.path.join(repo, "src/data/transportPrices.index.json")
    idx = json.load(open(idx_path, encoding="utf-8"))
    dates = idx.get("buses", {}).get("dates") or []
    prev_date = dates[-1] if dates else None
    rows = []
    if prev_date:
        for origin in idx["buses"]["sets"][prev_date].get("origins", []):
            p = os.path.join(repo, "src/data/transportPrices/bus", origin["file"])
            if os.path.exists(p):
                rows += json.load(open(p, encoding="utf-8"))
    return idx, idx_path, prev_date, rows


def name_maps(prev_rows):
    """code pair -> English names, and Arabic origin -> itself, from the set being replaced."""
    pair_en, origin_ar = {}, {}
    for row in prev_rows:
        if row.get("operator") != GB:
            continue
        q = re.search(r"[?&]from=([^&]+)&to=([^&]+)", row.get("sourceUrl", ""))
        if q:
            pair_en[(q.group(1), q.group(2))] = (row.get("origin"), row.get("destination"))
        if row.get("originAr"):
            origin_ar[row.get("originAr")] = True
    return pair_en, origin_ar


def hhmm(value):
    if not value:
        return None
    text = str(value)
    m = re.search(r"(\d{2}):(\d{2})", text)
    return "%s:%s" % (m.group(1), m.group(2)) if m else None


def earliest_seats(slot):
    """Seats of the departure this row displays (the earliest one), or None."""
    if not slot["departs"]:
        return None
    first = min(slot["departs"])
    for depart, seats in slot["seats"]:
        if depart == first:
            return seats
    return None


_ISO_WARNED = set()
# A date, a time to the second, an optional fraction, and a zone that is REQUIRED: a bare
# "2026-12-19T07:15:29" names no instant, so it is not accepted as one.
ISO_SHAPE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$")


def read_iso_of(doc, label=""):
    """The exact time a baseline was read, as the refresh wrote it, or '' when it did not record one.

    A field called Iso that carries something which is not a timestamp is worse than a field left
    empty: empty says "we did not record it", a wrong value says "here is the time" and lies. The
    refreshes always write ISO, so a value that fails the shape check came from a hand-written
    baseline - and whoever wrote it needs to hear about it, not have it dropped in silence.
    """
    value = (doc or {}).get("readAt")
    if not isinstance(value, str) or not value.strip():
        return ""
    value = value.strip()
    if ISO_SHAPE.match(value):
        return value
    # One line per offending baseline, however many times the same document is asked about.
    key = (label, value)
    if key not in _ISO_WARNED:
        _ISO_WARNED.add(key)
        print("readAt is not an ISO timestamp, publishing no read time%s: %r"
              % (" for " + label if label else "", value), file=sys.stderr)
    return ""


def as_instant(value):
    """One recorded time as an aware datetime.

    fromisoformat on Python 3.10 rejects both a trailing Z and a +HHMM zone, so the two shapes
    the refreshes actually write would never parse and every comparison would quietly fall back
    to text - where "2026-12-19T06:00:00Z" sorts before "2026-12-19T07:15:29+0200" even though
    06:00Z is 08:00+02, i.e. the later instant. Normalise both shapes first.
    """
    text = value.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    text = re.sub(r"([+-]\d{2})(\d{2})$", r"\1:\2", text)
    return dt.datetime.fromisoformat(text)


def earliest_iso(values):
    """The earlier of the recorded read times, compared as instants when they parse and as text when they do not."""
    usable = [v for v in values if v]
    if not usable:
        return ""
    try:
        return min(usable, key=as_instant)
    except ValueError:
        return min(usable)


def build_rows(gobus_doc, sj_doc, travel_date, read_date, pair_en):
    agg = {}
    missing_en = 0
    # Read once per baseline, not once per row: a hand-written baseline with a bad readAt has to
    # say so in the log exactly once, not 866 times.
    iso_by_operator = {GB: read_iso_of(gobus_doc, "go-bus"),
                       SJ: read_iso_of(sj_doc, "super jet")}
    for trip in gobus_doc.get("trips", []):
        if not trip.get("serviceName") or trip.get("price") is None:
            continue
        key = (GB, trip["origin"], trip["dest"], trip["serviceName"])
        slot = agg.setdefault(key, {"prices": [], "departs": [], "seats": [], "ar": (trip.get("originAr"), trip.get("destAr"))})
        slot["prices"].append(trip["price"])
        d = hhmm(trip.get("depart"))
        if trip.get("seatsLeft") is not None:
            slot["seats"].append((d, trip["seatsLeft"]))
        if d:
            slot["departs"].append(d)
    for trip in sj_doc.get("trips", []):
        if not trip.get("degree") or trip.get("price") is None:
            continue
        key = (SJ, trip["from"], trip["to"], SJ_CLASS.get(trip["degree"], trip["degree"]))
        slot = agg.setdefault(key, {"prices": [], "departs": [], "seats": [], "ar": (trip.get("fromStation"), trip.get("toStation"))})
        slot["prices"].append(trip["price"])
        d = hhmm(trip.get("depart"))
        if trip.get("seats") is not None:
            slot["seats"].append((d, trip["seats"]))
        if d:
            slot["departs"].append(d)

    rows = []
    for (operator, f, t, cls), slot in agg.items():
        origin_ar, dest_ar = (str(slot["ar"][0] or "").strip(), str(slot["ar"][1] or "").strip())
        if operator == GB:
            en = tuple(x.strip() if isinstance(x, str) else x for x in pair_en.get((f, t), ()))
            if en:
                origin_en, dest_en = en
            else:
                origin_en, dest_en = origin_ar, dest_ar
                missing_en += 1
            row_id = "gobus-%s-%s-%s-%s" % (f, t, cls, travel_date)
            source = ("https://go-bus.com/api/getTrips?from=%s&to=%s&tripDate=%s"
                      % (f, t, travel_date[8:10] + "%2F" + travel_date[5:7] + "%2F" + travel_date[0:4]))
        else:
            origin_en, dest_en = origin_ar, dest_ar
            row_id = "superjet-%s-%s-%s-%s" % (f, t, cls, travel_date)
            source = ("https://superjet-eg.com/api/booking/search-trips?station_from_id=%s&station_to_id=%s&date=%s"
                      % (f, t, travel_date))
        rows.append({
            "id": row_id,
            "operator": operator,
            "origin": origin_en,
            "destination": dest_en,
            "originAr": origin_ar,
            "destinationAr": dest_ar,
            "stopsAr": [origin_ar, dest_ar],
            "serviceClass": cls,
            "earliestDeparture": min(slot["departs"]) if slot["departs"] else None,
            "priceTravelDate": travel_date,
            "priceFetchedAt": read_date,
            "sourceUrl": source,
            "startFrom": min(slot["prices"]),
            "departureCount": len(slot["prices"]),
            # Seats for THE DEPARTURE THIS ROW SHOWS. A bus row aggregates several
            # departures of one line+class but displays earliestDeparture, so the seat
            # number must describe that departure, not the day: a sum would read
            # "90 seats" beside a 07:00 trip that has 30, and would look generous
            # exactly when the first trip is full. Null when that departure came
            # without the field - never 0, because 0 means sold out.
            "seatsAvailable": earliest_seats(slot),
        })
        # The read time of the source this row came from, with its zone, beside the day it already publishes.
        # Taken from the baseline's own readAt, which the refresh writes when it reads; a baseline that carries
        # no readAt publishes no ISO rather than a time nobody recorded.
        iso = iso_by_operator.get(operator, "")
        if iso:
            rows[-1]["priceFetchedAtIso"] = iso
    rows.sort(key=lambda r: (r["originAr"] or "", r["destinationAr"] or "", r["serviceClass"] or ""))
    return rows, missing_en


def write_chunks(repo, rows, travel_date, prev_date):
    bus_dir = os.path.join(repo, "src/data/transportPrices/bus")
    if prev_date:
        stamp = prev_date[5:7] + prev_date[8:10]
        for path in glob.glob(os.path.join(bus_dir, "bus-%s-*.json" % stamp)):
            os.remove(path)
    stamp = travel_date[5:7] + travel_date[8:10]
    by_origin = defaultdict(list)
    for row in rows:
        by_origin[row["originAr"]].append(row)
    origins = []
    for i, origin in enumerate(sorted(by_origin), start=1):
        name = "bus-%s-%02d.json" % (stamp, i)
        with open(os.path.join(bus_dir, name), "w", encoding="utf-8") as fh:
            fh.write(json.dumps(by_origin[origin], ensure_ascii=False, indent=1))
            fh.write("\n")
        origins.append({"origin": origin, "file": name, "rows": len(by_origin[origin])})
    return origins


def write_index(repo, idx_path, idx, rows, origins, travel_date, read_date, note, fetched_at_iso=""):
    buses = idx["buses"]
    buses["dates"] = [travel_date]
    buses["total"] = len(rows)
    buses["sets"] = {travel_date: {
        "travelDate": travel_date, "fetchedAt": read_date,
        "fetchedFrom": read_date, "fetchedTo": read_date,
        "total": len(rows), "origins": origins}}
    if fetched_at_iso:
        buses["sets"][travel_date]["fetchedAtIso"] = fetched_at_iso
    buses["note"] = note
    meta = idx["meta"]
    meta.setdefault("sets", {})["buses"] = {"travelDate": travel_date, "fetchedAt": read_date,
                                            "fetchedFrom": read_date, "fetchedTo": read_date}
    # The set is only as fresh as its oldest read: the two operators are read at two times, so the set-level
    # field states the earlier one and no screen can claim the whole set is newer than its oldest row.
    if fetched_at_iso:
        meta["sets"]["buses"]["fetchedAtIso"] = fetched_at_iso
    meta["sets"]["busesByDate"] = {travel_date: meta["sets"]["buses"]}
    # 21 Dec 2026: this line wrote the run day here while transport-fetch.mjs wrote the widest day, so the published
    # file carried two answers and the app reads the older field. The scalar pair belongs to refreshIndexNotes, which
    # copies it from meta.sets.buses - one day, one home.
    # meta["travelDateBuses"] = travel_date
    meta["fetchedAtBuses"] = read_date
    with open(idx_path, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(idx, ensure_ascii=False, indent=1))
        fh.write("\n")


def write_test_set_dates(repo, idx, travel_date, read_date, today=None):
    """Write the dates the tests are allowed to pin, from the index the build just wrote.

    Two tests pinned the set's dates in their own source and broke on every rebuild; the builder that
    changes the data never touched them, so a person fixed them by hand after each build. The dates now
    live in tests/fixtures/transportSetDates.json, written here, and tests/transportSetDates.test.mjs
    fails the moment the fixture and the index disagree.
    """
    if today is None:
        today = read_date
    def pick_default(by_date, today):
        """Today first, then the newest COMPLETE day, then the newest day there is.

        The web reads by the same rule (src/utils/transportPriceDates.js): a traveller opening the app is standing in
        today, and "newest complete" alone opened on tomorrow whenever tomorrow had already been read.
        """
        if today in by_date:
            return today
        complete = [d for d, s in by_date.items() if s.get("complete") is True]
        pool = complete or list(by_date)
        return max(pool) if pool else None

    def dates_for(kind):
        if kind == "bus":
            by_date = idx.get("buses", {}).get("sets") or {}
        else:
            by_date = (idx.get("meta", {}).get("sets", {}) or {}).get("trainsByDate") or {}
        pick = pick_default(by_date, today) or travel_date
        set_ = by_date.get(pick) or (idx.get("trains", {}).get("sets") or {}).get(travel_date) or {}
        travel = set_.get("travelDate") or travel_date
        frm = set_.get("fetchedFrom") or set_.get("fetchedAt") or read_date
        to = set_.get("fetchedTo") or set_.get("fetchedAt") or read_date
        # The reader refuses a read time that is on or after the day it is for: that value is the travel date standing
        # in for a missing read time, and printing it would date the read tomorrow. The key follows the reader, or the
        # fixture and snapshotKey disagree for every set read on its own day.
        if str(frm)[:10] >= str(travel):
            frm = ""
            to = ""
        return {"travelDate": travel, "readFrom": frm, "readTo": to, "key": "%s|%s|%s" % (travel, frm, to)}

    body = {
        "_comment": ("The dates of the transport sets this tree ships. Written by "
                     "recipes/daily_transport_set.py on every build and checked against the index by "
                     "tests/transportSetDates.test.mjs, so a test never pins a date the set no longer holds."),
        "bus": dates_for("bus"),
        "train": dates_for("train"),
    }
    path = os.path.join(repo, "tests/fixtures/transportSetDates.json")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(body, ensure_ascii=False, indent=2) + "\n")
    return path


def write_fare_coverage(repo, rows, travel_date, read_date):
    gb = [r for r in rows if r["operator"] == GB]
    pairs = len({r["sourceUrl"] for r in gb})
    fares = [r["startFrom"] for r in gb if r.get("startFrom")]
    body = """// What our bus fares actually cover, and what they do not.
// Recomputed on {read} from the Go Bus read of the {travel} travel date: {rows} rows carrying a fare,
// across {pairs} ordered pairs of stations. That is the one travel day Go Bus is read for now, so the covered
// count is counted over that day only, never over every set day the index holds. {pairs} of the 3,782 ordered pairs on the
// operator's network carry a fare of ours; the rest have none, and the screen says so rather than letting a person
// believe the list is complete.
// The network size (62 stations, 57 selling online) is the operator's own station list as read on 8 December 2026. It
// is the denominator, not a count of our rows, and it is dated separately on the screen so the two cannot be confused.
export const BUS_FARE_COVERAGE = {{
  operator: 'Go Bus',
  operatorAr: 'جوباص',
  readAt: '{read}',
  travelDate: '{travel}',
  pairsCovered: {pairs},
  // every ordered pair of the 62 stations the operator lists (62 x 61); 57 of those sell online
  pairsPossible: 3782,
  stationsSellable: 57,
  stationsListed: 62,
  stationsListedReadAt: '2026-12-08',
  rows: {rows},
  classes: {classes},
  fareMinEgp: {fmin},
  fareMaxEgp: {fmax},
  sourcePattern: 'https://go-bus.com/api/getTrips?from=<station>&to=<station>&tripDate=dd%2FMM%2Fyyyy'
}};
""".format(read=read_date, travel=travel_date, rows=len(gb), pairs=pairs,
           classes=len({r["serviceClass"] for r in gb}),
           fmin=min(fares) if fares else 0, fmax=max(fares) if fares else 0)
    with open(os.path.join(repo, "src/data/busFareCoverage.js"), "w", encoding="utf-8") as fh:
        fh.write(body)


def write_operators(repo, rows, travel_date):
    ops = []
    for operator, name_ar in ((GB, GB_AR), (SJ, SJ_AR)):
        if any(r["operator"] == operator for r in rows):
            ops.append({"operator": operator, "nameAr": name_ar})
    doc = {"meta": {"generatedFrom": "src/data/transportPrices.index.json", "sampleExcluded": ""},
           "sets": {travel_date: ops}}
    with open(os.path.join(repo, "src/data/transportOperators.json"), "w", encoding="utf-8") as fh:
        fh.write(json.dumps(doc, ensure_ascii=False, indent=2) + "\n")


def is_bytecode(path):
    """True for the interpreter's own output: __pycache__/ and *.pyc, and nothing else.

    The guard protects the data from a wrong path. Byte-code is not data - it is what the
    interpreter leaves behind when a recipe or a test is imported - so a guard that fails on it
    fails for the wrong reason, and a guard that fails for the wrong reason teaches people to
    step around it. This is an explicit list, not a blanket ignore: a stray .py, .json or .txt
    outside src/data/ and tests/ still stops the build.
    """
    parts = path.replace("\\", "/").split("/")
    return parts[-1].endswith(".pyc") or (len(parts) > 1 and parts[-2] == "__pycache__")


def guard(repo, prev_total, new_total, max_delta_pct):
    out = subprocess.run(["git", "status", "--porcelain"], cwd=repo, capture_output=True, text=True).stdout
    bad = []
    for line in out.splitlines():
        path = line[3:].strip().strip('"')
        if path.startswith("src/data/") or path.startswith("tests/"):
            continue
        if is_bytecode(path):
            continue
        bad.append(path)
    problems = []
    if bad:
        problems.append("paths outside src/data/ and tests/: %s" % ", ".join(bad[:10]))
    if prev_total and new_total:
        delta = abs(new_total - prev_total) / float(prev_total) * 100
        if delta > max_delta_pct:
            problems.append("row total moved %.1f%% (%d -> %d), limit %d%% - that is a partial read or a "
                            "refusing source, not a normal day" % (delta, prev_total, new_total, max_delta_pct))
    if new_total == 0:
        problems.append("zero rows")
    return problems, out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", required=True)
    ap.add_argument("--travel-date", required=True)
    ap.add_argument("--read-date", required=True)
    ap.add_argument("--gobus-baseline", required=True)
    ap.add_argument("--superjet-baseline", required=True)
    ap.add_argument("--max-delta-pct", type=int, default=50)
    ap.add_argument("--report-out")
    args = ap.parse_args()

    gb_doc = json.load(open(args.gobus_baseline, encoding="utf-8"))
    sj_doc = json.load(open(args.superjet_baseline, encoding="utf-8"))
    for name, doc in (("gobus", gb_doc), ("superjet", sj_doc)):
        if doc.get("travelDate") != args.travel_date:
            sys.exit("%s baseline is for %s, not %s" % (name, doc.get("travelDate"), args.travel_date))

    idx, idx_path, prev_date, prev_rows = load_set(args.repo)
    pair_en, _ = name_maps(prev_rows)
    rows, missing_en = build_rows(gb_doc, sj_doc, args.travel_date, args.read_date, pair_en)
    if not rows:
        sys.exit("no rows built - nothing written")

    note = ("one bus set, one travel date (%s, read %s). The set is built for the travel day it is published "
            "on, from a read taken at or after 10:00: a same-day read before 10:00 is partial (measured on "
            "2026-12-16, when a 07:15 read returned no trips and a 09:43 re-read of the same 75 "
            "origin-destination pairs returned trips on 38 of them). The set carries its own origins and files; "
            "a row never appears under a date it was not read for. The scalar pair names the newest set, so the "
            "screen opens on the newest day we hold." % (args.travel_date, args.read_date))

    origins = write_chunks(args.repo, rows, args.travel_date, prev_date)
    set_iso = earliest_iso([read_iso_of(gb_doc, "go-bus"), read_iso_of(sj_doc, "super jet")])
    write_index(args.repo, idx_path, idx, rows, origins, args.travel_date, args.read_date, note, set_iso)
    # "Today" is the day the build runs in Cairo, not the read date: a rebuild a day later must not put the fixture
    # back on a day that has passed.
    try:
        today_cairo = dt.datetime.now(dt.timezone.utc).astimezone(dt.timezone(dt.timedelta(hours=2))).date().isoformat()
    except Exception:
        today_cairo = args.read_date
    dates_path = write_test_set_dates(args.repo, idx, args.travel_date, args.read_date, today_cairo)
    write_fare_coverage(args.repo, rows, args.travel_date, args.read_date)
    write_operators(args.repo, rows, args.travel_date)

    problems, status = guard(args.repo, len(prev_rows), len(rows), args.max_delta_pct)
    report = {
        "travelDate": args.travel_date, "readDate": args.read_date,
        "rows": len(rows), "origins": len(origins),
        "withSource": sum(1 for r in rows if r.get("sourceUrl")),
        "gobusRows": sum(1 for r in rows if r["operator"] == GB),
        "superjetRows": sum(1 for r in rows if r["operator"] == SJ),
        "rowsWithoutEnglishName": missing_en,
        "seats": {"positive": sum(1 for r in rows if (r["seatsAvailable"] or 0) > 0),
                  "zero": sum(1 for r in rows if r["seatsAvailable"] == 0),
                  "null": sum(1 for r in rows if r["seatsAvailable"] is None)},
        "previousSet": {"travelDate": prev_date, "rows": len(prev_rows)},
        "gobusRead": {"pairs": gb_doc.get("pairsRequested"), "failed": gb_doc.get("pairsFailed"),
                      "empty": gb_doc.get("pairsEmpty")},
        "superjetRead": {"pairs": sj_doc.get("pairsRequested"), "failed": sj_doc.get("pairsFailed"),
                         "empty": sj_doc.get("pairsEmpty")},
        "guard": "pass" if not problems else "STOP",
        "problems": problems,
        "changedPaths": len(status.splitlines()),
    }
    if args.report_out:
        with open(args.report_out, "w", encoding="utf-8") as fh:
            json.dump(report, fh, ensure_ascii=False, indent=1)
            fh.write("\n")
    print(json.dumps(report, ensure_ascii=False))
    if problems:
        sys.exit(2)


if __name__ == "__main__":
    main()
