export const COMMENT_PAGE_SIZE = 25
export function commentPage(docs) {
  const selected = docs.slice(0, COMMENT_PAGE_SIZE)
  return { rows: selected.map(d => ({ ...d.data(), id: d.id })).filter(c => c.status === 'active' && !c.deletedByUser), cursor: selected.at(-1) || null, hasMore: docs.length > COMMENT_PAGE_SIZE }
}
export function commentThreads(rows) {
  const byId = new Map(rows.map(c => [c.id, c])), roots = [], replies = {}
  for (const row of rows) {
    const parent = byId.get(row.parentCommentId)
    // A missing, nested or cyclic parent must never hide the reply itself.
    if (!parent || parent.parentCommentId || parent.id === row.id) roots.push(row)
    else (replies[parent.id] ||= []).push(row)
  }
  return { roots, replies }
}
