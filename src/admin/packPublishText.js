import { arDateTime } from '../utils/dateFormat.js'
import { PACK_CLASSES } from '../utils/packManifest.js'

// No pack class is hidden from the console: every class the server publishes is listed, named in a
// block, and counted. (Family guides were cancelled entirely on 14 Dec 2026 and are no longer a class.)
export const HIDDEN_PACK_CLASSES = Object.freeze([])
export const isHiddenPack = name => HIDDEN_PACK_CLASSES.includes(name)

// The publishing door has one job: say what is live, what a publish would change, and who published last. The names
// below are the same Arabic names the rest of the dashboard uses for these surfaces.
export const PACK_LABELS = Object.freeze({
  appContent: 'محتوى التطبيق',
  brandReference: 'مرجع الهوية والألوان',
  cairoBusTariff: 'أسعار أتوبيس النقل العام',
  prayerCard: 'خلفية كارت الصلاة',
  services: 'الخدمات الحكومية',
  transitData: 'بيانات المواصلات',
  intercityData: 'بيانات السفر بين المحافظات'
})

export const packLabel = name => PACK_LABELS[name] || name

// A version is the hash of the pack's own content, so an unchanged class keeps its version and no device re-downloads.
export const packVersionText = version =>
  typeof version === 'string' && /^[a-f0-9]{16,64}$/i.test(version) ? version.slice(0, 8) : 'لسه ما اتنشرتش'

// null is not a broken date, it is the truth: nothing was ever published. A screen that printed a date here invented it.
export const publishedAtText = value => {
  if (value === null || value === undefined || value === '') return 'لسه ما اتنشرش'
  const date = typeof value?.toDate === 'function' ? value.toDate() : new Date(value)
  return Number.isFinite(date.getTime()) ? arDateTime(date, { time: true, timeZone: 'Africa/Cairo' }) : 'وقت النشر مش مسجّل'
}

export const publisherText = value => (typeof value === 'string' && value ? value : 'الناشر مش مسجّل')

// One row per pack class: what the index says was published, and what the served manifest actually hands a device.
export function packRows(index, served) {
  const mine = index?.packs && typeof index.packs === 'object' ? index.packs : {}
  const theirs = served?.packs && typeof served.packs === 'object' ? served.packs : {}
  return PACK_CLASSES.filter(name => !isHiddenPack(name)).map(name => ({
    name,
    label: packLabel(name),
    published: typeof mine[name] === 'string' ? mine[name] : '',
    served: typeof theirs[name] === 'string' ? theirs[name] : ''
  }))
}

export const packDiffers = row => Boolean(row.published && row.served && row.published !== row.served)

// An empty class is not one thing. Transport and intercity cloud collections hold dashboard additions and
// corrections only; the app ships the full bundled tables, so zero there means "no overrides", not missing data,
// and seeding copies of the bundle would duplicate it past the row cap. The bus tariff is the opposite: its
// document is the publication, and the printed table can be published whole from its own screen.
export function emptyPackNote(name) {
  if (name === 'transitData' || name === 'intercityData') return 'فاضية في السحابة: دي سجلات إضافية وتصحيحات من الداشبورد بس، والتطبيق بيستخدم جداوله المدمجة كاملة. الإضافة من شاشة «المواصلات».'
  if (name === 'cairoBusTariff') return 'المستند مش منشور لسه: انشر الجدول المطبوع كاملًا من شاشة «أسعار أتوبيس النقل العام» وبعدها الباكدج تتملي.'
  return 'فاضية في السحابة، فمش هتتنشر والأجهزة تفضل على نسختها.'
}

// A count we do not have is not a zero. The gate blocks on an unreadable count exactly as it blocks on a large one.
export const countText = rows => (rows === null || rows === undefined || !Number.isFinite(Number(rows)) ? 'مش مقروء' : String(Number(rows)))

export const PACK_ROW_CAP = 600

