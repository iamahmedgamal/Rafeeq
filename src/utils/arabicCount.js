// A count in Arabic carries the noun with it: 3–10 take the plural («6 خطوط»), 11 and above take the
// singular accusative («17 خطًا»), and 1 and 2 have their own words. A bare «{n} خط» prints «17 خط» on
// every heading, which is not how the number is written. Every count on the transit screen goes through
// this one function so the number and the noun cannot drift apart.
const FORMS = {
  line: { one: 'خط', two: 'خطين', few: 'خطوط', many: 'خطًا' },
  station: { one: 'محطة', two: 'محطتين', few: 'محطات', many: 'محطة' },
  record: { one: 'سجل', two: 'سجلين', few: 'سجلات', many: 'سجلًا' },
}

export const LINE_COUNT = FORMS.line
export const STATION_COUNT = FORMS.station
export const RECORD_COUNT = FORMS.record

// The last two digits decide the form: 103 counts like 3, 117 like 17, and 100 or 101 like 1.
export function arabicCount(n, forms) {
  const count = Number.isFinite(Number(n)) ? Math.abs(Math.trunc(Number(n))) : 0
  const hundred = count % 100
  const noun =
    count === 1 ? forms.one
      : count === 2 ? forms.two
        : hundred >= 3 && hundred <= 10 ? forms.few
          : hundred >= 11 ? forms.many
            : forms.one
  return `${count} ${noun}`
}
