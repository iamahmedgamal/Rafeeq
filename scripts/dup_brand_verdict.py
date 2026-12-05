#!/usr/bin/env python3
"""Duplicate-brand verdict invariant for the Rafeeq corpus.

A brand must have one verdict. When two rows for the same brand disagree, the
app resolves them first-wins, so which answer a user gets depends on load order -
the same defect as a shared alias going to whichever brand appeared first.

This check fails on any brand key carrying more than one verdict. It reads every
file given, skips rows whose action is "retire", and groups by the brand part of
the name (before the slash, before the bracket), normalised.

Usage:  python3 dup_brand_verdict.py FILE [FILE ...]
Exit 0 = clean, 1 = a brand has two verdicts (each brand named), 2 = unreadable.
"""
import json, re, sys
from collections import defaultdict

SKIP = re.compile(r'[^a-z0-9 ]')


def rows_of(path):
    x = json.load(open(path))
    if isinstance(x, list):
        return x
    for k in ('rows', 'data'):
        if isinstance(x.get(k), list):
            return x[k]
    return []


def brand(r):
    n = (r.get('name') or '').split('/')[0].split('(')[0]
    return SKIP.sub('', n.lower()).strip()


rows = {}
for path in sys.argv[1:]:
    try:
        rs = rows_of(path)
    except Exception as e:
        print('cannot read %s: %s' % (path, e))
        sys.exit(2)
    for r in rs:
        if isinstance(r, dict) and r.get('id'):
            rows[r['id']] = r

live = {i: r for i, r in rows.items() if (r.get('action') or '').lower() != 'retire'}
g = defaultdict(list)
for r in live.values():
    v = str(r.get('bo') if r.get('bo') is not None else r.get('verdict', '')).lower()
    if v in ('yes', 'no'):
        g[brand(r)].append((r['id'], v, r.get('tier')))

bad = {k: v for k, v in g.items() if k and len({x[1] for x in v}) > 1}
print('rows=%d live=%d brands=%d duplicate-verdict brands=%d' % (len(rows), len(live), len(g), len(bad)))
for k, v in sorted(bad.items()):
    print('  FAIL %-24s %s' % (k, v))
print('PASS' if not bad else 'FAIL')
sys.exit(0 if not bad else 1)
