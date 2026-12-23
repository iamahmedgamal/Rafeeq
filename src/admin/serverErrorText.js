// The server answers with a code next to its sentence. The sentence is Arabic, so an English dashboard printed Arabic
// inside an English shell; and the same failure reached the screen under three different wordings. The screen now
// translates the code, and the sentence is only the fallback for a code this build does not know yet (23 Dec 2026).
export const SERVER_ERROR_TEXT = {
  receipt_too_large: 'الإيصال أكبر من الحجم اللي بنقدر نحفظه. اقصّ الجزء اللي فيه التحويل أو صغّر الصورة وجرّب تاني.',
  receipt_invalid: 'ارفق صورة إيصال أو PDF صالح.',
  receipt_missing: 'ارفق صورة إيصال أو PDF صالح في حدود الحجم المسموح.',
  owner_only_refund: 'سحب الاشتراك أو تفعيله محتاج المالك.',
  owner_only_test_flag: 'تحويل الطلب بين تجريبي وحقيقي محتاج المالك.',
  code_too_short: 'الكود أقصر من الحد الأدنى المسموح.',
  legacy_short_code: 'الكود ده قديم وأقصر من ٨ حروف، فمش بيتصرف. اطلب من المالك كود جديد.',
  cron_secret_missing: 'سر الكرون مش مضبوط على السيرفر.',
  cron_secret_short: 'سر الكرون على السيرفر أقصر من ٢٤ حرف، فمفيش نداء كرون بيتقبل.',
  cron_secret_mismatch: 'سر الكرون مش متطابق.',
  cron_header_missing: 'الطلب من غير سر كرون.'
}

export function serverErrorText(code, at, fallback = '') {
  const ar = SERVER_ERROR_TEXT[String(code || '')]
  return ar ? at(ar) : fallback
}
