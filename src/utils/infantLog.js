import { addReading } from './vitals.js'

// The quick temperature box on the infant tracker used to keep the number only as text inside its own log.
// The number now goes to the vitals store, which owns every numeric reading (it shows in قراءاتي, the
// timeline and the export). The log row still shows the typed text. If vitals rejects the number (outside
// 30 to 45 or not a number) nothing is written there and the typed text stays in the log as before.
export function quickTemp({ vitals, memberId, value, now = Date.now() }) {
  const next = addReading(vitals, { type: 'temp', memberId, v: value, at: now }, now)
  return { vitals: next }
}
