import { dmyTime } from '../utils/dateFormat.js'
import { PACK_CLASSES } from '../utils/packManifest.js'

// The publishing door has one job: say what is live, what a publish would change, and who published last. The names
// below are the same Arabic names the rest of the dashboard uses for these surfaces.
export const PACK_LABELS = Object.freeze({
  appContent: 'محتوى الخدمات والأسرة والسفر',
  brandReference: 'مرجع الهوية والألوان',
  services: 'الخدمات الحكومية',
  transitData: 'بيانات المواصلات',
  intercityData: 'بيانات السفر بين المحافظات',
  familyGuides: 'أدلة الأسرة'
})

export const packLabel = name => PACK_LABELS[name] || name

// A version is the hash of the pack's own content, so an unchanged class keeps its version and no device re-downloads.
export const packVersionText = version =>
  typeof version === 'string' && /^[a-f0-9]{16,64}$/i.test(version) ? version.slice(0, 8) : 'لسه ما اتنشرتش'

export const publishedAtText = value => {
  const date = typeof value?.toDate === 'function' ? value.toDate() : value ? new Date(value) : null
  return date && Number.isFinite(date.getTime()) ? dmyTime(date, { time: true, timeZone: 'Africa/Cairo' }) : 'وقت النشر مش مسجّل'
}

export const publisherText = value => (typeof value === 'string' && value ? value : 'الناشر مش مسجّل')

// One row per pack class: what the index says was published, and what the served manifest actually hands a device.
export function packRows(index, served) {
  const mine = index?.packs && typeof index.packs === 'object' ? index.packs : {}
  const theirs = served?.packs && typeof served.packs === 'object' ? served.packs : {}
  return PACK_CLASSES.map(name => ({
    name,
    label: packLabel(name),
    published: typeof mine[name] === 'string' ? mine[name] : '',
    served: typeof theirs[name] === 'string' ? theirs[name] : ''
  }))
}

export const packDiffers = row => Boolean(row.published && row.served && row.published !== row.served)

// A count we do not have is not a zero. The gate blocks on an unreadable count exactly as it blocks on a large one.
export const countText = rows => (rows === null || rows === undefined || !Number.isFinite(Number(rows)) ? 'مش مقروء' : String(Number(rows)))

export const PACK_ROW_CAP = 600

// Says which class is over, with its exact number, and what unblocks it. Empty string when the publish is open.
export function sizeBlockText(gate, cap = PACK_ROW_CAP) {
  if (!gate || gate.ok) return ''
  const over = (Array.isArray(gate.over) ? gate.over : []).map(item => `${packLabel(item.name)} فيها ${item.rows} سجل`)
  const unread = (Array.isArray(gate.unread) ? gate.unread : []).map(name => `عدد سجلات ${packLabel(name)} مش مقروء`)
  const parts = [...over, ...unread]
  if (!parts.length) return ''
  return `النشر مقفول: ${parts.join('، و')}. الحد ${cap} سجل للقسم، والباكدج الناقصة مش بتتنشر. لازم القسم ينزل تحت الحد الأول.`
}

export function publishResultText(result) {
  const packs = result?.manifest?.packs && typeof result.manifest.packs === 'object' ? result.manifest.packs : {}
  const count = Object.keys(packs).length
  if (!count) return 'النشر رجع بدون أي باكدج. اقرأ الحالة تاني قبل ما تعيد.'
  return `اتنشر ${count} باكدج من ${PACK_CLASSES.length}. المانيفست اتحدّث، والأجهزة هتشوفه في أول قراءة بعد انتهاء الكاش.`
}
