/**
 * Review-only pilot: station-presence reports, not vehicle GPS. No client can write Firestore here.
 * All public projections are aggregate and allowlisted. Default OFF until cleanup and edge limits are verified.
 */
import {createHash, createHmac} from 'node:crypto'
import {fromFsDoc, getGoogleAccessToken, getServiceAccount, partialUpdateWrite, verifyUserToken} from './_firebaseAdmin.js'
import {secretMatches} from './_cronSecret.js'

const MINUTE = 60_000
const TTL = 10 * MINUTE
const SHARE_WINDOW = 5 * MINUTE
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const ID = /^\d{1,20}$/
const SHA = /^[a-f0-9]{32}$/
const TRAIN = /^\d{1,5}$/
const allowed = new Set(['train_crowd_report','train_crowd_read','train_crowd_probe','train_crowd_cleanup'])
const stationIds = new Set([
  '606535391914229842','606535392467877956','606535391364775989','606535384603557938','606535391914229829',
  '606535391364776019','606535390282645575','606535386352582723','606534187276566625','606535388638478397',
  '606535390819516493','606535383991189573','606535390819516470','606535386352582751','606535383991189592',
  '606535388638478418','606535391364776008','606535383991189602','606535383991189582','606535391364776001',
  '606535391914229815','606535391914229822','606535392467877941','606535392467877944','606535386352582719'
]) // IDs with verified coordinates in pinned Native EnrStations.kt; no coordinate received or stored.
const digest = value => createHash('sha256').update(value).digest('hex').slice(0,32)
const tag = (key, value) => createHmac('sha256',key).update(value).digest('hex').slice(0,32)
const isInteger = v => typeof v === 'number' && Number.isSafeInteger(v)
const minStamp = v => Math.floor(v/MINUTE)
const safelyMinute = v => Math.abs(v) <= 8.64e15 && isInteger(v)
const exactId = v => typeof v === 'string' && ID.test(v)
const stamp = iso => {
  if (typeof iso !== 'string' || !/(Z|[+-]\d\d:\d\d)$/.test(iso)) return null
  const ms = Date.parse(iso)
  return Number.isFinite(ms) ? ms : null
}
export const isTrainCrowdAction = action => allowed.has(action)
export const trainCrowdEnabled = env => env.TRAIN_CROWD_ENABLED === '1' &&
  env.TRAIN_CROWD_EDGE_LIMIT_READY === '1' && env.TRAIN_CROWD_CLEANUP_READY === '1' &&
  typeof env.TRAIN_CROWD_HMAC_SECRET === 'string' && env.TRAIN_CROWD_HMAC_SECRET.length >= 32

// Refuse every extra field, especially coordinates, speed, identity, caller source or free text.
export function validateCrowdRequest(body, now) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const action = body.action
  const report = action === 'train_crowd_report'
  if (!report && action !== 'train_crowd_read' && action !== 'train_crowd_probe') return null
  const keys = new Set(['action','trainNumber','fromId','toId','departMs','arriveMs',...(report ? ['stationId','observedMinute'] : [])])
  if (Object.keys(body).length !== keys.size || Object.keys(body).some(k => !keys.has(k))) return null
  const {trainNumber,fromId,toId,departMs,arriveMs,stationId,observedMinute} = body
  if (typeof trainNumber !== 'string' || !TRAIN.test(trainNumber) || !exactId(fromId) || !exactId(toId) ||
      fromId === toId || !stationIds.has(fromId) && !stationIds.has(toId) ||
      !safelyMinute(departMs) || !safelyMinute(arriveMs) || arriveMs <= departMs ||
      arriveMs - departMs > DAY || departMs > now + (action==='train_crowd_read' ? DAY : 15*MINUTE) || departMs < now - 30*HOUR ||
      now > arriveMs + 6*HOUR) return null
  if (report && (!stationIds.has(stationId) || !isInteger(observedMinute) ||
      observedMinute > minStamp(now) || observedMinute < minStamp(now)-2 ||
      observedMinute < minStamp(departMs) - 15)) return null
  return {action,trainNumber,fromId,toId,departMs,arriveMs,...(report ? {stationId,observedMinute} : {})}
}

