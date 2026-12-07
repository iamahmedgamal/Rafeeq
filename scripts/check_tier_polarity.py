#!/usr/bin/env python3
"""Tier polarity invariant for Rafeeq patches and seeds.

A row's tier string must agree with its verdict. The app renders any tier on the
boycott side as مقاطعة, so a NO row wearing a boycott tier shows as boycotted -
a false positive shown as fact. This check fails on:

  * verdict NO  with a boycott-side tier
  * verdict YES with a not-boycotted-side tier
  * a tier on a row whose verdict is present but is not exactly yes or no
    (empty string, null, or any other value)

The verdict field may be named "bo" or "verdict"; either is read. Rows with
neither key are the overlay shape and are counted as skipped,
printed on the result line, never passed silently.
  * verdict YES or NO with a tier the live app's map does not know (drops the row)

Usage:  python3 check_tier_polarity.py FILE [FILE ...]
Exit 0 = clean, 1 = violations (each row named), 2 = file could not be read.
"""
import json, sys

MAX_PRINT = 20

_FALLBACK_BOYCOTT = {
    "us-parent-rule", "israeli-registered-subsidiary", "egypt-boycott-americana",
    "albadeel-boycott-list", "community-boycott-list", "bds-priority",
    "bds-grassroots", "bds-pressure", "egypt-press-documented",
    "egypt-press-reported-list", "owner-ruling", "rafeeq-verified-family-policy",
}
_FALLBACK_CLEAR = {"egypt-local-verified", "not-boycotted-verified"}


def app_tiers():
    """Read the tier map out of the app itself, so this check cannot drift from it.

    A hardcoded copy of the vocabulary was one build behind: it reported
    rafeeq-verified-family-policy as a tier the app does not know while the app
    rendered that row as مقاطعة. Reading the map removes the second copy.
    """
    import os
    here = os.path.dirname(os.path.abspath(__file__))
    path = os.path.join(here, "..", "src", "data", "boycottBrandReference.js")
    try:
        src = open(path, encoding="utf-8").read()
        start = src.index("export const BOYCOTT_TIERS = ")
        brace = src.index("{", start)
        depth = 0
        for i in range(brace, len(src)):
            if src[i] == "{":
                depth += 1
            elif src[i] == "}":
                depth -= 1
                if depth == 0:
                    return json.loads(src[brace:i + 1])
    except Exception:
        return None
    return None


_TIERS = app_tiers()
TIER_MAP_SOURCE = "src/data/boycottBrandReference.js" if _TIERS else "hardcoded fallback"
if _TIERS:
    KNOWN = set(_TIERS)
    BOYCOTT_SIDE = {t for t, v in _TIERS.items() if v.get("tone") in ("boycott", "pressure")}
    NOT_BOYCOTT_SIDE = {t for t, v in _TIERS.items() if v.get("tone") == "clear"}
    NOT_RULED_TIERS = {t for t, v in _TIERS.items() if v.get("kind") == "unknown"} | {"brand-identity"}
else:
    KNOWN = _FALLBACK_BOYCOTT | _FALLBACK_CLEAR | {"brand-identity"}
    BOYCOTT_SIDE, NOT_BOYCOTT_SIDE = _FALLBACK_BOYCOTT, _FALLBACK_CLEAR
    NOT_RULED_TIERS = {"not-ruled"}
# values that mean "this row has no tier", not "this row has a bad tier"
NO_TIER = {"", "none", "null", "n/a", "-"}
# A tier the corpus may use before the app carries a class for it: allowed by name, on neither side,
# so no verdict is inferred from it either way.
PENDING = {"us-brand-owner-licence"}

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
        skipped = 0
        no_tier = 0
        retired = 0
        for r in rows:
            if not isinstance(r, dict):
                continue
            if str(r.get("action") or "").strip().lower() == "retire":
                # The generator builds from live rows only (action !== 'retire'), so a
                # retired row's stale verdict and tier never reach the app. Counting
                # them as violations would report a defect the app cannot show.
                retired += 1
                continue
            if "bo" not in r and "verdict" not in r:
                # overlay shape: no verdict field by design. Counted, never silently passed.
                skipped += 1
                continue
            if "bo" not in r:
                # verdict without bo: scripts/generate-brand-reference.mjs reads r.bo
                # with no fallback, so this row is not a verdict the app can see.
                # Fail rather than fall back to verdict: a fallback here hides the
                # gap instead of reporting it.
                fails.append((r.get("id"), r.get("name"), "(no bo)", (r.get("tier") or ""),
                              "row has verdict but no bo"))
                continue
            bo = str(r.get("bo") or "").strip().lower()
            tier = (r.get("tier") or "").strip()
            if tier.strip().lower() in NO_TIER:
                no_tier += 1
                continue
            if bo == "not_ruled":
                # A legitimate third state, not a missing verdict: the app renders a
                # tier of kind unknown as مش عارف / Not ruled. It is only legitimate
                # on a tier the map classes as unknown.
                if tier in NOT_RULED_TIERS:
                    no_tier += 1
                else:
                    fails.append((r.get("id"), r.get("name"), bo, tier,
                                  "not_ruled on a tier that is not a not-ruled class"))
            elif bo not in ("yes", "no"):
                fails.append((r.get("id"), r.get("name"), bo or "(empty)", tier,
                              "row has no verdict but carries a tier"))
            elif bo == "no" and tier in BOYCOTT_SIDE:
                fails.append((r.get("id"), r.get("name"), bo, tier, "NO row carries a boycott-side tier"))
            elif bo == "yes" and tier in NOT_BOYCOTT_SIDE:
                fails.append((r.get("id"), r.get("name"), bo, tier, "YES row carries a not-boycotted-side tier"))
            elif tier not in KNOWN and tier not in PENDING:
                fails.append((r.get("id"), r.get("name"), bo, tier, "tier string not in the app's tier map"))
        status = "PASS" if not fails else "FAIL"
        note = ""
        if skipped:
            note += " skipped=%d (no verdict field)" % skipped
        if no_tier:
            note += " no_tier=%d (empty or placeholder tier)" % no_tier
        if retired:
            note += " retired=%d (skipped: action=retire)" % retired
        print("%s %s rows=%d violations=%d tiers=%s%s" % (status, p, len(rows), len(fails), TIER_MAP_SOURCE, note))
        for f in fails[:MAX_PRINT]:
            print("   %s | %s | bo=%s | tier=%s | %s" % f)
        if len(fails) > MAX_PRINT:
            print("   ... %d more violations not printed" % (len(fails) - MAX_PRINT))
        bad += len(fails)
    return 0 if bad == 0 else 1

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1:]))
