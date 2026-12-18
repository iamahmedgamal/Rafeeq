# Baselines

The weekly data review compares each week's read against the last one it stored. It used to keep those files in
its own sandbox, so a reset deleted them and the next review had nothing to compare against. They live here now,
in the repo, where they survive a reset and a clone.

## Naming

`<kind>-<YYYY-MM-DD>.json` — the date is the day the read was taken, not the day it was written.

| kind | what it holds |
| --- | --- |
| `transport-weekly` | the weekly transport read: row counts per operator, per class and per origin, and the fare digest |
| `data-tour` | the full data tour: every reference set the app ships, with its row count and its own source date |
| `digital-gov-list` | the list read from digital.gov.eg, with the date it was read |

## Size

Only the newest file of each kind is kept. When a new one is added the previous one is deleted in the same commit:
git keeps the history, and the working tree does not grow by a megabyte a week. A review that needs an older
baseline reads it from git history.

## Rule for the files themselves

A baseline records what a source returned on a date. It is never edited to match a later read — a newer read is a
new file, and the difference between the two is the finding. A baseline that was wrong when it was written stays
wrong in the history with the correction recorded in the next file's own notes.