export function parseCrowdTimetable(text) {
  // ENR can encode its 18-digit station IDs as JSON numbers. Preserve the decimal token BEFORE Number parsing.
  // If the reply contains an escaped string that makes this conversion invalid, JSON.parse fails closed.
  if (typeof text !== 'string' || text.length > 4_000_000) return []
  let raw
  try { raw = JSON.parse(text.replace(/"id"\s*:\s*(\d{1,20})(?=\s*[,}])/g,'\"id\":\"$1\"')) } catch { return [] }
  if (!Array.isArray(raw) || raw.length > 10_000) return []
  const trips = []
  for (const row of raw) {
    const no = String(row?.name ?? ''), start = stamp(row?.startDate)
    if (!TRAIN.test(no) || start == null || !Array.isArray(row?.points) || row.points.length < 2 || row.points.length > 300) continue
    let cursor = start
    const stops = []
    for (const [order,p] of row.points.entries()) {
      const id = p?.id, integer = value => (typeof value==='number' || typeof value==='string' && /^\d+$/.test(value))?Number(value):NaN, t = integer(p?.t), st = integer(p?.st)
      if (!exactId(id) || p?.t == null || p?.st == null || !isInteger(t) || !isInteger(st) || t < 0 || st < 0 || t > 1440 || st > 1440) break
      if (order) cursor += t*MINUTE
      const arrival = cursor
      cursor += st*MINUTE
      if (cursor - start > 36*HOUR) break
      stops.push({id,order,arrival,departure:cursor})
    }
    if (stops.length === row.points.length) trips.push({no,start,stops})
  }
  return trips
}

/** Same full-run identity for passengers boarding at different stops. Ambiguous/duplicate trip evidence is refused. */
export function reconcileCrowdRun(trips, req) {
  const hits = []
  for (const trip of trips) {
    if (trip.no !== req.trainNumber) continue
    const from = trip.stops.filter(s=>s.id===req.fromId && minStamp(s.departure)===minStamp(req.departMs))
    const to = trip.stops.filter(s=>s.id===req.toId && minStamp(s.arrival)===minStamp(req.arriveMs))
    if (from.length!==1 || to.length!==1 || from[0].order>=to[0].order) continue
    hits.push({trip,from:from[0],to:to[0]})
  }
  if (hits.length!==1) return null
  const {trip,from,to}=hits[0]
  const runId = digest([trip.no,trip.start,...trip.stops.map(s=>s.id)].join('|'))
  const candidates = trip.stops.filter(s=>s.id===req.stationId && s.order>=from.order && s.order<=to.order)
  return {runId,trip,station:candidates.length===1 ? candidates[0] : null}
}

const slotOf = minute => Math.floor(minute/5)*5
const plainReport = (r,now) => r && exactId(r.stationId) && isInteger(r.order) && isInteger(r.minute) &&
  r.minute <= minStamp(now) && minStamp(now)-r.minute<=10 && SHA.test(r.tag)

/** Private entries contain one run-scoped HMAC tag, coarse station, rounded 5-minute bucket. No raw identity/GPS. */
export function addCrowdSignal(old, {run, request, participant, now}) {
  const station = run.station
  if (!station || !SHA.test(participant)) return null
  const seen = Array.isArray(old?.signals) ? old.signals.filter(r=>plainReport(r,now)).slice(-40) : []
  const minute = slotOf(request.observedMinute)
  const wall = minStamp(station.arrival)
  // Conservative plausible window. A station report is not evidence of actual vehicle position.
  if (request.observedMinute < wall - 15 || request.observedMinute > wall + 360) return null
  const userSignals = seen.filter(r=>r.tag===participant)
  if (userSignals.some(r=>r.order >= station.order)) return null
  if (old?.summary && Number.isInteger(old.summary.order) && station.order < old.summary.order) return null
  const signals = [...seen,{stationId:station.id,order:station.order,minute,tag:participant}].slice(-40)
  // Same station and 5-minute slot from >=3 different authenticated accounts. No single rider is published.
  const matching = signals.filter(r=>r.stationId===station.id && r.order===station.order && r.minute===minute)
  const confirmed = new Set(matching.map(r=>r.tag)).size>=3
  let summary = old?.summary && publicCrowdView(old,now).state==='riders' ? old.summary : null
  if (confirmed && (!summary || station.order>=summary.order)) {
    // Time is intentionally a 5-minute bucket. Delay is an honest coarse estimate from the schedule, not speed.
    summary = {stationId:station.id,order:station.order,observedMinute:minute,
      delayMinutes:Math.max(0,Math.round((minute-wall)/5)*5)}
  }
  return {signals,summary,expiresAtMs:now+30*MINUTE}
}

