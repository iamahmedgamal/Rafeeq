// Trip planner (Ahmed, 17 Dec 2026): «عايز أروح سوهاج» — one destination and a
// desired time, and every option the bundled data already knows side by side:
// trains, intercity coaches by company, microbus stands, and the metro when
// both ends are metro stations. Nothing here invents a time or a price: a
// train row shows its recorded departure/arrival/price exactly as sourced
// (with its sample day), a coach row shows the company's own schedule text
// and fare text as published, and a microbus stand shows no fare at all —
// microbus fares are never displayed in Rafeeq. A mode with no recorded
// option returns an empty list and the screen says so plainly.

const norm = (s) => String(s || '')
  .replace(/[ً-ٰٟ]/g, '')
  .replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/\([^)]*\)/g, ' ')
  .replace(/محطه|محطة|موقف|مدينه|مدينة/g, ' ')
  .replace(/\s+/g, ' ').trim()

// One endpoint of a recorded route can name several places («أسيوط / سوهاج»,
// «العين السخنة / الجلالة»): each named place is a real endpoint of that row.
// A parenthetical qualifies the place («القاهرة (عبد المنعم رياض / التحرير)»)
// and is stripped BEFORE splitting — splitting first tore that endpoint into
// «القاهرة (عبد المنعم رياض» + «التحرير)», so asking for القاهرة missed every
// such coach row and the places list offered the torn fragments.
const endpoints = (s) => String(s || '').replace(/\([^)]*\)/g, ' ').split(/[/،]/).map((p) => p.trim()).filter(Boolean)

// Boarding stations of one city are recorded under their own names: a person
// asking for القاهرة boards at رمسيس or بشتيل, and الإسكندرية at سيدي جابر.
// The widening is directional — asking for the city reaches its stations,
// but asking for بشتيل must never return رمسيس trains, and asking for
// سيدي جابر must never return محطة مصر trains. رمسيس/الشهداء/القاهرة are
// one recorded place (ENR writes «القاهرة (رمسيس)»), and بشتيل is صعيد مصر.
const CITY_GROUPS = [
  ['القاهرة', 'رمسيس', 'بشتيل', 'صعيد مصر', 'الشهداء'],
  ['الإسكندرية', 'سيدي جابر'],
]
const aliasSet = (name) => {
  // A parenthetical names the specific station («القاهرة (رمسيس)» is Ramses,
  // not the whole city): it must never widen to بشتيل. A qualified place with
  // no known station inside («الإسكندرية (سموحة)») matches its own city name
  // only, without the city-to-stations widening.
  const paren = /\(([^)]*)\)/.exec(String(name || ''))
  if (paren) {
    const q = norm(paren[1])
    if (q === norm('رمسيس') || q === norm('الشهداء')) return ['القاهرة', 'رمسيس', 'الشهداء'].map(norm)
    if (q === norm('بشتيل') || q === norm('صعيد مصر')) return ['بشتيل', 'صعيد مصر'].map(norm)
    if (q === norm('سيدي جابر')) return [norm('سيدي جابر')]
    return [norm(name)]
  }
  const n = norm(name)
  if (n === norm('القاهرة')) return CITY_GROUPS[0].map(norm)
  if (n === norm('رمسيس') || n === norm('الشهداء')) return ['القاهرة', 'رمسيس', 'الشهداء'].map(norm)
  if (n === norm('بشتيل') || n === norm('صعيد مصر')) return ['بشتيل', 'صعيد مصر'].map(norm)
  if (n === norm('الإسكندرية')) return CITY_GROUPS[1].map(norm)
  return [n]
}
const sameCity = (a, b) => CITY_GROUPS.some((g) => {
  const set = g.map(norm)
  return set.includes(norm(a)) && set.includes(norm(b))
})

export function placeMatches(recorded, wanted) {
  const wantedSet = aliasSet(wanted)
  if (!wantedSet[0]) return false
  // Exact endpoint only: prefix matching made «المنيا الجديدة» return
  // «المنيا» trains and «القاهرة» return «القاهرة الجديدة» coaches.
  return endpoints(recorded).some((part) => wantedSet.includes(norm(part)))
}

// A microbus route names its destination inside a phrase («الإسكندرية
// والبحيرة», «طنطا والمحلة»): match whole named places, never a substring —
// «قنا» inside «القناطر» is not a route to Qena.
function routeMatches(route, wanted) {
  const w = norm(wanted)
  if (!w) return false
  return String(route || '').split(/[/،\-–]/).some((seg) => {
    const s = norm(seg)
    return s === w || s.startsWith(w + ' و') || s.endsWith(' و' + w) || s.includes(' و' + w + ' و')
  })
}

