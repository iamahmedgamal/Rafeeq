# Detailed AI usage metrics, r36 local checkpoint

This checkpoint is local and unpublished. The one authorized publication attempt used r35, canonical commit 7abcb8489102d1c3b5aed41f65274eec54d64061. Do not replace that candidate during its Android release workflow.

## Changes

- Server and browser fallback use the same rolling seven-day window and exclude old, future and invalid timestamps.
- A confirmed Gemini response requires explicit success and an explicit non-fallback flag. Unknown outcomes remain visible.
- Latency means include only valid nonnegative measurements. A real zero is retained; a missing value is not a zero.
- The response's numeric success count no longer overwrites its boolean success flag.
- Server queries have both time bounds, newest-first ordering, and a labelled 2,000-record cap. The independent browser/chart source is explicitly a 1,000-record sample.
- Unavailable sources show unavailable values, not fabricated zero. Confirmed zero requests have undefined rates and means.
- Manual retry recovers both server statistics and the independent chart after a connection failure.

## Verification

532 regular tests passed, with no failures or skips. Lint and emulator-target build passed. Six actual AI-handler authorization, source-failure, confirmed-zero and privacy checks passed. The real narrow dashboard was exercised with synthetic data for server response, browser fallback, both-source failure, confirmed zero, and manual recovery of server and chart. All five resulting screenshots were inspected.

No production Firestore reads or writes, reward/role changes, secret changes, extra deployment or Android-device validation were performed for this checkpoint.

## Remaining scope

B4 remains partial. The separate conversation list still needs truthful loaded-identifier/stored-message labels, removal of estimated question counts, and a failed-source review. This checkpoint does not claim that work is complete. The accepted 21-row baseline and score remain unchanged.
