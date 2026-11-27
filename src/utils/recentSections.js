// Pure helpers for the Home "last opened" row and the recent searches list.
const NOT_SECTIONS = ['home', 'ask', 'inbox', 'suggest', 'profile']

export function pushRecentSection(list, id, max = 3) {
  const base = Array.isArray(list) ? list.filter(x => typeof x === 'string') : []
  if (!id || NOT_SECTIONS.includes(id)) return base.slice(0, max)
  return [id, ...base.filter(x => x !== id)].slice(0, max)
}

export function pushRecentSearch(list, term, max = 5) {
  const base = Array.isArray(list) ? list.filter(x => typeof x === 'string') : []
  const t = String(term || '').trim()
  if (t.length < 2) return base.slice(0, max)
  return [t, ...base.filter(x => x !== t)].slice(0, max)
}

export function groupSearchResults(results) {
  const groups = []
  for (const r of results || []) {
    let g = groups.find(x => x.label === r.label)
    if (!g) { g = { label: r.label, items: [] }; groups.push(g) }
    g.items.push(r)
  }
  return groups
}
