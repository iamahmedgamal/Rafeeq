import { isValidHttpsUrl } from '../utils/dataValidation.js'

export const validReleaseManifest = value => !!value && typeof value === 'object' && !Array.isArray(value) && typeof value.version === 'string' && /^\d+\.\d+\.\d+$/.test(value.version) && Number.isSafeInteger(value.build) && value.build > 0 && isValidHttpsUrl(value.apkUrl) && (value.notes === undefined || typeof value.notes === 'string' || Array.isArray(value.notes) && value.notes.every(note => typeof note === 'string'))
export const validAndroidRelease = value => validReleaseManifest(value) && value.packageName === 'eg.rafeeq.app' && (value.publishedAt === undefined || typeof value.publishedAt === 'string' && Number.isFinite(Date.parse(value.publishedAt))) && (value.workflowRunId === undefined || /^\d{1,20}$/.test(value.workflowRunId))
export const validReleaseSettings = value => !!value && typeof value === 'object' && !Array.isArray(value) && ['latestVersion', 'apkUrl', 'apkSha256', 'updateMode', 'releaseNotesAr', 'releaseNotesEn'].every(key => value[key] === undefined || typeof value[key] === 'string') && ['latestBuild', 'minSupportedBuild'].every(key => value[key] === undefined || typeof value[key] === 'string' || typeof value[key] === 'number' && Number.isFinite(value[key])) && (value.showWhatsNew === undefined || typeof value.showWhatsNew === 'boolean')
const validBuild = value => (typeof value === 'number' || typeof value === 'string' && /^\d+$/.test(value)) && Number.isSafeInteger(Number(value)) && Number(value) > 0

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

export function releaseFormError(r) {
  if (!validReleaseManifest({ version: r.latestVersion, build: Number(r.latestBuild), apkUrl: r.apkUrl })) return 'اكتب رقم إصدار من تلات أرقام مفصولة بنقط، ورقم بناء صحيح أكبر من صفر، ورابط تحميل آمن.'
  const minimum = r.minSupportedBuild
  if (minimum !== '' && minimum !== 0 && minimum !== '0' && (!validBuild(minimum) || Number(minimum) > Number(r.latestBuild))) return 'أقل بناء مدعوم لازم يكون صفراً أو عدداً صحيحاً لا يتجاوز بناء الإصدار.'
  if (!['optional', 'mandatory', 'silent'].includes(r.updateMode)) return 'طريقة التحديث غير صالحة.'
  if (typeof r.showWhatsNew !== 'boolean') return 'إعداد عرض الجديد غير صالح.'
  if (r.apkSha256 && !/^[a-fA-F0-9]{64}$/.test(r.apkSha256)) return 'بصمة الملف لازم تكون 64 خانة سداسية عشرية.'
  if (typeof r.releaseNotesAr !== 'string' || typeof r.releaseNotesEn !== 'string') return 'ملاحظات الإصدار لازم تكون نصاً.'
  return ''
}

export function notificationAcceptance(result) {
  if (result?.skipped) return 'لم يُرسل إشعار. لا توجد رموز مستهدفة أو إعداد الإرسال غير متاح.'
  if (!Number.isSafeInteger(result?.sent) || result.sent < 0) return 'الخادم لم يؤكد عدد طلبات الإرسال المقبولة.'
  return `قبلت خدمة FCM ${result.sent} طلب إرسال. ده مش تأكيد وصول الإشعار أو عدد أجهزة فريد.`
}
