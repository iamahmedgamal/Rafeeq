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
  intercityData: 'بيانات السفر بين المحافظات',
  cardTemplates: 'البطاقات اليومية',
  productVerdicts: 'أحكام المقاطعة على المنتجات',
  profileAssets: 'ملفات البروفايل',
  customAvatars: 'أفاتار مخصصة',
})

const PACK_LABELS_EN = Object.freeze({
  appContent: 'App content',
  brandReference: 'Identity and colours reference',
  cairoBusTariff: 'Public bus fares',
  prayerCard: 'Prayer card background',
  services: 'Government services',
  transitData: 'Transport data',
  intercityData: 'Intercity travel data',
  cardTemplates: 'Daily cards',
  productVerdicts: 'Product boycott verdicts',
  profileAssets: 'Profile assets',
  customAvatars: 'Custom avatars'
})
export const packLabel = (name, lang = 'ar') => (lang === 'en' ? PACK_LABELS_EN[name] : PACK_LABELS[name]) || name

// A version is the hash of the pack's own content, so an unchanged class keeps its version and no device re-downloads.
export const packVersionText = (version, lang = 'ar') =>
  typeof version === 'string' && /^[a-f0-9]{16,64}$/i.test(version) ? version.slice(0, 8) : lang === 'en' ? 'Not published yet' : 'لسه ما اتنشرتش'

export const publishedAtText = (value, lang = 'ar') => {
  const date = typeof value?.toDate === 'function' ? value.toDate() : value ? new Date(value) : null
  return date && Number.isFinite(date.getTime()) ? arDateTime(date, { time: true, timeZone: 'Africa/Cairo', lang }) : lang === 'en' ? 'Publish time not recorded' : 'وقت النشر مش مسجّل'
}

export const publisherText = (value, lang = 'ar') => (typeof value === 'string' && value ? value : lang === 'en' ? 'Publisher not recorded' : 'الناشر مش مسجّل')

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
export function emptyPackNote(name, lang = 'ar') {
  if (lang === 'en') {
    if (name === 'transitData' || name === 'intercityData') return 'Empty in the cloud: these are dashboard additions and corrections only, and the app uses its full bundled tables. Add from the “Transport” screen.'
    if (name === 'cairoBusTariff') return 'The document is not published yet: publish the full printed table from the “Public bus prices” screen and then the pack fills.'
    return 'Empty in the cloud, so it will not publish and devices stay on their copy.'
  }
  if (name === 'transitData' || name === 'intercityData') return 'فاضية في السحابة: دي سجلات إضافية وتصحيحات من الداشبورد بس، والتطبيق بيستخدم جداوله المدمجة كاملة. الإضافة من شاشة «المواصلات».'
  if (name === 'cairoBusTariff') return 'المستند مش منشور لسه: انشر الجدول المطبوع كاملًا من شاشة «أسعار أتوبيس النقل العام» وبعدها الباكدج تتملي.'
  return 'فاضية في السحابة، فمش هتتنشر والأجهزة تفضل على نسختها.'
}

// A count we do not have is not a zero. The gate blocks on an unreadable count exactly as it blocks on a large one.
export const countText = (rows, lang = 'ar') => (rows === null || rows === undefined || !Number.isFinite(Number(rows)) ? lang === 'en' ? 'Not read' : 'مش مقروء' : String(Number(rows)))

export const PACK_ROW_CAP = 600

// Says which class is over, with its exact number, and what unblocks it. Empty string when the publish is open.
export function sizeBlockText(gate, cap = PACK_ROW_CAP, lang = 'ar') {
  if (!gate || gate.ok) return ''
  const over = (Array.isArray(gate.over) ? gate.over : []).filter(item => !isHiddenPack(item?.name)).map(item => lang === 'en' ? `${packLabel(item.name, lang)} has ${item.rows} records` : `${packLabel(item.name)} فيها ${item.rows} سجل`)
  const unread = (Array.isArray(gate.unread) ? gate.unread : []).filter(name => !isHiddenPack(name)).map(name => lang === 'en' ? `${packLabel(name, lang)} record count not read` : `عدد سجلات ${packLabel(name)} مش مقروء`)
  const parts = [...over, ...unread]
  if (!parts.length) return ''
  return lang === 'en' ? `Publishing is locked: ${parts.join(', and ')}. The limit is ${cap} records per section, and an incomplete pack does not publish. The section must go below the limit first.` : `النشر مقفول: ${parts.join('، و')}. الحد ${cap} سجل للقسم، والباكدج الناقصة مش بتتنشر. لازم القسم ينزل تحت الحد الأول.`
}