export function publicCrowdView(row, now) {
  const s = row?.summary
  if (!s || !stationIds.has(s.stationId) || !isInteger(s.observedMinute) || !isInteger(s.delayMinutes) ||
      !isInteger(row.expiresAtMs) || row.expiresAtMs<=now ||
      now-s.observedMinute*MINUTE >= TTL || s.observedMinute*MINUTE > now ||
      s.delayMinutes<0 || s.delayMinutes>360) return {state:'schedule'}
  // Explicit allowlist: never spread private docs, HMAC tags or counters to callers.
  return {state:'riders',stationId:s.stationId,observedMinute:s.observedMinute,delayMinutes:s.delayMinutes,
    source:'riders_aggregate'}
}

const cairoDate = ms => {
  const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(ms))
  const get = type => parts.find(p=>p.type===type)?.value
  return [get('year'),get('month'),get('day')].join('-')
}
const scheduleCache = new Map()
async function trustedSchedule(req, fetcher, now) {
  const date = cairoDate(req.departMs), before = cairoDate(req.departMs-DAY)
  const k = before+'|'+date
  let entry = scheduleCache.get(k)
  if (entry && entry.until>now) return entry.job
  const job = (async()=>{
    const url = new URL('https://obs.enr.gov.eg/api/v1/trainWorkOrders/timeTable')
    url.searchParams.set('from',before); url.searchParams.set('to',date)
    const r = await fetcher(url.toString(),{signal:AbortSignal.timeout(12_000),redirect:'error'})
    if (!r.ok) return []
    const text = await r.text()
    return parseCrowdTimetable(text)
  })().catch(()=>[])
  scheduleCache.set(k,{until:now+5*MINUTE,job})
  if (scheduleCache.size>4) scheduleCache.delete(scheduleCache.keys().next().value)
  const trips = await job
  if (!trips.length) scheduleCache.delete(k)
  return trips
}

// A finite in-isolate brake. It is NOT a distributed guarantee. Production edge rate limiting is an enable gate.
const isolateLimits = new Map()
function localGate(key, now) {
  if ((isolateLimits.get(key)||0)>now) return false
  isolateLimits.set(key, now+10_000)
  if (isolateLimits.size>1000) isolateLimits.delete(isolateLimits.keys().next().value)
  return true
}

function firestoreStore(sa, token, fetcher) {
  const path = 'projects/'+sa.project_id+'/databases/(default)/documents'
  const base = 'https://firestore.googleapis.com/v1/'+path
  const headers = {Authorization:'Bearer '+token,'Content-Type':'application/json'}
  return {
    async get(name) {
      const r=await fetcher(base+'/'+name,{headers,signal:AbortSignal.timeout(8_000)})
      if(r.status===404) return {value:null,precondition:{exists:false}}
      if(!r.ok) throw new Error('unavailable')
      const d=await r.json()
      if (!d.updateTime || d.name!==path+'/'+name) throw new Error('invalid')
      return {value:fromFsDoc(d),precondition:{updateTime:d.updateTime}}
    },
    async commit(items) {
      const r=await fetcher(base+':commit',{method:'POST',headers,signal:AbortSignal.timeout(8_000),body:JSON.stringify({
        writes:items.map(({name,value,precondition})=>partialUpdateWrite(path+'/'+name,value,precondition))
      })})
      return r.ok
    },
    async cleanup(now) {
      let count=0
      for (const collectionId of ['trainCrowdStates','trainCrowdRate','trainCrowdBudget']) {
        const q=await fetcher(base+':runQuery',{method:'POST',headers,signal:AbortSignal.timeout(8_000),body:JSON.stringify({structuredQuery:{
          from:[{collectionId}],where:{fieldFilter:{field:{fieldPath:'expiresAtMs'},op:'LESS_THAN_OR_EQUAL',value:{integerValue:String(now)}}},limit:25
        }})})
        if(!q.ok) throw new Error('cleanup unavailable')
        const rows=(await q.json()).map(x=>x.document).filter(Boolean)
        const prefix=path+'/'+collectionId+'/'
        const writes=rows.map(d=>{
          if (!d.name?.startsWith(prefix) || d.name.slice(prefix.length).includes('/') || !d.updateTime) throw new Error('invalid cleanup')
          return {delete:d.name,currentDocument:{updateTime:d.updateTime}}
        })
        if(writes.length){
          const result=await fetcher(base+':commit',{method:'POST',headers,signal:AbortSignal.timeout(8_000),body:JSON.stringify({writes})})
          if(!result.ok) throw new Error('cleanup conflict')
          count+=writes.length
        }
      }
      return count
    }
  }
}

