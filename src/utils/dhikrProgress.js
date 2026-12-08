// Counting an adhkar set.
//
// Ahmed could not tell what he was supposed to press: the counter pill looked like a button, the «تم»
// label sat inside it, and completing a whole set by hand meant tapping a hundred times. These helpers
// keep one rule: a dhikr that has not been touched has its full count left, and every tap takes exactly
// one off. The component then shows the remaining count, lets the dhikr itself be the tap target, and
// offers «تم» to finish a dhikr in one press.
export function dhikrRemaining(counts, item) {
  const left = counts?.[item?.id]
  if (Number.isFinite(left)) return Math.max(0, left)
  return Math.max(1, Number(item?.count) || 1)
}

export function stepDhikr(counts, item, by = 1) {
  const step = Number.isFinite(by) && by > 0 ? by : 1
  const next = Math.max(0, dhikrRemaining(counts, item) - step)
  return { ...(counts || {}), [item.id]: next }
}

export function completeDhikr(counts, item) {
  return { ...(counts || {}), [item.id]: 0 }
}

// Back to the full count. The key is dropped rather than set to item.count, so an item whose count the
// admin changes later starts at the new number instead of the number it was reset to.
export function resetDhikr(counts, item) {
  const next = { ...(counts || {}) }
  delete next[item.id]
  return next
}

// A set is done only when it has items and every one of them is at zero. An empty list is not a
// finished set: with no items there is nothing to have finished.
export function isSetComplete(items, counts) {
  return Array.isArray(items) && items.length > 0 && items.every(item => dhikrRemaining(counts, item) === 0)
}

// What the set has left, counted in the repetitions it was written with.
export function setProgress(items, counts) {
  const list = Array.isArray(items) ? items : []
  let done = 0
  let taps = 0
  for (const item of list) {
    if (dhikrRemaining(counts, item) === 0) done += 1
    taps += Math.max(1, Number(item?.count) || 1)
  }
  return { done, total: list.length, taps }
}
