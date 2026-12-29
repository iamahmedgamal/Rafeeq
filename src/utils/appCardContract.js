// The card contract the APP enforces, in one place.
//
// 29 Dec 2026: the studio's own `CARD_KINDS` and the app reader's list were two different lists wearing the same name.
// The studio accepted `hadith`; the app's reader does not, and it rejects the WHOLE document when it meets a kind it
// does not know - so a publish would have silently dropped the app back to its bundled rotation while the dashboard
// said the save went through. The numbers below are the app's, not the studio's, and the studio refuses a document the
// app would refuse, with the reason.
//
// `hadith` is deliberately absent: the native reader has to accept it first. When it does, the line below is the one
// place that changes, and `tests/cardStudioAppContract20261229.test.mjs` pins this list to the native source so the two
// cannot drift again.
export const APP_CARD_KINDS = Object.freeze(['devotional', 'information', 'family', 'community', 'product', 'promo'])

/** The card colours the app draws. Same four the studio offers. */
export const APP_CARD_PALETTES = Object.freeze(['nile', 'sand', 'sea', 'night'])

/** How many valid rows a document needs before the app takes it over from its bundled rotation. */
export const APP_BANK_MIN_DAYS = 365

/** The most rows a document may carry (the studio's own ceiling; Firestore's 1 MiB is the real one). */
export const APP_CARD_LIMIT = 400

export const appCardKindOk = (kind) => APP_CARD_KINDS.includes(String(kind || ''))
export const appCardPaletteOk = (palette) => APP_CARD_PALETTES.includes(String(palette || ''))
