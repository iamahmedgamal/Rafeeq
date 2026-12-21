// A read window that starts and ends at the same instant is not a window: the batch copied its own timestamp into both
// fields. The screen prints the day, not the hour, so nobody sees it today - but the record is false, and any later
// "how long did this take" answer built on it is false too (21 Dec 2026: the 22 December train set carried
// readStartedAt = readFinishedAt = 06:40:00, a number from the patch and not from a read).
export const sameInstant = set => Boolean(set?.readStartedAt && set?.readFinishedAt && set.readStartedAt === set.readFinishedAt)
