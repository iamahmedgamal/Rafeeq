// A count in Arabic carries the noun with it: 3–10 take the plural («6 خطوط»), 11 and above take the
// singular accusative («17 خطًا»), and 1 and 2 have their own words. A bare «{n} خط» prints «17 خط» on
// every heading, which is not how the number is written. Every count in the app goes through this one
// function so the number and the noun cannot drift apart.

// A form table is the only thing a count needs, and it has to come from here. countForms brands the table, so a
// literal written inline at a call site fails in tests instead of quietly becoming a second Arabic grammar rule.
const FORM_BRAND = Symbol.for('rafeeq.countForms')
const FORM_KEYS = ['zero', 'one', 'two', 'few', 'many']
export function countForms(forms) {
  const table = {}
  for (const key of FORM_KEYS) {
    if (forms?.[key]) table[key] = forms[key]
  }
  Object.defineProperty(table, FORM_BRAND, { value: true })
  return Object.freeze(table)
}
export const isCountForms = (forms) => Boolean(forms && forms[FORM_BRAND])

// node --test runs every file in a child process that carries NODE_TEST_CONTEXT; the browser build has no
// process at all, so this is false there and the guard costs a screen nothing.
const IN_TESTS = typeof process !== 'undefined' && !!process.env
  && (!!process.env.NODE_TEST_CONTEXT || process.env.NODE_ENV === 'test')

const FORMS = {
  line: countForms({ one: 'خط', two: 'خطين', few: 'خطوط', many: 'خطًا' }),
  station: countForms({ one: 'محطة', two: 'محطتين', few: 'محطات', many: 'محطة' }),
  record: countForms({ one: 'سجل', two: 'سجلين', few: 'سجلات', many: 'سجلًا' }),
  trip: countForms({ one: 'رحلة', two: 'رحلتين', few: 'رحلات', many: 'رحلة' }),
  between: countForms({ one: 'محطة بينية', two: 'محطتين بينيتين', few: 'محطات بينية', many: 'محطة بينية' }),
  reminder: countForms({ one: 'تذكير', two: 'تذكيرين', few: 'تذكيرات', many: 'تذكيرًا' }),
  dose: countForms({ one: 'جرعة', two: 'جرعتين', few: 'جرعات', many: 'جرعة' }),
  day: countForms({ one: 'يوم', two: 'يومين', few: 'أيام', many: 'يومًا' }),
  hour: countForms({ one: 'ساعة', two: 'ساعتين', few: 'ساعات', many: 'ساعة' }),
  child: countForms({ one: 'طفل نشط', two: 'طفلين نشطين', few: 'أطفال نشطين', many: 'طفلًا نشطًا' }),
  mission: countForms({ one: 'بعثة', two: 'بعثتين', few: 'بعثات', many: 'بعثة' }),
  interchange: countForms({ one: 'تبديل', two: 'تبديلين', few: 'تبديلات', many: 'تبديلًا' }),
  comment: countForms({ one: 'تعليق', two: 'تعليقين', few: 'تعليقات', many: 'تعليقًا' }),
  page: countForms({ one: 'صفحة محفوظة', two: 'صفحتين محفوظتين', few: 'صفحات محفوظة', many: 'صفحة محفوظة' }),
  schedule: countForms({ one: 'جدول دواء نشط', two: 'جدولين دواء نشطين', few: 'جداول دواء نشطة', many: 'جدول دواء نشط' }),
  minute: countForms({ one: 'دقيقة', two: 'دقيقتين', few: 'دقايق', many: 'دقيقة' }),
  med: countForms({ one: 'دواء واحد', two: 'دواءين', few: 'أدوية', many: 'دواء' }),
  expense: countForms({ one: 'مصروف واحد', two: 'مصروفين', few: 'مصروفات', many: 'مصروف' }),
  familyRecord: countForms({ one: 'سجل عيلي واحد', two: 'سجلين عيليين', few: 'سجلات عيلية', many: 'سجلًا عيليًا' }),
  khatmaDay: countForms({ one: 'يوم ختمة واحد', two: 'يومين ختمة', few: 'أيام ختمة', many: 'يوم ختمة' }),
  member: countForms({ zero: 'لا أفراد', one: 'فرد واحد', two: 'فردان', few: 'أفراد', many: 'فردًا' }),
  requestType: countForms({ one: 'نوع طلب واحد', two: 'نوعان', few: 'أنواع من الطلبات', many: 'نوعًا' }),
  unpublishedTrip: countForms({ one: 'مشوار واحد رسومه مش معلنة', two: 'مشوارين رسومهم مش معلنة', few: 'مشاوير رسومها مش معلنة', many: 'مشوار رسومها مش معلنة' }),
  requiredTrip: countForms({ one: 'مشوار واحد', two: 'مشوارين', few: 'مشاوير', many: 'مشوار' }),
}

