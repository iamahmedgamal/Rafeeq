// بطاقات بتتحسب من بيانات المستخدم نفسه على الجهاز. مفيش رقم منشور بيتكتب هنا كأنه معلن: كل رقم جاي من
// صف محفوظ، والبطاقة بتقول تاريخ الصف. ولو الصف مش موجود البطاقة ما بتطلعش خالص، بدل ما تطلع فاضية.
const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim()
const amount = value => {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? String(Math.round(n * 100) / 100) : ''
}
const dayOf = value => {
  const text = String(value || '')
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : ''
}
// الصفوف المحفوظة بتشيل وقتها في الـid (m_1723…، tr_1723…)، فتاريخ الصف بيطلع منه مش من التخمين.
const stampOf = row => {
  const n = Number(String(row?.id || '').replace(/^[a-z]+_/, ''))
  return Number.isFinite(n) && n > 1000000000000 ? new Date(n).toISOString().slice(0, 10) : dayOf(row?.at)
}
const personal = (id, title, body, verifiedOn, palette) => ({
  id, title, body, kind: 'personal', source: '', sourceName: 'بياناتك',
  attribution: `من بياناتك على الجهاز · قراءة ${verifiedOn}`, verifiedOn, palette
})

// آخر شهر محفوظ في سجل المصاريف: الشهر اللي المستخدم سجّله بنفسه.
export function budgetCard(history) {
  const rows = (Array.isArray(history) ? history : []).filter(row => amount(row?.total))
  const row = rows[0]
  if (!row) return null
  const total = amount(row.total)
  const month = clean(row.month) || 'الشهر المسجّل'
  const on = stampOf(row)
  if (!on) return null
  return personal('me-budget-month', 'مصروف الشهر اللي سجّلته', `${month}: ${total} ج.م إجمالي الشهر المسجّل في حاسبتك.`, on, 'sand')
}

// مشاوير الشهر ده من سجل المواصلات: عدد المشاوير وتكلفتهم، ولو مفيش ولا مشوار ما بتطلعش.
export function transitCard(logs, today) {
  const rows = (Array.isArray(logs) ? logs : []).filter(row => dayOf(row?.at) && Number(row?.cost) >= 0)
  if (!rows.length) return null
  const month = dayOf(today).slice(0, 7)
  const inMonth = rows.filter(row => dayOf(row.at).slice(0, 7) === month)
  if (!inMonth.length) return null
  const cost = inMonth.reduce((sum, row) => sum + (Number(row.cost) || 0), 0)
  const on = dayOf(inMonth.map(row => dayOf(row.at)).sort().pop())
  if (!on) return null
  return personal('me-transit-month', 'مشاويرك الشهر ده', `${inMonth.length} مشوار في ${MONTHS_AR[Number(month.slice(5, 7)) - 1] || 'الشهر'} بتكلفة ${amount(cost) || '0'} ج.م من سجل مشاويرك.`, on, 'sea')
}

// أقرب هدف ليه تاريخ: البطاقة بتحسب فاضل كام يوم من تاريخ الهدف المحفوظ.
export function goalCard(goals, today) {
  const rows = (Array.isArray(goals) ? goals : []).filter(goal => clean(goal?.title) && dayOf(goal?.due))
  if (!rows.length) return null
  const from = dayOf(today)
  if (!from) return null
  const ahead = rows
    .map(goal => ({ goal, days: Math.round((Date.parse(dayOf(goal.due)) - Date.parse(from)) / 86400000) }))
    .filter(row => Number.isFinite(row.days) && row.days >= 0)
    .sort((a, b) => a.days - b.days)
  const next = ahead[0]
  if (!next) return null
  const when = next.days === 0 ? 'النهاردة' : next.days === 1 ? 'بكرة' : `فاضل ${next.days} يوم`
  return personal('me-goal-due', clean(next.goal.title).slice(0, 60), `هدفك المحفوظ: ${when} (${dayOf(next.goal.due)}).`, from, 'nile')
}

export function personalCards(data = {}, today) {
  const from = dayOf(today)
  return [budgetCard(data.budget), transitCard(data.transit, from), goalCard(data.goals, from)].filter(Boolean)
}

// القراءة من الجهاز نفسها: نفس المفاتيح اللي الشاشات بتكتب فيها، ومفيش أي شبكة.
export function readPersonalCards(today) {
  if (typeof localStorage === 'undefined') return []
  const read = (key, fallback) => {
    try {
      const value = JSON.parse(localStorage.getItem(key) || 'null')
      return value ?? fallback
    } catch { return fallback }
  }
  return personalCards({
    budget: read('rfq_household_budget_history', []),
    transit: read('rfq_transit_expense_log', []),
    goals: read('rafeeq_life_goals_v1', [])
  }, today)
}