const genericReply = (res,status,code) => res.status(status).json({ok:false,code,error:code})
export async function handleTrainCrowd(req,res,deps={}) {
  res.setHeader('cache-control','no-store')
  const env=deps.env||process.env, now=deps.now?.()??Date.now(), fetcher=deps.fetcher||fetch
  const action=req.body?.action
  if (action!=='train_crowd_cleanup' && !trainCrowdEnabled(env)) return genericReply(res,503,'service_unavailable')
  try {
    const sa=(deps.getServiceAccount||getServiceAccount)()
    if (!sa) return genericReply(res,503,'service_unavailable')
    if(action==='train_crowd_cleanup') {
      if(!secretMatches(req.headers.authorization,env.CRON_SECRET)) return genericReply(res,401,'unauthorized')
      const store=deps.store||firestoreStore(sa,await getGoogleAccessToken(sa,['https://www.googleapis.com/auth/datastore']),fetcher)
      return res.status(200).json({ok:true,deleted:await store.cleanup(now)})
    }
    const request=validateCrowdRequest(req.body,now)
    if(!request) return genericReply(res,400,'bad_request')
    const authHeader=req.headers.authorization||''
    if(!authHeader.startsWith('Bearer ')||authHeader.length>10_000||!localGate(digest(authHeader+'|'+action),now)) return genericReply(res,429,'rate_limited')
    const user=await (deps.verifyUserToken||verifyUserToken)(req)
    if(!user||user.isAnonymous||!user.emailVerified||typeof user.uid!=='string') return genericReply(res,401,'unauthorized')
    if(!localGate(tag(env.TRAIN_CROWD_HMAC_SECRET,'local|'+user.uid+'|'+action),now)) return genericReply(res,429,'rate_limited')
    if(action==='train_crowd_probe') {
      const trips=await (deps.loadSchedule||trustedSchedule)(request,fetcher,now)
      return reconcileCrowdRun(trips,request) ? res.status(200).json({ok:true}) : genericReply(res,409,'service_unavailable')
    }
    const store=deps.store||firestoreStore(sa,await getGoogleAccessToken(sa,['https://www.googleapis.com/auth/datastore']),fetcher)
    const day=cairoDate(now), secret=env.TRAIN_CROWD_HMAC_SECRET
    const budgetName='trainCrowdBudget/'+day, rateName='trainCrowdRate/'+tag(secret,day+'|'+user.uid)
    const budget=await store.get(budgetName)
    const current=budget.value||{}, report=action==='train_crowd_report'
    // Successful-operation caps. Edge authenticating limits and cleanup are required to cap rejected reads too.
    if ((report ? current.report||0 : current.read||0)>=(report?200:450)) return genericReply(res,429,'rate_limited')
    const rate=await store.get(rateName), previous=rate.value||{}
    if (report ? (now-(previous.lastReportMs||0)<60_000 || (previous.reports||0)>=12)
               : (now-(previous.lastReadMs||0)<120_000 || (previous.reads||0)>=12)) return genericReply(res,429,'rate_limited')
    const trips=await (deps.loadSchedule||trustedSchedule)(request,fetcher,now)
    const run=reconcileCrowdRun(trips,request)
    if(!run || report && !run.station) return genericReply(res,409,'service_unavailable')
    const name='trainCrowdStates/'+run.runId, record=await store.get(name)
    const items=[
      {name:budgetName,precondition:budget.precondition,value:{read:current.read||0,report:current.report||0,
        [report?'report':'read']:(report?current.report||0:current.read||0)+1,expiresAtMs:now+2*DAY}},
      {name:rateName,precondition:rate.precondition,value:{lastReadMs:previous.lastReadMs||0,lastReportMs:previous.lastReportMs||0,
        reads:previous.reads||0,reports:previous.reports||0,[report?'lastReportMs':'lastReadMs']:now,
        [report?'reports':'reads']:(report?previous.reports||0:previous.reads||0)+1,expiresAtMs:now+2*DAY}}
    ]
    let next=record.value
    if(report) {
      next=addCrowdSignal(next,{run,request,participant:tag(secret,run.runId+'|'+user.uid),now})
      if(!next) return genericReply(res,409,'bad_request')
      items.push({name,precondition:record.precondition,value:next})
    }
    if(!await store.commit(items)) return genericReply(res,409,'service_unavailable')
    return res.status(200).json({ok:true,...publicCrowdView(next,now)})
  } catch {
    return genericReply(res,503,'service_unavailable')
  }
}
