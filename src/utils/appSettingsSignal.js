// The shell already reads settings/app once on every launch for the notice, the templates and the
// scale. Carrying the owner's inbox signal on that same document is what lets the inbox decide whether
// to read the messages collection without paying a read to find out.
//
// Three states, and the difference matters:
//   pending — the document has not been read yet. The inbox waits instead of guessing.
//   ready   — it was read; `at` is the signal in ms, or null when the document carries none.
//   failed  — the read did not answer. The inbox falls back to reading the messages collection, so a
//             settings document that cannot be read never freezes an announcement out of the app.
import { toMillis } from './inboxFilter.js'

let state = { state: 'pending', at: null }
const listeners = new Set()

function emit(next) {
  if (next.state === state.state && next.at === state.at) return
  state = next
  for (const listener of [...listeners]) { try { listener(state) } catch {} }
}

export function publishAppSettings(config) { emit({ state: 'ready', at: inboxSignalOf(config) }) }
export function publishAppSettingsFailure() { emit({ state: 'failed', at: null }) }
export function appSettingsState() { return state }

// ms of the last announcement the owner published, or null when the document carries none.
export function inboxSignalOf(config) {
  if (!config) return null
  const at = toMillis(config.inboxAt)
  return at > 0 ? at : null
}

export function subscribeAppSettings(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function __resetAppSettingsSignalForTests() { state = { state: 'pending', at: null }; listeners.clear() }
