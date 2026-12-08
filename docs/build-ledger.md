# Build ledger

One row per Android build, written before the dispatch and filled as facts land. The
point is that a build is identified by a commit, not by a tree anyone remembers: this
repo was read as two different repositories in one morning, so a sign-off that names no
sha is not a sign-off.

## Rules

- The cut sha is written here before the dispatch, and every reviewer sign-off names that
  same sha. A sign-off for "the tree I reviewed" does not count.
- The artifact's signer, package name and version code are read from the artifact with
  `apksigner verify --print-certs` and `aapt dump badging`, never assumed from a filename.
- `publish` is recorded as dispatched, and separately as what happened.
- Billable minutes come from the Actions timing API, not from the wall clock of the run.

## Builds

| # | cut sha | sign-offs (each names a sha) | package | versionCode | signer SHA-1 | dispatched | run | publish | billable | outcome |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 33bfc769 | none recorded | n/a | n/a | n/a | 2026-12-06 07:58:14Z | 47625441251 | dispatched false, never reached | 0 ms (UBUNTU) | failed in `apk` after 2m45s; `Publish` and `native_smoke` skipped |

Build 1 is the only dispatch that exists. It was a verification run, not the reviewed
build: no sign-off named 33bfc769, so under these rules it could not have been a release
even if it had passed.

## Not yet dispatched

The single reviewed build is waiting on: the eleven-plus user-eye findings, the fees
reshape, and sign-offs that name the same sha the artifact is cut from. Nothing is
dispatched until those sign-offs exist for one sha.