export const LINE_COUNT = FORMS.line
export const STATION_COUNT = FORMS.station
export const RECORD_COUNT = FORMS.record
export const TRIP_COUNT = FORMS.trip
export const BETWEEN_COUNT = FORMS.between
export const REMINDER_COUNT = FORMS.reminder
export const DOSE_COUNT = FORMS.dose
export const DAY_COUNT = FORMS.day
export const HOUR_COUNT = FORMS.hour
export const CHILD_COUNT = FORMS.child
export const MISSION_COUNT = FORMS.mission
export const INTERCHANGE_COUNT = FORMS.interchange
export const COMMENT_COUNT = FORMS.comment
export const PAGE_COUNT = FORMS.page
export const SCHEDULE_COUNT = FORMS.schedule
export const MINUTE_COUNT = FORMS.minute
export const MED_COUNT = FORMS.med
export const EXPENSE_COUNT = FORMS.expense
export const FAMILY_RECORD_COUNT = FORMS.familyRecord
export const KHATMA_DAY_COUNT = FORMS.khatmaDay
export const MEMBER_COUNT = FORMS.member
export const REQUEST_TYPE_COUNT = FORMS.requestType
export const UNPUBLISHED_TRIP_COUNT = FORMS.unpublishedTrip
export const REQUIRED_TRIP_COUNT = FORMS.requiredTrip

// The last two digits decide the form: 103 counts like 3, 117 like 17, and 100 or 101 like 1. Zero has no noun of
// its own in most tables, so it borrows the plural and keeps the digit («0 خطوط»), which is how a count of nothing
// is written.
// A dual is the one place a sentence usually drops the number: «كل ساعتين» is what a person says, «كل 2 ساعتين» is
// what a grammar table says. Callers that read as speech pass dropDigitForOneTwo; callers that print a value beside
// other values (a badge, a card, a list of counts) keep the digit so the column stays consistent.
// English has no count grammar: the same noun covers every number. Screens that print a count in both languages call
// this instead of arabicCount, so an English shell can no longer show «3 محطات» built on the fly (23 Dec 2026).
export function countIn(lang, n, forms, en = {}) {
  if (!String(lang || 'ar').toLowerCase().startsWith('en')) return arabicCount(n, forms)
  const count = Number.isFinite(Number(n)) ? Math.abs(Math.trunc(Number(n))) : 0
  const noun = count === 1 ? (en.one || en.many || '') : (en.many || en.one || '')
  return `${count} ${noun}`.trim()
}

export function arabicCount(n, forms, { dropDigitForOneTwo = false } = {}) {
  if (IN_TESTS && !isCountForms(forms)) {
    throw new Error('arabicCount: pass a table from countForms() — an inline form literal is a second grammar rule')
  }
  const count = Number.isFinite(Number(n)) ? Math.abs(Math.trunc(Number(n))) : 0
  if (count === 0) return forms.zero || ('0 ' + forms.many)
  const hundred = count % 100
  const noun =
    count === 1 ? forms.one
      : count === 2 ? forms.two
        : hundred >= 3 && hundred <= 10 ? forms.few
          : hundred >= 11 ? forms.many
            : forms.one
  if (dropDigitForOneTwo && (count === 1 || count === 2)) return noun
  return `${count} ${noun}`
}
