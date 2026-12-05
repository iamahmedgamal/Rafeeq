#!/usr/bin/env python3
"""Tier polarity invariant for Rafeeq patches and seeds.

A row's tier string must agree with its verdict. The app renders any tier on the
boycott side as مقاطعة, so a NO row wearing a boycott tier shows as boycotted -
a false positive shown as fact. This check fails on:

  * verdict NO  with a boycott-side tier
  * verdict YES with a not-boycotted-side tier
  * a tier on a row with no verdict at all (empty, null or anything but yes/no)
  * verdict YES or NO with a tier the live app's map does not know (drops the row)

Usage:  python3 check_tier_polarity.py FILE [FILE ...]
Exit 0 = clean, 1 = violations (each row named), 2 = file could not be read.
"""
import json, sys

BOYCOTT_SIDE = {
    "us-parent-rule", "israeli-registered-subsidiary", "egypt-boycott-americana",
    "albadeel-boycott-list", "community-boycott-list", "bds-priority",
    "bds-grassroots", "bds-pressure", "egypt-press-documented",
    "egypt-press-reported-list", "owner-ruling",
}
NOT_BOYCOTT_SIDE = {"egypt-local-verified", "not-boycotted-verified"}
# the thirteen strings the live build's tier map knows (owner-ruling is build-1)
KNOWN = BOYCOTT_SIDE | NOT_BOYCOTT_SIDE | {"brand-identity"}

def rows_of(path):
    d = json.load(open(path, encoding="utf-8"))
    if isinstance(d, list):
        return d
    for k in ("rows", "data", "brands"):
        v = d.get(k)
        if isinstance(v, list):
            return v
    return []

def main(paths):
    bad = 0
    for p in paths:
        try:
            rows = rows_of(p)
        except Exception as e:
            print("READ-FAIL %s: %s" % (p, e))
            return 2
        fails = []
        for r in rows:
            if not isinstance(r, dict):
                continue
            bo = (r.get("bo") or "").strip().lower()
            tier = (r.get("tier") or "").strip()
            if not tier:
                continue
            if bo not in ("yes", "no"):
                fails.append((r.get("id"), r.get("name"), bo or "(empty)", tier,
                              "row has no verdict but carries a tier"))
            elif bo == "no" and tier in BOYCOTT_SIDE:
                fails.append((r.get("id"), r.get("name"), bo, tier, "NO row carries a boycott-side tier"))
            elif bo == "yes" and tier in NOT_BOYCOTT_SIDE:
                fails.append((r.get("id"), r.get("name"), bo, tier, "YES row carries a not-boycotted-side tier"))
            elif tier not in KNOWN:
                fails.append((r.get("id"), r.get("name"), bo, tier, "tier string not in the app's tier map"))
        status = "PASS" if not fails else "FAIL"
        print("%s %s rows=%d violations=%d" % (status, p, len(rows), len(fails)))
        for f in fails:
            print("   %s | %s | bo=%s | tier=%s | %s" % f)
        bad += len(fails)
    return 0 if bad == 0 else 1

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1:]))
