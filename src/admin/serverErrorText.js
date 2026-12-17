// A server error reaches a screen as a code, never as the server's own words (Ahmed, 17 Dec 2026). The Account
// deletion screen showed «Deletion queue not read: الخدمة غير متاحة على هذا الخادم» inside an English interface,
// because the refusal travelled up as text. api/account.js now sends `code` beside `error`: the code is what this
// map translates, and the old text stays only for builds already installed on a phone, which read `error` raw.
const TEXTS = {
  service_unavailable: { ar: 'الخدمة غير متاحة على هذا الخادم', en: 'The service is not available on this server' },
  sign_in_required: { ar: 'لازم تسجيل الدخول الأول', en: 'Sign in first' },
  unknown_action: { ar: 'الطلب مش معروف', en: 'Unknown request' },
  confirmation_required: { ar: 'الطلب محتاج تأكيد صريح', en: 'The request needs explicit confirmation' },
  invalid_uid: { ar: 'بيانات غير صالحة', en: 'Invalid details' },
  request_not_found: { ar: 'الطلب مش موجود', en: 'The request does not exist' },
  request_not_executable: { ar: 'الطلب مش قابل للتنفيذ دلوقتي', en: 'The request cannot be executed now' },
  request_not_cancellable: { ar: 'الطلب مش قابل للإلغاء دلوقتي', en: 'The request cannot be cancelled now' },
  preview_readonly: { ar: 'النسخة دي للقراءة بس', en: 'This build is read-only' },
  filter_review_required: { ar: 'المشاركة محتاجة مراجعة قبل ما تظهر', en: 'This post needs review before it appears' },
  http_error: { ar: 'الطلب ما نجحش', en: 'The request failed' },
}

// fallbackText is what an older server sent as `error`. It is used only when the Arabic interface is showing: an
// English screen must never print the server's Arabic words.
export function serverErrorText(lang, code, fallbackText = '') {
  const entry = code && TEXTS[code]
  if (entry) return lang === 'en' ? entry.en : entry.ar
  if (lang === 'en') return TEXTS.http_error.en
  return fallbackText || TEXTS.http_error.ar
}

export const SERVER_ERROR_CODES = Object.keys(TEXTS)

// Not every refusal is a server response: most admin screens write straight to Firestore, so a caught error is a
// client exception. Text this app wrote for a person is marked and kept; anything else (a Firebase error, a TypeError)
// is logged and replaced with a localized line, because its words are in no one's language and can be Arabic inside an
// English screen.
export class UserFacingError extends Error {
  constructor(message) { super(message); this.userFacing = true; this.name = 'UserFacingError' }
}
export function userFacing(message) { return new UserFacingError(message) }

// at is the screen's own translator. A validator in this app throws the Arabic key it wants shown, and at() turns it
// into the interface language; anything at() does not recognise is not ours and is replaced, not printed.
export function errorText(lang, error, fallbackAr, at) {
  if (error && error.userFacing && error.message) return error.message
  const message = error && error.message
  if (message && typeof at === 'function') {
    const translated = at(message)
    if (translated && translated !== message) return translated
  }
  if (error) console.error(error)
  return serverErrorText(lang, error && error.code, fallbackAr)
}
