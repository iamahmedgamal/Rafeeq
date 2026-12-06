# Patch series status (06/12/2026)

Series rebased against main at `dec0ac5`, three-way, one patch at a time.

## Landed
- `0003` docs: dashboard deploy rule.
- `0009` products: the seed joins its corpus row and verdict.
- `0012` products: split the 41 brand entries by the ruling.

## Dropped: transit 6, 7 and 8
`0006`, `0007` and `0008` conflict in `src/data/gizaLines.js`, while `0010` (v4)
and `0011` (v5) apply with no changes at all. A no-op means main already carries
that content, so main is at least at v5 and 6/7/8 are ancestors that have already
landed. Dropped rather than rebased, and not hand-resolved: the conflicts are in
a data file.

## Parked: colour 2, 4 and 5
`0002` conflicts in one hunk of `src/index.css`, which is exactly where the
colour lane's intent lives. That lane is closed until Ahmed answers on the
contrast proposal, so `0002`, `0004` and `0005` stay parked together. `0004` and
`0005` cannot even be judged until `0002` is settled: both need
`tests/colour_pro_marker.test.mjs`, the file `0002` creates.

## Not started
The dashboard lane's own series (`rafeeq-dashboard-patchNN-<topic>-c1991a6.patch`,
base `c1991a6`, numeric order 2 to 14) is held until the parent supplies the
ordered manifest with hashes.
