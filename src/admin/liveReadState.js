import { adminText } from './adminI18n.js'

// A live-control field can be in three different states, and they are three different sentences. A field that has
// not been read yet must never render as an empty field: empty says the server holds nothing there, and that is a
// claim only a successful read can make. So every field's text comes from this one function.
export const LIVE_READ_STATES = Object.freeze({ loading: 'لسه ما اتقرأش', failed: 'فشلت القراءة', ready: '' })

// What a successful read shows when the server holds nothing. It is a sentence, not an empty cell, so it is
// translated here as well: an English screen used to print «فاضي فعلًا» beside English field labels.
export const LIVE_EMPTY_TEXT = 'فاضي فعلًا'

export const liveReadText = (readState, lang = 'ar') =>
  adminText(lang, LIVE_READ_STATES[readState] || LIVE_READ_STATES.loading)

export function liveFieldText({ readState, value, lang = 'ar' }) {
  if (readState !== 'ready') return liveReadText(readState, lang)
  return value === null || value === undefined || value === '' ? adminText(lang, LIVE_EMPTY_TEXT) : String(value)
}