// Says which class is over, with its exact number, and what unblocks it. Empty string when the publish is open.
export function sizeBlockText(gate, cap = PACK_ROW_CAP) {
  if (!gate || gate.ok) return ''
  const over = (Array.isArray(gate.over) ? gate.over : []).filter(item => !isHiddenPack(item?.name)).map(item => `${packLabel(item.name)} فيها ${item.rows} سجل`)
  const unread = (Array.isArray(gate.unread) ? gate.unread : []).filter(name => !isHiddenPack(name)).map(name => `عدد سجلات ${packLabel(name)} مش مقروء`)
  const parts = [...over, ...unread]
  if (!parts.length) return ''
  return `النشر مقفول: ${parts.join('، و')}. الحد ${cap} سجل للقسم، والباكدج الناقصة مش بتتنشر. لازم القسم ينزل تحت الحد الأول.`
}

// Which build can read a pack is a fact about the release, not about this screen. The stored settings value only
// moves when someone saves that form, so printing it as the current build went stale: on 2026-12-09 it said 385 while
// the release route served build 398. The line prints the build the release route actually serves, says when the
// stored value lags behind it, and calls an unread release unread instead of printing any number for it.
export function packReaderLine({ releaseState = 'error', releaseBuild = 0, storedBuild = 0 } = {}) {
  const head = 'الباكدج بتتخزن على الخادم. اللي بيستقبلها هو الجهاز اللي عليه بناء فيه قارئ الباكدجات؛'
  const tail = '، فراجعه في شاشة الإصدارات قبل ما تعتمد على النشر.'
  const build = Number(releaseBuild) > 0 ? Number(releaseBuild) : 0
  if (releaseState === 'loading') return `${head} رقم البناء المنشور لسه ما اتقرأش${tail}`
  if (releaseState !== 'ready' || build === 0) return `${head} رقم البناء المنشور ما اتقرأش من مسار الإصدار${tail}`
  const stored = Number(storedBuild) > 0 ? Number(storedBuild) : 0
  const lag = stored > 0 && stored !== build ? ` · المخزّن في الإعدادات ${stored} متأخر عنه` : ''
  return `${head} آخر بناء منشور ${build}${lag}${tail}`
}

// A publish that refuses rows says which ones, by id, before and after the press: a row that disappears without a
// word is the one failure this screen exists to prevent.
export function droppedText(dropped) {
  const list = Array.isArray(dropped) ? dropped.filter(row => row && typeof row === 'object' && !isHiddenPack(row.class)) : []
  if (!list.length) return ''
  const named = list.slice(0, 6).map(row => `${packLabel(row.class)} · ${row.id || row.name || 'بدون هوية'}`)
  const rest = list.length > named.length ? ` وغيرهم ${list.length - named.length}` : ''
  return `${list.length} صف مش هيتنشر لأن التطبيق هيرفضه: ${named.join('، ')}${rest}. الصفوف دي مش هتدخل الباكدج، والتطبيق هيستخدم نسخته المدمجة منها.`
}

export function publishResultText(result) {
  const packs = result?.manifest?.packs && typeof result.manifest.packs === 'object' ? result.manifest.packs : {}
  const count = Object.keys(packs).length
  const dropped = droppedText(result?.dropped)
  if (result?.unchanged === true) return `مفيش تغيير في المحتوى، فالمانيفست ما اتغيّرش ومفيش أي تنزيل عند الأجهزة.${dropped ? ` ${dropped}` : ''}`
  if (!count) return `النشر رجع بدون أي باكدج. اقرأ الحالة تاني قبل ما تعيد.${dropped ? ` ${dropped}` : ''}`
  return `اتنشر ${count} باكدج من ${PACK_CLASSES.length}. المانيفست اتحدّث، والأجهزة هتشوفه في أول قراءة بعد انتهاء الكاش.${dropped ? ` ${dropped}` : ''}`
}
