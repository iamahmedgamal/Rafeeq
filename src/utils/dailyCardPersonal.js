// بطاقات بتتحسب من بيانات المستخدم نفسه على الجهاز. مفيش رقم منشور بيتكتب هنا كأنه معلن: كل رقم جاي من
// صف محفوظ، والبطاقة بتقول تاريخ الصف. ولو الصف مش موجود البطاقة ما بتطلعش خالص، بدل ما تطلع فاضية.
import { missingTripDocs } from './tripPapers.js'
import { loadGoals } from './goalsStore.js'

// العربي مش بيقول «3 مشوار»: واحد، اتنين، من 3 لـ10، وبعد كده مفرد.
const count = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`)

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
  attribution: `من بياناتك على الجهاز · تاريخ القراءة: ${verifiedOn}`, verifiedOn, palette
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
  return personal('me-budget-month', 'مصروف الشهر اللي سجّلته', `${month} — ${total} ج.م إجمالي الشهر المسجّل في حاسبتك.`, on, 'sand')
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
  return personal('me-transit-month', 'مشاويرك الشهر ده', `${count(inMonth.length, 'مشوار واحد', 'مشوارين', 'مشاوير', 'مشوار')} في ${MONTHS_AR[Number(month.slice(5, 7)) - 1] || 'الشهر'} بتكلفة ${amount(cost) || '0'} ج.م من سجل مشاويرك.`, on, 'sea')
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
  const when = next.days === 0 ? 'النهاردة' : next.days === 1 ? 'بكرة' : `فاضل ${count(next.days, 'يوم', 'يومين', 'أيام', 'يوم')}`
  // عنوان الكارت ثابت وقارئه بيفهمه في نص ثانية، واسم الهدف نفسه بيفتح السطر — الاسم اللي المستخدم كتبه
  // ما بيتغيّرش، بس ما يبقاش هو عنوان الكارت لوحده.
  return personal('me-goal-due', 'هدفك القريب', `${clean(next.goal.title).slice(0, 60)}: ${when} (${dayOf(next.goal.due)}).`, from, 'nile')
}

// ورق ناقص في مشوار محفوظ: أقوى بطاقة، لأنها بتربط ورقة رسمية بمشوار المستخدم نفسه. لو أوراقه كلها
// جاهزة أو مفيش مشاوير محفوظة ما بتطلعش — مش بنقوله «ناقص» وهو مش ناقص.
export function tripPapersCard(rows, docHave, today) {
  const on = dayOf(today)
  if (!on || !Array.isArray(rows) || !rows.length) return null
  const { missing, rows: trips } = missingTripDocs(rows, docHave)
  const names = Object.keys(missing)
  if (!names.length) return null
  const services = [...new Set(names.flatMap(name => (missing[name] || []).map(service => clean(service?.name))))].filter(Boolean)
  const list = names.slice(0, 3).join('، ')
  const more = names.length > 3 ? ` و${names.length - 3} كمان` : ''
  const where = services.length === 1 ? `مشوار ${services[0]}` : `${trips.length} مشاوير محفوظة`
  return personal('me-trip-papers', 'ورق ناقص في مشوارك', `${where}: ناقص ${list}${more}. علّم اللي معاك في «مشاويري»، وقايمة الناقص هتقل.`, on, 'nile')
}

// فواتير آخر شهر سجّله: الكهربا والمياه والغاز من نفس صف السجل اللي له تاريخ. مفيش صف مفيش بطاقة،
// ومفيش رقم بيتكتب من غير صفه.
export function billCard(history) {
  const rows = (Array.isArray(history) ? history : []).filter(row => ['elec', 'water', 'gas'].some(key => amount(row?.[key])))
  const row = rows[0]
  if (!row) return null
  const on = stampOf(row)
  if (!on) return null
  const parts = [['كهربا', row.elec], ['مياه', row.water], ['غاز', row.gas]].map(([name, value]) => amount(value) ? `${name} ${amount(value)}` : '').filter(Boolean)
  if (!parts.length) return null
  const month = clean(row.month) || 'آخر شهر'
  // النقطتين بعد أرقام لاتينية في سطر عربي بيبان بينهم فراغ مهما عزلنا، فبين الشهر والأرقام شرطة.
  return personal('me-bill-month', 'فواتير آخر شهر سجّلته', `${month} — ${parts.join(' · ')} ج.م من بند في سجل حاسبتك.`, on, 'night')
}

// ورد الختمة: كم يوم علّم إنه خلّص في آخر 7 أيام. الأيام محفوظة بتاريخها، فالحساب منها مش من تخمين.
export function khatmahCard(done, today) {
  const from = dayOf(today)
  if (!from || !done || typeof done !== 'object') return null
  const todayMs = Date.parse(from)
  const week = Object.keys(done).filter(day => dayOf(day) && done[day]).filter(day => {
    const gap = Math.round((todayMs - Date.parse(dayOf(day))) / 86400000)
    return gap >= 0 && gap < 7
  })
  if (!week.length) return null
  const marked = week.length === 1 ? 'يوم واحد' : week.length === 2 ? 'يومين' : String(week.length)
  return personal('me-khatmah-week', 'ورد الختمة', `علّمت ورد الختمة في ${marked} من آخر 7 أيام.`, from, 'sand')
}

export function personalCards(data = {}, today) {
  const from = dayOf(today)
  return [tripPapersCard(data.tripRows, data.docHave, from), budgetCard(data.budget), billCard(data.budget), transitCard(data.transit, from), goalCard(data.goals, from), khatmahCard(data.khatmah, from)].filter(Boolean)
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
    goals: loadGoals(),
    khatmah: read('rfq_khatmah_done', {})
  }, today)
}
