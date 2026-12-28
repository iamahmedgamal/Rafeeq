import ReviewDesk from './ReviewDesk'
import { takeOpeningRead } from './operationsBrief.js'
import { REFRESH_COOLDOWN_MS } from './refreshPolicy.js'
import GovernmentQuality from './GovernmentQuality'
import ActivityTimeline from './ActivityTimeline'
import ManualPresence from './ManualPresence'
import { arDateTime } from '../utils/dateFormat.js'
import {requireMetricCount,apkDownloadsSince,latestPublishedRelease,newestBuildTag,isVersionLabel} from './metricCounts'
import {LAUNCH_CUTOFF_MS,LAUNCH_DOWNLOAD_CUTOFF_MS,LAUNCH_LABEL} from './launchCutoff.js'
import {overviewFamily} from './overviewFamilies'
import {overviewCacheFor,shouldAutoLoadOverview} from './overviewCache.js'
import {overviewSourceOutcome,overviewQuotaStatus,recordOverviewQuota,runOverviewFamilies} from './overviewQuota.js'
import { versionSplit } from './versionSplit.js'
import {EVENTS_SAMPLE_LIGHT,EVENTS_SAMPLE_LARGE,canRefresh,afterRefresh} from './refreshPolicy.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { collection, getCountFromServer, getDocsFromServer, limit, orderBy, query, where } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { Activity, AlertTriangle, Download, History, LifeBuoy, RefreshCw, Smartphone, MessageCircle, Users } from 'lucide-react'
import { BarList, Button, Card, Empty, PageHeader, Segmented, Skeleton, Stat, fmtNum } from './ui'
import { LineChart } from './LineChart'
import { queueStateLabel, withDeadline } from './queueState'
import { summarySeriesInfo, seriesForRange, seriesPoints, daysWithData, canDrawLine } from './chartSeries'
import { overviewQueueRowCount, overviewTicketCount, overviewTicketState } from './overviewTicketCount'
import { queueCardState } from './queueCardState'
import { markQueueIntent, markReadIntent } from './queueIntent'
import { DAY, PLATFORM_LABELS, PROVIDER_LABELS, breakdown, dailySeries, pct, providerOf } from './analytics'
import { validAuthMetricSummary, METRIC_DEFINITIONS } from './metricDefinitions'
import { useMetricClock } from './useMetricClock'
import { adminApi } from './api'
import { readAdminSource, sourceMessage } from './sourceStatus'
import { REVIEW_STATES } from './paymentMetrics'
import { validAndroidRelease, releaseStrip } from './releaseMetrics'
import { ENV_STAMPED_FROM } from './SummaryStrip.jsx'
import { headlineNumbers } from './homeHeadline.js'
import { beyondReleaseList } from './versionOrder.js'
import { useAdminSummary } from './useAdminSummary.js'
import { usersScope } from './usersScope.js'
import { apiUrl } from '../utils/apiBase'
import { failureText } from '../utils/failureText'
import { adminText, adminDir } from './adminI18n.js'
import { confirmAction } from './confirmAction'

const QUEUES = [
  { tab: 'tickets', collection: 'tickets', status: 'open', label: 'تذاكر دعم مفتوحة', waits: 'رد على عميل أو إغلاق' },
  { tab: 'promos', collection: 'paymentRequests', statuses: REVIEW_STATES, label: 'طلبات دفع مستنية المراجعة', waits: 'اعتماد أو رفض دفع' },
  { tab: 'community', collection: 'communityReports', status: 'open', label: 'بلاغات مجتمع مفتوحة', waits: 'حذف منشور أو كتم عضو' },
  // The suggestions queue was the one pending queue missing from this card, so an idea waiting on a person never showed
  // up on the screen that exists to say what is waiting (22 Dec 2026).
  { tab: 'suggestions', collection: 'suggestions', status: 'pending', label: 'اقتراحات مستنية المراجعة', waits: 'قبول اقتراح أو رفضه' },
  { tab: 'radar', collection: 'radarQueue', status: 'pending', label: 'تحديثات بيانات مستنية المراجعة', waits: 'اعتماد تحديث أو رفضه' },
  { tab: 'products', collection: 'barcodeMisses', all: true, label: 'باركودات وبلاغات تغيير منتجات', waits: 'ربط منتج أو تصحيحه' },
  { tab: 'transit', collection: 'transitRoutes', status: 'needs_review', label: 'خطوط مواصلات محتاجة مراجعة', waits: 'مراجعة خط أو محطة' }
]

// Keep only a short-lived in-memory snapshot for the signed-in account/scope. No durable storage of user rows.
let overviewCache = null

