// Nothing heavy is imported at the top of this file on purpose. Every handler in functions/api/[[path]].js shares one
// bundle, so a static import here is evaluated before any /api/* request runs. The data audit (1,104 places, every
// place compared with every other) used to sit at the top of the request path and cost 2.5 s of CPU against a 10 ms
// free-plan budget, which is the 503 (Cloudflare 1102) this endpoint answered. The audit now runs in
// scripts/audit-data.mjs at build time; the jobs below pull in what they need, inside the branch that needs it.
import { applyCors } from '../server/_cors.js'
import { requireStaff } from '../server/_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, serverError, toFsDoc } from '../server/_firebaseAdmin.js'

export {AUTOMATION_JOBS} from '../src/utils/automationJobs.js'
import {AUTOMATION_JOBS} from '../src/utils/automationJobs.js'
import { secretMatches } from '../server/_cronSecret.js'

// A manual run is refused only when settings/automationJobs says so explicitly. A missing document, a missing jobs
// map, a missing row or a value we cannot read all mean the job runs: a scheduled job that silently stops doing its
// work because a document was never written is the failure we cannot afford.
export function jobExplicitlyDisabled(jobs, jobId) {
  if (!jobs || typeof jobs !== 'object' || Array.isArray(jobs)) return false
  const row = jobs[jobId]
  return Boolean(row && typeof row === 'object' && !Array.isArray(row) && row.enabled === false)
}

export function jobDisabledFromDoc(data, jobId) {
  return jobExplicitlyDisabled(data && typeof data === 'object' ? data.jobs : null, jobId)
}

export async function jobDisabledBySettings(jobId, sa = getServiceAccount(), fetchImpl = fetch) {
  if (!sa || !jobId) return false
  try {
    const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
    const r = await fetchImpl(`${base}/settings/automationJobs`, { headers: { Authorization: `Bearer ${token}` } })
    if (!r.ok) return false
    return jobDisabledFromDoc(fromFsDoc(await r.json()), jobId)
  } catch { return false }
}

