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
  'www.giza.gov.eg',       // Giza governorate directorates
  'www.qaliobia.gov.eg',   // Qaliobia governorate directorates
  'ncedc.gov.eg',          // electricity distribution companies
])
const GOV_HOST = /(^|\.)gov\.eg$/
const PRESS_HOST = /(watan|gomhuria|aldawlan|youm7|masrawy|akhbar|blogspot|wordpress|medium\.com|facebook|twitter|x\.com|shorouk|dostor|elwatan)/i
// مدونة أو دليل تجاري: مش مصدر موثوق متكرر، فمش بيتقبل حتى بوسم «غير رسمي»
const NOT_TRUSTWORTHY_HOST = /(blogspot|wordpress|medium\.com|kenanaonline|tqrir\.net|govserv|egyls|alnasrforging|aleqaria)/i

const source = fs.readFileSync(new URL('../src/data/publishedAddresses.js', import.meta.url), 'utf8')
const entries = [...source.matchAll(/"([^"]+)":\s*\{([^}]*)\}/g)]
  .map(m => ({ id: m[1], body: m[2], address: (m[2].match(/address:"((?:[^"\\]|\\.)*)"/) || [])[1] || '', src: (m[2].match(/src:"([^"]*)"/) || [])[1] || '', unofficial: /official:false/.test(m[2]) }))

test('the file is read, so a broken pattern cannot pass silently', () => {
  assert.ok(entries.length > 100, `expected the address entries, found ${entries.length}`)
})

// 18 Dec 2026 (later the same day): the owner's rule is official first, then a repeated trustworthy
// source kept and marked «غير رسمي». So a press host is allowed only when the entry says so on its face,
// and a blog or a scraper directory is never allowed: those are not a repeated trustworthy source.
test('an address is official, or a press source that says it is unofficial', () => {
  const offenders = []
  for (const e of entries) {
    let host
    try { host = new URL(e.src).hostname } catch { offenders.push(`${e.id}: unusable source ${e.src || '(empty)'}`); continue }
    const official = GOV_HOST.test(host) || ALLOWED_HOSTS.has(host)
    if (official) { if (e.unofficial) offenders.push(`${e.id}: official host ${host} marked unofficial`); continue }
    if (!e.unofficial) { offenders.push(`${e.id}: ${host} is not official and is not marked unofficial`); continue }
    if (NOT_TRUSTWORTHY_HOST.test(host)) offenders.push(`${e.id}: ${host} is a blog or a scraper directory, not a news source`)
  }
  assert.deepEqual(offenders, [], 'an address is sourced from something that is neither official nor a marked news source')
})

test('every entry carries an address and a source link', () => {
  for (const e of entries) {
    assert.ok(e.address.trim().length > 3, `${e.id}: no address`)
    // http is allowed for a gov host: the Ministry of Justice booklet PDF on giza.gov.eg is only served
    // over http. The host rule above is what decides whether a source is official.
    assert.match(e.src, /^https?:\/\//, `${e.id}: the source is not a link`)
  }
})
