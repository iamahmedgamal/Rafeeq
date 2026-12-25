import { isValidHttpsUrl } from '../utils/dataValidation.js'
import { adminText } from './adminI18n.js'
import { sourceMessage } from './sourceStatus.js'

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

// The strip at the top of the release card names the published Android release. It used to print
// «بيانات النشر المتحقق منها مش متاحة حاليًا» whenever the API read came back empty, which reads as "there is no
// release" and was what Ahmed saw first on the home screen (25 Dec 2026, a night of pushes). The strip now falls back
// to the stored release record, which is served by our own function and does not touch GitHub, and when that is
// missing too it says why (rate limit, offline, timeout, unexpected body) instead of a flat "not available".
// A fallback line is labelled as the stored record: it is not the verified publishing data.
export function releaseStrip(androidRelease, storedRelease, state, lang = 'ar') {
  const at = (ar, vars) => adminText(lang, ar, vars)
  const valid = r => !!r && typeof r === 'object' && typeof r.version === 'string' && /^\d+\.\d+\.\d+$/.test(r.version) && validBuild(r.build)
  if (valid(androidRelease)) return { source: 'verified', version: androidRelease.version, build: Number(androidRelease.build), apkUrl: androidRelease.apkUrl, workflowRunId: androidRelease.workflowRunId, publishedAt: androidRelease.publishedAt, message: '' }
  if (valid(storedRelease)) return { source: 'stored', version: storedRelease.version, build: Number(storedRelease.build), apkUrl: storedRelease.apkUrl, workflowRunId: storedRelease.workflowRunId, publishedAt: storedRelease.publishedAt, message: at('من سجل الإصدار المحفوظ، مش من التحقق.') }
  // 'empty' and 'loading' are not reasons: an empty answer from our own function is a failed read, and the card says
  // so in the owner's words rather than "there is no recorded data", which would claim the release does not exist.
  const reason = ['quota', 'offline', 'timeout', 'invalid', 'forbidden', 'error', 'configuration', 'provisioning'].includes(state) ? sourceMessage(state) : ''
  return { source: 'none', version: '', build: null, apkUrl: '', workflowRunId: '', publishedAt: '', message: at(reason) || at('بيانات النشر المتحقق منها مش متاحة حاليًا.') }
}

export function releaseFormError(r, published, lang = 'ar') {
  const at = (ar, vars) => adminText(lang, ar, vars)
  // One message per field. The three used to share one sentence, so a reader whose version number was fine got a
  // complaint about the version number when the missing piece was the download link.
  if (!/^\d+\.\d+\.\d+$/.test(String(r.latestVersion || ''))) return at('رقم إصدار لازم يكون تلات أرقام مفصولة بنقط، زي 2.10.58.')
  if (!validBuild(r.latestBuild)) return at('رقم بناء لازم يكون رقم صحيح أكبر من صفر.')
  if (!isValidHttpsUrl(r.apkUrl)) return at('رابط تحميل التطبيق ناقص أو مش رابط آمن.')
  const minimum = r.minSupportedBuild
  if (minimum !== '' && minimum !== 0 && minimum !== '0' && (!validBuild(minimum) || Number(minimum) > Number(r.latestBuild))) return at('أقل بناء مدعوم لازم يكون صفراً أو عدداً صحيحاً لا يتجاوز بناء الإصدار.')
  if (!['optional', 'mandatory', 'silent'].includes(r.updateMode)) return at('طريقة التحديث غير صالحة.')
  if (typeof r.showWhatsNew !== 'boolean') return at('إعداد عرض الجديد غير صالح.')
  if (r.apkSha256 && !/^[a-fA-F0-9]{64}$/.test(r.apkSha256)) return at('بصمة الملف لازم تكون 64 خانة سداسية عشرية.')
  if (typeof r.releaseNotesAr !== 'string' || typeof r.releaseNotesEn !== 'string') return at('ملاحظات الإصدار لازم تكون نصاً.')
  // The save writes a build the published release has to have. An unread published release is a refusal of its
  // own: comparing the draft against a number nobody read would write a build that does not exist.
  if (published) {
    if (published.state !== 'ready' || !published.build) return at('الحفظ متوقف لحد ما يتقرا الإصدار المنشور: مش هنقارن بناء المسودة بإصدار مش معروف.')
    if (Number(r.latestBuild) !== Number(published.build)) return at('بناء المسودة {draft}، والبناء المنشور {published}. الحفظ متوقف لحد ما الرقمين يتفقوا: اللي بيتنشر هو المنشور، فمسودة برقم تاني بتكتب رقم مش مطابق.', { draft: Number(r.latestBuild), published: Number(published.build) })
    // A fingerprint the server already knows must not be dropped by the form. An empty field here is not "no
    // fingerprint exists"; it is a release record that loses the one the published APK already has.
    if (published.apkSha256 && !String(r.apkSha256 || '').trim()) return at('الإصدار المنشور مسجّل ببصمة ({sha}…)، والفورم بلا بصمة. الحفظ متوقف: إصدار بلا بصمة معناه جهاز مش قادر يتحقق من الملف. اضغط «قراءة من الإصدار المنشور» عشان تنقل البصمة.', { sha: String(published.apkSha256).slice(0, 12) })
  }
  return ''
}

export function notificationAcceptance(result, lang = 'ar') {
  const at = (ar, vars) => adminText(lang, ar, vars)
  if (result?.skipped) return at('لم يُرسل إشعار. لا توجد رموز مستهدفة أو إعداد الإرسال غير متاح.')
  if (!Number.isSafeInteger(result?.sent) || result.sent < 0) return at('الخادم لم يؤكد عدد طلبات الإرسال المقبولة.')
  return at('قبلت خدمة FCM {sent} طلب إرسال. ده مش تأكيد وصول الإشعار أو عدد أجهزة فريد.', { sent: result.sent })
}