export default function AdminOverview({ quotaGate, canCleanNotifications = false, allowedTabs, d, canReadAuthStats, proUsersCount, proUsersLoaded = false, totalEgp, totalUsd, aiStats, aiWindow = null, setTab, onRefresh, sourceBusy=false, lang = 'ar' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
  // waitText() in refreshPolicy.js composes its Arabic with the minute count inside it, so it cannot be
  // looked up as a dictionary key. This mirrors its arithmetic exactly (ceil to minutes, one minute is
  // its own sentence) and routes the words through at() instead; the Arabic output is unchanged.
  const waitLabel = waitMs => { const m = Math.ceil(waitMs / 6e4); return m <= 1 ? at('بعد دقيقة') : at('بعد {m} دقيقة', { m }) }
  // Declared before anything that reads it: `status()` and the foot lines below call into this, and as a const
  // further down it sat in the temporal dead zone for every render that took the not-yet-loaded branch.
  const sources = d.sources || {}
  const cacheKey=auth.currentUser?.uid ? JSON.stringify([auth.currentUser.uid,[...allowedTabs].sort(),canReadAuthStats]) : ''
  const [initialCache] = useState(()=>{
    overviewCache=overviewCacheFor(overviewCache,cacheKey)
    return overviewCache
  })
  const [autoLoadedAt,setAutoLoadedAt]=useState(initialCache?.at||0)
  const metricNow = useMetricClock()
  const [range, setRange] = useState('7')
  const [chartView, setChartView] = useState('first')
  const [events, setEvents] = useState(initialCache?.events??null)
  const [authStats, setAuthStats] = useState(null)
  const [authErr, setAuthErr] = useState('')
  const [queueCounts, setQueueCounts] = useState(initialCache?.queueCounts??{})
  // One count, not a listener (see overviewTicketCount.js): the number has to be real without opening the
  // tickets tab first, and opening the overview must not start a stream over the tickets collection.
  const [ticketCount,setTicketCount]=useState(initialCache?.ticketCount??{state:'not_requested',value:null})
  const [familyStates,setFamilyStates]=useState(initialCache?.familyStates??{})
  const locks=useRef(new Set()),mounted=useRef(true)
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
  // Scoped to a boolean, not to the allowedTabs array: a new array on every render must not re-run the count.
  const openingTicket = useRef(null)
  const canReadTickets=allowedTabs.includes('tickets')
  useEffect(()=>{
    if(!canReadTickets){openingTicket.current=null;return}
    if(initialCache?.ticketCount?.state==='ready')return
    if(!overviewQuotaStatus(sharedQuota.current).ok){setTicketCount({state:'quota',value:null});return}
    let alive=true
    setTicketCount(old=>old.value==null?{state:'loading',value:null}:old)
    const request=openingTicket.current?.request || readAdminSource(async()=>requireMetricCount((await getCountFromServer(query(collection(db,'tickets'),where('status','==','open')))).data().count))
    openingTicket.current={request,at:Date.now()}
    request.then(result=>{if(result.state==='quota'&&overviewQuotaStatus(sharedQuota.current).ok)recordOverviewQuota(sharedQuota.current);if(alive)setTicketCount({state:result.state,value:result.value})})
      .catch(()=>{if(alive)setTicketCount({state:'error',value:null})})
    return()=>{alive=false}
  },[canReadTickets])
  const [downloads,setDownloads]=useState(initialCache?.downloads??{state:'not_requested',value:null})
  const [publishedTags,setPublishedTags]=useState(initialCache?.publishedTags??null)
  // The published release and the newest build, read from the same GitHub list as the downloads. A stored release
  // record is kept for the build number and the download link, but the version a person is compared against comes
  // from the releases themselves.
  const [publishedRelease,setPublishedRelease]=useState(initialCache?.publishedRelease??null)
  const [newestBuild,setNewestBuild]=useState(initialCache?.newestBuild??null)
  const [androidRelease,setAndroidRelease]=useState(initialCache?.androidRelease??null)
  // The strip under this card falls back to the stored release record and, failing that, says why (25 Dec 2026).
  const [releaseState,setReleaseState]=useState(initialCache?.releaseState??'loading')
  const [storedRelease,setStoredRelease]=useState(initialCache?.storedRelease??null)
  const [eventStatus,setEventStatus]=useState(initialCache?.eventStatus??'not_requested')
  const [eventsStale,setEventsStale]=useState(initialCache?.eventsStale??false)
  const [gateNote,setGateNote]=useState('')
  const gate=useRef({}),quotaSeen=useRef(false),fallbackQuota=useRef({})
  const sharedQuota=quotaGate||fallbackQuota
  const guard=key=>{const shared=overviewQuotaStatus(sharedQuota.current);const g=shared.ok?canRefresh(gate.current[key]):shared;if(!g.ok){setGateNote(g.reason==='quota'?at('وصلنا لحد الاستخدام. المحاولة الجاية {wait}. المعروض آخر بيانات محفوظة.',{wait:waitLabel(g.waitMs)}):at('استنى {wait} قبل التحديث تاني.',{wait:waitLabel(g.waitMs)}));return false}setGateNote('');return true}
  const note=(key,outcome)=>{gate.current[key]=afterRefresh(gate.current[key],outcome);if(outcome==='quota'&&overviewQuotaStatus(sharedQuota.current).ok)recordOverviewQuota(sharedQuota.current)}
  // Default window starts at the launch cutoff: pre-launch days are zero because nothing existed
  // yet, and padding the chart with them says "no activity" where the truth is "not launched".
  const days=range==='launch'?Math.max(1,Math.ceil((metricNow-LAUNCH_CUTOFF_MS)/DAY)+1):Number(range),users=d.users||[]
  const rangeLabel=range==='launch'?at('من الإطلاق'):days>=3&&days<=10?at('آخر {days} أيام',{days}):at('آخر {days} يوم',{days})
  const loadFamily=async id=>{
    const family=overviewFamily(id)
    if(!family||locks.current.size>0||sourceBusy)return
    if(!overviewQuotaStatus(sharedQuota.current).ok){quotaSeen.current=true;return {state:'quota',value:null}}
    if(id==='auth'&&(!canReadAuthStats||!(await confirmAction({message: at('قراءة Auth قد تمسح حتى 20000 حساب وتعدّ طلبات الحذف. تبدأ القراءة المستقلة دي؟')}))))return
    locks.current.add(id);setFamilyStates(old=>({...old,[id]:{state:'loading',asOf:null}}))
    let result
    try{
      if(family.sources.length){result=await onRefresh(family.sources)||{state:'not_requested',value:null}}
      else if(id==='events'){
        if(!Array.isArray(events))setEvents(undefined);setEventStatus('loading')
        result=await readAdminSource(async()=>{const snapshot=await getDocsFromServer(query(collection(db,'events'),where('ts','>=',new Date(Math.max(Date.now()-90*DAY,LAUNCH_CUTOFF_MS))),orderBy('ts','desc'),limit(EVENTS_SAMPLE_LARGE)));return snapshot.docs.map(row=>row.data())})
        note('events',result.value?'ok':result.state==='quota'?'quota':'error')
        if(mounted.current){if(result.value){setEvents(result.value);setEventsStale(false);setEventsCap(EVENTS_SAMPLE_LARGE)}else if(Array.isArray(events))setEventsStale(true);else setEvents(result.value);setEventStatus(result.state)}
      }else if(id==='auth'){
        setAuthStats(null);setAuthErr('')
        result=await readAdminSource(async()=>{const value=await adminApi('/api/account',{action:'auth_stats'},10000);if(!value.ok)throw value;if(!validAuthMetricSummary(value))throw {code:'invalid-response'};return value})
        if(mounted.current){setAuthStats(result.value);setAuthErr(sourceMessage(result.state))}
      }else if(id==='queues'){
        if(mounted.current)setQueueCounts({})
        const rows=await Promise.all(QUEUES.filter(row=>allowedTabs.includes(row.tab)).map(async item=>{
          if(item.tab==='tickets'){
            const first=takeOpeningRead(openingTicket,Date.now(),REFRESH_COOLDOWN_MS)
            if(first)return [item.tab,await first]
          }
          const records=item.all?query(collection(db,item.collection)):query(collection(db,item.collection),item.statuses?where('status','in',item.statuses):where('status','==',item.status))
          return [item.tab,await readAdminSource(async()=>requireMetricCount((await getCountFromServer(records)).data().count))]
        }))
        if(mounted.current){
          const measured=Object.fromEntries(rows)
          setQueueCounts(measured)
          // Replace the fallback as well: an old zero must not hide a failed refresh.
          if(measured.tickets)setTicketCount(measured.tickets)
        }
        result=overviewSourceOutcome(Object.fromEntries(rows))
      }else if(id==='release'){
        setAndroidRelease(null);setDownloads({state:'loading',value:null})
        const [releaseResult,downloadResult]=await Promise.all([
          readAdminSource(async()=>{const response=await fetch(apiUrl('/api/account?action=android_release'));if(!response.ok)throw {status:response.status};const value=await response.json();if(!validAndroidRelease(value))throw {code:'invalid-response'};return value}),
          // The list comes from our own function, which holds the token and lets the edge keep the answer for ten
          // minutes. Read straight from the browser it spent an unauthenticated GitHub budget of 60 an hour per IP,
          // and a night of pushes emptied it (25 Dec 2026).
          readAdminSource(async()=>{const response=await fetch(apiUrl('/api/account?action=github_releases'));if(!response.ok)throw {status:response.status};const body=await response.json();const list=Array.isArray(body?.releases)?body.releases:null;if(!list)throw {code:'invalid-response'};return {sum:apkDownloadsSince(list,LAUNCH_DOWNLOAD_CUTOFF_MS),tags:list.map(row=>String(row?.tag_name||'').replace(/^v/,'')).filter(Boolean),published:latestPublishedRelease(list),newest:newestBuildTag(list)}})
        ])
        // The published-release read can come back empty for reasons that are not "no release": a rate-limited or
        // offline request, a timeout, an unexpected body. Read the stored record as well in that case, from our own
        // function, and keep the state so the card can say which it was.
        let stored=null
        if(releaseResult.state!=='ready'){
          const storedResult=await readAdminSource(async()=>{const response=await fetch(apiUrl('/api/account?action=app_update'));if(!response.ok)throw {status:response.status};const value=await response.json();const release=value?.release;return release&&typeof release.version==='string'?release:null})
          stored=storedResult.state==='ready'?storedResult.value:null
        }
        if(mounted.current){setReleaseState(releaseResult.state);setStoredRelease(stored);setAndroidRelease(releaseResult.value);setDownloads(downloadResult.state==='ready'&&downloadResult.value?{state:'ready',value:downloadResult.value.sum}:downloadResult);setPublishedTags(downloadResult.state==='ready'&&downloadResult.value?downloadResult.value.tags:null);setPublishedRelease(downloadResult.state==='ready'&&downloadResult.value?downloadResult.value.published:null);setNewestBuild(downloadResult.state==='ready'&&downloadResult.value?downloadResult.value.newest:null)}
        result={state:'settled',value:null}
      }
    }catch{result={state:'error',value:null}}
    finally{if(result?.state==='quota'){quotaSeen.current=true;if(overviewQuotaStatus(sharedQuota.current).ok)recordOverviewQuota(sharedQuota.current)}locks.current.delete(id);if(mounted.current)setFamilyStates(old=>({...old,[id]:{state:result?.state||'error',asOf:Date.now()}}))}
    return result
  }

  // What the home screen reads on its own. The home numbers are the reason the console is opened, so this
  // stays automatic - but only the families the home screen actually draws. 'profilesPayments' (50 community
  // profiles + 50 payments) and 'ai' (50 usage rows) were in this list and nothing on this screen renders
  // them: 150 documents per open, every open, for nothing. Both are still one press away in «أدوات», and
  // their own sections read their own pages.
  const AUTO_FAMILIES=['users','counts','queues','release']
  const autoBusy=useRef(false)
  const [eventsCap,setEventsCap]=useState(initialCache?.eventsCap??EVENTS_SAMPLE_LIGHT)
  const runAutoLoad=async()=>{
    if(autoBusy.current||!guard('overview'))return
    autoBusy.current=true;quotaSeen.current=false
    try{
      const cycle=await runOverviewFamilies(AUTO_FAMILIES,id=>withDeadline(loadFamily(id)),()=>quotaSeen.current||!overviewQuotaStatus(sharedQuota.current).ok,id=>{
        if(mounted.current){
          // A stalled family must not hold later cards at 'not requested'.
          locks.current.delete(id)
          setFamilyStates(old=>({...old,[id]:{state:'timeout',asOf:Date.now()}}))
        }
      })
      if(cycle.state==='quota')quotaSeen.current=true
      if(quotaSeen.current){note('overview','quota');setGateNote(at('وصلنا لحد الاستخدام. توقفت القراءة وهنعيد المحاولة {wait}. المعروض آخر بيانات محفوظة.',{wait:waitLabel(30*60e3)}));if(Array.isArray(events))setEventsStale(true);return}
      setEventStatus('loading')
      const light=await readAdminSource(async()=>{const snapshot=await getDocsFromServer(query(collection(db,'events'),where('ts','>=',new Date(Math.max(Date.now()-90*DAY,LAUNCH_CUTOFF_MS))),orderBy('ts','desc'),limit(EVENTS_SAMPLE_LIGHT)));return snapshot.docs.map(row=>row.data())})
      note('overview',light.value?'ok':light.state==='quota'?'quota':'error')
      if(mounted.current){if(light.value){setEvents(light.value);setEventsStale(false);setEventsCap(EVENTS_SAMPLE_LIGHT)}else if(Array.isArray(events))setEventsStale(true);else setEvents(light.value);setEventStatus(light.state)}
    }finally{autoBusy.current=false;if(mounted.current)setAutoLoadedAt(Date.now())}
  }
  // Returning from another tab restores the previous data instead of suppressing a fresh load over empty state.
  // Only an actual completed run can leave a snapshot, and the account and permission scope must match.
  useEffect(()=>{
    if(!cacheKey||!autoLoadedAt)return
    overviewCache={key:cacheKey,at:autoLoadedAt,events,eventsCap,ticketCount,queueCounts,familyStates,downloads,publishedTags,publishedRelease,newestBuild,androidRelease,releaseState,storedRelease,eventStatus,eventsStale}
  },[cacheKey,autoLoadedAt,events,eventsCap,ticketCount,queueCounts,familyStates,downloads,publishedTags,publishedRelease,newestBuild,androidRelease,releaseState,storedRelease,eventStatus,eventsStale])
  useEffect(()=>{
    if(!shouldAutoLoadOverview(sourceBusy,autoBusy.current,autoLoadedAt))return
    void runAutoLoad()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[sourceBusy,autoLoadedAt])

  const signups = useMemo(() => dailySeries(users, u => u.firstSeen, days, metricNow), [users, days, metricNow])
  // The client sample can only be trusted as far as its rows say they are production: rows with no env predate the stamp.
  const activity = useMemo(() => dailySeries((events || []).filter(e => e && e.env === 'prod'), e => e.ts, days, metricNow), [events, days, metricNow])
  // Server-side daily series first: it is counted on the server over the whole day, so it does not depend on the
  // client sample loading. The sample stays as the fallback for a range the series does not cover.
  const { summary } = useAdminSummary()
  const storedSeries = useMemo(() => summarySeriesInfo(summary), [summary])
  const serverRows = useMemo(() => seriesForRange(storedSeries?.rows, days), [storedSeries, days])
  const seriesIsProd = !!storedSeries?.prod
  const serverFirst = serverRows ? seriesPoints(serverRows, 'firstOpens') : null
  const serverActivity = serverRows ? seriesPoints(serverRows, 'events') : null
  // The server summary the old usage strip rendered. Its numbers that existed nowhere else - first opens, the unsplit
  // legacy accounts, the password accounts, Google and the guests - now sit with the other indicators instead of on
  // their own card at the bottom of the page. One call per open, the same one the strip made. It is read before the
  // provider split because that split prefers it over the loaded page.
  // Where a number exists on the server, the server wins over the 50 records this browser loaded. The order is Auth
  // (linked methods, the most accurate), then the server summary (the sign-up method written on every record), and the
  // loaded page only when neither has landed. A share of 50 records is not the collection's share.
  const summarySplit = summary && Number.isFinite(summary.usersGoogle) && Number.isFinite(summary.usersAnonymous) && Number.isFinite(summary.usersUnsplit)
  // One decision, used by the label and by the value: the card may call its number «حسابات مسجّلة» only when the
  // sign-in split was actually read. Otherwise it falls back to the whole record count, and the label has to say so -
  // a fallback under the registered-accounts label would count anonymous opens and pre-provider rows as accounts
  // (19 Dec 2026, review).
  // One card, one source, one number per way of signing up. Auth answers with linked methods when it has been read;
  // otherwise the server summary answers with the method written on every record; the loaded page is the last resort and
  // says so. The rows carry the count and the share together, so no number is printed twice on this screen.
  const providers = useMemo(() => {
    if (authStats?.byProvider) return Object.entries(authStats.byProvider).map(([k, v]) => ({ label: PROVIDER_LABELS[k] || k, value: v }))
    if (summarySplit) return [
      { label: 'حسابات مسجلة بـ Google', value: summary.usersGoogle },
      { label: 'زوار بدون حساب', value: summary.usersAnonymous },
      ...(Number.isFinite(summary.usersPassword) && summary.usersPassword > 0 ? [{ label: PROVIDER_LABELS.password, value: summary.usersPassword }] : []),
      // Records whose sign-in method was never recorded are a category, not a placeholder, and the row only exists when
      // there is something in it: a zero here would read as a real group of people. «غير ذلك» is taken on this screen by
      // the versions card, so this one names what it actually is instead of borrowing that word.
      ...(Number.isFinite(summary.usersUnsplit) && summary.usersUnsplit > 0 ? [{ label: 'طريقة دخول مش مسجّلة', value: summary.usersUnsplit }] : [])
    ]
    return breakdown(users, providerOf, PROVIDER_LABELS)
  }, [authStats, summarySplit, summary, users])
  const platforms = useMemo(() => breakdown(users, u => u.platform, PLATFORM_LABELS), [users])
  const uc = d.st?.userCounts
  // Every figure below that is counted in the browser covers the page this screen loaded, not the collection. The
  // scope is named in each foot: a 1,000-row cap can never fire on a 50-row page, so it warned nobody.
  const userScope = usersScope(users.length, d.st?.usersTotal)
  // Per-version split is counted on the server per version (see userCounts in Admin.jsx): top six, then "other" = records with a version minus those six.
  // One denominator for the whole card, decided in versionSplit.js so the arithmetic is tested without React.
  const versionSplitData = useMemo(() => versionSplit(uc, 6, publishedTags, publishedRelease?.version || androidRelease?.version || ''), [uc, publishedTags, publishedRelease, androidRelease])
  const total = d.st?.usersTotal
  // One version for the whole card: the newest published release from GitHub, and only the stored release record when
  // that read has not landed. Every line that says "آخر إصدار منشور" reads this, so two lines cannot name two versions.
  // What the strip prints: the verified published release, else the stored record, else the reason it could not be
  // read. releaseStrip owns that order so it can be tested without rendering the screen.
  const releaseLine = useMemo(() => releaseStrip(androidRelease, storedRelease, releaseState, lang), [androidRelease, storedRelease, releaseState, lang])
  const publishedVersion = publishedRelease?.version || androidRelease?.version || ''
  const outdated = useMemo(() => {
    const cur = String(publishedVersion).split('.').map(n => parseInt(n, 10))
    if (cur.length < 2 || cur.some(Number.isNaN)) return null
    if (!uc || versionSplitData?.unclassified > 0 || versionSplitData?.older == null) return null
    // One denominator for the whole card. It was the sum of the NAMED versions here while «غير ذلك» was computed
    // against every record that carries a version, so the sentence read «499 من 1079» under bars that add up to
    // 1242: two populations, one card. withVer is the population, and the bucket below is its remainder.
    // 22 Dec 2026, third pass on this one sentence, and the last defect of its kind on the screen: the numerator and
    // the denominator have to describe the same population. The count is now every record on a PUBLISHED release
    // older than the published one (versionSplit.older, taken before the top-N cut so the records folded into
    // «غير ذلك» are included), and the denominator is the records on a published release at all - 724 on the live
    // card. The 519 records whose number was never a release are not in either number; they are the row below, with
    // their own sentence. Against 1,243 the same 367 read as 29.5% of everything; against 724 it reads as 50.7% of
    // the records that are actually on a release, which is the question the card is answering.
    const old = versionSplitData?.older
    const of = versionSplitData?.denom ?? uc.versions.reduce((a, r) => a + r.n, 0)
    const unknown = versionSplitData?.unknown ?? 0
    const known = Math.max(0, of - unknown)
    const newer = Math.max(0, known - (old ?? 0))
    return { old: old ?? 0, known, of, unknown, newer }
  }, [uc, androidRelease, publishedRelease, versionSplitData])
  // Latest published version against the one before it. Installs only, from the same userCounts load the bars use,
  // so the headline and the foot are two readings of one field set and cannot disagree. Web sessions are their own
  // number: a session is not an install, and mixing them is how this screen once reported visitors as phones.
  const versionCompare = useMemo(() => {
    if (!uc?.nativeVersions?.length) return null
    const key = v => String(v || '').split('.').map(n => parseInt(n, 10) || 0)
    const cmp = (a, b) => { const A = key(a), B = key(b); for (let i = 0; i < Math.max(A.length, B.length); i++) { const d = (A[i] || 0) - (B[i] || 0); if (d) return d } return 0 }
    const latestV = String(publishedVersion)
    const rows = uc.nativeVersions.filter(r => r && r.n > 0)
    const latest = latestV ? rows.find(r => r.v === latestV) : null
    const below = rows.filter(r => !latestV || cmp(r.v, latestV) < 0).sort((a, b) => cmp(b.v, a.v))
    // «الإصدار اللي قبله» is a release, so it is read from the release list, not from the highest version any record
    // happens to carry. v2.10.73 exists only as v2.10.73-test425/426/433 - prereleases are not releases - and naming it
    // put a test build on a card about releases (19 Dec 2026, owner's call). A version older than the list reaches keeps
    // its place, and a list that was not read falls back to the old rule instead of inventing a release.
    const publishedBelow = publishedTags && publishedTags.length
      ? publishedTags.map(String).filter(v => isVersionLabel(v) && latestV && cmp(v, latestV) < 0).sort((a, b) => cmp(b, a))[0]
      : ''
    const previous = publishedBelow
      ? { v: publishedBelow, n: (rows.find(r => r.v === publishedBelow) || {}).n ?? 0 }
      : below[0] || null
    const named = rows.reduce((a, r) => a + r.n, 0)
    const web = (uc.webVersions || []).find(r => r.v === latestV)
    return { latestV, latestCount: latest ? latest.n : null, previous, installs: uc.native ?? null, other: uc.native == null ? null : Math.max(0, uc.native - named), webLatest: web ? web.n : null }
  }, [uc, androidRelease, publishedRelease, publishedTags])
  // The three numbers this page leads with, read from the same objects the cards below use, so a tile and its card
  // cannot disagree. The mapping lives in homeHeadline.js and is tested without React: what counts as unread, and what
  // a share over an unread denominator must not become, are decisions rather than markup.
  const headline = headlineNumbers({ downloads, versionCompare, published: publishedRelease, newestBuild })
  // A version people report that no release ever published. The release list this screen already fetches decides it,
  // and the row stays visible on the card instead of shrinking into a footnote.
  const unpublishedVersion = useMemo(() => {
    if (!uc || !Array.isArray(publishedTags) || !publishedTags.length) return null
    // «غير ذلك» is a bucket, not a version: checking it against the release list reported a published app as an
    // unpublished release that needs review. Only real version labels are checked.
    // A version older than the oldest release the list holds is unknown to that list, not unpublished: the
    // releases endpoint only goes back so far (48 releases, oldest v2.4.0 on 13 December), so a stored v2.0.1
    // was being called "not a published release on GitHub" by a list that could not see it. Those rows are
    // left out; the versions card still lists them.
    const rows = (uc.versions || []).filter(r => r && r.n > 0 && isVersionLabel(r.v) && !publishedTags.includes(String(r.v)) && !beyondReleaseList(r.v, publishedTags))
    if (!rows.length) return null
    const top = [...rows].sort((a, b) => b.n - a.n)[0]
    const web = (uc.webVersions || []).find(r => r.v === top.v)
    const install = (uc.nativeVersions || []).find(r => r.v === top.v)
    return { v: top.v, n: top.n, web: web ? web.n : null, installs: install ? install.n : null }
  }, [uc, publishedTags])
  // The people card's source, named on the card itself: Auth when it was read, the server summary otherwise, and the
  // loaded page only when neither has landed.
  // scopeFoot() (usersScope.js) composes its sentence around the loaded/total counts, so the same
  // sentence is built here through at() templates; the Arabic wording is scopeFoot's, unchanged.
  const scopeLabel = userScope.complete
    ? at('كل {have} سجل', { have: userScope.have })
    : userScope.all == null
      ? at('{have} سجل محمّل، والإجمالي مش متاح', { have: userScope.have })
      : at('{have} سجل محمّل من أصل {all}', { have: userScope.have, all: userScope.all })
  const peopleFoot = authStats
    ? at('{source} · طرق مرتبطة، مش تاريخ التسجيل', { source: at(authStats.truncated ? 'عينة محدودة من نظام الدخول' : 'من نظام الدخول') })
    : summarySplit
      ? at('من ملخص السيرفر: الطريقة المحفوظة في كل سجل، مش عينة السجلات المحمّلة')
      : d.usersLoaded ? (userScope.complete ? at('الطريقة المحفوظة في كل سجل مسجل من الإطلاق') : at('على {scope} بس · مش كل الحسابات', { scope: scopeLabel })) : status('users')
  const queue = QUEUES.filter(item => allowedTabs.includes(item.tab))
  // A queue is listed when it has work above zero, or when it was never read: an unread queue carries a dashed
  // pill, never a number, so it cannot be mistaken for a count. Queues read at zero drop out of the list.
  const queueCount = item => overviewQueueRowCount(queueCounts, ticketCount, item.tab)?.value
  // Biggest pile first: a list of what is waiting is only useful if the top row is the one to open now.
  const queueSorted = queue.filter(item => { const c = queueCount(item); return c == null || c > 0 }).sort((a, b) => { const x = queueCount(a), y = queueCount(b); return (Number.isFinite(y) ? y : -1) - (Number.isFinite(x) ? x : -1) })
  // Muse, 21 Dec 2026: the attention card ran the height of the screen. It keeps the four loudest queues and says how
  // many it left out, so the card stays a summary and the rest is one click away in the sidebar.
  const QUEUE_SHOWN = 4
  const visibleQueue = queueSorted.slice(0, QUEUE_SHOWN)
  const queueLeftOut = Math.max(0, queueSorted.length - visibleQueue.length)
  // One sentence for the whole card: when every visible row is waiting on the same read, it is said once above the
  // list instead of five identical lines. Computed here, where the queue state is already resolved — the list
  // itself asks no source for anything.
  const queueAllPending = visibleQueue.length > 0 && visibleQueue.every(item => overviewQueueRowCount(queueCounts, ticketCount, item.tab)?.value == null)
  const queueNote = queueAllPending ? at(sourceMessage(queueStateLabel(visibleQueue.map(item => overviewQueueRowCount(queueCounts, ticketCount, item.tab)).find(c => c?.state)?.state, familyStates.queues?.state))) : ''
  const openTickets = overviewTicketCount(queueCounts, ticketCount)
  const openTicketState = overviewTicketState(queueCounts, ticketCount)
  // The card counts sections with work waiting, not the items inside them: a sum printed under a label about queues
  // read as a queue count. Only rows that were actually read are measured, and the foot says how many were.
  const measuredQueues = queue.map(item => overviewQueueRowCount(queueCounts, ticketCount, item.tab)?.value).filter(Number.isFinite)
  const queueCard = queueCardState({ queueTotal: queue.length, measured: measuredQueues.length, needs: measuredQueues.filter(value => value > 0).length }, lang)
  const queueNeeds = measuredQueues.filter(value => value > 0).length
  const queueItems = measuredQueues.filter(value => value > 0).reduce((sum, value) => sum + value, 0)
  const queueShown = visibleQueue.length > 0 || canReadTickets
  // (declared at the top of the component: `status()` reads it before this point in the body)
  // A function declaration, not a const arrow: the first read of `status` is above this line, so as a const it sat in
  // the temporal dead zone and the screen threw «Cannot access 'status' before initialization» whenever the branch that
  // calls it ran - which is the not-yet-loaded state, the one a cold open and a failed read both land on.
  function status(key) { return at(sourceMessage(sources[key] || 'not_requested')) }
  const sourceRows = Object.values(familyStates)
  const failedReads = sourceRows.filter(row => ['quota','error','timeout'].includes(row?.state)).length
  const loadingReads = sourceRows.filter(row => row?.state === 'loading').length
  const [cleaning, setCleaning] = useState(false)
  const lastRefresh = Math.max(0, ...Object.values(familyStates).map(row => row?.asOf || 0)) || null
  // The line rule: under five days that carry a number there is no trend to draw, so the screen shows the number and
  // names where clean counting starts. The line returns by itself once the series has enough days.
  const chartKey = chartView === 'first' ? 'firstOpens' : 'events'
  const chartPoints = chartView === 'first' ? serverFirst : serverActivity
  const chartDays = serverRows ? daysWithData(serverRows, chartKey) : 0
  const chartTotal = chartPoints ? chartPoints.reduce((sum, point) => sum + point.y, 0) : null
  const chartIsFlat = !!chartPoints && !canDrawLine(serverRows, chartKey)
  // 2026-12-12: the per-day series is counted over production rows only, and no event row carries an environment yet
  // (the app builds in people's hands were compiled before the write path stamped it). A zero here would say «nobody
  // used the app», which is false: 1,007 events exist across all environments. So the card names the state, and the
  // all-environment figure is shown with its label instead of the clean number.
  const prodCountingStarted = !summary || !Number.isFinite(summary.eventsProd) || summary.eventsProd > 0
  // The headline tiles' foot lines are composed in homeHeadline.js with their counts inside the Arabic,
  // so they cannot be dictionary keys. The same branches are worded here through at() templates from the
  // same inputs headlineNumbers() read; the numbers still come from headlineNumbers(), and the Arabic
  // sentences are identical to the helper's. When homeHeadline.js takes a lang, this block goes away.
  const numOrNull = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)
  const headlineInstalls = numOrNull(versionCompare?.installs)
  const headlineCounted = numOrNull(versionCompare?.latestCount)
  const headlineShare = headlineCounted != null && headlineInstalls ? Math.round((headlineCounted / headlineInstalls) * 100) : null
  // 18 Dec 2026: the tile next to this one names its version («v2.10.55») and this one did not, so the
  // count of installs on the published build could not be read against a build. Same source as the
  // branches below: publishedRelease.version, falling back to the latest version the compare read reports.
  const latestVersion = publishedRelease?.version || versionCompare?.latestV
  // The date the newest published release landed, beside a zero. Without it a zero reads as a count that failed or as
  // people refusing to update; with it the reader sees a release that came out hours ago (19 Dec 2026, v2.11.1).
  const publishedOn = publishedRelease?.publishedAt && Number.isFinite(Number(publishedRelease.publishedAt))
    ? arDateTime(new Date(Number(publishedRelease.publishedAt)), { lang })
    : ''
  // In an Arabic sentence a bare number is reordered by the bidi algorithm: «0 من 934» came out «من 934 0», and a
  // thousands separator could land at the wrong end. Isolating each number keeps its digits and its comma together.
  const isoNum = value => `\u2066${fmtNum(value)}\u2069`
  const latestFoot = headlineCounted != null
    ? headlineInstalls == null
      ? at('عدّ التثبيتات الكلي لسه ما اتقراش، فمفيش نسبة هنا')
      : at('من {installs} تثبيت فتح التطبيق{share}', { installs: fmtNum(headlineInstalls), share: headlineShare == null ? '' : at(' · {share}', { share: `\u200e${headlineShare}%\u200e` }) })

    : headlineInstalls == null
      ? at('عدّ التثبيتات ما اتقراش من الخادم، فمفيش رقم هنا')
      : !(publishedRelease?.version || versionCompare?.latestV)
        ? at('آخر إصدار منشور ما اتقراش من GitHub، فمش عارفين نقارن التثبيتات بيه')
        : at('مفيش سجل مثبّت على آخر إصدار منشور{published}{on} — من {installs} تثبيت فتح التطبيق{newest}', { published: publishedRelease?.version ? ` (v${publishedRelease.version})` : '', on: publishedOn ? at(' · اتنشر {on}', { on: publishedOn }) : '', installs: fmtNum(headlineInstalls), newest: newestBuild?.tag ? at(' · أحدث بناء على GitHub {tag}{pre}', { tag: newestBuild.tag, pre: newestBuild.prerelease ? at(' (تجريبي)') : '' }) : '' })
  const prevRow = versionCompare?.previous && numOrNull(versionCompare.previous.n) != null ? versionCompare.previous : null
  const prevShare = prevRow && headlineInstalls ? Math.round((prevRow.n / headlineInstalls) * 100) : null
  const previousFoot = prevRow
    ? `${prevRow.v ? `v${prevRow.v}` : at('إصدار أقدم من غير رقم مسجل')}${headlineInstalls == null ? at(' · عدّ التثبيتات الكلي لسه ما اتقراش، فمفيش مقام ولا نسبة هنا') : at(' · من {installs} تثبيت فتح التطبيق{share}', { installs: fmtNum(headlineInstalls), share: prevShare == null ? '' : ` · \u200e${prevShare}%\u200e` })}`
    : headlineInstalls == null
      ? at('العدّ لسه ما اتقراش')
      : at('مفيش إصدار أقدم مسجل')
  // queueCardState() composes its foot around the read/total counts the same way; same wording via at().
  const queueFoot = !queue.length || !measuredQueues.length
    ? ''
    : measuredQueues.length < queue.length
      ? at('اتراجع {read} من {total} أقسام، والباقي لسه ما اتقرأش', { read: measuredQueues.length, total: queue.length })
      : at('اتراجع {read} من {total} أقسام', { read: measuredQueues.length, total: queue.length })
  const chartSource = serverRows
    ? (seriesIsProd
      ? (chartView === 'first' && !chartIsFlat ? at('من العدّ اليومي على الخادم، بيئة الإنتاج بس من {version} ({date})', { version: ENV_STAMPED_FROM.version, date: ENV_STAMPED_FROM.date }) : at('من العدّ اليومي على الخادم، بيئة الإنتاج بس'))
      : at('من العدّ اليومي على الخادم'))
    : chartView === 'first' ? at('من سجلات التطبيق المحمّلة') : at('من أحدث {cap} حدث، بيئة الإنتاج بس', { cap: eventsCap })
  const chartSubtitle = chartView === 'first'
    ? at('{range} بتوقيت القاهرة {source}، مش تاريخ إنشاء الحساب', { range: rangeLabel, source: chartSource })
    : at('أحداث استخدام مسجلة، مش أشخاص فريدين · {range} بتوقيت القاهرة {source}', { range: rangeLabel, source: chartSource })

  return (
    <div dir={adminDir(lang)}>
      <PageHeader
        title={at('نظرة عامة')}
      />
      {/* What is waiting comes first, at every width: it is the only block on this page that asks for work, and the
          numbers below it are context for it, not the other way round. The three the owner asked for - downloads
          since launch, installs on the published build, installs on the one before it - lead that row, so the
          numbers a daily check reads are the first thing under the card. */}
      <div className="mb-4 flex flex-col gap-4">
      {/* The card earns its place only when something is waiting on a person: rows that still have work,
          or one quiet line when nothing does. Rows that were never read are counted in that line instead of
          five dashed chips, so an unread source reads as a state, not as five broken numbers. */}
      {queueShown&&<div className="min-w-0">
        <Card title={<span className="inline-flex items-center gap-2">{at('محتاج انتباهك')}{queueNeeds>0&&<span title={at('بلاغات ومراجعات عبر الأقسام، مش تذاكر الدعم')} aria-label={at('بلاغات ومراجعات عبر الأقسام، مش تذاكر الدعم')} className="rf-num inline-flex min-w-6 items-center justify-center rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-950 dark:bg-amber-950 dark:text-amber-100">{at(queueNeeds===1?(queueItems===1?'قسم واحد · بلاغ واحد':'قسم واحد · {items} بلاغ'):(queueItems===1?'{sections} فئة · بلاغ واحد':'{sections} فئة · {items} بلاغ'),{sections:fmtNum(queueNeeds),items:fmtNum(queueItems)})}{measuredQueues.length<queue.length?'+':''}</span>}</span>} subtitle={queueNote||undefined} pad={false}>
          {visibleQueue.length ? (
            <ul className="divide-y divide-line dark:divide-night-line">
              {visibleQueue.map(item => {
                const count = overviewQueueRowCount(queueCounts, ticketCount, item.tab)
                return <li key={item.tab}>
                  <button type="button" onClick={() => { markQueueIntent({ tab: item.tab, label: item.label, count: count?.value ?? null }); setTab(item.tab) }} className="flex min-h-12 w-full items-center justify-between gap-x-3 px-4 py-2.5 text-start transition-colors hover:bg-paper dark:hover:bg-white/[.03]">
                    {/* The count sits beside the thing it counts. Pushed to the far edge of a wide card it read as a
                        number with no meaning — Muse's Overview note: «رقم «محتاج انتباهك» معزول عن معناه». */}
                    <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-[13px] text-slate-700 dark:text-slate-200">{at(item.label)}</span>
                      <span className={count?.value == null ? 'rounded-full border border-dashed border-slate-400 px-2 py-0.5 text-xs font-semibold text-slate-500 dark:border-slate-500 dark:text-slate-400' : 'rf-num text-[13px] font-semibold text-slate-700 dark:text-slate-200'}>{count?.value == null ? (queueAllPending ? at('لسه ما اتقرأش') : at(sourceMessage(queueStateLabel(count?.state, familyStates.queues?.state)))) : fmtNum(count.value)}</span>
                      <span className="w-full text-xs text-slate-500 dark:text-slate-400">{at('بيستنى {waits} · العدّ من السيرفر', { waits: at(item.waits) })}</span>
                    </span>
                  </button>
                </li>
              })}
            {queueLeftOut > 0 && <li className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400">{at('و{n} قسم كمان في السايدبار', { n: fmtNum(queueLeftOut) })}
              <details>
                <summary className="min-h-11 cursor-pointer py-3 font-bold text-nile dark:text-mint">{at('افتح قائمة المراجعة')}</summary>
                {queueSorted.slice(QUEUE_SHOWN).map(item => {
                  const value = queueCount(item)
                  const state = overviewQueueRowCount(queueCounts,ticketCount,item.tab)?.state
                  return <button type="button" key={item.tab} className="flex min-h-11 w-full flex-wrap items-center justify-between gap-2 border-t border-line text-start text-sm text-nile dark:border-night-line dark:text-white"
                    onClick={()=>{markQueueIntent({tab:item.tab,label:item.label,count:value??null});setTab(item.tab)}}>
                    <span>{at(item.label)}</span><strong>{value==null?at(sourceMessage(queueStateLabel(state,familyStates.queues?.state))):fmtNum(value)}</strong>
                  </button>
                })}
              </details>
            </li>}
            </ul>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"><p className="text-[13px] text-slate-500 dark:text-slate-400">{at('مفيش حاجة محتاجة انتباهك دلوقتي.')}</p>{allowedTabs.includes('tickets')&&<button type="button" onClick={()=>setTab('tickets')} className="min-h-11 sm:min-h-9 shrink-0 rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-white">{at('افتح قائمة المراجعة')}</button>}</div>
          )}
        </Card>
      </div>}
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-3">
        {/* Muse's Overview note: one card's sentence ran longer than its neighbours', lifted the row, and left 31px of empty card
            beside them. The label names the number; the sentence says what the number counts, in one line. */}
        <Stat lang={lang} label={at('تنزيلات APK')} value={headline.downloads == null ? at('لسه') : fmtNum(headline.downloads)} icon={Download} foot={at(sourceMessage(downloads.state)) || at(headline.downloadsFoot)} onClick={allowedTabs.includes('releases') ? () => setTab('releases') : undefined} />
        {/* 23 Dec 2026: the card read «التطبيق على آخر إصدار منشور · 0», and a zero beside that title says the app is
            current, which is the opposite of what it counts. It counts the installs that opened the latest release, so
            the number is out of the total and the label says what it counts. With no total read yet there is no
            denominator, and the card shows the count alone rather than a number that cannot be read. */}
        <Stat lang={lang} label={at('فتحوا على آخر إصدار منشور')} value={headline.latest == null ? at('لسه') : headlineInstalls == null ? fmtNum(headline.latest) : at('{n} من {total}', { n: isoNum(headline.latest), total: isoNum(headlineInstalls) })} icon={Activity} foot={latestFoot} onClick={allowedTabs.includes('releases') ? () => { markReadIntent('releases'); setTab('releases') } : undefined} />
        <Stat lang={lang} label={at('التطبيق على الإصدار اللي قبله')} value={headline.previous == null ? at('لسه') : fmtNum(headline.previous)} icon={History} foot={previousFoot} onClick={allowedTabs.includes('releases') ? () => setTab('releases') : undefined} />
      </div>
      {/* Three denominators on one screen (all records / app installed / readable version) read as a
          contradiction until the groups are named together, once, in one small line. */}
      {Number.isFinite(uc?.all)&&Number.isFinite(uc?.native)&&Number.isFinite(versionSplitData?.denom)&&<p className="px-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{at('الأرقام دي بتعد حاجات مختلفة: {all} سجل جهاز — كل تثبيت أو إعادة تثبيت بيسيب سجل جديد — منهم {native} تثبيت شغّال دلوقتي، و{withVer} سجل فيه رقم إصدار مقروء. الفرق بين السجلات واللي برقم إصدار {gap} سجل من غير رقم إصدار مقروء.', { all: isoNum(uc.all), native: isoNum(uc.native), withVer: isoNum(versionSplitData.denom), gap: isoNum(Math.max(0, Number(uc.all) - Number(versionSplitData.denom))) })}</p>}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <Button size="sm" disabled={autoBusy.current||sourceBusy} onClick={runAutoLoad}><RefreshCw size={14}/>{at('تحديث')}</Button>
        <details className="group min-w-0 open:basis-full" data-testid="overview-tools" onKeyDown={event=>{
          if(event.key==='Escape'){
            event.currentTarget.open=false
            event.currentTarget.querySelector('summary')?.focus()
          }
        }}>
          <summary className="inline-flex min-h-11 cursor-pointer select-none items-center rounded-xl border border-line px-3 py-3.5 -my-3.5 font-bold dark:border-night-line sm:min-h-0">{at('أدوات')}</summary>
          <div className="mt-2 grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-line bg-paper p-3 dark:border-night-line dark:bg-night-2 sm:grid-cols-2 xl:grid-cols-3 [&_button]:min-h-11 [&_button]:whitespace-normal">
        <Button size="sm" disabled={autoBusy.current||sourceBusy||familyStates.events?.state==='loading'} onClick={()=>{if(guard('events'))void loadFamily('events')}}>{at('عينة أحداث أكبر ({n})', { n: fmtNum(EVENTS_SAMPLE_LARGE) })}</Button>
        {canReadAuthStats&&<Button size="sm" disabled={autoBusy.current||sourceBusy||familyStates.auth?.state==='loading'} onClick={()=>{if(guard('auth'))void loadFamily('auth')}}>{at('طرق الدخول من Auth')}</Button>}
        {canCleanNotifications && <Button size="sm" disabled={cleaning||autoBusy.current||sourceBusy} onClick={async()=>{if(cleaning||!(await confirmAction({message: at('حذف الإشعارات اللي بوستاتها اتمسحت فقط؟ (للمالك)')})))return;setCleaning(true);try{const r=await adminApi('/api/community',{action:'admin_cleanup_orphan_notifications'});window.alert(r.ok?(at('اتفحص {scanned} · يتيم {orphans} · اتمسح {removed}',{scanned:r.scanned,orphans:r.orphans,removed:r.removed})+(r.more?at(' · فيه كمان، شغّلها تاني'):'')):(r.error||at('تعذر التنظيف')))}catch(e){window.alert(failureText(e, lang, at('تعذر التنظيف')))}finally{setCleaning(false)}}}>{cleaning?at('جاري التنظيف…'):at('تنظيف إشعارات البوستات المحذوفة')}</Button>}
          </div>
        </details>
        <div role="status" aria-live="polite" className="flex min-w-0 flex-wrap items-center gap-2 text-slate-700 dark:text-slate-200">
          {loadingReads>0&&<span>{at('جاري قراءة {n} من المصادر', { n: loadingReads })}</span>}
          {failedReads>0&&<span className="rounded-md bg-amber-100 px-2 py-1 font-semibold text-amber-950 dark:bg-amber-950 dark:text-amber-100">{at('مصادر تعذرت قراءتها ({n})', { n: failedReads })}</span>}
          {lastRefresh&&<span>{at('آخر محاولة قراءة')} <time dateTime={new Date(lastRefresh).toISOString()}>{arDateTime(new Date(lastRefresh), { lang })}</time></span>}
        </div>
      </div>
      {(gateNote||eventsStale)&&<p role="status" className="mb-3 text-xs text-amber-700 dark:text-amber-300">{gateNote}{eventsStale&&at(' بيانات الأحداث قديمة (من آخر قراءة ناجحة).')}</p>}

      {/* The trend and the version split sit directly under the numbers: this is what a daily check reads, and both
          used to live far below it - the chart under the release strip and a collapsed details block, the version
          split in the bottom row of cards. */}

      <div className="mt-4 grid grid-cols-1 items-start gap-4 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <Card actions={<div className="flex flex-wrap items-center gap-2"><span className="text-xs text-slate-500 dark:text-slate-400">{at('نطاق الرسم')}</span><Segmented value={range} onChange={setRange} options={[['launch', at('من الإطلاق')], ['7', at('7 أيام')], ['30', at('30 يوم')], ['90', at('90 يوم')]]} /></div>} title={chartView === 'first' ? (serverFirst ? at('أول فتح للتطبيق يومياً') : at('أول ظهور في السجلات يومياً')) : at('نشاط التطبيق يومياً')} subtitle={chartSubtitle}>
            <div className="mb-3 inline-flex rounded-xl border border-line p-0.5 text-xs font-bold dark:border-night-line" role="group" aria-label={at('نوع الرسم')}>
              <button type="button" aria-pressed={chartView === 'first'} onClick={() => setChartView('first')} className={'inline-flex min-h-11 items-center justify-center rounded-lg px-3 py-1.5 sm:min-h-9 ' + (chartView === 'first' ? 'bg-brand text-white' : 'text-slate-500 dark:text-slate-300')}>{at('أول ظهور')}</button>
              <button type="button" aria-pressed={chartView === 'events'} onClick={() => setChartView('events')} className={'inline-flex min-h-11 items-center justify-center rounded-lg px-3 py-1.5 sm:min-h-9 ' + (chartView === 'events' ? 'bg-brand text-white' : 'text-slate-500 dark:text-slate-300')}>{at('الأحداث')}</button>
            </div>
            {chartIsFlat?<div className="py-2 text-center"><p className="mb-1 text-sm font-bold text-nile dark:text-white">{prodCountingStarted ? at('{kind} في {range}', { kind: at(chartView === 'first' ? 'أول فتح' : 'حدث'), range: rangeLabel }) : at('العدّ النضيف لسه ما بدأش')}</p><p className="rf-num text-[32px] font-bold leading-none text-nile dark:text-white" dir="ltr">{fmtNum(prodCountingStarted ? chartTotal : (summary?.eventsTotal ?? null), lang)}</p><p className="mx-auto mt-1.5 max-w-lg text-xs leading-5 text-slate-500 dark:text-slate-400">{prodCountingStarted ? <>{at('العدّ النضيف بيبدأ من نسخة')} <bdi dir="ltr">{ENV_STAMPED_FROM.version}</bdi> ({ENV_STAMPED_FROM.date}){at('، وفيه {days} أيام فيها بيانات. الخط بيرجع لوحده لما يبقى فيه 5 أيام.', { days: chartDays })}</> : <>{at('حدث مسجّل من كل البيئات — الرقم ده مش نضيف وفيه المتصفح والتجارب، وبيتعدّ من الإطلاق (2 ديسمبر) بس مش إجمالي القاعدة. كل الأحداث في القاعدة من أول يوم:')} <bdi dir="ltr">{fmtNum(d.st?.eventsAll ?? null, lang)}</bdi>{at('. مفيش حدث واحد مسجّل بيئة إنتاجه لحد الآن، والعدّ النضيف بيبدأ مع أول بناء للتطبيق بيختم')} <bdi dir="ltr">env</bdi>.</>}</p></div>:chartView === 'first' ? (serverFirst?<LineChart lang={lang} data={serverFirst} label={at('أول فتح للتطبيق يومياً')} valueLabel={at('أول فتح')} emptyText={at('لا توجد بيانات في الفترة دي')} />:d.usersLoaded?<LineChart lang={lang} data={signups} label={at('أول ظهور في السجلات يومياً')} valueLabel={at('سجل بأول ظهور')} emptyText={at('لا توجد بيانات في الفترة دي')} />:<Empty title={status('users')} />) : (serverActivity?<LineChart lang={lang} data={serverActivity} label={at('نشاط التطبيق')} valueLabel={at('حدث')} emptyText={at('لا توجد بيانات في الفترة دي')} />:events === undefined ? <Skeleton className="h-40 w-full" /> : events===null?<Empty title={at(sourceMessage(eventStatus))} />:<LineChart lang={lang} data={activity} label={at('نشاط التطبيق')} valueLabel={at('حدث')} emptyText={at('لا توجد بيانات في الفترة دي')} />)}
            {serverRows && <p role="status" className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{storedSeries?.asOf ? at('الرسم من نسخة محفوظة في المتصفح من آخر قراءة ناجحة على الخادم، بتاريخ {date}. مش قراءة جديدة؛ زرار تحديث بيجيب أحدث.', { date: arDateTime(new Date(storedSeries.asOf), { lang }) }) : at('الرسم من نسخة محفوظة في المتصفح من قراءة سابقة، من غير تاريخ محفوظ. مش قراءة جديدة؛ زرار تحديث بيجيب أحدث.')}{seriesIsProd ? '' : at(' العدّ لسه بيشمل تسجيلات من نسخ تجريبية؛ العدّ النضيف بيبدأ من أول نسخة بتسجّل بيئتها (2.10.55).')}</p>}
            {storedSeries?.unreadable && <p role="status" className="mt-2 text-xs leading-5 text-amber-700 dark:text-amber-300">{at('العدّ اليومي على الخادم ما اتقراش المرة دي. اللي تحت من سجلات التطبيق المحمّلة، مش من عدّ الخادم.')}</p>}
          </Card>
        </div>
        <Card title={at('إصدار التطبيق عند آخر تسجيل دخول')} subtitle={at('التطبيق بيكتب رقم إصداره على سجل المستخدم وقت تسجيل الدخول بس، فالإصدار هنا هو آخر إصدار دخل بيه الشخص — مش الإصدار المثبّت على تليفونه دلوقتي · «غير ذلك» = الباقي')}><div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-paper px-2.5 py-1.5 text-xs text-slate-600 dark:bg-night dark:text-slate-300"><b>{at('آخر Android منشور')}</b> {releaseLine.source!=='none'?<> <bdi>v{releaseLine.version} · Build {releaseLine.build}</bdi> {releaseLine.publishedAt&&<time dateTime={releaseLine.publishedAt}>{arDateTime(new Date(releaseLine.publishedAt), { lang })}</time>} <a className="inline-flex min-h-11 items-center underline" href={releaseLine.apkUrl} target="_blank" rel="noreferrer">{at('تحميل APK')}</a> {releaseLine.workflowRunId&&<a className="inline-flex min-h-11 items-center underline" href={`https://github.com/iamahmedgamal/Rafeeq/actions/runs/${releaseLine.workflowRunId}`} target="_blank" rel="noreferrer">{at('تشغيل النشر المتحقق')}</a>} {releaseLine.message&&<span className="text-slate-500">{releaseLine.message}</span>} </>:<span className="text-slate-500">{releaseLine.message}</span>}</div>{uc && outdated && outdated.of > 0 && <p data-testid="outdated-versions" className="mb-2 rounded-xl bg-paper p-2 text-xs font-bold dark:bg-night">{at('{old} من {known} سجل على إصدار منشور أقدم من', { old: fmtNum(outdated.old), known: fmtNum(outdated.known) })} <bdi dir="ltr">v{publishedVersion}</bdi><span className="mt-1 block font-normal">{at('الحساب: {old} أقدم + {newer} على v{published} أو أحدث = {known} سجل على إصدار منشور، و{unknown} في صف «إصدار غير معروف» من {of} سجل.', { old: fmtNum(outdated.old), newer: fmtNum(outdated.newer), published: publishedVersion, known: fmtNum(outdated.known), unknown: fmtNum(outdated.unknown), of: fmtNum(outdated.of) })}</span></p>}{unpublishedVersion && <p data-testid="unpublished-version" className="mb-2 rounded-xl bg-amber-50 p-2 text-xs font-bold leading-6 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">{at('{n} سجل بيقولوا إنهم على إصدار مش منشور على GitHub{installs}{web}. الرقم اللي هم كاتبينه مش إصدار عمره ما اتنشر، فالكارت تحت بيعدّهم في صف «إصدار غير معروف» بدل ما يعدّهم إصدار. والصف ده بيجمعهم مع إصدارات القايمة مش عارفاها، فبيظهر فيه {unknown} سجل، منهم {n} بتوع الرقم ده.', { n: fmtNum(unpublishedVersion.n), installs: unpublishedVersion.installs != null ? at('، منهم {n} تثبيت فتح التطبيق', { n: fmtNum(unpublishedVersion.installs) }) : '', unknown: fmtNum(versionSplitData?.unknown ?? unpublishedVersion.n), web: unpublishedVersion.web ? at(' و{n} جلسة ويب', { n: fmtNum(unpublishedVersion.web) }) : '' })}</p>}{uc && versionSplitData && versionSplitData.gap > 0 && <p role="status" className="mb-2 rounded-xl bg-amber-50 p-2 text-xs font-bold leading-6 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">{at('مجموع الإصدارات المسماة ({named}) أكبر من عدّ السجلات اللي فيها رقم إصدار ({withVer}) بـ{gap} — العدّين من استعلامين مختلفين على نفس المجموعة، فالنسب هنا محسوبة على مجموع الأجزاء، والفرق محتاج مراجعة.', { named: fmtNum(versionSplitData.named), withVer: fmtNum(versionSplitData.withVer), gap: fmtNum(versionSplitData.gap) })}</p>}{uc && versionSplitData ? <BarList lang={lang} items={versionSplitData.items.map(item => ({ ...item, label: at(item.label) }))} total={versionSplitData.denom} scaleToTotal emptyText={at('لا توجد بيانات إصدار')} /> : <Empty title={status('userCounts')} />}{/* The sentence reads versionCompare, so it carries the same guard the block it came from had: a null compare
              (userCounts not loaded, or no version rows) took the whole home section down on 2026-12-11. */}
              {versionCompare && <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{at('جلسات الويب (native false) مش محسوبة هنا{latest}.', { latest: versionCompare.webLatest != null ? at(': على آخر إصدار {n} جلسة', { n: fmtNum(versionCompare.webLatest) }) : '' })}</p>}</Card>
      </div>

      <ReviewDesk lang={lang} allowedTabs={allowedTabs} series={storedSeries} now={metricNow}
        canReadAuthStats={canReadAuthStats} quota={!overviewQuotaStatus(sharedQuota.current).ok}
        loadedEvents={Array.isArray(events)&&!eventsStale?events.length:null}
        loadedUsers={d.usersLoaded?users.length:null}
        queues={queue.map(item=>({label:at(item.label),count:queueCount(item)}))}/>

      <details className="mt-4 rounded-xl border border-line px-4 py-3 text-sm dark:border-night-line" data-testid="overview-details"><summary className="inline-flex min-h-11 cursor-pointer items-center py-3.5 -my-3.5 font-bold sm:min-h-0">{at('تفاصيل إضافية')}</summary>
      <div className="mt-4">
        <Card title={at('الناس')} subtitle={at('طريقة التسجيل المحفوظة لكل سجل')}>
          {authStats || summarySplit || d.usersLoaded ? <BarList lang={lang} items={providers.map(item => ({ ...item, label: at(item.label) }))} total={authStats?.total ?? (summarySplit ? summary.usersTotal : users.length)} scaleToTotal /> : <Empty title={status('users')} />}
          <p className="mt-3 text-xs leading-6 text-slate-500 dark:text-slate-400">{peopleFoot}</p>
          {authStats && <p className="mt-2 text-xs leading-6 text-slate-500">{at('{limited}{total} حساب محمّل · {linked} متعدد الطرق. النسب من الحسابات المحمّلة، وممكن مجموعها يعدّي 100%. غياب الطريقة مش دليل إنه زائر.', { limited: authStats.truncated ? at('تحميل محدود: ') : '', total: fmtNum(authStats.total), linked: fmtNum(authStats.linkedMultiple) })}</p>}
          {!authStats && authErr && <p className="mt-3 rounded-lg bg-paper px-3 py-2 text-xs leading-5 text-slate-500 dark:bg-night dark:text-slate-400"><AlertTriangle size={12} className="me-1 inline" />{at('الأرقام الدقيقة من نظام الدخول غير متاحة: {msg}', { msg: at(authErr) })}</p>}
        </Card>
      </div>

      <ManualPresence lang={lang} />

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card title={at('نظام جهاز آخر دخول')} subtitle={at('من تعريف المتصفح وقت آخر ظهور')}>{d.usersLoaded ? <BarList lang={lang} items={platforms.map(item => ({ ...item, label: at(item.label) }))} total={users.length} scaleToTotal /> : <Empty title={status('users')} />}{d.usersLoaded&&<p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">{at('النسب على عينة {loaded} سجل محمّل من {total} — مش على كل السجلات.', { loaded: fmtNum(users.length), total: fmtNum(d.st?.usersTotal ?? null, lang) })}</p>}</Card>
        <Card title={at('التطبيق مثبّت على الجهاز')} subtitle={uc ? at('من {all} سجل، بالحقل native اللي التطبيق بيكتبه بنفسه', { all: fmtNum(uc.all) }) : undefined}>{uc ? <BarList lang={lang} sort={false} items={[{ label: at('مثبّت عليه التطبيق'), value: uc.native }, { label: at('جلسة ويب أو متصفح'), value: Math.max(0, uc.all - uc.native) }]} total={uc.all} scaleToTotal /> : <Empty title={status('userCounts')} />}</Card>
      </div>

      <details className="mt-3 rounded-xl border border-line px-4 py-3 text-sm dark:border-night-line"><summary className="inline-flex min-h-11 cursor-pointer items-center py-3.5 -my-3.5 font-bold sm:min-h-0">{at('مؤشرات تانية')}</summary>
        <div className="mt-3 space-y-4">
          <section>
            <p className="mb-2 text-xs font-bold text-slate-600 dark:text-slate-300">{at('الشغل المستني')}</p>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Stat lang={lang} label={at('أقسام فيها شغل مستني')} value={typeof queueCard.value==='number'?fmtNum(queueCard.value):at(queueCard.value)} icon={LifeBuoy} tone={queueNeeds ? 'warn' : 'brand'} foot={queueFoot||undefined} />
          <Stat lang={lang} label={at('تذاكر مفتوحة')} value={openTickets == null ? at('لسه') : fmtNum(openTickets)} icon={LifeBuoy} foot={at(sourceMessage(allowedTabs.includes('tickets') ? queueStateLabel(openTicketState, familyStates.queues?.state) : 'forbidden'))} tone={openTickets ? 'warn' : 'brand'} onClick={allowedTabs.includes('tickets') ? () => setTab('tickets') : undefined} />
          <Stat lang={lang} label={at('المساعد الذكي · آخر 7 أيام')} value={aiWindow ? fmtNum(aiWindow.total) : at('لسه')} icon={MessageCircle} tone={aiWindow && pct(aiWindow.fallback, aiWindow.total) > 30 ? 'bad' : 'brand'} foot={aiWindow ? at('{pct}% ردود احتياطية · وسيط {median}{slow} من {samples} قياس', { pct: pct(aiWindow.fallback, aiWindow.total), median: aiWindow.medianMs == null ? at('لسه') : fmtNum(aiWindow.medianMs) + 'ms', slow: aiWindow.latencySamples > 0 ? at(' · {pct}% فوق 9 ثواني', { pct: pct(aiWindow.slow, aiWindow.latencySamples) }) : '', samples: fmtNum(aiWindow.latencySamples) }) : at('ملخص 7 أيام من الخادم لسه ما وصلش — مفيش رقم من عينة قديمة هنا')} onClick={allowedTabs.includes('ai') ? () => setTab('ai') : undefined} />
            </div>
          </section>
          <section>
            <p className="mb-2 text-xs font-bold text-slate-600 dark:text-slate-300">{at('التطبيق')}</p>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat lang={lang} label={at('أول فتح للتطبيق')} value={summary && Number.isFinite(summary.installsProd) ? (summary.installsProd > 0 ? fmtNum(summary.installsProd) : at('لسه ما بدأش')) : Number.isFinite(summary?.installs) ? fmtNum(summary.installs) : at('لسه')} icon={Smartphone} foot={summary && Number.isFinite(summary.installsProd) ? (summary.installsProd > 0 ? at('من ملخص السيرفر: أول فتح، وبيئة الإنتاج بس (من 2.10.55)') : at('مفيش أول فتح مسجّل بيئة إنتاجه لحد الآن. كل البيئات: {all} (مش نضيف، فيه المتصفح والتجارب)', { all: Number.isFinite(summary.installs) ? fmtNum(summary.installs) : at('لسه') })) : (summary ? at('ملخص السيرفر لسه ما حسبش عدّ الإنتاج لوحده') : at('ملخص السيرفر لسه ما اتقراش'))} />
          {/* An account is a sign-in that was recorded: Google plus email/password. `total - anonymous` was wrong here - it
            counted the 51 records written before the provider field shipped as accounts, so the card read 61 where the
            answer is 10. The leftovers get their own sentence under the number instead of a fourth slice of the pie. */}
        <Stat lang={lang} label={at(summarySplit && Number.isFinite(summary.usersPassword) ? 'حسابات مسجّلة' : 'كل السجلات')} value={summarySplit && Number.isFinite(summary.usersPassword) ? fmtNum(summary.usersGoogle + summary.usersPassword) : Number.isFinite(uc?.all)?fmtNum(uc.all):Number.isFinite(total)?fmtNum(total):at('لسه')} icon={Users} foot={summarySplit && Number.isFinite(summary.usersPassword) ? at('من {installs} تثبيت فتح التطبيق · ومعاهم {anon} جلسة مجهولة — فتح من غير تسجيل دخول، مش حساب{left}', { installs: Number.isFinite(uc?.native) ? fmtNum(uc.native) : at('لسه'), anon: fmtNum(summary.usersAnonymous), left: Number.isFinite(summary.usersUnsplit) && summary.usersUnsplit > 0 ? at(' · و{old} سجل من قبل ما نسجّل طريقة الدخول', { old: fmtNum(summary.usersUnsplit) }) : '' }) : Number.isFinite(uc?.all) ? at('عدّ سجلات مميزة على الخادم في كولكشن المستخدمين كله، من غير أي فلتر، مش حسابات دخول') : Number.isFinite(total) ? at('من ملخص السيرفر: كل سجلات المستخدمين. عدّ الكولكشن الكامل مش مقروء المرة دي') : status('userCounts')} />
          <Stat lang={lang} label={at('نشطين آخر 7 أيام')} value={Number.isFinite(uc?.active7)?fmtNum(uc.active7):at('لسه')} icon={Activity} foot={uc ? at('من الخادم: سجلات اتفتح فيها التطبيق خلال آخر 7 أيام. lastSeen بيتكتب مع كل فتح أو دخول، فده «فتح التطبيق» مش دقايق استخدام ومش اتصال حي') : status('userCounts')} />
          <Stat lang={lang} label={at('سجلات من تاريخ الإطلاق (2 ديسمبر)')} value={Number.isFinite(uc?.launch)?fmtNum(uc.launch):at('لسه')} icon={Users} foot={uc ? at('عدّ سجلات مميزة فيها تاريخ أول ظهور (firstSeen) بعد تاريخ الإطلاق؛ السجلات الأقدم اللي من غير firstSeen مش داخلة هنا وداخلة في كارت «كل سجلات المستخدمين»') : status('userCounts')} />
            </div>
          </section>
          <section>
            <p className="mb-2 text-xs font-bold text-slate-600 dark:text-slate-300">{at('الأرقام المفصّلة')}</p>
          <Card title={at('مؤشرات الاستخدام')} subtitle={at('أرقام منفصلة من سجلات التطبيق ومصادر التحقق')}>
            <dl className="divide-y divide-line dark:divide-night-line" data-testid="usage-metrics">{[
              { label: 'سجلات ربط إشعارات (الكل، مش مفلترة بالإطلاق)', value: d.tokensCount },
              // An unread subscription count is «لسه», never a dash: a dash in a value slot reads as zero.
              { label: 'اشتراكات Pro فعّالة (رقم من السيرفر: الحسابات المسجّلة pro وحالتها active، من غير مراجعة تاريخ الانتهاء)', value: proUsersLoaded?proUsersCount:null, text: proUsersLoaded?null:'لسه' },
            ].map(item => <div key={item.label} className="flex items-start justify-between gap-3 py-2 text-xs"><dt className="leading-6">{at(item.label)}</dt><dd className="shrink-0 pt-1 font-bold rf-num">{item.text ? at(item.text) : (item.value == null ? at('لسه') : fmtNum(item.value))}</dd></div>)}</dl>
          </Card>
          </section>
        </div>
      </details>

      <div className="mt-4"><ActivityTimeline events={events===undefined?null:events} state={at(sourceMessage(eventStatus))} lang={lang} /></div>

      {allowedTabs.includes('services')&&<GovernmentQuality lang={lang}/>}
      </details>

      <details className="mt-4 rounded-xl border border-line px-4 py-3 text-sm dark:border-night-line" data-testid="about-numbers">
        <summary className="inline-flex min-h-11 cursor-pointer items-center py-3.5 -my-3.5 font-bold sm:min-h-0">{at('عن الأرقام وحدودها')}</summary>
        <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">{at('المؤشرات بتتحمل تلقائيًا مع فتح الصفحة بقراءات محدودة تحفظ الحصة المجانية. قراءتين ثقيلتين بس يدويتين عند الحاجة: عينة أحداث أكبر وقراءة Auth. «لسه» معناها الرقم ما اتقراش، مش صفر.')}</p>
      {import.meta.env.VITE_RAFEEQ_WEB_BUILD?.sha&&<p className="mb-3 text-xs text-slate-500 dark:text-slate-400" title={import.meta.env.VITE_RAFEEQ_WEB_BUILD.sha}>
        {at('نسخة الموقع · {sha}', { sha: import.meta.env.VITE_RAFEEQ_WEB_BUILD.sha.slice(0,12) })}
      </p>}
      <details className="mt-4 rounded-xl border border-line px-4 py-3 text-sm dark:border-night-line">
        <summary className="inline-flex min-h-11 cursor-pointer items-center py-3.5 -my-3.5 font-bold sm:min-h-0">{at('حالة مصادر الداشبورد')}</summary>
        <dl className="mt-2 grid gap-2 sm:grid-cols-2">
          {Object.entries({ settings:'إعدادات التطبيق', users:'المستخدمين', usersTotal:'إجمالي المستخدمين', userCounts:'عدّ السجلات والإصدارات', events:'أحدث الأحداث', eventsTotal:'إجمالي الأحداث', installs:'التثبيتات', profiles:'ملفات المجتمع', payments:'طلبات الدفع', tokens:'الإشعارات', staff:'المشرفين', ai:'سجل المساعد' }).map(([key,label]) =>
            <div key={key}><dt className="font-semibold">{at(label)}</dt><dd>{status(key) || at('اتحمّل من السيرفر')}</dd></div>
          )}
        </dl>
      </details>
      <details className="mt-4 rounded-xl border border-line px-4 py-3 text-sm dark:border-night-line" data-testid="metric-definitions">
        <summary className="inline-flex min-h-11 cursor-pointer items-center py-3.5 -my-3.5 font-bold sm:min-h-0">{at('تعريف الأرقام وحدودها')}</summary>
        <dl className="mt-3 space-y-4">
          {METRIC_DEFINITIONS.map(([label, definition]) => <div key={label}><dt className="font-bold">{at(label)}</dt><dd className="mt-1 leading-7 text-slate-600 dark:text-slate-300">{at(definition)}</dd></div>)}
        </dl>
      </details>
      </details>
    </div>
  )
}
