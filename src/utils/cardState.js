// The card state line: what a card says when it has nothing to show. The rules live here, in plain JS, so a test
// can hold them without a renderer; the component that draws them is src/admin/CardState.jsx.
// Every card that reads from the server has four reachable states, and only one of them is "empty":
//   idle    — nobody asked yet
//   loading — the read is in flight
//   error   — the read failed (loaders also use timeout/quota/offline/forbidden; any of those is a failed read)
//   ready   — read, and either has rows or is genuinely empty
//
// Three of those four used to be written by hand, card by card, which is how a card ends up telling the reader
// «مفيش حاجة» when it only failed to read. A state with no data always names the control that moves it forward:
// a state line is not drawn without one, and the miss is reported to the console rather than to the reader.
export const CARD_STATES = ['idle', 'loading', 'error', 'ready']


const DEFAULTS = {
  idle: 'لسه ما اتحمّلش.',
  loading: 'جاري التحميل…',
  error: 'القراءة من الخادم فشلت.',
  ready: 'مفيش حاجة هنا لسه.'
}
// The defaults are drawn when a caller passes no text of its own (the idle and loading states
// usually pass ''), so they follow the dashboard language too: an English panel must not fall
// back to Arabic here. Wording matches the dictionary's own «Not loaded yet» / «Loading».
const DEFAULTS_EN = {
  idle: 'Not loaded yet.',
  loading: 'Loading…',
  error: 'Reading from the server failed.',
  ready: 'Nothing here yet.'
}

// The sentence a card draws for a state, or null when the card has data and draws its own content.
export function cardStateLine({ state = 'ready', empty = false, next = '', text = '', lang = 'ar' } = {}) {
  if (state === 'ready' && !empty) return null
  const known = CARD_STATES.includes(state)
  const kind = known ? state : 'error'
  const step = String(next || '').trim()
  const body = String(text || '').trim() || (lang === 'en' ? DEFAULTS_EN : DEFAULTS)[kind]
  // A read in flight already has its control pressed; pointing at it again is noise.
  const suffix = step && kind !== 'loading' ? ` ${step}` : ''
  return {
    kind,
    role: kind === 'loading' || kind === 'idle' || kind === 'ready' ? 'status' : 'alert',
    sentence: `${body}${suffix}`,
    missingNext: kind !== 'loading' && !step
  }
}
