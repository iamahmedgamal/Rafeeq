#!/usr/bin/env python3
"""Row-shape invariant for Rafeeq patch files.

A patch entry that carries only a note is not a row. An id-keyed merge will read
it as one, and a row with no name and no verdict then replaces the real row it
was meant to correct - the shape that produced six orphan stubs in this corpus.

This check fails on any entry in a patch's "rows" that has:
  * no id
  * no name
  * no verdict (bo or verdict, exactly yes or no)
  * no source

Entries in "not_ruled" are not rows and are not checked here; they carry their
reason instead.

Usage:  python3 check_row_shape.py FILE [FILE ...]
Exit 0 = every entry is a row, 1 = at least one is not (each named), 2 = unreadable.
"""
import json, sys


def load(path):
    x = json.load(open(path))
    if isinstance(x, list):
        return x, []
    return (x.get('rows') or x.get('data') or []), (x.get('not_ruled') or [])


bad_total = 0
for path in sys.argv[1:]:
    try:
        rows, _ = load(path)
    except Exception as e:
        print('cannot read %s: %s' % (path, e))
        sys.exit(2)
    bad = []
    for i, r in enumerate(rows):
        if not isinstance(r, dict):
            bad.append(('index %d' % i, 'not an object'))
            continue
        rid = r.get('id')
        name = (r.get('name') or '').strip()
        v = r.get('bo') if r.get('bo') is not None else r.get('verdict')
        v = str(v).strip().lower() if v is not None else ''
        srcs = [s for s in (r.get('sources') or []) if isinstance(s, str) and s.strip()]
        why = []
        if not rid:
            why.append('no id')
        if not name:
            why.append('no name')
        if v not in ('yes', 'no'):
            why.append('no verdict')
        if not srcs:
            why.append('no source')
        if why:
            bad.append((rid or 'index %d' % i, ', '.join(why)))
    status = 'PASS' if not bad else 'FAIL'
    print('%s %s rows=%d bad=%d' % (status, path, len(rows), len(bad)))
    for rid, why in bad:
        print('    %-16s %s' % (rid, why))
    bad_total += len(bad)

print('PASS' if not bad_total else 'FAIL')
sys.exit(0 if not bad_total else 1)