// «07:00 م» / «12:45 ص» / «23:55» → minutes after midnight, or null when the
// row itself says the time is unconfirmed. Never guessed.
export function depMinutes(text) {
  const m = /(\d{1,2}):(\d{2})\s*(ص|م)?/.exec(String(text || ''))
  if (!m) return null
  // An impossible clock reading is unconfirmed, never repaired by guessing.
  if (Number(m[2]) > 59 || (m[3] ? Number(m[1]) < 1 || Number(m[1]) > 12 : Number(m[1]) > 23)) return null
  let h = Number(m[1]) % 24
  if (m[3] === 'م' && h < 12) h += 12
  if (m[3] === 'ص' && h === 12) h = 0
  return h * 60 + Number(m[2])
}

// Every place the planner can be asked about, derived from the data itself:
// train stops, coach endpoints, microbus hub cities and metro stations.
export function plannerPlaces({ trains = [], coaches = [], hubs = [], metroStations = [] } = {}) {
  const seen = new Map()
  const add = (name) => {
    const v = String(name || '').trim()
    if (!v) return
    const key = norm(v)
    if (key && !seen.has(key)) seen.set(key, v)
  }
  for (const t of trains) for (const s of t.stops || []) add(s)
  for (const c of coaches) { endpoints(c.from).forEach(add); endpoints(c.to).forEach(add) }
  for (const h of hubs) add(h.city)
  for (const s of metroStations) add(s.name)
  return [...seen.values()].sort((a, b) => a.localeCompare(b, 'ar'))
}

export function planTrip(data, { from, to, atMinutes = null } = {}) {
  const { trains = [], coaches = [], hubs = [], metroStations = [] } = data || {}
  const empty = { trains: [], coaches: [], microbus: [], metro: null }
  if (!norm(from) || !norm(to) || norm(from) === norm(to) || sameCity(from, to)) return empty

  // Trains whose recorded stops pass the boarding place before the destination.
  const trainRows = []
  for (const t of trains) {
    const stops = t.stops || []
    const i = stops.findIndex((s) => placeMatches(s, from))
    if (i < 0) continue
    const j = stops.findIndex((s, k) => k > i && placeMatches(s, to))
    if (j < 0) continue
    // The recorded stops can start mid-line (1902 VIP: line «القاهرة ← أسوان»
    // but stops begin at الجيزة): the departure time is then the line
    // origin's, not the boarding station's, and must be labelled as such.
    // The line's own endpoint names decide, not the stops array's ends.
    const lineParts = String(t.line || '').split('←').map((p) => p.trim()).filter(Boolean)
    const isLineEnd = (part, stop) => !part || placeMatches(part, stop)
      || norm(/\(([^)]*)\)/.exec(part)?.[1]) === norm(stop)
    trainRows.push({ ...t, boardAt: stops[i], alightAt: stops[j], depAt: depMinutes(t.dep), boardIsOrigin: i === 0 && isLineEnd(lineParts[0], stops[i]), alightIsTerminus: j === stops.length - 1 && isLineEnd(lineParts[lineParts.length - 1], stops[j]) })
  }
  // Desired time first: departures at/after it lead, earlier ones follow,
  // unconfirmed times last — the order is a reading aid, not a promise.
  trainRows.sort((a, b) => {
    const rank = (r) => (r.depAt == null ? 2 : atMinutes != null && r.depAt < atMinutes ? 1 : 0)
    return rank(a) - rank(b) || (a.depAt ?? 9999) - (b.depAt ?? 9999)
  })
  const nextTrain = atMinutes == null ? null
    : trainRows.find((r) => r.boardIsOrigin && r.depAt != null && r.depAt >= atMinutes) || null
  if (nextTrain) nextTrain.nextAfterDesired = true

  // Intercity coaches in the asked direction only, grouped by company in the
  // order the data carries them. A reverse-only route is not silently flipped.
  const coachRows = coaches.filter((c) => placeMatches(c.from, from) && placeMatches(c.to, to))

  // Microbus stands in the boarding city whose recorded routes name the
  // destination. Route names only — never a fare.
  const microbusRows = []
  for (const h of hubs) {
    if (!placeMatches(h.city, from)) continue
    const routes = (h.routes || []).filter((r) => routeMatches(r, to))
    if (routes.length) microbusRows.push({ hub: h.hub, city: h.city, routes, unofficial: h.sourceTier !== 'official' })
  }

  // Metro only when both ends are real metro stations in the data.
  const metroFrom = metroStations.find((s) => placeMatches(s.name, from))?.name || null
  const metroTo = metroStations.find((s) => placeMatches(s.name, to))?.name || null
  const metro = metroFrom && metroTo && metroFrom !== metroTo ? { from: metroFrom, to: metroTo } : null

  return { trains: trainRows, coaches: coachRows, microbus: microbusRows, metro }
}
