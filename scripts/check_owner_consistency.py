#!/usr/bin/env python3
"""Owner-consistency invariant: rows sharing an owner must agree on the verdict.

A single owner cannot be boycotted and not boycotted at the same time. When the
corpus says both, one of the rows is stale, and the app shows whichever one a
product resolves to.

Usage: python3 check_owner_consistency.py FILE [FILE ...]
Exit 0 = consistent, 1 = conflicting owners (each named with its row ids and
verdicts), 2 = a file could not be read.
"""
import json, re, sys, unicodedata
from collections import defaultdict

MAX_PRINT = 20


def norm_owner(s):
    s = unicodedata.normalize('NFKC', s or '').lower()
    s = re.split(r'[(\[–—-]', s)[0]
    s = re.sub(r'[^a-z0-9\u0600-\u06FF ]', ' ', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return ' '.join(s.split()[:3])


def rows_of(path):
    d = json.load(open(path, encoding='utf-8'))
    if isinstance(d, list):
        return d
    for k in ('rows', 'data'):
        v = d.get(k)
        if isinstance(v, list):
            return v
    return []


def main(paths):
    rows = {}
    for p in paths:
        try:
            for r in rows_of(p):
                if isinstance(r, dict) and r.get('id'):
                    rows[r['id']] = r
        except Exception as e:
            print('READ-FAIL %s: %s' % (p, e))
            return 2

    owners = defaultdict(list)
    skipped = 0
    for rid, r in rows.items():
        if 'bo' not in r and 'verdict' not in r:
            skipped += 1
            continue
        bo = str(r.get('bo', r.get('verdict')) or '').strip().lower()
        if bo not in ('yes', 'no'):
            skipped += 1
            continue
        key = norm_owner(r.get('owner'))
        if not key:
            skipped += 1
            continue
        owners[key].append((rid, bo, r.get('name'), r.get('owner')))

    conflicts = []
    for key, items in sorted(owners.items()):
        verdicts = {i[1] for i in items}
        if len(verdicts) > 1:
            conflicts.append((key, items))

    print('%s corpus rows=%d owners=%d conflicting=%d skipped=%d' % (
        'FAIL' if conflicts else 'PASS', len(rows), len(owners), len(conflicts), skipped))
    for key, items in conflicts[:MAX_PRINT]:
        print('   OWNER "%s" - %d rows disagree:' % (key, len(items)))
        for rid, bo, name, owner in sorted(items, key=lambda x: (x[1], x[0])):
            print('      %-12s bo=%-3s %s' % (rid, bo, (name or '')[:52]))
    if len(conflicts) > MAX_PRINT:
        print('   ... %d more conflicting owners not printed' % (len(conflicts) - MAX_PRINT))
    return 0 if not conflicts else 1


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1:]))
