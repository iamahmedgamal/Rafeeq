// The sidebar searches sections, but the thirty content editors are not sections: they live behind «محتوى التطبيق».
// A search that matched no section used to end at a dead end, so the sidebar hands its words over here and the content
// screen opens with the same search already typed.
//
// Two paths, because the person may already be on that screen: a picker that is mounted takes the words straight away,
// and a picker that is not yet mounted finds them waiting when it opens. Either way the words are used once.
let pending = ''
const listeners = new Set()

export function setPendingContentSearch(text) {
  const clean = String(text || '').trim()
  if (!clean) return
  if (listeners.size) {
    for (const listener of listeners) listener(clean)
    pending = ''
    return
  }
  pending = clean
}

export function takePendingContentSearch() {
  const text = pending
  pending = ''
  return text
}

export function subscribeContentSearch(listener) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
