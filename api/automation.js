import { applyCors } from '../server/_cors.js'
import { requireStaff } from '../server/_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, serverError, toFsDoc } from '../server/_firebaseAdmin.js'
import { BUILTIN } from '../src/data/services.js'
import { PLACES_BY_SERVICE } from '../src/data/places.js'
import { detectDuplicatePlaces, getPlaceFreshness, normalizePlace } from '../src/utils/placesSchema.js'
import { VERIFIED_SOURCES } from './radar.js'

export const AUTOMATION_JOBS = [
  {
    id: 'data_watchdog',
    name: 'A. مراقب جودة وحداثة البيانات (Data Watchdog)',
    schedule: '0 2 * * *',
    category: 'data_quality',
    description: 'يفحص السجلات القديمة، يتحقق من صحة الإحداثيات الجغرافية، ويكتشف التكرارات في الأماكن والخدمات.',
    retryPolicy: 'max_2_retries_exponential'
  },
  {
    id: 'gov_radar',
    name: 'B. رادار المصالح والرسوم الحكومية (Government Radar)',
    schedule: '0 5 * * *',
    category: 'radar',
    description: 'يفحص المصادر الحكومية المعتمدة ويضع التغييرات المكتشفة في طابور المراجعة (Detected → Needs Verification).',
    retryPolicy: 'max_2_retries_exponential'
  },
  {
    id: 'places_sync',
    name: 'C. مزامنة وتدقيق الأماكن الجغرافية (Places Sync)',
    schedule: '0 4 * * 1',
    category: 'location',
    description: 'يدقق مكاتب السجل المدني والجوازات والشهر العقاري والمرور ولا يستبدل أي سجل موثق بدون مراجعة.',
    retryPolicy: 'max_1_retry'
  },
  {
    id: 'school_sync',
    name: 'D. مزامنة ومراجعة دليل المدارس (School Sync)',
    schedule: '0 3 * * *',
    category: 'catalog',
    description: 'يقارن بيانات المدارس الجديدة مع الحالية ويحفظ نسخة احتياطية قبل النشر مع منع النشر التلقائي للمصروفات غير الموثقة.',
    retryPolicy: 'max_2_retries_exponential'
  },
  {
    id: 'community_moderation',
    name: 'E. مراقب المجتمع ومكافحة السبام (Community Moderation)',
    schedule: '*/30 * * * *',
    category: 'moderation',
    description: 'يكتشف المنشورات المكررة أو السبام ويرتب بلاغات الأعضاء حسب الأولوية.',
    retryPolicy: 'no_retry'
  },
  {
    id: 'system_health',
    name: 'F. فاحص صحة المنظومة والمصادر (System Health)',
    schedule: '0 */6 * * *',
    category: 'health',
    description: 'يراقب حالة قاعدة البيانات وروابط البوابات الرسمية وحالة مهام المزامنة والإشعارات.',
    retryPolicy: 'max_1_retry'
  },
  {
    id: 'ai_usage_monitor',
    name: 'G. مراقب استهلاك وكاش الذكاء الاصطناعي (AI Usage Monitor)',
    schedule: '0 */4 * * *',
    category: 'ai',
    description: 'يحسب نسبة إصابة الكاش (Cache Hit Ratio)، استهلاك الحصص اليومية، ويرسل تنبيهاً عند تجاوز 80% من الحد اليومي.',
    retryPolicy: 'no_retry'
  }
]

