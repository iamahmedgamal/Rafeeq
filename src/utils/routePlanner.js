// مسار من مكان لمكان: تحليل الكلام العادي، تركيب المسار من بيانات الشبكة اللي في الشجرة،
// والصياغة المصرية للجواب. منطق خالص بلا React وبلا Firebase، يتختبر بـ node --test.
//
// المبدأ: مفيش اختراع. كل ضلع في المسار لازم يكون طالع من بيانات موجودة (محطات مترو،
// محطات BRT، LRT، مونوريل، مواقف ميكروباص، خطوط نقل عام، نصائح تنقل مجتمعية). اللي
// البيانات ما بتقولوش يطلع في unknowns، مش في رقم مخترع.
import { arDate } from './dateFormat.js'
import {
  METRO_LINES, METRO_STATIONS, BRT_ROUTE, LRT_AND_MONORAIL,
  MICROBUS_HUBS, GIZA_YARDS, PUBLIC_BUSES, TRAIN_STATIONS, METRO_FARE_SOURCE, metroFareForStations
} from '../data/transit.js'
import { TRANSFER_TIPS } from '../data/transferTips.js'

// السلم نفسه في data/transit.js (مبني على الشرائح المنشورة)؛ معاد تصديره هنا لأن المسار هو اللي بيسعّر.
export { metroFareForStations }

// ---------------------------------------------------------------------------
// نصوص وأرقام
// ---------------------------------------------------------------------------

// نفس طي البحث في globalSearch.foldSearchText (NFKC، حركات وتطويل، ألف، ى→ي،
// أرقام عربية→لاتينية، ة→ه، ؤ→و، ئ→ي). مكرر هنا عمدًا عشان الملف ما يسحبش بيانات
// فهرس البحث كله لمجرد دالة نص.
export function foldRouteText(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[٠-٩۰-۹]/g, char => String(char.codePointAt(0) & 15))
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ').trim()
}

