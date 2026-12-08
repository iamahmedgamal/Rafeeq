// A queue row on the overview shows a count, or the reason there is no count. The reason was collapsed to
// «لسه ما اتحمّلش» whenever the queues family was not loading, so a failed read told the reader to press a load
// button that does not exist on this screen. Every state the loader can reach now reads as itself.
const REASONS = ['loading', 'error', 'timeout', 'quota', 'offline', 'forbidden', 'unavailable', 'invalid']
export const queueStateLabel = (countState, familyState) => countState || (REASONS.includes(familyState) ? familyState : 'not_requested')

// One family that never settles must not hold the families behind it. The auto-load runs them in order to keep the
// read count down, so a stall is silent: the later cards stay «لسه ما اتحمّلش» forever. A deadline per family turns
// that silence into a state the screen can name.
export const FAMILY_DEADLINE_MS = 25000
export const withDeadline = (promise, ms = FAMILY_DEADLINE_MS) => Promise.race([
  promise,
  new Promise(resolve => setTimeout(() => resolve({ state: 'timeout', value: null, timedOut: true }), ms))
])
