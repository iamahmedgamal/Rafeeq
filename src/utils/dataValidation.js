// Egypt bounding box (inclusive with margin for border crossings/missions)
export const EGYPT_BOUNDS = {
  minLat: 21.5,
  maxLat: 32.0,
  minLng: 24.5,
  maxLng: 37.5
}

export function isValidEgyptCoord(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) return false
  return lat >= EGYPT_BOUNDS.minLat && lat <= EGYPT_BOUNDS.maxLat && lng >= EGYPT_BOUNDS.minLng && lng <= EGYPT_BOUNDS.maxLng
}

export function isValidHttpUrl(url) {
  if (!url || typeof url !== 'string') return false
  try {
    const u = new URL(url)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

export function isValidHttpsUrl(value) {
  if (typeof value !== 'string') return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}

export function isValidIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
}

// A missing value is a gap only when nothing records why it is missing. A row that names the source it was checked
// against and the date of that check has an answer: the official source does not publish the value. The two states
// were counted as one, so a documented omission read on the health screen as a defect in the data.
export function hoursOmissionRecorded(place) {
  return place?.hoursStatus === 'not-published' && Boolean(place?.hoursSource) && Boolean(place?.hoursCheckedAt)
}

export function validatePlacesDataset(placesByService = {}, publicStations = []) {
  const errors = []
  const warnings = []
  const omissions = []
  const hoursGaps = new Map()
  let totalPlaces = 0

  for (const [serviceId, list] of Object.entries(placesByService)) {
    if (!Array.isArray(list)) {
      errors.push(`PLACES_BY_SERVICE[${serviceId}] is not an array`)
      continue
    }
    const seenNames = new Set()
    for (const p of list) {
      totalPlaces++
      if (!p?.name) errors.push(`Place missing name in ${serviceId}`)
      else if (seenNames.has(p.name)) warnings.push(`Duplicate place name "${p.name}" in ${serviceId}`)
      else seenNames.add(p.name)

      if (!isValidEgyptCoord(p?.lat, p?.lng)) {
        errors.push(`Invalid Egypt coordinates for "${p?.name || 'unknown'}" in ${serviceId}: (${p?.lat}, ${p?.lng})`)
      }
      if (p?.url && !isValidHttpUrl(p.url)) {
        errors.push(`Invalid URL for "${p?.name}" in ${serviceId}: ${p.url}`)
      }
      // One place is one gap however many service lists carry it: the same traffic unit is a row in driving and in
      // driving-renew, and counting it once per list reported 722 problems where the data held 553.
      if (!String(p?.hours || '').trim()) {
        const key = p?.id || p?.name || `place-${totalPlaces}`
        const gap = hoursGaps.get(key) || { name: p?.name, services: [], documented: hoursOmissionRecorded(p), note: p?.hoursOmissionNote || '', source: p?.hoursSource || '', checkedAt: p?.hoursCheckedAt || '' }
        if (!gap.services.includes(serviceId)) gap.services.push(serviceId)
        hoursGaps.set(key, gap)
      }
    }
  }

  for (const gap of hoursGaps.values()) {
    if (gap.documented) omissions.push(`Hours not published by the official source for "${gap.name}" in ${gap.services.join(', ')}${gap.note ? `: ${gap.note}` : ''} (checked ${gap.checkedAt}; source ${gap.source})`)
    else warnings.push(`Missing hours for "${gap.name}" in ${gap.services.join(', ')}`)
  }

  for (const st of publicStations) {
    totalPlaces++
    if (!st?.name) errors.push('Public hospital/station missing name')
    if (!isValidEgyptCoord(st?.lat, st?.lng)) {
      errors.push(`Invalid Egypt coordinates for public station "${st?.name}"`)
    }
  }

  return { ok: errors.length === 0, errors, warnings, omissions, stats: { totalPlaces, serviceCategories: Object.keys(placesByService).length } }
}

export function validateSchoolsDataset(schools = [], portals = []) {
  const errors = []
  const warnings = []
  const omissions = []
  const seenNames = new Set()

  for (const s of schools) {
    if (!s?.name) errors.push('School entry missing name')
    else if (seenNames.has(s.name)) errors.push(`Duplicate school name: "${s.name}"`)
    else seenNames.add(s.name)

    const noCoordinates = (s?.lat == null || s.lat === '') && (s?.lng == null || s.lng === '')
    if (noCoordinates && s?.coordinatesUnavailable === true) {
      // The flag alone says nothing a reader can check. With the note beside it, it is a recorded answer rather than a
      // hole in the data, and the health screen can count it as one without calling it a defect.
      const line = `School coordinates explicitly unavailable: "${s?.name}"`
      if (String(s?.coordinatesNote || '').trim()) omissions.push(line)
      else warnings.push(line)
    } else if (!isValidEgyptCoord(s?.lat, s?.lng)) {
      errors.push(`Invalid Egypt coordinates for school "${s?.name}": (${s?.lat}, ${s?.lng})`)
    }
    if (s?.url && !isValidHttpUrl(s.url)) {
      errors.push(`Invalid school URL for "${s?.name}": ${s.url}`)
    }
  }

  for (const portal of portals) {
    if (!portal?.name) errors.push('School portal missing name')
    if (portal?.url && !isValidHttpUrl(portal.url)) {
      errors.push(`Invalid portal URL for "${portal?.name}": ${portal.url}`)
    }
  }

  return { ok: errors.length === 0, errors, warnings, omissions, stats: { schools: schools.length, portals: portals.length } }
}

export function validateServicesDataset(builtin = [], emergency = []) {
  const errors = []
  const warnings = []
  const seenIds = new Set()

  for (const svc of builtin) {
    if (!svc?.id) errors.push(`Service "${svc?.name || 'unknown'}" missing id`)
    else if (seenIds.has(svc.id)) errors.push(`Duplicate service id: "${svc.id}"`)
    else seenIds.add(svc.id)

    if (!svc?.name) errors.push(`Service "${svc?.id}" missing name`)
    const unresolved = Array.isArray(svc?.unresolvedFields) ? svc.unresolvedFields : []
    if ((!Array.isArray(svc?.steps) || svc.steps.length === 0) && !unresolved.includes('steps')) errors.push(`Service "${svc?.id}" missing steps`)
    if ((!Array.isArray(svc?.docs) || svc.docs.length === 0) && !unresolved.includes('docs')) errors.push(`Service "${svc?.id}" missing docs`)
    if (!svc?.source) (unresolved.length ? errors : warnings).push(`Service "${svc?.id}" missing provenance source`)
    if (!svc?.verifiedAt && !svc?.checkedAt && !svc?.legacyVerifiedAt && svc?.unverified !== true) warnings.push(`Service "${svc?.id}" missing verifiedAt`)
    if (svc?.link && !isValidHttpUrl(svc.link)) errors.push(`Invalid link for service "${svc?.id}": ${svc.link}`)
  }

  for (const em of emergency) {
    const name = Array.isArray(em) ? em[0] : em?.name
    const num = Array.isArray(em) ? em[1] : em?.num
    if (!name || !num) errors.push(`Emergency entry missing name or num: ${JSON.stringify(em)}`)
  }

  return { ok: errors.length === 0, errors, warnings, omissions: [], stats: { builtin: builtin.length, emergency: emergency.length } }
}

export function validateTransitDataset({ METRO_STATIONS = [], BRT_ROUTE = {}, LRT_AND_MONORAIL = [], TRAINS = [], TRAIN_STATIONS = [], TRANSIT_SOURCES = {} } = {}) {
  const errors = []
  const warnings = []

  const metroNames = new Set()
  for (const st of METRO_STATIONS) {
    const key = st?.id || st?.name
    if (!key) errors.push(`Metro station missing name: ${JSON.stringify(st)}`)
    else if (metroNames.has(key)) errors.push(`Duplicate metro station: ${key}`)
    else metroNames.add(key)
    const hasLine = Boolean(st?.line || (Array.isArray(st?.lines) && st.lines.length > 0))
    if (!hasLine) errors.push(`Metro station "${key}" missing line(s)`)
    if (st?.lat != null && st?.lng != null && !isValidEgyptCoord(st.lat, st.lng)) {
      errors.push(`Invalid Egypt coordinates for metro station "${key}"`)
    }
  }

  const brtStations = Array.isArray(BRT_ROUTE?.stations) ? BRT_ROUTE.stations : []
  if (brtStations.length < 20) errors.push(`BRT_ROUTE expected >= 20 stations, found ${brtStations.length}`)

  for (const t of TRAINS) {
    if (!t?.no && !t?.name) errors.push(`Train entry missing no/name: ${JSON.stringify(t)}`)
    if (!t?.line) errors.push(`Train "${t?.no || t?.name}" missing line`)
  }
  for (const ts of TRAIN_STATIONS) {
    if (!ts?.name) errors.push('Train station missing name')
    if (ts?.lat != null && ts?.lng != null && !isValidEgyptCoord(ts.lat, ts.lng)) {
      errors.push(`Invalid coordinates for train station "${ts.name}"`)
    }
  }
  if (!Object.keys(TRANSIT_SOURCES || {}).length) {
    warnings.push('TRANSIT_SOURCES provenance registry is empty')
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    omissions: [],
    stats: {
      metroStations: METRO_STATIONS.length,
      brtStations: brtStations.length,
      lrtAndMonorail: LRT_AND_MONORAIL.length,
      trains: TRAINS.length,
      trainStations: TRAIN_STATIONS.length
    }
  }
}

export function runAllDataValidations({ placesByService, publicStations, schools, portals, builtinServices, emergencyServices, transit }) {
  const places = validatePlacesDataset(placesByService, publicStations)
  const schoolsRes = validateSchoolsDataset(schools, portals)
  const services = validateServicesDataset(builtinServices, emergencyServices)
  const transitRes = validateTransitDataset(transit)
  return {
    ok: places.ok && schoolsRes.ok && services.ok && transitRes.ok,
    places,
    schools: schoolsRes,
    services,
    transit: transitRes
  }
}

// Arabic-Indic and Eastern Arabic-Indic digits. Latin digits are a rule on every screen, so the guard sits where
// content enters, not in a formatter a new field can bypass.
export const hasArabicIndicDigits = value => typeof value === 'string' && /[\u0660-\u0669\u06F0-\u06F9]/.test(value)
