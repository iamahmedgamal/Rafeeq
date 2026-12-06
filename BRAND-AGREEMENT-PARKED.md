# brand:agreement is parked, not switched off

As of 2026-12-06, `npm run brand:agreement` is out of the `prebuild` chain in
`package.json`. Nothing else was touched: the npm entry, `scripts/check-brand-tables.mjs`
and this repo's copy of the check all stay exactly as they are.

## Why it is out

The check runs `scripts/generate-brand-reference.mjs` with `--out` and
`--aliases-out` pointed at files in a fresh temp directory. The generator on main
is merge-based: it reads the file at `--out` to recover the scaffold it writes
around the rows, and reads the shipped alias table the same way. Pointed at a
path that does not exist yet it finds nothing, prints

    could not find the BOYCOTT_BRAND_REFERENCE declaration in /tmp/brand-tables-*/boycottBrandReference.js

and exits 2. That is why every Pages build from 7cb06a2 onward failed and the
site stayed on 0600c32.

Seeding the temp path was considered and rejected: the generator's output is a
function of the corpus *and* the shipped file, so comparing it back against the
shipped file cannot fail for the drift this check exists to catch.

## What still guards the tables

`npm run brand:check` (the same generator in `--check` mode) is still the first
step of `prebuild` and runs before every build. It compares the shipped tables
against the corpus and is green on this tree: 1511 brand rows written, re-import
1511 rows matching, drift check clean.

## What puts it back

The generator port: a generator that builds its output from the corpus and its
templates instead of merging the shipped file, plus its loss guard. In that same
patch, put `&& npm run brand:agreement` back on the `prebuild` line and delete
this file. Owner: the integrator lane. Until then this is a parked check with a
named undo, not a check that was turned off to get a green build.
