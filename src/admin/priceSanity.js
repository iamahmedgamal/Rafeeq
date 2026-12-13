// A longer plan that costs more than paying month by month is not a discount, it is a trap for whoever trusts the
// word «باقة». The screen showed 34.99 monthly beside 129 for three months and said nothing: 3 x 34.99 is 104.97, so
// the three-month plan was 24 pounds more expensive than three monthly payments. This does not block the save - a
// price can be deliberate - it makes the comparison visible where the numbers are typed.
const n = value => {
  const parsed = Number(String(value ?? '').replace(/,/g, '').trim())
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

const money = (value, currency) => `${value.toFixed(2)} ${currency}`

export function priceSanityWarnings(pricing = {}) {
  const out = []
  const pairs = [
    { currency: 'ج.م', monthly: 'monthlyEgp', quarterly: 'quarterlyEgp', yearly: 'yearlyEgp', label: 'InstaPay' },
    { currency: '$', monthly: 'monthlyUsd', quarterly: 'quarterlyUsd', yearly: 'yearlyUsd', label: 'PayPal' }
  ]
  for (const row of pairs) {
    const monthly = n(pricing[row.monthly])
    const quarterly = n(pricing[row.quarterly])
    const yearly = n(pricing[row.yearly])
    if (monthly && quarterly && quarterly > monthly * 3) {
      out.push(`${row.label}: باقة الـ3 شهور ${money(quarterly, row.currency)} أغلى من الدفع الشهري 3 مرات (${money(monthly * 3, row.currency)}).`)
    }
    if (monthly && yearly && yearly > monthly * 12) {
      out.push(`${row.label}: الباقة السنوية ${money(yearly, row.currency)} أغلى من الدفع الشهري 12 شهر (${money(monthly * 12, row.currency)}).`)
    }
    if (quarterly && yearly && yearly > quarterly * 4) {
      out.push(`${row.label}: الباقة السنوية ${money(yearly, row.currency)} أغلى من أربع باقات 3 شهور (${money(quarterly * 4, row.currency)}).`)
    }
  }
  return out
}
