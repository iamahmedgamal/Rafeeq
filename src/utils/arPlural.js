// Arabic counted nouns: 1 and 2 use their own forms, 3 to 10 the plural, 11 and up the singular accusative,
// and the last two digits decide (103 counts like 3, 117 like 17).
//
// The rule lives in arabicCount.js. This file used to carry a second copy of it, which is how «11 دوا» and
// «11 دواء» could both be on a screen at once. arCount is now a thin wrapper kept for the screens that already
// import it: the forms come from countForms() there, and a table written inline fails in tests.
import { arabicCount, countForms } from './arabicCount.js'

export function arCount(n, forms) {
  return arabicCount(n, forms, { dropDigitForOneTwo: true })
}

export const MEMBERS_FORMS = countForms({ zero: 'لا أفراد', one: 'فرد واحد', two: 'فردان', few: 'أفراد', many: 'فردًا' })
export const PRODUCT_RECORD_FORMS = countForms({ zero: 'لا منتجات مسجّلة', one: 'منتج واحد مسجّل', two: 'منتجان مسجّلان', few: 'منتجات مسجّلة', many: 'منتجًا مسجّلًا' })

export const REQUEST_TYPES_FORMS = countForms({ one: 'نوع طلب واحد', two: 'نوعان', few: 'أنواع من الطلبات', many: 'نوعًا' })