// Which build can read a pack is a fact about the release, not about this screen. The stored settings value only
// moves when someone saves that form, so printing it as the current build went stale: on 2026-12-09 it said 385 while
// the release route served build 398. The line prints the build the release route actually serves, says when the
// stored value lags behind it, and calls an unread release unread instead of printing any number for it.
export function packReaderLine({ releaseState = 'error', releaseBuild = 0, storedBuild = 0, lang = 'ar' } = {}) {
  if (lang === 'en') {
    const head = 'The pack is stored on the server. It is received by a device whose build contains the pack reader;'
    const tail = ', so check it on the releases screen before relying on publishing.'
    const build = Number(releaseBuild) > 0 ? Number(releaseBuild) : 0
    if (releaseState === 'loading') return `${head} published build number not read yet${tail}`
    if (releaseState !== 'ready' || build === 0) return `${head} published build number was not read from the release route${tail}`
    const stored = Number(storedBuild) > 0 ? Number(storedBuild) : 0
    const lag = stored > 0 && stored !== build ? ` · stored in settings ${stored} lags behind it` : ''
    return `${head} latest published build ${build}${lag}${tail}`
  }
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
export function droppedText(dropped, lang = 'ar') {
  const list = Array.isArray(dropped) ? dropped.filter(row => row && typeof row === 'object' && !isHiddenPack(row.class)) : []
  if (!list.length) return ''
  const named = list.slice(0, 6).map(row => `${packLabel(row.class, lang)} · ${row.id || row.name || (lang === 'en' ? 'no ID' : 'بدون هوية')}`)
  const rest = list.length > named.length ? lang === 'en' ? ` and ${list.length - named.length} others` : ` وغيرهم ${list.length - named.length}` : ''
  return lang === 'en' ? `${list.length} rows will not publish because the app will refuse them: ${named.join(', ')}${rest}. These rows will not enter the pack, and the app will use its bundled copy of them. Open the screen each row belongs to and search for its id to see why the app refuses it.` : `${list.length} صف مش هيتنشر لأن التطبيق هيرفضه: ${named.join('، ')}${rest}. الصفوف دي مش هتدخل الباكدج، والتطبيق هيستخدم نسخته المدمجة منها. افتح شاشة كل صف وابحث بالمعرف اللي فوق عشان تشوف التطبيق بيرفضه ليه.`
}

export function publishResultText(result, lang = 'ar') {
  const packs = result?.manifest?.packs && typeof result.manifest.packs === 'object' ? result.manifest.packs : {}
  const count = Object.keys(packs).length
  const dropped = droppedText(result?.dropped, lang)
  if (result?.unchanged === true) return lang === 'en' ? `No content change, so the manifest did not change and devices download nothing.${dropped ? ` ${dropped}` : ''}` : `مفيش تغيير في المحتوى، فالمانيفست ما اتغيّرش ومفيش أي تنزيل عند الأجهزة.${dropped ? ` ${dropped}` : ''}`
  if (!count) return lang === 'en' ? `Publishing returned without any pack. Read the state again before repeating.${dropped ? ` ${dropped}` : ''}` : `النشر رجع بدون أي باكدج. اقرأ الحالة تاني قبل ما تعيد.${dropped ? ` ${dropped}` : ''}`
  return lang === 'en' ? `Published ${count} of ${PACK_CLASSES.length} packs. The manifest updated, and devices will see it on the first read after cache expiry.${dropped ? ` ${dropped}` : ''}` : `اتنشر ${count} باكدج من ${PACK_CLASSES.length}. المانيفست اتحدّث، والأجهزة هتشوفه في أول قراءة بعد انتهاء الكاش.${dropped ? ` ${dropped}` : ''}`
}
