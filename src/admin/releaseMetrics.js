import { isValidHttpsUrl } from '../utils/dataValidation.js'

export const validReleaseManifest = value => !!value && typeof value === 'object' && !Array.isArray(value) && typeof value.version === 'string' && /^\d+\.\d+\.\d+$/.test(value.version) && Number.isSafeInteger(value.build) && value.build > 0 && isValidHttpsUrl(value.apkUrl) && (value.notes === undefined || typeof value.notes === 'string' || Array.isArray(value.notes) && value.notes.every(note => typeof note === 'string'))
export const validAndroidRelease = value => validReleaseManifest(value) && value.packageName === 'eg.rafeeq.app' && (value.publishedAt === undefined || typeof value.publishedAt === 'string' && Number.isFinite(Date.parse(value.publishedAt))) && (value.workflowRunId === undefined || /^\d{1,20}$/.test(value.workflowRunId))
export const validReleaseSettings = value => !!value && typeof value === 'object' && !Array.isArray(value) && ['latestVersion', 'apkUrl', 'apkSha256', 'updateMode', 'releaseNotesAr', 'releaseNotesEn'].every(key => value[key] === undefined || typeof value[key] === 'string') && ['latestBuild', 'minSupportedBuild'].every(key => value[key] === undefined || typeof value[key] === 'string' || typeof value[key] === 'number' && Number.isFinite(value[key])) && (value.showWhatsNew === undefined || typeof value.showWhatsNew === 'boolean')
const validBuild = value => (typeof value === 'number' || typeof value === 'string' && /^\d+$/.test(value)) && Number.isSafeInteger(Number(value)) && Number(value) > 0
// The published release carries the fingerprint of the APK it serves. A form that saves without it writes a release
// no device can verify, so the shape check lives here and both the sync and the refusal use it.
export const validReleaseSha = value => typeof value === 'string' && /^[a-fA-F0-9]{64}$/.test(value.trim())

// Firestore user documents are a bounded loaded sample, not an install or person census.
export function releaseSample(d, minimum) {
  if (!d?.usersLoaded || d.sources?.users && !['ready', 'empty'].includes(d.sources.users)) return { state: d?.sources?.users || 'loading', count: null, knownBuilds: null, missingBuilds: null, outdated: null, versions: [] }
  const users = Array.isArray(d.users) ? d.users : []
  const known = users.filter(user => validBuild(user.appBuild))
  const versions = new Map()
  let unversioned = 0
  for (const user of users) {
    const version = typeof user.appVersion === 'string' && /^\d+\.\d+\.\d+$/.test(user.appVersion) ? 'v' + user.appVersion : validBuild(user.appBuild) ? 'Build ' + user.appBuild : ''
    if (version) versions.set(version, (versions.get(version) || 0) + 1)
    else unversioned++
  }
  return { state: 'ready', count: users.length, knownBuilds: known.length, missingBuilds: users.length - known.length, unversioned, outdated: validBuild(minimum) ? known.filter(user => Number(user.appBuild) < Number(minimum)).length : null, versions: [...versions].map(([label, value]) => ({ label, value })) }
}

export function releaseFormError(r, published) {
  // One message per field. The three used to share one sentence, so a reader whose version number was fine got a
  // complaint about the version number when the missing piece was the download link.
  if (!/^\d+\.\d+\.\d+$/.test(String(r.latestVersion || ''))) return 'رقم إصدار لازم يكون تلات أرقام مفصولة بنقط، زي 2.10.58.'
  if (!validBuild(r.latestBuild)) return 'رقم بناء لازم يكون رقم صحيح أكبر من صفر.'
  if (!isValidHttpsUrl(r.apkUrl)) return 'رابط تحميل التطبيق ناقص أو مش رابط آمن.'
  const minimum = r.minSupportedBuild
  if (minimum !== '' && minimum !== 0 && minimum !== '0' && (!validBuild(minimum) || Number(minimum) > Number(r.latestBuild))) return 'أقل بناء مدعوم لازم يكون صفراً أو عدداً صحيحاً لا يتجاوز بناء الإصدار.'
  if (!['optional', 'mandatory', 'silent'].includes(r.updateMode)) return 'طريقة التحديث غير صالحة.'
  if (typeof r.showWhatsNew !== 'boolean') return 'إعداد عرض الجديد غير صالح.'
  if (r.apkSha256 && !/^[a-fA-F0-9]{64}$/.test(r.apkSha256)) return 'بصمة الملف لازم تكون 64 خانة سداسية عشرية.'
  if (typeof r.releaseNotesAr !== 'string' || typeof r.releaseNotesEn !== 'string') return 'ملاحظات الإصدار لازم تكون نصاً.'
  // The save writes a build the published release has to have. An unread published release is a refusal of its
  // own: comparing the draft against a number nobody read would write a build that does not exist.
  if (published) {
    if (published.state !== 'ready' || !published.build) return 'الحفظ متوقف لحد ما يتقرا الإصدار المنشور: مش هنقارن بناء المسودة بإصدار مش معروف.'
    // Every field this form writes is read by a live surface, so there is no draft-only field to exempt while the
    // numbers differ: apkUrl is the marketing site's download button (src/site/settings.js, SiteLanding), the notes are
    // the «الجديد في رفيق» text (src/utils/releases.js releaseNotes), and showWhatsNew, latestBuild, minSupportedBuild
    // and updateMode decide who is told to update. A save beside a build nobody published therefore stays refused as a
    // whole; the screen states the difference and puts the action that settles it next to the sentence.
    if (Number(r.latestBuild) !== Number(published.build)) return `بناء المسودة ${Number(r.latestBuild)}، والبناء المنشور ${Number(published.build)}. الحفظ متوقف لحد ما الرقمين يتفقوا: اللي بيتنشر هو المنشور، فمسودة برقم تاني بتكتب رقم مش مطابق.`
    // A fingerprint the server already knows must not be dropped by the form. An empty field here is not "no
    // fingerprint exists"; it is a release record that loses the one the published APK already has.
    if (published.apkSha256 && !String(r.apkSha256 || '').trim()) return `الإصدار المنشور مسجّل ببصمة (${String(published.apkSha256).slice(0, 12)}…)، والفورم بلا بصمة. الحفظ متوقف: إصدار بلا بصمة معناه جهاز مش قادر يتحقق من الملف. اضغط «قراءة من الإصدار المنشور» عشان تنقل البصمة.`
  }
  return ''
}

// Said when the stored draft differs from the published release. It states the difference and which number people
// actually run. It must not promise a partial save: every field this form writes is read by a live surface, so the save
// is refused as a whole while the numbers differ (see releaseFormError), and the sentence below this one says so. The
// banner used to say the draft saves with its own number and the rest saves normally, which the form had stopped doing.
export const releaseBuildMismatchText = (draft, published) => `بناء المسودة ${Number(draft)}، والبناء المنشور ${Number(published)}. اللي بيوصل للناس هو المنشور، مش رقم المسودة.`

export function notificationAcceptance(result) {
  if (result?.skipped) return 'لم يُرسل إشعار. لا توجد رموز مستهدفة أو إعداد الإرسال غير متاح.'
  if (!Number.isSafeInteger(result?.sent) || result.sent < 0) return 'الخادم لم يؤكد عدد طلبات الإرسال المقبولة.'
  return `قبلت خدمة FCM ${result.sent} طلب إرسال. ده مش تأكيد وصول الإشعار أو عدد أجهزة فريد.`
}