export function runDeterministicWatchdog() {
  const started = Date.now()
  const allPlaces = Object.entries(PLACES_BY_SERVICE).flatMap(([cat, arr]) =>
    (arr || []).map(p => normalizePlace(p, { category: cat, verifiedAt: '2026-11-17' }))
  )
  const invalidCoords = allPlaces.filter(
    p => p.latitude === null || p.longitude === null || p.latitude < 21.5 || p.latitude > 32.0 || p.longitude < 24.5 || p.longitude > 37.0
  )
  const duplicates = detectDuplicatePlaces(allPlaces)
  const staleServices = (BUILTIN || []).filter(s => {
    const f = getPlaceFreshness({ verifiedAt: s.verifiedAt || '2026-11-15' })
    return f.status === 'stale'
  })

  return {
    jobId: 'data_watchdog',
    status: 'success',
    durationMs: Math.max(1, Date.now() - started),
    processedCount: allPlaces.length + BUILTIN.length,
    summary: {
      totalPlacesAudited: allPlaces.length,
      totalServicesAudited: BUILTIN.length,
      invalidCoordinatesCount: invalidCoords.length,
      duplicatePlacesCount: duplicates.length,
      staleServicesCount: staleServices.length,
      verifiedSourcesCount: VERIFIED_SOURCES.length
    },
    duplicates: duplicates.slice(0, 10),
    executedAt: new Date().toISOString()
  }
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()

  const cronHeader = req.headers['authorization'] || ''
  const isCron = Boolean(process.env.CRON_SECRET && cronHeader === `Bearer ${process.env.CRON_SECRET}`)

  let triggeredBy = "cron"
  if (!isCron) {
    const authCheck = await requireStaff(req, ['services', 'settings'])
    if (!authCheck.ok) return res.status(authCheck.status).json({ error: authCheck.error })
    triggeredBy = authCheck.email
  }

  const sa = getServiceAccount()
  const { action = 'run_job', jobId = 'data_watchdog' } = req.body || req.query || {}

  if (action === 'list_jobs') {
    return res.status(200).json({ ok: true, jobs: AUTOMATION_JOBS })
  }

  const startedAt = Date.now()
  let logged = false
  try {
    let report = null
    if (jobId === 'data_watchdog') {
      report = runDeterministicWatchdog()
      report.jobId = jobId
    } else if (jobId === 'system_health') {
      report = {
        jobId: 'system_health',
        status: sa ? 'success' : 'warning',
        durationMs: Math.max(2, Date.now() - startedAt),
        processedCount: 1,
        summary: {
          firestoreConfigured: Boolean(sa),
          verifiedPortalsCount: VERIFIED_SOURCES.length,
          servicesCatalogCount: BUILTIN.length,
          statusLabel: 'فحص إعدادات فقط؛ لا يختبر الخدمات الخارجية فعلياً.'
        },
        executedAt: new Date().toISOString()
      }
    } else if (jobId === 'ai_usage_monitor') {
      report = {
        jobId,
        status: 'unavailable',
        durationMs: Math.max(2, Date.now() - startedAt),
        processedCount: 0,
        summary: { note: 'سجلات المساعد مش متاحة.' },
        executedAt: new Date().toISOString()
      }
    } else {
      report = {
        jobId,
        status: 'not_implemented',
        durationMs: Math.max(1, Date.now() - startedAt),
        processedCount: 0,
        summary: { note: 'هذه المهمة غير مفعّلة بعد ولم يتم تنفيذ أي عمل فعلي.' },
        executedAt: new Date().toISOString()
      }
    }

    if (sa) {
      try {
        const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
        const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
        const fsHeaders = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }

        if (jobId === 'ai_usage_monitor') {
          const r = await fetch(`${base}/aiUsageLogs?pageSize=300`, { headers: fsHeaders })
          if (!r.ok) report.status = 'unavailable'
          if (r.ok) {
            const docs = ((await r.json()).documents || []).map(fromFsDoc)
            const cacheHits = docs.filter(d => d.cacheHit === true).length
            const fallbacks = docs.filter(d => d.fallbackUsed === true).length
            const ratio = docs.length ? Math.round((cacheHits / docs.length) * 100) : 0
            report.processedCount = docs.length
            report.status = 'success'
            report.summary = {
              totalRequestsSampled: docs.length,
              cacheHits,
              cacheHitRatioPct: ratio,
              fallbacksUsed: fallbacks,
              thresholdAlert: 'غير متاح: العينة محدودة بـ 300 سجل ولا تمثل إجمالي الاستهلاك اليومي'
            }
          }
        }

        const entry = await fetch(`${base}/automationRuns`, {
          method: 'POST',
          headers: fsHeaders,
          body: JSON.stringify({ fields: toFsDoc({ ...report, triggeredBy }) })
        })
        logged = entry.ok
      } catch {}
    }

    return res.status(200).json({ ok: true, report, logged })
  } catch (e) {
    return serverError(res, e)
  }
}
