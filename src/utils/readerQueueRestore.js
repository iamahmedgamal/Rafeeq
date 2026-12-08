// Putting the reader back where the recitation actually is, after the app was closed and reopened.
//
// Every ayah the reader queues carries where it came from ("{"page":12,"idx":3}"). The service keeps that on the
// queue entry and hands the whole queue back when the page asks what is playing, and this module is the one place
// that decides what to do with it: which page to open, which ayah to highlight, and how far the queue already
// reaches. An entry it cannot trust means no restore at all, rather than pointing the mushaf at an ayah nobody is
// reciting.

const RESTORABLE_STATES = ['playing', 'loading', 'paused']
const LAST_PAGE = 604

// The queue as a page-to-queue map, or null when any entry cannot be trusted.
export function readerMapFromServiceQueue(queue) {
  if (!Array.isArray(queue) || !queue.length) return null
  const map = []
  for (const item of queue) {
    const raw = item?.meta
    // A meta that is not a string is a broken hand-over, not something to guess at: an object arrives as
    // "{page=1, idx=2}", which is not JSON and would leave the reader on the wrong ayah.
    if (typeof raw !== 'string' || !raw) return null
    let parsed = null
    try { parsed = JSON.parse(raw) } catch { return null }
    const page = Number(parsed?.page)
    const idx = Number(parsed?.idx)
    if (!Number.isInteger(page) || !Number.isInteger(idx)) return null
    if (page < 1 || page > LAST_PAGE || idx < 0) return null
    map.push({ page, idx })
  }
  return map
}

// What the reader should do with a snapshot from the service: where to open, and the map to keep following it.
// `playing` is whether sound is coming out right now: a paused recitation still has a page to open, and the screen
// must not claim it is playing one.
export function readerRestoreFromService(state) {
  if (!state || state.source !== 'reader' || !RESTORABLE_STATES.includes(state.state)) return null
  const map = readerMapFromServiceQueue(state.queue)
  if (!map) return null
  const index = Number(state.index)
  const at = Number.isInteger(index) && index >= 0 && index < map.length ? map[index] : map[0]
  return { map, at, basePage: map[0].page, topPage: map[map.length - 1].page, playing: state.state === 'playing' || state.state === 'loading' }
}
