// Does the index the site serves match the index this build committed?
//
// 25 Dec 2026: the live index answered 19 meta keys while the repo held 34 - no busesNetwork, no busesBaseline - which
// reads exactly like a build step stripping the file. It was the previous deploy still being served, but nothing
// compared the two, so the only way to tell was by eye at the right moment. The first comparison added compared KEY
// NAMES only, which catches the shape and not the meaning: a day with the same rows and origins but `complete` flipped
// passed, and that flag is the whole point. So: the bytes first (one line, catches everything), then the values, so a
// failure says what changed instead of only that something did.
import { createHash } from 'node:crypto'

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

/** Every way the served index differs from the committed one. Empty means they are the same file. */
export function compareServedIndex(committedBytes, servedBytes) {
  const problems = []
  const committedSha = sha256(committedBytes)
  const servedSha = sha256(servedBytes)
  if (committedSha !== servedSha) {
    problems.push(`served index is not the committed bytes (sha256 ${servedSha.slice(0, 12)} vs ${committedSha.slice(0, 12)})`)
  }
  let committed
  let served
  try { committed = JSON.parse(committedBytes) } catch { return problems }
  try { served = JSON.parse(servedBytes) } catch { problems.push('served index does not parse as JSON'); return problems }

  const keysOf = (o) => Object.keys(o?.meta || {}).sort().join(',')
  if (keysOf(served) !== keysOf(committed)) {
    problems.push(`meta keys: ${Object.keys(served?.meta || {}).length} served vs ${Object.keys(committed?.meta || {}).length} committed`)
  }
  for (const day of Object.keys(committed?.buses?.sets || {})) {
    const servedDay = served?.buses?.sets?.[day]
    const committedDay = committed.buses.sets[day]
    if (!servedDay) { problems.push(`${day}: missing from the served index`); continue }
    if (Number(servedDay.total) !== Number(committedDay.total)) problems.push(`${day}: ${servedDay.total} rows served, ${committedDay.total} committed`)
    const servedOrigins = (servedDay.origins || []).length
    const committedOrigins = (committedDay.origins || []).length
    if (servedOrigins !== committedOrigins) problems.push(`${day}: ${servedOrigins} origins served, ${committedOrigins} committed`)
    // The flag the whole day was spent on: same rows, same origins, flipped meaning, and the screen tells the person the
    // day is whole when it is not.
    if ((servedDay.complete === true) !== (committedDay.complete === true)) {
      problems.push(`${day}: complete ${servedDay.complete === true} served, ${committedDay.complete === true} committed`)
    }
  }
  const servedNetwork = served?.meta?.busesNetwork
  const committedNetwork = committed?.meta?.busesNetwork
  if (!!servedNetwork !== !!committedNetwork) {
    problems.push(`busesNetwork ${servedNetwork ? 'served' : 'missing'} while ${committedNetwork ? 'committed' : 'absent'} in the repo`)
  } else if (servedNetwork && committedNetwork) {
    const sum = Object.values(servedNetwork.operators || {}).reduce((n, v) => n + Number(v || 0), 0)
    if (Number(servedNetwork.total) !== sum) problems.push(`network total ${servedNetwork.total} is not the sum of its operators (${sum})`)
    if (JSON.stringify(servedNetwork.operators || null) !== JSON.stringify(committedNetwork.operators || null)) problems.push('busesNetwork.operators differs')
  }
  const servedBaseline = served?.meta?.busesBaseline
  const committedBaseline = committed?.meta?.busesBaseline
  if (!!servedBaseline !== !!committedBaseline) {
    problems.push(`busesBaseline ${servedBaseline ? 'served' : 'missing'} while ${committedBaseline ? 'committed' : 'absent'} in the repo`)
  } else if (servedBaseline && committedBaseline) {
    if ((servedBaseline.provisional === true) !== (committedBaseline.provisional === true)) {
      problems.push(`busesBaseline.provisional ${servedBaseline.provisional === true} served, ${committedBaseline.provisional === true} committed`)
    }
    if (String(servedBaseline.day ?? '') !== String(committedBaseline.day ?? '')) {
      problems.push(`busesBaseline.day ${servedBaseline.day ?? '(none)'} served, ${committedBaseline.day ?? '(none)'} committed`)
    }
  }
  // One day in one file: the bus header and the train header name the same day. They disagreed on 25 Dec 2026
  // (trains 26 Dec, buses 25 Dec) and nothing noticed, so a reader comparing the two headers saw two days in one index
  // (Ahmed, 25 Dec 2026).
  for (const [label, doc] of [['served', served], ['committed', committed]]) {
    const busDay = String(doc?.meta?.sets?.buses?.travelDate ?? '')
    const trainDay = String(doc?.meta?.sets?.trains?.travelDate ?? '')
    if (busDay && trainDay && busDay !== trainDay) {
      problems.push(`${label}: buses travelDate ${busDay} but trains travelDate ${trainDay}`)
    }
  }
  if (String(served?.meta?.readFinishedAt ?? '') !== String(committed?.meta?.readFinishedAt ?? '')) {
    problems.push(`meta.readFinishedAt ${served?.meta?.readFinishedAt ?? '(none)'} served, ${committed?.meta?.readFinishedAt ?? '(none)'} committed`)
  }
  if (JSON.stringify(served?.meta?.sources ?? null) !== JSON.stringify(committed?.meta?.sources ?? null)) {
    problems.push('meta.sources differs')
  }
  return problems
}
