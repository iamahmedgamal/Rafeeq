// The desk showed three numbers from three sources: the status chips counted every row in state,
// the list counted the filtered rows, and the loaded line counted rows with a date. A ticket that
// state held twice made the chips read 4 against a list of 3. One array, one identity per ticket.
export function uniqueTickets(rows) {
  const byId = new Map()
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row.id !== 'string' || !row.id) continue
    if (!byId.has(row.id)) byId.set(row.id, row)
  }
  return [...byId.values()]
}
export function ticketCounts(rows) {
  const unique = uniqueTickets(rows)
  const byStatus = { open: 0, answered: 0, closed: 0 }
  for (const row of unique) {
    const status = row.status || 'open'
    if (Object.hasOwn(byStatus, status)) byStatus[status] += 1
  }
  const dated = unique.filter(row => row.ts).length
  return { total: unique.length, ...byStatus, dated, undated: unique.length - dated }
}
