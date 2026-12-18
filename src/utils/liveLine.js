// The one line the prayer card carries: what is true about today, and nothing else.
//
// The card has room for one short line in a fixed box (326x20dp, nowrap — home v5, 13 Dec), so this module answers
// in the shape that box needs: `title` is the occasion itself, drawn in gold, and `detail` is a short second clause
// the card prints only when it fits. `full`/`fullDetail` are the same thing as a sentence, for the prayer screen
// that has the width for it. One resolver, two lengths — so the card and the screen can never say two different
// things about one day.
//
// Every line it can return is either the fasting rule the app already had (utils/worshipHelpers.js, handed in as
// `fasting` so the rules are not written twice) or an occasion an announced month settles (utils/occasions.js).
// Nothing is invented: a day Egypt's announcement has not settled never names an occasion at all, and a fast
// suggested on a could-be Eid is a sin rather than a missed reminder.
//
// The order is what a person would want to know first:
//   1. the occasion of the day itself (Eid, Arafah, Ramadan's first day, Mawlid, the Hijri new year)
//   2. a national occasion today (the Labour Ministry's list, with the decree caveat)
//   3. the fast that today or tonight is about (Monday/Thursday, the white days, the hedge at a month edge)
//   4. the occasion tomorrow, so an Eid or a fast is not a surprise («غدًا يوم عرفة»)
//   5. Friday, in the same words the Friday notification uses
import { occasionsOn, nationalOccasionOn } from './occasions.js'

// The same sentence notificationPrefs sends on a Friday («جمعة مباركة · لا تنسَ سورة الكهف»). Held here as two
// clauses so the card can draw the first in gold and the second in white, and a test keeps the words identical.
export const FRIDAY_KAHF_OCCASION = 'جمعة مباركة'
export const FRIDAY_KAHF_CLAUSE = 'لا تنسَ سورة الكهف'
export const FRIDAY_KAHF_LINE = `${FRIDAY_KAHF_OCCASION} · ${FRIDAY_KAHF_CLAUSE}`

const AR_WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']

export function weekdayOfKey(dateKey) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || ''))
  if (!m) return -1
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay()
}

// A reminder written for the prayer screen can be too long for the card's box: «غدًا بداية الأيام البيض (13 هجرياً)»
// is 35 characters, and the box holds about 32 before it clips (measured on the 390dp frame). Its own parenthetical
// is the natural second clause, so the card takes the words before the bracket as the occasion and the bracket as
// the clause, and the sentence on the prayer screen is untouched.
function cardPairFor(title, detail) {
  const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(String(title || ''))
  if (!m || !m[1].trim()) return { card: String(title || ''), cardDetail: String(detail || '') }
  return { card: m[1].trim(), cardDetail: m[2].trim() }
}

// The line for one day. Null when the day has nothing worth saying, which is most days: an ordinary Wednesday
// says nothing rather than filling the slot with decoration.
export function liveLineForDay({
  dateKey = '',
  hijri = '',
  resolved = false,
  hijriSource = '',
  tomorrowHijri = '',
  tomorrowResolved = false,
  fasting = null,
  holidays = null
} = {}) {
  // 1. The occasion of the day. Only a settled day has one: the Hijri date on an unsettled day is the calculated
  //    calendar, and the calculated calendar can be a day out exactly where it matters.
  if (resolved) {
    const [occasion] = occasionsOn(hijri)
    if (occasion) {
      return {
        key: `occasion-${occasion.key}-${dateKey}`,
        kind: occasion.kind,
        title: occasion.card,
        detail: occasion.cardDetail || '',
        full: occasion.line,
        fullDetail: occasion.detail || '',
        source: hijriSource || '',
        occasion: occasion.name
      }
    }
  }
  // 2. A national occasion today. The day off is the cabinet's to confirm, so the sentence says so rather than
  //    printing «إجازة» over a date a decree has not set yet.
  const national = nationalOccasionOn(dateKey, holidays)
  if (national) {
    return {
      key: `holiday-${dateKey}`,
      kind: 'holiday',
      title: national.name,
      detail: national.closes === 'confirmed' ? 'إجازة مؤكدة' : 'الإجازة بقرار',
      full: `النهارده ${national.name}`,
      fullDetail: national.closes === 'confirmed' ? 'الإجازة مؤكدة بقرار.' : 'الإجازة بتتأكد بقرار مجلس الوزراء.',
      source: national.contentSource?.url || '',
      occasion: national.name
    }
  }
  // 3. The fasting rule the app already had, passed in so this module never restates it.
  if (fasting) {
    const { card, cardDetail } = cardPairFor(fasting.title || '', fasting.detail || '')
    return {
      key: `fasting-${fasting.kind || 'fast'}-${dateKey}`,
      kind: fasting.kind || 'fast',
      title: card,
      detail: cardDetail,
      full: fasting.title || '',
      fullDetail: fasting.detail || '',
      source: ''
    }
  }
  // 4. Tomorrow's occasion, named the evening before. The fasting rule above already covers Monday, Thursday and
  //    the white days from the day before; this covers the ones it cannot know (Arafah, Ashura, the first of
  //    Ramadan) and the Eid that ends a month.
  if (tomorrowResolved) {
    const [occasion] = occasionsOn(tomorrowHijri)
    if (occasion && occasion.tomorrow) {
      const line = `غدًا ${occasion.tomorrow}`
      return {
        key: `tomorrow-${occasion.key}-${dateKey}`,
        kind: occasion.kind,
        title: line,
        detail: occasion.tomorrowDetail || '',
        full: line,
        fullDetail: occasion.tomorrowDetail || '',
        source: '',
        occasion: occasion.name
      }
    }
  }
  // 5. Friday, in the words the Friday notification already sends.
  if (weekdayOfKey(dateKey) === 5) {
    return {
      key: `friday-kahf-${dateKey}`,
      kind: 'friday',
      title: FRIDAY_KAHF_OCCASION,
      detail: FRIDAY_KAHF_CLAUSE,
      full: FRIDAY_KAHF_LINE,
      fullDetail: 'نور ما بين الجمعتين.',
      source: ''
    }
  }
  return null
}

// The weekday name the line would use if a screen wants to say which day it is talking about, so the wording of a
// weekday lives in one place as well.
export function arabicWeekday(dateKey) {
  const day = weekdayOfKey(dateKey)
  return day < 0 ? '' : AR_WEEKDAYS[day]
}
