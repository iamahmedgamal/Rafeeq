// Topics for the radar review queue. Two sources reporting the same thing should take one decision, not two: a topic is
// the same destination (mode) plus the same subject (title), and where the item carries an area, service, government or
// route, that too, so two different services that happen to share a generic title never merge.
//
// An item with no subject stays on its own. A group of one is the normal case, not a failure.

const clean = value => String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ')

export function topicLabelOf(item = {}) {
  return String(item.topic || item.title || '').trim()
}

export function topicKeyOf(item = {}) {
  const subject = clean(item.topic) || clean(item.title)
  if (!subject) return ''
  const place = clean(item.serviceId) || clean(item.area) || clean(item.gov) || clean(item.route)
  return [clean(item.mode) || 'any', place, subject].join('|')
}

export function groupByTopic(items = []) {
  const groups = []
  const byKey = new Map()
  for (const item of items) {
    const key = topicKeyOf(item)
    if (!key) { groups.push({ key: `solo:${groups.length}`, label: topicLabelOf(item), items: [item], solo: true }); continue }
    const existing = byKey.get(key)
    if (existing) { existing.items.push(item); continue }
    const group = { key, label: topicLabelOf(item), items: [item], solo: false }
    byKey.set(key, group)
    groups.push(group)
  }
  return groups
}

export function sharedTopics(items = []) {
  return groupByTopic(items).filter(group => group.items.length > 1)
}
