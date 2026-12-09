// A live-control field can be in three different states, and they are three different sentences. A field that has
// not been read yet must never render as an empty field: empty says the server holds nothing there, and that is a
// claim only a successful read can make. So every field's text comes from this one function.
export const LIVE_READ_STATES = Object.freeze({ loading: 'لسه ما اتقرأش', failed: 'فشلت القراءة', ready: '' })

export const liveReadText = readState => LIVE_READ_STATES[readState] || LIVE_READ_STATES.loading

export function liveFieldText({ readState, value }) {
  if (readState !== 'ready') return liveReadText(readState)
  return value === null || value === undefined || value === '' ? 'فاضي فعلًا' : String(value)
}
