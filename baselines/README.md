# Baselines

The weekly data review compares each week's read against the last one it stored. It used to keep those files in
its own sandbox, so a reset deleted them and the next review had nothing to compare against. They live here now,
in the repo, where they survive a reset and a clone.

## Layout

One folder per lane, one file per week, named by the ISO week the read belongs to:

```
baselines/transport/week-2026-W51.json     the weekly transport read
baselines/data-tour/<date>.json            the full data tour (every reference set, its row count and its own source date)
baselines/digital-gov/<date>.json          the list read from digital.gov.eg, with the date it was read
```

A file names the day each read was taken, the travel or coverage day it belongs to, what the source returned, and
the `sha256_32` of the read file, so a later audit can diff like-for-like without the sandbox copy it came from.

## Size

**Only the newest file of a lane is kept.** A new one replaces the previous one in the same commit: git keeps the
history, and the working tree does not grow by a week of reads forever. A review that needs an older baseline reads
it from git history, not from the working tree.

## Rule for the files themselves

A baseline records what a source returned on a date. It is never edited to match a later read — a newer read is a
new file, and the difference between the two is the finding. A baseline that was wrong when it was written stays
wrong in the history, with the correction recorded in the next file's own notes.
