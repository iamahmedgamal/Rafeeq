// Every way Google sign-in can end badly, each in its own words.
//
// The old mapping answered almost every failure with «تعذر تسجيل الدخول بجوجل. حاول مرة أخرى.»
// and answered a closed popup with nothing at all, so a blocked popup, a dropped connection, a
// half-configured build and a user who simply changed their mind all looked the same on screen.
// A user reading that cannot tell whether to retry, allow something, or stop. So each cause gets
// its own sentence, and the raw code travels with it for whoever has to diagnose it later.
//
// No imports here on purpose: this is the part of the sign-in that can be tested on its own.
export const GOOGLE_SIGN_IN_CAUSES = [
  {
    cause: 'cancelled-popup-request',
    re: /cancelled-popup-request/i,
    text: 'فيه محاولة دخول تانية شغّالة. استنى لحظة وجرّب تاني.',
  },
  {
    cause: 'popup-closed-by-user',
    re: /popup-closed-by-user|closed-by-user/i,
    text: 'اتقفلت نافذة جوجل قبل ما الدخول يكمل. جرّب تاني لما تكون جاهز.',
  },
  {
    cause: 'popup-blocked',
    re: /popup-blocked/i,
    text: 'المتصفح منع نافذة جوجل. اسمح بالنوافذ المنبثقة لرفيق من إعدادات المتصفح، وجرّب تاني.',
  },
  {
    cause: 'unauthorized-domain',
    re: /unauthorized-domain/i,
    text: 'الدخول بجوجل مش مسموح من الصفحة دي. افتح رفيق من التطبيق وجرّب من هناك.',
  },
  {
    cause: 'environment-unsupported',
    re: /operation-not-supported-in-this-environment|web-storage-unsupported|iframe/i,
    text: 'المتصفح ده مش بيسمح بالدخول بجوجل من هنا. افتح رفيق من التطبيق أو من متصفح تاني.',
  },
  {
    cause: 'network',
    re: /network-request-failed|network|offline|timeout/i,
    text: 'مفيش اتصال بالإنترنت. اتأكد من الشبكة وجرّب تاني.',
  },
  {
    cause: 'native-sign-in-unavailable',
    re: /native-sign-in-unavailable/i,
    text: 'الدخول بجوجل مش متفعّل في النسخة دي من التطبيق. نزّل آخر تحديث من رفيق وجرّب تاني.',
  },
  {
    cause: 'missing-id-token',
    re: /missing-id-token/i,
    text: 'جوجل رد من غير بيانات دخول. اقفل التطبيق وافتحه وجرّب تاني.',
  },
  {
    cause: 'developer-error',
    re: /ApiException:\s*10\b|DEVELOPER_ERROR|developer_error|12500/i,
    text: 'الدخول بجوجل مش مضبوط على النسخة دي من التطبيق. نزّل آخر تحديث من رفيق؛ ولو لسه بيحصل، كلّمنا.',
  },
  {
    cause: 'credential-already-in-use',
    re: /credential-already-in-use|email-already-in-use|account-exists-with-different-credential/i,
    text: 'الحساب ده متسجّل قبل كده بطريقة تانية. سجّل الدخول بنفس الطريقة اللي استخدمتها أول مرة.',
  },
]

export const GOOGLE_SIGN_IN_FALLBACK =
  'تعذر تسجيل الدخول بجوجل. اقفل التطبيق وافتحه وجرّب تاني؛ ولو فضل كده، كلّمنا.'

const haystack = e => `${e?.code || ''} ${e?.message || ''}`

// The cause, for the line under the message and for anything that has to branch on it.
export const googleErrorCause = e => {
  const m = haystack(e)
  const hit = GOOGLE_SIGN_IN_CAUSES.find(c => c.re.test(m))
  return hit ? hit.cause : 'unknown'
}

export const googleErrorText = e => {
  const m = haystack(e)
  const hit = GOOGLE_SIGN_IN_CAUSES.find(c => c.re.test(m))
  return hit ? hit.text : GOOGLE_SIGN_IN_FALLBACK
}

// The code is for whoever debugs this, not for the person signing in: an identifier on the screen is
// something nobody can act on, and it makes the app look unfinished. It goes to the console, where a
// report or a remote log can pick it up, and the screen keeps only the sentence.
export const logGoogleSignInFailure = e => {
  try {
    console.warn('[rafeeq/google-sign-in]', googleErrorCause(e), googleErrorDetail(e), String(e?.message || '').slice(0, 200))
  } catch {}
}

// The raw code, for whoever reads a report. Never rendered on a screen.
export const googleErrorDetail = e => {
  const code = String(e?.code || '').trim()
  if (code) return code
  const cause = googleErrorCause(e)
  return cause === 'unknown' ? 'no-code' : cause
}