// deps exists so the flag path can be exercised without a live Firestore; production passes nothing.
export default async function handler(req, res, deps = {}) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()

  const { action = 'run_job', jobId = 'data_watchdog' } = req.body || req.query || {}
  const cronHeader = req.headers['authorization'] || ''
  const isCron = secretMatches(cronHeader, process.env.CRON_SECRET)

  if(isCron&&['community_moderation','school_sync','source_health'].includes(jobId))return res.status(403).json({error:'Manual review only'})
  let triggeredBy = "cron"
  if (!isCron) {
    const authCheck = await requireStaff(req, jobId==='community_moderation'?'community':jobId==='school_sync'?['catalog','services']:['services', 'settings'])
    if (!authCheck.ok) return res.status(authCheck.status).json({ error: authCheck.error })
    triggeredBy = authCheck.email
  }

  const sa = getServiceAccount()

  // The dashboard flag is authoritative for the scheduled run too: a switch that reads «متوقف» while the cron keeps
  // running is a lie on the screen. The read still fails open — no service account, an unreadable document, a missing
  // row or a value we cannot read all mean the job runs — because a read failure must never silently stop a schedule.
  const disabledBySettings = deps.jobDisabledBySettings || jobDisabledBySettings
  if (action !== 'list_jobs' && await disabledBySettings(jobId, sa)) {
    return res.status(409).json({ ok: false, error: 'job_disabled', message: 'المهمة متوقفة من إعدادات الخدمة، والطلب ما اتنفذش. ده مش رفض صلاحية.' })
  }

  if (action === 'list_jobs') {
    return res.status(200).json({ ok: true, jobs: AUTOMATION_JOBS })
  }

  const startedAt = Date.now()
  let logged = false
  try {
    let report = null
    if (jobId === 'data_watchdog') {
      // The build already audited these files. This reads its report instead of repeating the work in a request.
      const {runDataWatchdog} = await import('../server/_dataWatchdog.js')
      report = runDataWatchdog(jobId)
    } else if (jobId === 'source_health') {
      const {probePublicSources} = await import('../server/_sourceHealth.js')
      const probe=await probePublicSources()
      report={jobId,status:probe.results.every(row=>row.status==='reachable')?'success':'warning',processedCount:probe.results.length,durationMs:Math.max(1,Date.now()-startedAt),executedAt:new Date().toISOString(),...probe}
    } else if (jobId === 'system_health') {
      const {catalogCounts} = await import('../server/_dataWatchdog.js')
      const counts = catalogCounts()
      report = {
        jobId: 'system_health',
        status: sa ? 'success' : 'warning',
        durationMs: Math.max(2, Date.now() - startedAt),
        processedCount: 1,
        summary: {
          firestoreConfigured: Boolean(sa),
          verifiedPortalsCount: counts.verifiedSources,
          servicesCatalogCount: counts.services,
          statusLabel: 'فحص إعدادات فقط؛ لا يختبر الخدمات الخارجية فعلياً.'
        },
        executedAt: new Date().toISOString()
      }
    } else if (['ai_usage_monitor','community_moderation','school_sync'].includes(jobId)) {
      report = {
        jobId,
        status: 'unavailable',
        durationMs: Math.max(2, Date.now() - startedAt),
        processedCount: 0,
        summary: { note: jobId==='community_moderation'?'عينة المجتمع مش متاحة. مفيش إجراء حصل.':jobId==='school_sync'?'نسخة المدارس أو عينة المقارنة مش متاحة. مفيش إجراء حصل.':'سجلات المساعد مش متاحة.' },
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

        if(jobId==='school_sync'){
          const {reviewSchoolSample,SCHOOL_REVIEW_LIMIT}=await import('../server/_schoolAutomation.js')
          const [snapshotResponse,sampleResponse]=await Promise.all([
            fetch(`${base}/schoolsCatalog/egyptschools_info`,{headers:fsHeaders}),
            fetch(`${base}:runQuery`,{method:'POST',headers:fsHeaders,body:JSON.stringify({structuredQuery:{from:[{collectionId:'schoolsCatalog'}],orderBy:[{field:{fieldPath:'__name__'},direction:'ASCENDING'}],limit:SCHOOL_REVIEW_LIMIT}})})
          ])
          if(!snapshotResponse.ok||!sampleResponse.ok)throw Error('School comparison unavailable')
          const snapshot=fromFsDoc(await snapshotResponse.json()),sample=await sampleResponse.json()
          if(!Array.isArray(sample))throw Error('Invalid school sample')
          const rows=sample.filter(row=>row.document).map(row=>({...fromFsDoc(row.document),id:row.document.name.split('/').at(-1)}))
          report={...report,...reviewSchoolSample(snapshot.items,rows),sourceSnapshotAt:typeof snapshot.syncedAt==='string'?snapshot.syncedAt:'',status:'success',processedCount:rows.length}
        }

        if(jobId==='community_moderation'){
          const {reviewCommunitySample,MODERATION_SAMPLE_LIMIT}=await import('../server/_communityAutomation.js')
          const read=async(collection,field)=>{
            const r=await fetch(`${base}:runQuery`,{method:'POST',headers:fsHeaders,body:JSON.stringify({structuredQuery:{from:[{collectionId:collection}],orderBy:[{field:{fieldPath:field},direction:'DESCENDING'},{field:{fieldPath:'__name__'},direction:'DESCENDING'}],limit:MODERATION_SAMPLE_LIMIT}})})
            if(!r.ok)throw Error('Review sample unavailable')
            const rows=await r.json();if(!Array.isArray(rows))throw Error('Invalid review sample')
            return rows.filter(row=>row.document).map(row=>({...fromFsDoc(row.document),id:row.document.name.split('/').at(-1)}))
          }
          const [posts,reports]=await Promise.all([read('communityPosts','createdAt'),read('communityReports','ts')])
          report={...report,...reviewCommunitySample(posts,reports),status:'success',processedCount:posts.length+reports.length}
        }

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

        // Shared run history has broader readers than community moderation. Never persist candidate identities there.
        const historyReport=['community_moderation','school_sync'].includes(jobId)?{jobId,status:report.status,durationMs:report.durationMs,executedAt:report.executedAt,processedCount:0,summary:{note:'نتيجة المقارنة والمراجعة مش محفوظة في سجل التشغيل المشترك. افتح المهمة بصلاحيتها للمراجعة.'}}:report
        const entry = await fetch(`${base}/automationRuns`, {
          method: 'POST',
          headers: fsHeaders,
          body: JSON.stringify({ fields: toFsDoc({ ...historyReport, triggeredBy }) })
        })
        logged = entry.ok
      } catch (e) {
        // Falling back to «unavailable» is the intended answer for these read-only monitors: nothing ran, and the
        // report says so. Swallowing the reason is not - a failing read looked exactly like an empty one, with no
        // line anywhere to say which (independent review, 23 Dec).
        console.warn('[automation] ' + jobId + ' read failed: ' + (e?.message || e))
      }
    }

    return res.status(200).json({ ok: true, report, logged })
  } catch (e) {
    return serverError(res, e)
  }
}
