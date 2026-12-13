// What changed since the last publish. The console could publish and could not answer "what is in it": the packs
// screen shows counts and versions, so three days of edits would go out without anyone able to name one of them.
// This compares each record's own edit time against the manifest's publishedAt.
//
// A record with no edit time is counted on its own line. It is not "changed" and not "unchanged" - it is unknown,
// and the screen says unknown rather than folding it into either number.

// Field names the app has used for "when this record was last written". First one that parses wins.
export const EDIT_TIME_FIELDS = ['updatedAt', 'updated_at', 'updated', 'lastEditedAt', 'savedAt', 'modifiedAt', 'editedAt', 'ts', 'at', 'createdAt']

export function recordTime(data) {
  if (!data || typeof data !== 'object') return null
  for (const field of EDIT_TIME_FIELDS) {
    const raw = data[field]
    if (raw == null) continue
    let when = null
    if (typeof raw === 'object' && typeof raw.toDate === 'function') when = raw.toDate()
    else if (typeof raw === 'object' && typeof raw.seconds === 'number') when = new Date(raw.seconds * 1000)
    else if (typeof raw === 'string' || typeof raw === 'number') when = new Date(raw)
    if (when && !Number.isNaN(when.getTime())) return when
  }
  return null
}

// One class: how many rows it holds, which of them were written after the publish, and how many carry no edit time.
export function summarizeClass({ label = '', rows = [], publishedAt = null, nameOf = null } = {}) {
  const cut = publishedAt ? new Date(publishedAt) : null
  const summary = { label, total: rows.length, changed: [], undated: 0, unchanged: 0 }
  if (!cut || Number.isNaN(cut.getTime())) {
    // Without a published timestamp there is nothing to compare against, and saying "unchanged" would be a lie.
    summary.undated = rows.length
    return summary
  }
  for (const row of rows) {
    const data = row && row.data ? row.data : row
    const at = recordTime(data)
    if (!at) { summary.undated += 1; continue }
    if (at > cut) {
      const name = nameOf ? nameOf(data) : (data && (data.name || data.title || data.label)) || (row && row.id) || ''
      summary.changed.push({ id: (row && row.id) || (data && data.id) || '', name: String(name).slice(0, 80), at: at.toISOString() })
    } else summary.unchanged += 1
  }
  summary.changed.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
  return summary
}

export function summarizeChanges({ publishedAt = null, classes = [] } = {}) {
  const perClass = classes.map(entry => summarizeClass({ ...entry, publishedAt }))
  return {
    publishedAt: publishedAt || null,
    classes: perClass,
    changed: perClass.reduce((sum, c) => sum + c.changed.length, 0),
    undated: perClass.reduce((sum, c) => sum + c.undated, 0),
    total: perClass.reduce((sum, c) => sum + c.total, 0)
  }
}

// The one line the screen leads with. Numbers first, then what is unknown, and never a number that was not read.
export function changeHeadline(summary) {
  if (!summary) return ''
  if (!summary.publishedAt) return 'مفيش وقت نشر مقروء، فمفيش مقارنة. اقرا سجل النشر الأول.'
  if (!summary.total) return 'مفيش سجلات مقروءة في الباكدجات، فمفيش حاجة تتقارن.'
  const changed = `${summary.changed} سجل اتغيّر بعد آخر نشر`
  const undated = summary.undated ? ` · ${summary.undated} من غير وقت تعديل مسجّل، فمش معروف إذا كان اتغيّر` : ''
  return `${changed} من ${summary.total} سجل مقروء${undated}`
}
