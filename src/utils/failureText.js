// What a failure is allowed to say to a person.
//
// A `fetch` that cannot reach the server throws a browser string - "Failed to fetch", "Load failed",
// "NetworkError when attempting to fetch resource" - and showing that in an Arabic app leaves the user staring
// at English they cannot act on. The same goes for "undefined" and "Unknown error".
//
// The rule: a failure the person sees is a sentence in their language that says what happened and what to do
// next. A message the server wrote in Arabic is the most useful thing we have, so it is kept as it is.

const NETWORK = /failed to fetch|networkerror|network error|load failed|fetch failed|network request failed|net::err|err_internet|err_network|err_connection|timed? ?out|timeout|econn|socket|offline|dns/i
const NOTHING_USEFUL = /^$|^undefined$|^null$|\[object|unknown|غير معروف/i

export const OFFLINE_AR = 'ما قدرناش نوصل بالسيرفر. اتأكد من النت وجرّب تاني — مفيش حاجة اتسجلت.'
export const OFFLINE_EN = 'We could not reach the server. Check your connection and try again — nothing was saved.'

export function failureText(error, lang = 'ar', fallback = '') {
  const en = lang === 'en'
  const raw = String(error?.message ?? error ?? '').trim()
  if (NETWORK.test(raw)) return en ? OFFLINE_EN : OFFLINE_AR
  // The server speaks Arabic to the app; that sentence already says what happened.
  if (/[\u0600-\u06FF]/.test(raw)) return raw
  if (NOTHING_USEFUL.test(raw)) return fallback || (en ? 'Something went wrong and nothing was saved. Try again.' : 'حصل خطأ والطلب ما اتسجلش. جرّب تاني.')
  return fallback || (en ? 'It did not go through. Try again.' : 'العملية ما تمتش. جرّب تاني.')
}
