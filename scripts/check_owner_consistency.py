#!/usr/bin/env python3
"""Owner-consistency invariant: rows sharing an owner must agree on the verdict.

An inferred owner-consistency heuristic cannot decide a conflict with an explicit user
ruling. Rows carrying `owner-ruling` are excluded because group and market scope can be
broader than the normalized owner string. Other rows sharing an owner must agree on the
verdict, or one may be stale and the app can show either result depending on resolution.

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
    missing_bo = []
    for rid, r in rows.items():
        if 'bo' not in r and 'verdict' not in r:
            # overlay shape: no verdict field by design.
            skipped += 1
            continue
        if 'bo' not in r:
            # A row with a verdict and no bo is invisible to the brand-reference
            # generator (scripts/generate-brand-reference.mjs reads r.bo with no
            # fallback), so it cannot take part in this check. Fail rather than
            # skip: a fallback here would hide the very gap this script exists
            # to catch.
            missing_bo.append(rid)
            continue
        bo = str(r.get('bo') or '').strip().lower()
        if bo not in ('yes', 'no'):
            skipped += 1
            continue
        if str(r.get('tier') or '').strip() == 'owner-ruling':
            # The user's recorded decision is authoritative. Group and market scope can
            # be broader than the normalized owner string, so this heuristic must not
            # reject an explicit ruling.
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

    print('%s corpus rows=%d owners=%d conflicting=%d missing_bo=%d skipped=%d' % (
        'FAIL' if (conflicts or missing_bo) else 'PASS',
        len(rows), len(owners), len(conflicts), len(missing_bo), skipped))
    for rid in missing_bo[:MAX_PRINT]:
        print('   %-12s has verdict but no bo: the generator will not see this row' % rid)
    if len(missing_bo) > MAX_PRINT:
        print('   ... %d more rows without bo not printed' % (len(missing_bo) - MAX_PRINT))
    for key, items in conflicts[:MAX_PRINT]:
        print('   OWNER "%s" - %d rows disagree:' % (key, len(items)))
        for rid, bo, name, owner in sorted(items, key=lambda x: (x[1], x[0])):
            print('      %-12s bo=%-3s %s' % (rid, bo, (name or '')[:52]))
    if len(conflicts) > MAX_PRINT:
        print('   ... %d more conflicting owners not printed' % (len(conflicts) - MAX_PRINT))
    return 0 if not (conflicts or missing_bo) else 1


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1:]))
