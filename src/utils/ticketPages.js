// The ticket list is a window, not the whole history.
//
// The live listener owns the newest page and replaces it on every snapshot. An older page is a
// separate read, kept beside that page: a live update then never re-downloads the pages the person
// already opened, and opening an older page never disturbs the live listener.
//
// Merging is by document id. A ticket can be in both places (a reply moved it back into the newest
// page while an older page still holds it), and it must appear once, at its place in the list.
export function mergeTicketPages(live = [], older = [], secs = () => 0) {
  const seen = new Set()
  const rows = []
  for (const row of [...live, ...older]) {
    if (!row || seen.has(row.id)) continue
    seen.add(row.id)
    rows.push(row)
  }
  return rows.sort((a, b) => secs(b.updatedAt || b.ts) - secs(a.updatedAt || a.ts))
}

// A full page means there may be one more behind it. A short page is the end of the history, and the
// button that asked for it should not be offered again.
export const olderPageExhausted = (returned, pageSize) => returned < pageSize