// مفتاح المكان للمقارنة: كلمات مفصولة ومرتبة، مش نص متسلسل. «الدقي والمهندسين»
// و«المهندسين والدقي» نفس المكان، و«ميدان لبنان (المهندسين)» و«ميدان لبنان والمهندسين»
// كمان. ترتيب الكلمات والواو والأقواس مش بيفرّقوا.
export function placeKey(value) {
  const words = foldRouteText(value)
    .replace(/[()[\]{}«»"'.,،؛:!?\-–—_/\\]/g, ' ')
    .split(' ')
    .map(word => word.replace(/^و(?=.{3,})/, ''))
    .filter(Boolean)
  return [...new Set(words)].sort().join(' ')
}

// الأرقام في التطبيق لاتينية دايمًا، حتى لما النص جاي من مصدر مكتوب بأرقام عربية.
export function latinDigits(value) {
  return String(value ?? '').replace(/[٠-٩۰-۹]/g, char => String(char.codePointAt(0) & 15))
}

const AR_DIGITS = /[0-9]/

// مسافة بالكيلومتر بين نقطتين.
function kmBetween(a, b) {
  if (!a || !b) return null
  if (![a.lat, a.lng, b.lat, b.lng].every(Number.isFinite)) return null
  const R = 6371
  const dLat = (b.lat - a.lat) * Math.PI / 180
  const dLng = (b.lng - a.lng) * Math.PI / 180
  const la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

// المشي في القاهرة على 5 كم/س تقريبًا = 12 دقيقة للكيلومتر، وأقل من دقيقتين ما ينفعش يتحسب.
function walkingMinutes(km) {
  if (!Number.isFinite(km)) return null
  return Math.max(2, Math.round(km * 12))
}

// ---------------------------------------------------------------------------
// أسماء المحطات: الاسم الأساسي من غير الأقواس (BRT بيكتب «المرج (تبادلية مترو 1)»)
// ---------------------------------------------------------------------------

function baseStationName(name) {
  return latinDigits(String(name ?? '')).replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim()
}

function parenthetical(name) {
  const match = String(name ?? '').match(/\(([^)]*)\)/)
  return match ? match[1] : ''
}

// أسماء بديلة للموقف: الاسم كامل، والاسم من غير «موقف»، واللي جوه القوسين.
function hubAliases(hub) {
  const full = latinDigits(String(hub ?? '')).trim()
  const out = new Set([full])
  out.add(full.replace(/^موقف\s+/, ''))
  const inside = parenthetical(full)
  if (inside) {
    for (const part of inside.split(/[،,و/]+/)) {
      const clean = part.replace(/^موقف\s+/, '').trim()
      if (clean.length >= 3) out.add(clean)
    }
  }
  out.add(full.replace(/\s*\([^)]*\)/g, '').replace(/^موقف\s+/, '').trim())
  return [...out].filter(x => x && x.length >= 2)
}

// ---------------------------------------------------------------------------
// الشبكة: عُقد وأضلاع. كل عقدة ليها إحداثيات لو البيانات فيها إحداثيات.
// ---------------------------------------------------------------------------

const METRO_PACE = { line1: 2.32, line2: 2.0, line3: 2.15, line4: 2.2 }
const BRT_MINUTES_PER_STATION = 3
const RAIL_ESTIMATE_KMH = 45 // تقدير لـ LRT والمونوريل: البيانات فيها مسافات ومحطات، مش أزمنة.

// شرائح المترو من صفحة تذاكر المترو على بوابة محافظة القاهرة (METRO_FARE_SOURCE في data/transit.js):
// 9 محطات 10 ج، 16 محطة 12، 23 محطة 15، 39 محطة 20. فوق 39 محطة مفيش تذكرة منشورة، فمفيش سعر —
// قبل كده كان أي عدد فوق 23 بيرجع 20، فكان بيسعّر رحلة أطول من أطول تذكرة معلنة.


function brtFare(stations) {
  if (stations <= 4) return 5
  if (stations <= 10) return 10
  if (stations <= 14) return 15
  return null // الشرائح الأعلى مش مؤكدة من مصدر رسمي، فمفيش سعر
}

function lrtFare(stations) {
  if (stations <= 3) return 10
  if (stations <= 7) return 15
  return 20
}

// مفيش تعريفة مونوريل على أي صفحة رسمية (صفحة المونوريل على بوابة محافظة القاهرة اتراجعت 2026-12-09
// وبتنشر المحطات بس، وmot.gov.eg مالوش صفحة تعريفة للمونوريل)، فمفيش سعر هنا — زي شرائح BRT الأعلى.
function monorailFare() {
  return null
}

const MODE_LABEL = {
  metro: 'المترو', brt: 'الأتوبيس الترددي', lrt: 'القطار الكهربائي',
  monorail: 'المونوريل', train: 'القطار', bus: 'أتوبيس', microbus: 'ميكروباص', walk: 'مشي'
}

const NETWORK_FARE = {
  metro: { fare: metroFareForStations, label: 'المترو' },
  brt: { fare: brtFare, label: 'الأتوبيس الترددي' },
  lrt: { fare: lrtFare, label: 'القطار الكهربائي' },
  monorail_east: { fare: monorailFare, label: 'مونوريل شرق النيل' }
}

function metroCoords() {
  const map = new Map()
  for (const station of METRO_STATIONS) map.set(station.name, { lat: station.lat, lng: station.lng, unconfirmed: !!station.coordsUnconfirmed })
  return map
}

// بناء الشبكة مرة واحدة عند أول استخدام.
let NETWORK = null

function buildNetwork() {
  const nodes = new Map()
  const edges = []
  const addNode = node => {
    if (!nodes.has(node.id)) nodes.set(node.id, node)
    return nodes.get(node.id)
  }
  const link = (aId, bId, edge) => {
    if (aId === bId) return
    edges.push({ a: aId, b: bId, ...edge })
  }
  const coords = metroCoords()

  // المترو: الخطوط 1 و2 و3 عاملة. الخط الرابع لسه ما اتفتحش، فمحطاته معروفة
  // كأسماء بس ومش بتدخل التركيب.
  for (const lineId of ['line1', 'line2', 'line3']) {
    const line = METRO_LINES[lineId]
    const chains = [line.stations]
    if (Array.isArray(line.branch) && line.branch.length > 1) chains.push(line.branch)
    for (const chain of chains) {
      chain.forEach((name, i) => {
        const c = coords.get(name)
        addNode({ id: 'metro:' + name, name, network: 'metro', line: lineId, lat: c?.lat, lng: c?.lng, coordsUnconfirmed: !!c?.unconfirmed })
        if (i > 0) link('metro:' + chain[i - 1], 'metro:' + name, {
          mode: 'metro', network: 'metro', line: lineId, minutes: METRO_PACE[lineId] || 2.2, stations: 1, certainty: 'data'
        })
      })
    }
  }
  for (const station of METRO_LINES.line4?.stations || []) {
    addNode({ id: 'metro4:' + station, name: station, network: 'metro', line: 'line4', notOpen: true })
  }

  // BRT: سلسلة واحدة من 30 محطة.
  const brt = BRT_ROUTE.stations || []
  brt.forEach((raw, i) => {
    const name = raw
    const hint = BRT_ROUTE.stationHints?.[raw] || ''
    addNode({ id: 'brt:' + name, name, network: 'brt', line: 'brt', rawName: raw, hint })
    if (i > 0) link('brt:' + BRT_ROUTE.stations[i - 1], 'brt:' + name, {
      mode: 'brt', network: 'brt', line: 'brt', minutes: BRT_MINUTES_PER_STATION, stations: 1, certainty: 'data'
    })
  })

  // LRT والمونوريل: كل شبكة سلسلة، وبدر فيها فرعين.
  for (const net of LRT_AND_MONORAIL) {
    const network = net.id === 'lrt' ? 'lrt' : net.id === 'monorail_east' ? 'monorail_east' : 'monorail_west'
    const mode = network === 'lrt' ? 'lrt' : 'monorail'
    const notOpen = !!net.planned
    const main = (net.stations || []).filter(s => !s.branch)
    const branches = new Map()
    for (const s of net.stations || []) {
      if (s.branch) {
        if (!branches.has(s.branch)) branches.set(s.branch, [])
        branches.get(s.branch).push(s)
      }
    }
    // فرع العاصمة والمعرفة بيتفرعوا من محطة بدر.
    const branchRoot = main.find(s => /بدر/.test(s.name))
    const chains = [main]
    for (const list of branches.values()) chains.push(branchRoot ? [branchRoot, ...list] : list)
    for (const chain of chains) {
      chain.forEach((station, i) => {
        addNode({
          id: network + ':' + station.name, name: station.name, network, line: network,
          lat: station.lat, lng: station.lng, hub: station.hub, notOpen,
          coordsUnconfirmed: !!station.coordsUnconfirmed
        })
        if (i > 0) {
          const a = chain[i - 1], b = station
          const km = kmBetween(a, b)
          link(network + ':' + a.name, network + ':' + b.name, {
            mode, network, line: network,
            minutes: Number.isFinite(km) ? Math.max(2, Math.round(km / RAIL_ESTIMATE_KMH * 60 + 1)) : null,
            stations: 1, certainty: Number.isFinite(km) ? 'estimate' : 'suggestion'
          })
        }
      })
    }
  }

  // القطارات: محطات القاهرة الكبرى بس اللي ليها إحداثيات، والضلع بينها تقديري.
  for (const station of TRAIN_STATIONS) {
    addNode({ id: 'train:' + station.name, name: station.name, network: 'train', line: 'train', lat: station.lat, lng: station.lng })
  }

  // مواقف الميكروباص: عُقدة لكل موقف.
  for (const hub of MICROBUS_HUBS) {
    addNode({
      id: 'hub:' + hub.id, name: latinDigits(hub.hub), network: 'hub', line: 'hub',
      lat: hub.lat, lng: hub.lng, city: hub.city, routes: hub.routes || [], fare: hub.fare || '',
      fareConfirmed: hub.fareConfirmed, unconfirmed: !!hub.unconfirmed
    })
  }
  for (const yard of GIZA_YARDS) {
    addNode({ id: 'yard:' + yard.id, name: latinDigits(yard.name), network: 'yard', line: 'yard', district: yard.district, status: yard.status, statusText: yard.statusText })
  }

  // التبادلات: (1) اسم متطابق بعد شيل الأقواس، مع فحص مسافة لو الاتنين ليهم إحداثيات
  // عشان ما نربطش محطتين اسمهم واحد في مكانين مختلفين (هشام بركات مترو 3 ومونوريل
  // شرق النيل اسمهم واحد وبينهم 8 كم). (2) إشارة صريحة في بيانات BRT.
  const stationNodes = [...nodes.values()].filter(n => ['metro', 'brt', 'lrt', 'monorail_east'].includes(n.network) && !n.notOpen)
  for (let i = 0; i < stationNodes.length; i++) {
    for (let j = i + 1; j < stationNodes.length; j++) {
      const a = stationNodes[i], b = stationNodes[j]
      if (a.network === b.network) continue
      if (foldRouteText(a.name) !== foldRouteText(b.name)) continue
      const km = kmBetween(a, b)
      if (Number.isFinite(km) && km > 0.8) continue
      const minutes = Number.isFinite(km) ? Math.max(3, walkingMinutes(km) + 2) : 4
      link(a.id, b.id, { mode: 'walk', network: 'transfer', line: 'transfer', minutes, stations: 0, certainty: Number.isFinite(km) ? 'estimate' : 'suggestion', transfer: true })
    }
  }
  // إشارات التبادل المكتوبة في أسماء محطات BRT: «المرج (تبادلية مترو 1)» مثلًا.
  for (const node of stationNodes.filter(n => n.network === 'brt')) {
    const hint = node.hint || ''
    if (!/تبادلي|مترو|مونوريل|LRT/i.test(hint)) continue
    for (const other of stationNodes) {
      if (other.network === 'brt') continue
      if (foldRouteText(other.name) !== foldRouteText(node.name)) continue
      link(node.id, other.id, { mode: 'walk', network: 'transfer', line: 'transfer', minutes: 4, stations: 0, certainty: 'suggestion', transfer: true })
    }
  }

  // المواقف على بعد مشي من محطة: من غير الوصلة دي، «من الجيزة لرمسيس» بتفشل
  // رغم إن الموقفين على نفس الشارع. حد 700 متر، والزمن تقدير مشي.
  const stationList = [...nodes.values()].filter(n => ['metro', 'brt', 'lrt', 'monorail_east', 'train'].includes(n.network) && !n.notOpen)
  for (const hub of nodes.values()) {
    if (hub.network !== 'hub') continue
    for (const station of stationList) {
      const km = kmBetween(hub, station)
      if (!Number.isFinite(km) || km > 0.7) continue
      link(hub.id, station.id, {
        mode: 'walk', network: 'transfer', line: 'transfer',
        minutes: Math.max(3, walkingMinutes(km) + 1), stations: 0,
        certainty: 'estimate', transfer: true
      })
    }
  }

  // خطوط الميكروباص: من الموقف لأي مكان مكتوب في routes. الوجهة نفسها بتبقى عُقدة
  // («التجمع الخامس»، «مدينة نصر والحي العاشر») عشان «من رمسيس للتجمع» تطلع مسار.
  // الضلع ده اقتراح مش ميعاد، ومفيش له زمن في البيانات فبيتحسب بزمن اسمي للبحث بس
  // وما بيتعرضش كرقم.
  for (const hub of MICROBUS_HUBS) {
    const hubNode = nodes.get('hub:' + hub.id)
    for (const routeText of hub.routes || []) {
      const clean = latinDigits(routeText).trim()
      if (clean.length < 3) continue
      const destId = 'dest:' + foldRouteText(clean).replace(/\s+/g, '_')
      if (!nodes.has(destId)) addNode({ id: destId, name: clean, network: 'dest', line: 'microbus', routesFrom: [] })
      const destNode = nodes.get(destId)
      if (destNode && !destNode.routesFrom.includes(hub.id)) destNode.routesFrom.push(hub.id)
      link(hubNode.id, destId, {
        mode: 'microbus', network: 'microbus', line: 'microbus', directed: true,
        minutes: null, nominalMinutes: 18, stations: 0, certainty: 'suggestion',
        routeText: clean, fareText: hub.fare || '', fareConfirmed: hub.fareConfirmed
      })
    }
  }

  return { nodes, edges, adjacency: buildAdjacency(edges) }
}

function buildAdjacency(edges) {
  const adj = new Map()
  for (const edge of edges) {
    if (!adj.has(edge.a)) adj.set(edge.a, [])
    if (!adj.has(edge.b)) adj.set(edge.b, [])
    adj.get(edge.a).push({ to: edge.b, edge, reverse: false })
    adj.get(edge.b).push({ to: edge.a, edge, reverse: true })
  }
  return adj
}

function network() {
  if (!NETWORK) NETWORK = buildNetwork()
  return NETWORK
}

// ---------------------------------------------------------------------------
// فهرس الأماكن: كل اسم في البيانات بيتحول لمدخل بحث واحد، والأسماء البديلة
// بتتضاف لوحدها. ده اللي بيخلي «المعادي» و«حدائق المعادي» و«موقف رمسيس» تتلاقى.
// ---------------------------------------------------------------------------

let PLACES = null

// الاسم من غير «ال» في أوله: «للمعادي» و«معادي» لازم يوصلوا لنفس المحطة.
function bareName(name) {
  const clean = latinDigits(String(name || '')).replace(/^ال/, '').trim()
  return clean.length >= 3 && clean !== name ? clean : null
}

function buildPlaceIndex(nodes) {
  const index = new Map()
  const add = (name, nodeId, weight) => {
    const key = foldRouteText(name)
    if (!key || key.length < 3) return
    if (!index.has(key)) index.set(key, [])
    const rows = index.get(key)
    const existing = rows.find(r => r.nodeId === nodeId)
    if (existing) existing.weight = Math.max(existing.weight, weight)
    else rows.push({ nodeId, weight })
  }
  for (const node of nodes.values()) {
    add(node.name, node.id, 100)
    const stripped = bareName(node.name)
    if (stripped) add(stripped, node.id, 92)
    if (node.network === 'hub') for (const alias of hubAliases(node.name)) add(alias, node.id, alias === node.name ? 100 : 85)
    // وجهات الميكروباص بتتكتب مركبة («مدينة نصر والحي العاشر»)، فكل جزء بيتحسب اسم بديل.
    if (node.network === 'dest' && / و|\//.test(node.name)) {
      for (const part of node.name.split(/\s+و|\//)) {
        const clean = part.trim()
        if (clean.length >= 4) add(clean, node.id, 88)
      }
    }
  }
  return index
}

function placeIndex() {
  if (!PLACES) PLACES = buildPlaceIndex(network().nodes)
  return PLACES
}

// كل الأسماء اللي بنطابق عليها، من الأطول للأقصر، عشان «حدائق المعادي» تسبق «المعادي».
let PLACE_NAMES = null

function placeNames() {
  if (PLACE_NAMES) return PLACE_NAMES
  const names = new Set(placeIndex().keys())
  // أسماء الأحياء والمناطق اللي بتظهر في مسارات الأتوبيس ونصائح التنقل: بتدينا
  // مطابقة لخط أتوبيس حتى لو مفيش محطة بالاسم ده.
  const addName = raw => {
    const key = foldRouteText(raw)
    if (key && key.length >= 3) names.add(key)
    const stripped = bareName(key)
    if (stripped) names.add(foldRouteText(stripped))
  }
  for (const row of PUBLIC_BUSES) {
    addName(row.from)
    addName(row.to)
    for (const stop of String(row.route || '').split(/[–\-—,،/]/)) {
      const key = foldRouteText(stop)
      if (key && key.length >= 3 && key.length <= 24) addName(key)
    }
  }
  for (const tip of TRANSFER_TIPS) {
    addName(tip.from)
    addName(tip.to)
  }
  PLACE_NAMES = [...names].sort((a, b) => b.length - a.length)
  return PLACE_NAMES
}

// ---------------------------------------------------------------------------
// تحليل الجملة: إيه اللي اتقال، ومين المصدر والوجهة.
// ---------------------------------------------------------------------------

// «أروح الشرابية» / «مواصلات الشرابية»: الاسم مش في فهرس الأماكن، فبناخده من النص
// الأصلي زي ما المستخدم كتبه ونحاول نحلّه. من غير كده السؤال بيرجع فاضي خالص.
function nameAfterMin(rawText) {
  const text = latinDigits(String(rawText || '')).trim()
  const match = text.match(/(?:^|\s)من\s+(.+?)\s+(?:إلى|الى|لحد|ناحية|لل|ل)/)
  if (!match) return null
  const name = match[1].replace(/[؟?!.]+$/, '').trim()
  return name.length >= 3 ? name : null
}

function nameAfterAsking(rawText) {
  const text = latinDigits(String(rawText || '')).trim()
  const match = text.match(/(?:أروح|اروح|أوصل|اوصل|أطلع|اطلع|أذهب|اذهب|أمشي|امشي|أركب|اركب|مواصلات|مواصلة|وسيلة|طريق|طريقة)\s+(?:من\s+)?(?:إلى|الى|لحد|ناحية|لل|ل)?\s*(.+)$/)
  if (!match) return null
  const name = match[1].replace(/^(?:من|فى|في)\s+/, '').replace(/[؟?!.]+$/, '').trim()
  return name.length >= 3 ? name : null
}

const ASK_VERB = /(اروح|اوصل|اطلع|اذهب|امشي|اركب|اوصلي|أروح|أوصل|أطلع|أذهب|أمشي|أركب)/
const TRANSPORT_WORD = /(مواصلات|مواصله|طريق|طريقه|ازاي|ازاى|وسيله|اتوبيس|مترو|ميكروباص|قطار|تاكسي)/
const CHEAPEST_WORD = /(ارخص|اوفر|اقل تكلفه|اقل سعر|ارخص طريقه|ارخص مواصله)/
const FASTEST_WORD = /(اسرع|اقرب طريقه|اقرب طريق)/

// بندوّر على أسماء الأماكن جوه الجملة، من الأطول للأقصر، وبعدها بنشوف اللي قبل
// الاسم: «من» تبقى مصدر، «لـ/إلى/لحد» تبقى وجهة.
export function extractMentions(text) {
  const folded = foldRouteText(text)
  const taken = []
  const mentions = []
  for (const name of placeNames()) {
    if (name.length < 3) continue
    let from = 0
    for (;;) {
      const at = folded.indexOf(name, from)
      if (at === -1) break
      const end = at + name.length
      const overlaps = taken.some(([s, e]) => at < e && end > s)
      if (!overlaps) {
        taken.push([at, end])
        mentions.push({ name, at, end, raw: folded.slice(at, end) })
        break
      }
      from = at + 1
    }
  }
  mentions.sort((a, b) => a.at - b.at)
  for (const mention of mentions) {
    const before = folded.slice(Math.max(0, mention.at - 20), mention.at).trim()
    if (/(^|\s)(ل|لل|الى|لحد|ناحيه|ناحية)$/.test(before) || /(ل|لل|الى|لحد)\s*$/.test(before)) mention.role = 'to'
    else if (/(^|\s)من(\s+\S+){0,2}\s*$/.test(before)) mention.role = 'from'
    else mention.role = null
  }
  return mentions
}

export function parseRouteQuery(text) {
  const folded = foldRouteText(text)
  const rawText = latinDigits(String(text ?? '')).trim()
  if (!folded) return { kind: 'none' }
  const mentions = extractMentions(text)
  const cheapest = CHEAPEST_WORD.test(folded)
  const fastest = FASTEST_WORD.test(folded)
  const asks = ASK_VERB.test(folded) || TRANSPORT_WORD.test(folded) || mentions.length > 0
  if (!asks) return { kind: 'none' }

  let from = mentions.find(m => m.role === 'from') || null
  let to = mentions.find(m => m.role === 'to' && m !== from) || null
  if (!to && mentions.length >= 2) {
    // «الجيزة المعادي» من غير حروف جر: الأول مصدر والتاني وجهة.
    const rest = mentions.filter(m => m !== from)
    to = rest[rest.length - 1] || null
    if (!from) from = mentions[0] !== to ? mentions[0] : null
  }
  if (!from && !to && mentions.length === 1) {
    const only = mentions[0]
    if (only.role === 'from') from = only
    else to = only
  }
  if (!from && !to && mentions.length === 0) {
    const guess = nameAfterAsking(rawText)
    if (cheapest && !fastest) return { kind: 'cheapest-any', mentions, text: rawText, nameGuess: guess }
    if (cheapest || fastest || TRANSPORT_WORD.test(folded)) {
      return { kind: 'transport-generic', mentions, text: rawText, nameGuess: guess }
    }
    if (guess) return { kind: 'to-only', to: guess, mentions, text: rawText, guessed: true }
    return { kind: 'none' }
  }

  // «من الجيزة لزيمبابوي»: الاسم التاني مش في بياناتنا، بس الجملة بتقول إنه وجهة.
  if (!to && from && mentions.length) {
    const last = mentions[mentions.length - 1]
    const tail = folded.slice(last.end)
    const marker = tail.match(/(?:^|\s)(لل|الى|لحد|ل)\s*(.+)$/)
    if (marker && marker[2].trim().length >= 2) {
      // «للمرج» = «لـ» + «المرج»، فاللام المضعفة بترجّع «ال» للاسم.
      const word = marker[1] === 'لل' ? 'ال' + marker[2].trim() : marker[2].trim()
      to = { name: word, raw: word, role: 'to' }
    }
  }
  // «من الجمالية للمعادي»: الوجهة معروفة والمصدر لأ. بناخد اللي بعد «من» كمصدر مرشح.
  if (!from && to) {
    const guess = nameAfterMin(rawText)
    if (guess) from = { name: guess, raw: guess, role: 'from', guessed: true }
  }
  if (from && to) return { kind: cheapest ? 'cheapest' : fastest ? 'fastest' : 'route', from: from.name, to: to.name, mentions, text: rawText }
  if (to) return { kind: cheapest ? 'cheapest-to' : 'to-only', to: to.name, mentions, text: rawText }
  if (from) return { kind: 'from-only', from: from.name, mentions, text: rawText }
  return { kind: cheapest ? 'cheapest-any' : 'transport-generic', mentions, text: rawText }
}

// ---------------------------------------------------------------------------
// حلّ المكان: بنرجّع العُقد اللي الاسم بيوصلها، أو بنسأل لو الاسم ينفع أكتر من حاجة.
// ---------------------------------------------------------------------------

export function resolvePlace(query) {
  const key = foldRouteText(query)
  if (!key) return { status: 'unknown', query }
  const { nodes } = network()
  const index = placeIndex()
  const scored = []
  for (const [name, rows] of index) {
    let score = -1
    if (name === key) score = 100
    else if (name.startsWith(key)) score = 80
    else if (name.includes(key)) score = 60
    else if (key.includes(name) && name.length >= 4) score = 55
    if (score < 0) continue
    for (const row of rows) scored.push({ node: nodes.get(row.nodeId), score: Math.min(score, row.weight) })
  }
  if (!scored.length) {
    // ممكن يكون حي أو منطقة مذكورة في خط أتوبيس بس.
    const busHit = PUBLIC_BUSES.filter(row => foldRouteText(row.route + ' ' + row.from + ' ' + row.to).includes(key))
    if (busHit.length) return { status: 'area', query, busLines: busHit, exact: false }
    return { status: 'unknown', query }
  }
  scored.sort((a, b) => b.score - a.score || (a.node?.name?.length || 99) - (b.node?.name?.length || 99))
  const best = scored[0].score
  const near = scored.filter(x => x.score >= best - 8)
  const uniqueNodes = [...new Map(near.map(x => [x.node.id, x])).values()]
  const distinctPlaces = new Map(uniqueNodes.map(x => [placeKey(x.node.name), x]))
  if (distinctPlaces.size > 1 && best < 92) {
    return { status: 'ambiguous', query, candidates: uniqueNodes.slice(0, 5).map(x => x.node), exact: false }
  }
  const open = uniqueNodes.filter(x => !x.node.notOpen)
  if (!open.length) return { status: 'not-open', query, nodes: uniqueNodes.map(x => x.node), exact: best === 100 }
  // محطة أو موقف حقيقي بيغلب «وجهة ميكروباص» بنفس الاسم: «رمسيس» هي الموقف،
  // مش المكان اللي موقف تاني بيروحه. لو الاسم مش موجود غير كوجهة ميكروباص
  // (زي «التجمع الخامس»)، بنستخدم الوجهة.
  const dests = open.filter(x => x.node.network === 'dest')
  const real = open.filter(x => x.node.network !== 'dest')
  let chosen = real.length ? [...real, ...dests] : open
  if (!real.length) {
    const realNear = [...new Map(scored
      .filter(x => x.score >= best - 20 && x.node.network !== 'dest' && !x.node.notOpen)
      .map(x => [x.node.id, x])).values()]
    if (realNear.length) chosen = [...realNear, ...dests]
  }
  return { status: 'ok', query, nodes: chosen.map(x => x.node), exact: best >= 92 }
}

// ---------------------------------------------------------------------------
// المسار: Dijkstra على الزمن. اللي مالوش زمن في البيانات بياخد زمن اسمي للبحث بس
// (عشان يفضل مرشح) وما بيتعرضش كرقم في الجواب.
// ---------------------------------------------------------------------------

function edgeCost(edge) {
  if (Number.isFinite(edge.minutes)) return edge.minutes
  if (Number.isFinite(edge.nominalMinutes)) return edge.nominalMinutes
  return 20
}

function shortestPath(fromIds, toIds) {
  const { nodes, adjacency } = network()
  const targets = new Set(toIds)
  const TRANSFER_PENALTY = 4 // دقايق زيادة لكل تغيير خط جوه نفس الشبكة
  const dist = new Map()
  const prev = new Map()
  const queue = []
  const stateKey = (id, line) => id + '|' + (line || '')
  for (const id of fromIds) { dist.set(stateKey(id, null), 0); queue.push({ id, line: null, d: 0 }) }
  const settled = new Set()
  while (queue.length) {
    queue.sort((a, b) => a.d - b.d)
    const current = queue.shift()
    const key = stateKey(current.id, current.line)
    if (settled.has(key)) continue
    settled.add(key)
    if (targets.has(current.id)) {
      const path = []
      let cursor = { id: current.id, line: current.line }
      for (;;) {
        const step = prev.get(stateKey(cursor.id, cursor.line))
        path.unshift({ nodeId: cursor.id, edge: step?.edge, reverse: step?.reverse })
        if (!step) break
        cursor = { id: step.id, line: step.line }
      }
      return { totalMinutes: current.d, path }
    }
    for (const next of adjacency.get(current.id) || []) {
      const node = nodes.get(next.to)
      if (node?.notOpen) continue
      // ضلع الميكروباص اتجاهه من الموقف للوجهة بس، والوجهة نفسها مش نقطة عبور.
      if (next.reverse && next.edge.directed) continue
      if (node?.network === 'dest' && !targets.has(next.to)) continue
      const changingLine = !!(current.line && next.edge.line && current.line !== next.edge.line && !next.edge.transfer)
      const cost = current.d + edgeCost(next.edge) + (changingLine ? TRANSFER_PENALTY : 0)
      const nextKey = stateKey(next.to, next.edge.line)
      if (cost < (dist.get(nextKey) ?? Infinity)) {
        dist.set(nextKey, cost)
        prev.set(nextKey, { id: current.id, line: current.line, edge: next.edge, reverse: next.reverse })
        queue.push({ id: next.to, line: next.edge.line, d: cost })
      }
    }
  }
  return null
}

// تحويل المسار لأضلاع مقروءة: كل أضلاع نفس الخط بتتلم في ضلع واحد.
function toLegs(path) {
  const { nodes } = network()
  const legs = []
  for (const step of path) {
    if (!step.edge) continue
    const edge = step.edge
    const aId = step.reverse ? step.edge.b : step.edge.a
    const bId = step.reverse ? step.edge.a : step.edge.b
    const fromName = nodes.get(aId)?.name || aId
    const toName = nodes.get(bId)?.name || bId
    const previous = legs[legs.length - 1]
    const sameLine = previous && previous.mode === edge.mode && previous.network === edge.network && previous.line === edge.line
      && edge.mode !== 'microbus' && edge.mode !== 'bus'
    if (sameLine) {
      previous.to = toName
      previous.stations += edge.stations || 0
      if (Number.isFinite(edge.minutes)) previous.minutes = (previous.minutes ?? 0) + edge.minutes
      else previous.minutes = null
      previous.certainty = previous.certainty === 'data' && edge.certainty === 'data' ? 'data' : (edge.certainty === 'suggestion' ? 'suggestion' : previous.certainty)
    } else {
      legs.push({
        mode: edge.mode, network: edge.network, line: edge.line,
        from: fromName, to: toName, stations: edge.stations || 0,
        minutes: Number.isFinite(edge.minutes) ? edge.minutes : null,
        certainty: edge.certainty || 'data',
        routeText: edge.routeText, fareText: edge.fareText, transfer: !!edge.transfer
      })
    }
  }
  return legs
}

function fareForLegs(legs) {
  // الأجرة في المترو والـ BRT وLRT والمونوريل بتتحسب بعدد المحطات للرحلة كلها على
  // الشبكة، مش لكل ضلع. المشي والتبديل ببلاش.
  const byNetwork = new Map()
  for (const leg of legs) {
    if (!NETWORK_FARE[leg.network]) continue
    const row = byNetwork.get(leg.network) || { stations: 0, legs: [] }
    row.stations += leg.stations
    row.legs.push(leg)
    byNetwork.set(leg.network, row)
  }
  const fares = []
  for (const [networkId, row] of byNetwork) {
    const price = NETWORK_FARE[networkId].fare(row.stations)
    fares.push({ network: networkId, label: NETWORK_FARE[networkId].label, stations: row.stations, price })
  }
  return fares
}

// ---------------------------------------------------------------------------
// الصياغة المصرية
// ---------------------------------------------------------------------------

function minutesText(minutes) {
  if (!Number.isFinite(minutes)) return ''
  const n = Math.max(1, Math.round(minutes))
  if (n === 1) return 'دقيقة واحدة'
  if (n === 2) return 'دقيقتين'
  if (n >= 3 && n <= 10) return `${n} دقايق`
  return `${n} دقيقة`
}

function stationsText(count) {
  if (!count) return ''
  if (count === 1) return 'محطة واحدة'
  if (count === 2) return 'محطتين'
  if (count >= 3 && count <= 10) return `${count} محطات`
  return `${count} محطة`
}

const LINE_LABEL = {
  line1: 'الخط الأول', line2: 'الخط التاني', line3: 'الخط التالت', line4: 'الخط الرابع',
  brt: 'الأتوبيس الترددي', lrt: 'قطار العاصمة', monorail_east: 'مونوريل شرق النيل', monorail_west: 'مونوريل غرب النيل'
}

// «السادات» بعد لام الجر بتبقى «للسادات»، مش «لـالسادات».
function toPrefix(name) {
  const clean = String(name || '')
  return clean.startsWith('ال') ? 'لل' + clean.slice(2) : 'ل' + clean
}

function legSentence(leg, index, previous) {
  const bits = []
  const stations = stationsText(leg.stations)
  const time = Number.isFinite(leg.minutes) ? `حوالي ${minutesText(leg.minutes)}` : ''
  if (leg.mode === 'metro') {
    const lineLabel = LINE_LABEL[leg.line] || ''
    if (index > 0 && previous?.mode === 'metro') bits.push(`وبعدين غيّر في ${leg.from} ${toPrefix(lineLabel)} وانزل في ${leg.to}`)
    else bits.push(`${index === 0 ? 'خد' : 'وبعدين خد'} مترو ${lineLabel} من ${leg.from} ${toPrefix(leg.to)}`)
  } else if (leg.mode === 'brt') {
    bits.push(`${index === 0 ? 'خد' : 'وبعدين خد'} الأتوبيس الترددي من ${leg.from} ${toPrefix(leg.to)}`)
  } else if (leg.mode === 'lrt') {
    bits.push(`${index === 0 ? 'خد' : 'وبعدين خد'} القطار الكهربائي من ${leg.from} ${toPrefix(leg.to)}`)
  } else if (leg.mode === 'monorail') {
    bits.push(`${index === 0 ? 'خد' : 'وبعدين خد'} المونوريل من ${leg.from} ${toPrefix(leg.to)}`)
  } else if (leg.mode === 'microbus') {
    bits.push(`من ${leg.from} خد ميكروباص ناحية ${leg.to}`)
  } else if (leg.mode === 'walk') {
    if (leg.transfer) {
      const walk = Number.isFinite(leg.minutes) && leg.minutes >= 5 ? ` (مشي ${minutesText(leg.minutes)})` : ''
      const sameName = foldRouteText(leg.from) === foldRouteText(leg.to)
      bits.push(sameName ? `بدّل في ${leg.to}${walk}` : `وانزل من ${leg.from} وامشي ${minutesText(leg.minutes)} ${toPrefix(leg.to)}`)
    } else bits.push(`وانزل وامشي ${minutesText(leg.minutes)}`)
    return bits.join(' ')
  } else {
    bits.push(`من ${leg.from} ${toPrefix(leg.to)}`)
  }
  const details = [stations, time].filter(Boolean).join('، ')
  if (details) bits.push(`(${details})`)
  return bits.join(' ')
}

function fareSentence(fares, legs) {
  const known = fares.filter(f => Number.isFinite(f.price))
  const unknown = fares.filter(f => !Number.isFinite(f.price))
  const parts = []
  if (known.length) {
    const total = known.reduce((sum, f) => sum + f.price, 0)
    parts.push(`التذاكر حوالي ${total} ج.م`)
    // الرقم من صفحة، والصفحة بتقول تاريخ تحديثها — الاتنين مع بعض، لأن رقم من غير صفحة وراه مرفوض.
    if (known.some(f => f.network === 'metro')) {
      const readOn = arDate(METRO_FARE_SOURCE.checkedAt)
      parts.push(`شرائح أسعار المترو من صفحة تذاكر المترو على بوابة محافظة القاهرة (آخر تحديث على الصفحة: ${METRO_FARE_SOURCE.sourceStamp}، تاريخ القراءة: ${readOn})`)
    }
  }
  for (const f of unknown) parts.push(`أجرة ${f.label} مش منشورة`)
  const busLegs = legs.filter(l => l.mode === 'microbus' || l.mode === 'bus')
  for (const leg of busLegs) {
    const text = String(leg.fareText || '').trim()
    if (text && text.length <= 60 && AR_DIGITS.test(text)) parts.push(`أجرة الخط مكتوبة عند الموقف: ${text}`)
    else parts.push('أجرة الميكروباص مش منشورة كرقم واحد — بتختلف بالخط، فاسأل في الموقف')
  }
  return parts.join('، ')
}

function planToAnswer(plan, { fromLabel, toLabel } = {}) {
  const legs = toLegs(plan.path)
  const fares = fareForLegs(legs)
  const knownMinutes = legs.every(l => Number.isFinite(l.minutes))
  const totalMinutes = knownMinutes ? legs.reduce((sum, l) => sum + l.minutes, 0) : null
  const sentences = legs.map((leg, i) => legSentence(leg, i, legs[i - 1])).filter(Boolean)
  const unknowns = []
  for (const leg of legs) {
    if (leg.mode === 'microbus') unknowns.push('الميكروباص ده اقتراح من معلومات الموقف، مش ميعاد ولا زمن مؤكد.')
    if (leg.mode === 'walk' && !leg.transfer) unknowns.push('جزء المشي تقدير على 5 كم/س، ممكن يزيد أو يقل.')
    if (leg.certainty === 'estimate' && (leg.mode === 'lrt' || leg.mode === 'monorail')) unknowns.push('زمن ' + MODE_LABEL[leg.mode] + ' تقدير من المسافات، مش جدول رسمي.')
  }
  const fareLine = fareSentence(fares, legs)
  const totalLine = totalMinutes
    ? `المشوار كله حوالي ${minutesText(totalMinutes)}${fareLine ? '، و' + fareLine : ''}.`
    : `مدة المشوار مش معروفة بالكامل${fareLine ? '، و' + fareLine : ''}.`
  return {
    status: 'ok',
    from: fromLabel, to: toLabel,
    legs, fares,
    totalMinutes,
    totalFare: fares.length && fares.every(f => Number.isFinite(f.price)) ? fares.reduce((s, f) => s + f.price, 0) : null,
    sentence: `${sentences.join('، ')}. ${totalLine}`,
    unknowns: [...new Set(unknowns)]
  }
}

// ---------------------------------------------------------------------------
// خط أتوبيس مباشر: لما الاتنين يكونوا مجرد أسماء في مسار خط.
// ---------------------------------------------------------------------------

function directBusPlans(fromKey, toKey) {
  const hits = []
  for (const row of PUBLIC_BUSES) {
    if (!row.no || !row.route) continue
    const route = foldRouteText(row.route || '')
    // المطابقة على اسم المحطة كامل مش على أي جزء من الحروف: «زهراء المعادي» مش «المعادي».
    const segments = String(row.route || '').split(/[–\-←]/).map(part => foldRouteText(part.trim())).filter(Boolean)
    // «ميدان الجيزة» = «الجيزة»، و«المعادي» = «معادي»، لكن «كورنيش النيل» مش
    // «شارع النيل» و«زهراء المعادي» مش «المعادي»: كلمة الوصف بتتشال بس لما
    // الطرف التاني اسم مجرد، وأداة التعريف بتتشال من الاتنين.
    const PREFIX = /^(?:ميدان|شارع|موقف|كورنيش|محطه|محطة)\s+/
    const bare = value => value.replace(/^ال/, '')
    const covers = key => segments.some(seg => {
      if (seg === key) return true
      if (!PREFIX.test(key) && seg.replace(PREFIX, '') === key) return true
      if (!PREFIX.test(key) && bare(seg.replace(PREFIX, '')) === bare(key)) return true
      return false
    })
    const fromHit = covers(fromKey) || foldRouteText(row.from || '') === fromKey
    const toHit = covers(toKey) || foldRouteText(row.to || '') === toKey
    if (fromHit && toHit) hits.push(row)
  }
  // اللي اسمه بيطابق الطرفين بالظبط بيقدم على اللي بيمر عليهم في نص المسار،
  // والخط اللي رايح في الاتجاه الصح بيقدم على اللي رايح بالعكس.
  const scored = hits.map(row => {
    const from = foldRouteText(row.from || ''), to = foldRouteText(row.to || '')
    const route = foldRouteText(row.route || '')
    const atFrom = route.indexOf(fromKey), atTo = route.indexOf(toKey)
    let score = 0
    if (from === fromKey) score += 3
    if (to === toKey) score += 3
    if (from === toKey) score += 1
    if (to === fromKey) score += 1
    // ترتيب الاسمين في نص المسار بيقول اتجاه الخط: اللي بيذكر البداية قبل الوجهة
    // رايح في الاتجاه المطلوب، والعكس بيتأخر.
    if (atFrom >= 0 && atTo >= 0) score += atFrom < atTo ? 2 : -2
    const reverseOnly = (from === toKey && to === fromKey) || (atFrom >= 0 && atTo >= 0 && atFrom > atTo)
    return { row, score, reverseOnly }
  })
  const forward = scored.filter(x => !x.reverseOnly)
  const pool = forward.length ? forward : scored
  return pool.sort((a, b) => b.score - a.score).slice(0, 2).map(({ row }) => ({
    status: 'ok',
    mode: 'bus',
    from: row.from, to: row.to,
    legs: [{
      mode: 'bus', network: 'bus', line: row.no, from: row.from, to: row.to,
      stations: 0, minutes: null, certainty: 'suggestion',
      fareText: latinDigits(row.fare || ''), routeText: latinDigits(row.route || '')
    }],
    totalMinutes: null,
    totalFare: null,
    sentence: `مفيش مسار مركّب بين الاتنين في اللي نعرفه، بس فيه خط نقل عام مباشر بيمشي على الاتنين: ${row.no}${row.from ? ` من ${row.from}` : ''}${row.to ? ` ${toPrefix(row.to)}` : ''}. المسار: ${latinDigits(row.route).slice(0, 160)}.${row.fare ? ` الأجرة ${latinDigits(row.fare)}.` : ' الأجرة مش منشورة.'} مفيش مواعيد منشورة، فده اقتراح مش جدول.`,
    unknowns: ['الخط ده من وثيقة الخطوط، مش من جدول مواعيد. الزمن مش معروف.'],
    source: row.source
  }))
}

function tipPlan(fromKey, toKey) {
  const variants = key => new Set([key, foldRouteText(bareName(key) || key)])
  const fromSet = variants(fromKey), toSet = variants(toKey)
  for (const tip of TRANSFER_TIPS) {
    const a = variants(foldRouteText(tip.from)), b = variants(foldRouteText(tip.to))
    const forward = [...fromSet].some(x => a.has(x)) && [...toSet].some(x => b.has(x))
    const backward = [...fromSet].some(x => b.has(x)) && [...toSet].some(x => a.has(x))
    if (forward) return tip
    if (backward) return { ...tip, reversed: true }
  }
  return null
}

function tipMentioning(name) {
  const key = foldRouteText(name)
  const variants = new Set([key, foldRouteText(bareName(key) || key)])
  return TRANSFER_TIPS.find(tip => [...variants].some(v =>
    foldRouteText(tip.from).includes(v) || foldRouteText(tip.to).includes(v))) || null
}

function tipMentionAnswer(tip, name) {
  return {
    status: 'tip-only',
    query: name,
    sentence: `«${latinDigits(name)}» مش محطة ولا موقف نعرفه، بس بيظهر في نصيحة تنقل: ${tip.summary} (${tip.caveats || ''})`.trim(),
    unknowns: ['الاسم ده مش محطة ولا موقف نعرفه، فمش بنقدر نحسب منه مسار. والنصيحة دي من تعليقات ناس، مش من مصدر رسمي.'],
    source: tip.evidence?.[0]?.url
  }
}

function tipAnswer(tip, fromLabel, toLabel) {
  const steps = (tip.steps || []).map(step => {
    if (step.mode === 'metro') return `مترو ${LINE_LABEL[step.line] || ''} من ${step.from} لـ${step.to}`
    if (step.mode === 'microbus') return `ميكروباص ${step.detail || `من ${step.from} لـ${step.to}`}`
    return step.detail || `${step.from} ← ${step.to}`
  })
  return {
    status: 'ok',
    from: fromLabel, to: toLabel,
    legs: tip.steps || [],
    totalMinutes: null,
    totalFare: null,
    sentence: `${tip.summary} (${steps.join('، بعدين ')}). ${tip.caveats || ''}`.trim(),
    unknowns: [
      'الخطوات دي جاية من تعليقات ناس في نفس الثريد مش من مصدر رسمي، والثقة فيها ' + (tip.confidence === 'high' ? 'عالية' : tip.confidence === 'medium' ? 'متوسطة' : 'منخفضة') + '.',
      'مفيش أسعار في نصائح التنقل.'
    ],
    source: tip.evidence?.[0]?.url
  }
}

// ---------------------------------------------------------------------------
// اللي بيخدم مكان معين: مين بيوصله أصلًا.
// ---------------------------------------------------------------------------

function servingModes(node) {
  const { nodes } = network()
  const out = []
  if (node.network === 'metro') {
    const lines = [...new Set(METRO_STATIONS.filter(s => s.name === node.name).flatMap(s => s.lines || []))]
    for (const line of lines) out.push(`مترو ${LINE_LABEL[line] || line}`)
  }
  if (node.network === 'brt') out.push('الأتوبيس الترددي')
  if (node.network === 'lrt') out.push('القطار الكهربائي')
  if (node.network === 'monorail_east') out.push('مونوريل شرق النيل')
  if (node.network === 'hub') out.push('موقف ميكروباص')
  const key = foldRouteText(node.name)
  const buses = PUBLIC_BUSES.filter(row => foldRouteText(row.route).includes(key)).slice(0, 4)
  for (const row of buses) out.push(`أتوبيس ${row.no}`)
  const hubs = MICROBUS_HUBS.filter(h => (h.routes || []).some(r => foldRouteText(r).includes(key))).slice(0, 3)
  for (const hub of hubs) out.push(`ميكروباص من ${latinDigits(hub.hub)}`)
  return [...new Set(out)]
}

function nearbyStations(point, limit = 3) {
  const { nodes } = network()
  const rail = [...nodes.values()].filter(n => ['metro', 'brt', 'lrt', 'monorail_east'].includes(n.network) && Number.isFinite(n.lat))
  return rail
    .map(n => ({ node: n, km: kmBetween(point, n) }))
    .filter(x => Number.isFinite(x.km))
    .sort((a, b) => a.km - b.km)
    .slice(0, limit)
}

function unknownAnswer(query, shown) {
  return {
    status: 'unknown-place',
    query,
    sentence: `مش عارف «${latinDigits(shown || query)}» دي فين. جرّب اسم محطة أو موقف، زي «المعادي» أو «موقف رمسيس» أو «عدلي منصور».`,
    unknowns: ['مش لاقيينه: مش محطة مترو ولا BRT ولا LRT ولا مونوريل ولا موقف ولا خط نقل عام.']
  }
}

function notOpenAnswer(resolved, query) {
  const node = resolved.nodes?.[0]
  const where = node?.network === 'monorail_west' ? 'مونوريل غرب النيل' : node?.line === 'line4' ? 'الخط الرابع للمترو' : 'الخط ده'
  const shown = node?.name || query
  const hubs = MICROBUS_HUBS.filter(h => (h.routes || []).some(r => foldRouteText(r).includes(foldRouteText(query)))).slice(0, 3)
  const hubText = hubs.length ? ` لحد ما يفتح، أقصى حاجة عندنا ميكروباص من ${hubs.map(h => latinDigits(h.hub)).join(' أو ')}.` : ''
  return {
    status: 'not-open',
    query,
    sentence: `محطات «${latinDigits(shown)}» على ${where} لسه ما اتفتحتش، فمش هنقدر نحسب مسار عليها.${hubText}`,
    unknowns: ['المحطات مخططة ومعلنة بس مش في الخدمة، فمش بتدخل حساب المسار.']
  }
}

function ambiguousAnswer(resolved) {
  // نفس المكان ممكن يتكتب بأكتر من صيغة: محطة وموقف بنفس الاسم (شبرا الخيمة)،
  // أو نفس الحي بكلماته في ترتيب تاني (الدقي والمهندسين / المهندسين والدقي).
  // فبنقارن مجموعة الكلمات مش النص، وبنعرض المكان مرة واحدة. محطة أو موقف
  // حقيقي بيغلب «وجهة ميكروباص» بنفس الاسم.
  const byPlace = new Map()
  for (const n of resolved.candidates) {
    const key = placeKey(n.name)
    const prev = byPlace.get(key)
    if (!prev || (prev.network === 'dest' && n.network !== 'dest')) byPlace.set(key, n)
  }
  resolved.candidates = [...byPlace.values()].slice(0, 4)
  const list = resolved.candidates.map(n => {
    const kind = n.network === 'hub' ? 'موقف ميكروباص' : n.network === 'yard' ? 'موقف' : n.network === 'metro' ? 'محطة مترو' : n.network === 'brt' ? 'محطة BRT' : n.network === 'lrt' ? 'محطة LRT' : n.network === 'monorail_east' ? 'محطة مونوريل' : n.network === 'dest' ? 'وجهة ميكروباص' : 'مكان'
    return `${n.name} (${kind})`
  })
  return {
    status: 'ambiguous',
    query: resolved.query,
    candidates: resolved.candidates.map(n => ({ name: n.name, network: n.network })),
    sentence: `الاسم ده له أكتر من احتمال: ${list.join('، ')}. تقصد أنهي واحدة؟`,
    unknowns: ['اختار اللي يناسبك وأنا أحدد المسار على الأرجح — المسار الغلط أسوأ من السؤال.']
  }
}

// ---------------------------------------------------------------------------
// الواجهة الرئيسية
// ---------------------------------------------------------------------------

// الافتراض بيتقال في أي جواب استخدمنا فيه اسم قريب مش مطابق، مش في المسار
// الناجح بس: «من شارع النيل» بقت «موقف شارع النيل» حتى لو مفيش مسار في البيانات.
function withAssumption(answer, fromResolved, toResolved) {
  if (!answer) return answer
  const notes = []
  if (fromResolved?.status === 'ok' && fromResolved.exact === false && fromResolved.nodes?.[0]) {
    notes.push(`فهمت إنك تقصد ${fromResolved.nodes[0].name} كبداية.`)
  }
  if (toResolved?.status === 'ok' && toResolved.exact === false && toResolved.nodes?.[0]) {
    notes.push(`فهمت إنك تقصد ${toResolved.nodes[0].name} كوجهة.`)
  }
  if (notes.length) answer.assumption = [answer.assumption, ...notes].filter(Boolean).join(' ')
  return answer
}

export function answerRouteQuery(text, { originPoint = null } = {}) {
  const parsed = parseRouteQuery(text)
  if (parsed.kind === 'none') return null

  if (parsed.kind === 'cheapest-any') {
    return cheapestOverview()
  }

  // نصيحة تنقل للزوج ده بالظبط أسبق من أي سؤال عن الاسم: هي الجواب المخصوص.
  if (parsed.from && parsed.to) {
    const pairTip = tipPlan(foldRouteText(parsed.from), foldRouteText(parsed.to))
    if (pairTip) return tipAnswer(pairTip, parsed.from, parsed.to)
  }

  // اسم مش في الفهرس بس السؤال بيقول إنه وجهة: بنحلّه زي أي وجهة.
  if (!parsed.from && !parsed.to && parsed.nameGuess) parsed.to = parsed.nameGuess

  let fromResolved = parsed.from ? resolvePlace(parsed.from) : null
  let toResolved = parsed.to ? resolvePlace(parsed.to) : null

  if (fromResolved?.status === 'ambiguous') return ambiguousAnswer(fromResolved)
  if (toResolved?.status === 'ambiguous') return ambiguousAnswer(toResolved)
  if (fromResolved?.status === 'not-open') return notOpenAnswer(fromResolved, parsed.from)
  if (toResolved?.status === 'not-open') return notOpenAnswer(toResolved, parsed.to)
  // نصائح التنقل المجتمعية بتغطي أزواج ملهاش محطة باسمها، فبنشوفها قبل ما نقول مش عارف.
  if (parsed.from && parsed.to) {
    const tip = tipPlan(foldRouteText(parsed.from), foldRouteText(parsed.to))
    if (tip && (fromResolved?.status !== 'ok' || toResolved?.status !== 'ok')) return tipAnswer(tip, parsed.from, parsed.to)
  }
  if (fromResolved?.status === 'unknown' || toResolved?.status === 'unknown') {
    const name = fromResolved?.status === 'unknown' ? parsed.from : parsed.to
    const tip = tipMentioning(name)
    if (tip) return tipMentionAnswer(tip, name)
    return unknownAnswer(name)
  }

  // منطقة معروفة من مسارات خطوط النقل العام بس: بنقول الخطوط اللي بتمر عليها
  // بدل «مش عارف المكان ده فين» — دي معلومة عندنا فعلًا.
  if (fromResolved?.status === 'area' || toResolved?.status === 'area') {
    if (parsed.from && parsed.to) {
      const shared = directBusPlans(foldRouteText(parsed.from), foldRouteText(parsed.to))
      if (shared.length) return withAssumption(shared[0], fromResolved, toResolved)
    }
    return withAssumption(areaAnswer(fromResolved, toResolved, parsed), fromResolved, toResolved)
  }

  // سؤال عن وسيلة من غير أي مكان نعرفه: بنسأل عن المكان بدل ما نرجّع فاضي.
  if (!fromResolved && !toResolved) {
    return {
      status: 'needs-place',
      query: parsed.text,
      sentence: 'محتاج أعرف المكان: قولي رايح فين، زي «المعادي» أو «موقف رمسيس»، وأنا أقولك الوسايل والمسار.',
      unknowns: ['مفيش اسم مكان في السؤال ده نعرفه.']
    }
  }

  // «أروح المعادي» من غير مصدر: بنستخدم موقع الجهاز لو موجود، وإلا بنقول اللي
  // بنعرفه ونسأل.
  if (!fromResolved && toResolved) {
    if (originPoint) {
      const near = nearbyStations(originPoint, 1)[0]
      if (near) {
        const answer = planBetweenNodes([near.node.id], toResolved.nodes.map(n => n.id), {
          fromLabel: `أقرب محطة ليك (${near.node.name})`, toLabel: toResolved.nodes[0].name
        })
        if (answer.status === 'ok') {
          answer.sentence = `من مكانك، أقرب محطة ليك هي ${near.node.name}، حوالي ${minutesText(walkingMinutes(near.km))} مشي. ${answer.sentence}`
          return withAssumption(answer, null, toResolved)
        }
      }
    }
    return withAssumption(destinationOnlyAnswer(toResolved, parsed.to), null, toResolved)
  }

  if (fromResolved && !toResolved) {
    return withAssumption(fromOnlyAnswer(fromResolved, parsed.from), fromResolved, null)
  }

  // الاتنين متحلّين
  const answer = planBetweenResolved(fromResolved, toResolved, parsed)
  if (parsed.kind === 'cheapest') {
    const comparison = cheapestComparison(parsed, answer)
    if (comparison) return withAssumption(comparison, fromResolved, toResolved)
    answer.cheapest = true
    answer.sentence = `أرخص حاجة لقيتها: ${answer.sentence}`
  }
  return withAssumption(answer, fromResolved, toResolved)
}

// اسم المنطقة بنكتبه زي ما هو مكتوب في مسار الخط، مش بالشكل المطوي اللي بنطابق بيه:
// «القلعه» في الجملة بتبان غلط، و«القلعة» هي اللي في البيانات.
function displaySpelling(foldedName, rows) {
  const bare = value => value.replace(/^ال/, '')
  const parts = []
  for (const row of rows || []) {
    for (const part of String(row.route || '').split(/[–\-←]/)) {
      const text = part.trim()
      if (text) parts.push(text)
    }
  }
  // بس الجزء اللي هو الاسم نفسه: «القلعة» أيوه، «محور شمال الجمالية» لأ —
  // ده مقطع من مسار الخط مش اسم المنطقة اللي الشخص كتبها.
  return parts.find(part => foldRouteText(part) === foldedName)
    || parts.find(part => bare(foldRouteText(part)) === bare(foldedName))
    || null
}

// الاسم المطوي مش بيتكتب للمستخدم زي ما هو: «القلعه» بتبان غلط، و«القلعة» هي الصح.
function readableName(foldedName) {
  return String(foldedName || '').replace(/ه$/, 'ة')
}

// بنرجّع اسم المنطقة زي ما الشخص كتبه بالظبط، لو لقيناه في الجملة:
// «من البساتين للزمالك» فيها «الزمالك»، مش «زمالك» المطوية.
function typedSpelling(rawText, foldedName) {
  const text = latinDigits(String(rawText || ''))
  const target = String(foldedName || '').replace(/^ال/, '')
  if (!target) return null
  for (const token of text.split(/[\s،.؟!]+/).filter(Boolean)) {
    const stripped = token.replace(/^(?:من|فى|في|إلى|الى|لحد|ناحية|لل|ل)/, '')
    const withAl = token.startsWith('لل') ? 'ال' + stripped : stripped
    const folded = foldRouteText(withAl)
    if (folded === foldedName || folded.replace(/^ال/, '') === target) return withAl
  }
  return null
}

function areaAnswer(fromResolved, toResolved, parsed) {
  const isFrom = fromResolved?.status === 'area'
  const area = isFrom ? fromResolved : toResolved
  const other = isFrom ? toResolved : fromResolved
  // الاتنين مناطق: بنسمّي الاتنين بالخطوط اللي بتمر على كل واحد، ونقول إن مفيش خط مشترك.
  if (fromResolved?.status === 'area' && toResolved?.status === 'area') {
    const linesOf = resolved => {
      const rows = resolved.busLines || []
      const shown = rows.slice(0, 4).map(row => latinDigits(row.no)).join('، ')
      return `${shown}${rows.length > 4 ? ' وغيرها' : ''}`
    }
    const nameOf = resolved => {
      const folded = foldRouteText(resolved.query || '')
      return typedSpelling(parsed.text, folded) || displaySpelling(folded, resolved.busLines) || readableName(folded)
    }
    const a = nameOf(fromResolved), b = nameOf(toResolved)
    return {
      status: 'area',
      query: parsed.text,
      area: a,
      sentence: `«${a}» و«${b}» مش محطات ولا مواقف مسجلة عندنا. الخطوط اللي بتمر على «${a}»: ${linesOf(fromResolved)}. والخطوط اللي بتمر على «${b}»: ${linesOf(toResolved)}. مفيش خط واحد منهم بيمشي على الاتنين في اللي نعرفه.`,
      unknowns: ['المنطقتين معروفين من مسارات خطوط النقل العام بس، من غير محطة أو موقف باسمهم، فمفيش مواعيد ولا زمن نحسبه.']
    }
  }
  const rows = area?.busLines || []
  const shown = rows.slice(0, 5).map(row => latinDigits(row.no)).join('، ')
  const more = rows.length > 5 ? ' وغيرها' : ''
  const foldedName = foldRouteText(area?.query || parsed.from || parsed.to || '')
  const name = typedSpelling(parsed.text, foldedName) || displaySpelling(foldedName, rows) || readableName(foldedName)
  const otherNode = other?.status === 'ok' ? other.nodes?.[0] : null
  const otherText = otherNode && !isFrom
    ? ` و«${otherNode.name}» بيوصلها: ${servingModes(otherNode).slice(0, 3).join('، ') || 'مفيش وسيلة مسجلة'}.`
    : ''
  const ask = otherNode
    ? `مفيش مسار محسوب ${isFrom ? `من «${name}» لـ«${otherNode.name}»` : `من «${otherNode.name}» لـ«${name}»`} في اللي نعرفه.`
    : isFrom ? 'قولي رايح فين وأنا أشوف خط مشترك.' : 'قولي بتبدأ منين وأنا أشوف خط مشترك.'
  return {
    status: 'area',
    query: parsed.text,
    area: name,
    sentence: `«${name}» مش محطة ولا موقف مسجل عندنا، بس الخطوط دي بتمر عليها: ${shown}${more}.${otherText} ${ask}`,
    unknowns: ['المنطقة دي معروفة من مسارات خطوط النقل العام بس، من غير محطة أو موقف باسمها، فمفيش مواعيد ولا زمن نحسبه.']
  }
}

function planBetweenResolved(fromResolved, toResolved, parsed) {
  if (!fromResolved || !toResolved) return noRouteAnswer(fromResolved || {}, toResolved || {}, parsed)
  // (1) نصيحة تنقل مجتمعية للزوج ده بالظبط.
  const fromKey = foldRouteText(parsed.from), toKey = foldRouteText(parsed.to)
  const tip = tipPlan(fromKey, toKey)
  if (tip) return tipAnswer(tip, parsed.from, parsed.to)

  // (2) مسار على الشبكة.
  if (fromResolved.status === 'ok' && toResolved.status === 'ok') {
    const answer = planBetweenNodes(fromResolved.nodes.map(n => n.id), toResolved.nodes.map(n => n.id), {
      fromLabel: fromResolved.nodes[0].name, toLabel: toResolved.nodes[0].name
    })
    if (answer.status === 'ok') {
      // لو فيه خط أتوبيس بيمشي على الاتنين، بيروح في alternatives كبيانات منظمة
      // والكارت بيعرضه في سطر لوحده — مش جوه الجملة، عشان ما يتقالش مرتين.
      const buses = directBusPlans(fromKey, toKey)
      if (buses.length) {
        answer.alternatives = buses.map(plan => {
          const leg = plan.legs[0]
          const fare = firstFareNumber(leg.fareText)
          return {
            // خطوط كتير في وثيقة الخطوط مكتوب فيها المسار بس من غير from/to،
            // فبنرجّع null بدل undefined والكارت ما بيعرضش الطرفين لو مش معروفين.
            mode: leg.mode, line: leg.line, from: leg.from || null, to: leg.to || null,
            fare: Number.isFinite(fare) ? fare : null,
            fareText: leg.fareText || '',
            scheduleKnown: false
          }
        })
      }
      return answer
    }
  }

  // (3) خط أتوبيس مباشر بالاسم.
  const buses = directBusPlans(fromKey, toKey)
  if (buses.length) return buses[0]

  // (4) مفيش: بنقول اللي عندنا.
  return noRouteAnswer(fromResolved, toResolved, parsed)
}

function planBetweenNodes(fromIds, toIds, labels) {
  const plan = shortestPath(fromIds, toIds)
  if (!plan) return { status: 'no-route' }
  const answer = planToAnswer(plan, labels)
  return answer
}

function destinationOnlyAnswer(toResolved, query) {
  const nodes = toResolved.nodes || []
  const node = nodes[0]
  if (!node) return unknownAnswer(query)
  const modes = servingModes(node)
  const lines = modes.length ? modes.slice(0, 6).join('، ') : 'مفيش وسيلة مسجلة'
  return {
    status: 'needs-origin',
    query,
    destination: node.name,
    sentence: `«${node.name}» بيوصلها: ${lines}. قولي بتبدأ منين (أو خلّي الموقع شغال) وأنا أقولك المسار بالتفصيل.`,
    unknowns: ['محتاجين نقطة البداية عشان نحسب مسار.'],
    serving: modes
  }
}

function fromOnlyAnswer(fromResolved, query) {
  const node = fromResolved.nodes?.[0]
  if (!node) return unknownAnswer(query)
  const modes = servingModes(node)
  return {
    status: 'needs-destination',
    query,
    sentence: `من «${node.name}» تقدر تروح فين؟ بيخدمها: ${modes.slice(0, 8).join('، ') || 'مفيش وسيلة مسجلة'}. قولي رايح فين.`,
    unknowns: ['محتاجين الوجهة عشان نحسب مسار.']
  }
}

function noRouteAnswer(fromResolved, toResolved, parsed) {
  const fromNode = fromResolved.nodes?.[0]
  const toNode = toResolved.nodes?.[0]
  const bits = []
  if (fromNode) bits.push(`«${fromNode.name}» بيوصلها: ${servingModes(fromNode).slice(0, 4).join('، ') || 'مفيش وسيلة مسجلة'}`)
  if (toNode) bits.push(`«${toNode.name}» بيوصلها: ${servingModes(toNode).slice(0, 4).join('، ') || 'مفيش وسيلة مسجلة'}`)
  const km = kmBetween(fromNode, toNode)
  const distanceText = Number.isFinite(km) ? ` المسافة بينهم ${km.toFixed(1)} كم في خط مستقيم، ومفيش خط معروف عندنا بيربطهم.` : ''
  return {
    status: 'no-route',
    from: parsed.from, to: parsed.to,
    // بنسمّي المكان بالاسم اللي حلّيناه، مش بكلمة المستخدم المقطوعة: «معادي» مش اسم مكان.
    sentence: `مفيش مسار مركّب بين «${fromNode?.name || parsed.from}» و«${toNode?.name || parsed.to}» في اللي نعرفه.${distanceText} ${bits.join('. ')}.`,
    unknowns: [
      'مفيش خط واحد بيربط الاتنين، ومفيش وصلة بينهم في اللي نعرفه.',
      'ده نقص في اللي نعرفه، مش دليل إن السكة مش موجودة.'
    ]
  }
}

// مقارنة الأرخص لما يكون في أكتر من مسار: بندوّر على رقم أجرة مكتوب في خط
// أتوبيس، وبنقارنه بأجرة المسار المركّب. مفيش رقم، مفيش مقارنة.
function firstFareNumber(text) {
  const match = latinDigits(text || '').match(/([0-9]+(?:\.[0-9]+)?)\s*(?:ج|جنيه)/)
  return match ? Number(match[1]) : null
}

function cheapestComparison(parsed, railAnswer) {
  const fromKey = foldRouteText(parsed.from), toKey = foldRouteText(parsed.to)
  const buses = directBusPlans(fromKey, toKey)
  const bus = buses.find(plan => Number.isFinite(firstFareNumber(plan.legs[0].fareText)))
  if (!bus || railAnswer.status !== 'ok' || !Number.isFinite(railAnswer.totalFare)) return null
  const busFare = firstFareNumber(bus.legs[0].fareText)
  const railFare = railAnswer.totalFare
  if (busFare >= railFare) {
    return { ...railAnswer, cheapest: true, sentence: `أرخص حاجة لقيتها: ${railAnswer.sentence}، وفيه كمان أتوبيس ${bus.legs[0].line} بـ${busFare} ج.م، بس مفيش مواعيد منشورة.` }
  }
  return {
    ...bus, cheapest: true,
    sentence: `أرخص حاجة لقيتها: أتوبيس ${bus.legs[0].line} بـ${busFare} ج.م (${latinDigits(bus.legs[0].routeText).slice(0, 140)}). المسار المركّب بالمترو تكلفته ${railFare} ج.م: ${railAnswer.sentence}`,
    unknowns: [...new Set([...(bus.unknowns || []), 'الأتوبيس أرخص بس مفيش مواعيد ولا زمن معلوم.'])]
  }
}

// أرخص طريقة: بنقارن الأوضاع اللي عندنا تعريفة مؤكدة ليها.
export function cheapestOverview() {
  const rows = [
    { mode: 'الأتوبيس الترددي', fare: 5, note: 'حتى 4 محطات' },
    { mode: 'المترو', fare: 10, note: 'حتى 9 محطات' },
    { mode: 'القطار الكهربائي', fare: 10, note: 'حتى 3 محطات' }
  ]
  return {
    status: 'cheapest-overview',
    rows,
    sentence: `أرخص وسيلة عندنا بأجرة معلنة هي الأتوبيس الترددي من 5 ج.م، بعده المترو والقطار الكهربائي من 10 ج.م.`,
    unknowns: ['أجرة الميكروباص وأتوبيسات النقل العام بتختلف بالخط وكتير منها مش منشور، فمش داخلة المقارنة.', 'تعريفة المونوريل مش معلنة على صفحة رسمية، فمش داخلة المقارنة.']
  }
}

// أول استخدام: بناء الشبكة مرة واحدة.
export function routeNetworkStats() {
  const { nodes, edges } = network()
  return {
    nodes: nodes.size,
    edges: edges.length,
    places: placeIndex().size,
    hubs: MICROBUS_HUBS.length,
    busLines: PUBLIC_BUSES.length,
    tips: TRANSFER_TIPS.length
  }
}
