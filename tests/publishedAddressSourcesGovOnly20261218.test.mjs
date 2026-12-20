import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// 18 Dec 2026 (Ahmed): a published address may only come from an official source. Twenty-three rows had
// been taken from newspapers and blogs and were dropped; this guard is what keeps the next batch honest
// without a manual source-by-source audit every time.
//
// The allowlist is written out on purpose: a new host is a decision, not an accident. The class rule that
// covers every governorate site sits beside it, and the press list is here so a familiar domain cannot
// slip back in under a gov-looking subdomain.
const ALLOWED_HOSTS = new Set([
  'www.manpower.gov.eg',   // Ministry of Labour office table
  'www.giza.gov.eg',       // Giza governorate directorates (and the justice booklet PDF it hosts)
  'www.qaliobia.gov.eg',   // Qaliobia governorate directorates
  'ncedc.gov.eg',          // electricity distribution companies
  'egyptgas.com.eg',       // Egypt Gas: the state gas distributor publishing its own customer-service centres
  'nes.moe.gov.eg',         // Nile Egyptian International Schools: its own branch list
  'bedc.gov.eg',           // Beheira Electricity Distribution: its own sector offices
])
const GOV_HOST = /(^|\.)gov\.eg$/
// The news sources Ahmed named on 18 Dec 2026. A press row is allowed only from one of these, and only
// when the row itself says official:false — the screen shows «غير رسمي» beside it.
const PRESS_HOSTS = new Set([
  'www.youm7.com', 'youm7.com',
  'www.masrawy.com', 'masrawy.com',
  'www.ahram.org.eg', 'ahram.org.eg',
  'gate.ahram.org.eg',
  'www.gomhuriaonline.com', 'gomhuriaonline.com',
  'www.elwatannews.com', 'elwatannews.com',
  'www.shorouknews.com', 'shorouknews.com',
  'www.aldawlanews.com', 'aldawlanews.com',
  'doctornewsweb.com', 'www.doctornewsweb.com',
  'tourismdailynews.com', 'www.tourismdailynews.com',
  // Added 18 Dec 2026 by the owner's decision: news platforms that published the authority's own news,
  // with the row marked unofficial like the rest.
  'www.almasryalyoum.com', 'almasryalyoum.com',
  'www.cairo24.com', 'cairo24.com',
  'www.arabkhabar.com', 'arabkhabar.com',
])
// A blog or a scraper directory is not a repeated trustworthy source, so it is refused even when marked.
const NOT_TRUSTWORTHY_HOST = /(blogspot|wordpress|medium\.com|kenanaonline|tqrir\.net|govserv|egyls)/i

const source = fs.readFileSync(new URL('../src/data/publishedAddresses.js', import.meta.url), 'utf8')
const entries = [...source.matchAll(/"([^"]+)":\s*\{([^}]*)\}/g)]
  .map(m => ({
    id: m[1],
    address: (m[2].match(/address:"((?:[^"\\]|\\.)*)"/) || [])[1] || '',
    src: (m[2].match(/src:"([^"]*)"/) || [])[1] || '',
    unofficial: /official:false/.test(m[2]),
    // 20 Dec 2026 (owner ruling): a row whose address is not published keeps the row, leaves the address empty and
    // records the absence in its own field - the same shape as coordinatesUnavailable and HOURS_UNPUBLISHED. A word
    // standing in for the address is a promise of information; the field says the true thing.
    addressUnavailable: /addressUnavailable:\s*true/.test(m[2]),
  }))

test('the file is read, so a broken pattern cannot pass silently', () => {
  assert.ok(entries.length > 100, `expected the address entries, found ${entries.length}`)
})

// Ahmed's rule (7 Dec 2026, restated 18 Dec): the official source is written as it is, and a row whose
// source is not official carries «غير رسمي» and stays. So the guard has exactly two doors and one lock:
// an official host may not be marked unofficial, a non-official host must be marked unofficial AND be one
// of the named news sources, and a blog or a scraper directory never passes.
test('an address is official, or a named news source that says it is unofficial', () => {
  const offenders = []
  for (const e of entries) {
    let host
    try { host = new URL(e.src).hostname } catch { offenders.push(`${e.id}: unusable source ${e.src || '(empty)'}`); continue }
    const official = GOV_HOST.test(host) || ALLOWED_HOSTS.has(host)
    if (official) {
      if (e.unofficial) offenders.push(`${e.id}: official host ${host} marked unofficial`)
      continue
    }
    if (NOT_TRUSTWORTHY_HOST.test(host)) { offenders.push(`${e.id}: ${host} is a blog or a scraper directory`); continue }
    if (!e.unofficial) { offenders.push(`${e.id}: ${host} is not official and is not marked unofficial`); continue }
    if (!PRESS_HOSTS.has(host)) offenders.push(`${e.id}: ${host} is not one of the named news sources`)
  }
  assert.deepEqual(offenders, [], 'an address is sourced from something that is neither official nor a named news source')
})

test('every entry carries an address or records that none is published, and a source link', () => {
  for (const e of entries) {
    assert.ok(e.address.trim().length > 3 || e.addressUnavailable, `${e.id}: no address and no recorded absence`)
    // A row may not claim both: an address and a recorded absence contradict each other.
    assert.ok(!(e.address.trim().length > 3 && e.addressUnavailable), `${e.id}: has an address and says it has none`)
    // http is allowed for a gov host: the Ministry of Justice booklet PDF on giza.gov.eg is only served
    // over http. The host rule above is what decides whether a source is official.
    assert.match(e.src, /^https?:\/\//, `${e.id}: the source is not a link`)
  }
})
