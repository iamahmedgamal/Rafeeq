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
  // 25 Dec 2026: the generic 500 now carries a code. It was prose only, so an English screen had nothing to translate
  // and the person read a server sentence in an English interface (or a bare generic line).
  server_error: { ar: 'حصل خطأ في الخادم، حاول مرة أخرى', en: 'Something went wrong on the server. Try again.' },
  sync_schools_failed: { ar: 'المزامنة ما كملتش، جرّب تاني.', en: 'The sync did not finish. Try again.' },
  // 25 Dec 2026: a suggestion has a ceiling per member and a ceiling for the queue. Both answer with a code so the
  // English screen says what happened instead of a silent failure.
  product_suggest_daily_limit: { ar: 'وصلت للحد اليومي من اقتراح المنتجات (١٠ في اليوم). جرّب تاني بكرة.', en: 'You have reached the daily limit of product suggestions (10 a day). Try again tomorrow.' },
  product_suggest_queue_full: { ar: 'الاقتراحات المستنية المراجعة كتير النهارده. جرّب تاني بكرة.', en: 'The review queue is full for today. Try again tomorrow.' },
  product_suggest_limit_unavailable: { ar: 'مش قادرين نتأكد من حد الاقتراحات دلوقتي. جرّب تاني بعد شوية.', en: 'We could not check the suggestion limit right now. Try again in a bit.' },
  // 23 Dec 2026: the stop-decision path and the AI run path answer with codes now, so an English dashboard does not
  // print the server's Arabic and the panel says which of the refusals happened.
  stop_id_required: { ar: 'معرّف اقتراح الموقف مطلوب', en: 'A stop suggestion id is required' },
  stop_status_invalid: { ar: 'حالة قرار الموقف غير صالحة', en: 'That is not a valid stop decision' },
  stop_not_found: { ar: 'اقتراح الموقف غير موجود', en: 'That stop suggestion does not exist' },
  stop_already_decided: { ar: 'اقتراح الموقف ده اتقفل خلاص. حدّث القائمة.', en: 'This stop suggestion is already closed. Refresh the list.' },
  stop_decision_conflict: { ar: 'تعذر حفظ قرار اقتراح الموقف بسبب تعارض لحظي.', en: 'The stop decision could not be saved because of a momentary conflict.' },
  tips_not_saved: { ar: 'تعذر حفظ النصائح المولّدة في قاعدة البيانات، ومفيش نصيحة اتسجلت.', en: 'The generated tips could not be saved, and none was recorded.' },
  tips_not_audited: { ar: 'النصائح اتحفظت، لكن العملية نفسها ما اتسجلتش في سجل التدقيق، فالنتيجة مش موثّقة.', en: 'The tips were saved, but the run itself was not written to the audit log, so it is not documented.' },
  audit_unavailable: { ar: 'تعذر تسجيل العملية في سجل التدقيق؛ تم حجب العرض.', en: 'The action could not be recorded in the audit log, so it was blocked.' },
  // 22 Dec 2026: two refusals still travelled as Arabic prose, so an English screen printed Arabic. They are codes now,
  // and the screens that show them translate through this map.
  ai_conversations_delete_failed: { ar: 'ماقدرناش نمسح المحادثات من السيرفر دلوقتي. جرّب تاني.', en: 'Could not delete the saved conversations on the server. Try again.' },
  community_account_state_unavailable: { ar: 'تعذر التحقق من حالة الحساب.', en: 'Could not check the account state.' },
  community_account_banned: { ar: 'تم إيقاف هذا الحساب من المجتمع.', en: 'This account is suspended from the community.' },
  idempotency_key_required: { ar: 'كل إرسال لازم يكون معاه مفتاح يمنع التكرار.', en: 'Every send needs a key that prevents duplicates.' },
  idempotency_key_invalid: { ar: 'مفتاح منع التكرار غير صالح.', en: 'That duplicate-prevention key is not valid.' },
  idempotency_unavailable: { ar: 'مش عرفنا نسجل هوية الإرسال، فمفيش إرسال.', en: 'The send could not be recorded, so nothing was sent.' },
  // 23 Dec 2026: the money path's own refusals carried no code, so an English dashboard printed the server's Arabic
  // sentence. Each one now names itself here and the screen translates it.
  receipt_too_large: { ar: 'الإيصال أكبر من الحجم اللي بنقدر نحفظه. اقصّ الجزء اللي فيه التحويل أو صغّر الصورة وجرّب تاني.', en: 'The receipt is larger than we can store. Crop it to the transfer part, or shrink the image, and try again.' },
  receipt_invalid: { ar: 'ارفق صورة إيصال أو PDF صالح.', en: 'Attach a valid receipt image or PDF.' },
  receipt_missing: { ar: 'ارفق صورة إيصال أو PDF صالح في حدود الحجم المسموح.', en: 'Attach a valid receipt image or PDF within the allowed size.' },
  owner_only_refund: { ar: 'سحب الاشتراك أو تفعيله محتاج المالك.', en: 'Taking the subscription back or activating it needs the owner' },
  owner_only_settle: { ar: 'تسوية الطلب كمكتمل محتاجة المالك.', en: 'Settling a request as completed needs the owner' },
  owner_only_test_flag: { ar: 'تحويل الطلب بين تجريبي وحقيقي محتاج المالك.', en: 'Moving a request between test and real needs the owner' },
  owner_only_code_status: { ar: 'إيقاف أو إلغاء كود مستخدم بيحتاج المالك.', en: 'Pausing or cancelling a promo code needs the owner' },
  code_too_short: { ar: 'الكود أقصر من الحد الأدنى المسموح.', en: 'The code is shorter than the minimum.' },
  legacy_short_code: { ar: 'الكود ده قديم وأقصر من ٨ حروف، فمش بيتصرف. اطلب من المالك كود جديد.', en: 'This code is older than the eight-character floor, so it cannot be redeemed. Ask the owner for a new one.' },
  cron_secret_missing: { ar: 'سر الكرون مش مضبوط على السيرفر.', en: 'The cron secret is not set on the server.' },
  cron_secret_short: { ar: 'سر الكرون على السيرفر أقصر من ٢٤ حرف، فمفيش نداء كرون بيتقبل.', en: 'The server cron secret is shorter than 24 characters, so no cron call can pass.' },
  cron_secret_mismatch: { ar: 'سر الكرون مش متطابق.', en: 'The cron secret does not match.' },
  cron_header_missing: { ar: 'الطلب من غير سر كرون.', en: 'The request carried no cron secret.' },
  // 24 Dec 2026: creating a family answered with the upstream Firestore text, which can name a document path or a
  // field. The client gets this sentence; the upstream text stays in the log.
  family_create_failed: { ar: 'تعذر إنشاء الأسرة. جرّب تاني.', en: 'Could not create the family. Try again.' },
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
