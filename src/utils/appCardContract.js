// The card contract the APP enforces, in one place.
//
// 29 Dec 2026: the studio's own `CARD_KINDS` and the app reader's list were two different lists wearing the same name.
// The studio accepted `hadith`; the app's reader does not, and it rejects the WHOLE document when it meets a kind it
// does not know - so a publish would have silently dropped the app back to its bundled rotation while the dashboard
// said the save went through. The numbers below are the app's, not the studio's, and the studio refuses a document the
// app would refuse, with the reason.
//
// 29 Dec 2026: the native reader merged `hadith` (Rafeeq-native b9157e13,
// `app/src/main/java/eg/rafeeq/app/cards/PublishedDailyCards.kt` KINDS), so the app accepts it and this list carries it.
// The same merge made the cap `FULL_BANK * 3` and made a bad row skip on its own instead of refusing the document; the
// cap follows, the skip does not - the studio still refuses a document the app would only partly accept, because a
// silent drop is the failure the contract exists to prevent.
export const APP_CARD_KINDS = Object.freeze(['devotional', 'information', 'family', 'community', 'product', 'promo', 'hadith'])

/** The card colours the app draws. Same four the studio offers. */
export const APP_CARD_PALETTES = Object.freeze(['nile', 'sand', 'sea', 'night'])

/** How many valid rows a document needs before the app takes it over from its bundled rotation. */
export const APP_BANK_MIN_DAYS = 365

/** The most rows a document may carry: the native reader's own safety ceiling, FULL_BANK (365) * 3 (b9157e13). */
export const APP_CARD_LIMIT = 1095

export const appCardKindOk = (kind) => APP_CARD_KINDS.includes(String(kind || ''))
export const appCardPaletteOk = (palette) => APP_CARD_PALETTES.includes(String(palette || ''))
