// 10 ديسمبر 2026، قرار أحمد: كارت المكتب مكانش استثناء من قاعدة «مفيش مصدر جنب أي صف».
// اللينك «المصدر · domain» وسطر «مفيش رابط مصدر للمكتب ده» اتشالوا من الكارت، ومصادر المكاتب
// اتنقلت لصفحة «مصادر المعلومات» في قسم «المكاتب» — قسم لكل موقع مع عدد المكاتب اللي بيغطيها.
// الاختبار بيحرس الاتنين: الكارت نضيف، والمصادر مش ضايعة.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { OFFICIAL_INSURANCE_OFFICES, OFFICIAL_TRAFFIC_UNITS, OFFICIAL_COURTS, OFFICIAL_RTA_OFFICES, OFFICIAL_WATER_OFFICES } from '../src/data/officialOfficePlaces.js'
import { OFFICES_DIRECTORY } from '../src/data/officesDirectory.js'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('the office card carries no source link and no missing-source line', () => {
  const src = read('src/components/NearestOffice.jsx')
  assert.ok(!/nearest-office-source/.test(src), 'the per-card source link is gone')
  assert.ok(!/nearest-office-no-source/.test(src), 'the per-card no-source line is gone')
  assert.ok(!/>\{en \? 'Source' : 'المصدر'\}/.test(src), 'no «المصدر» label is printed on the card')
})

test('every site the offices were read from is named on the sources page', () => {
  const src = read('src/components/SourcesPage.jsx')
  assert.match(src, /data-testid="sources-offices"/, 'the offices section exists')
  assert.match(src, /data-testid="sources-office-row"/, 'it lists one row per site')
  for (const name of ['OFFICIAL_INSURANCE_OFFICES', 'OFFICIAL_TRAFFIC_UNITS', 'OFFICIAL_COURTS', 'OFFICIAL_RTA_OFFICES', 'OFFICIAL_WATER_OFFICES', 'OFFICES_DIRECTORY']) {
    assert.ok(src.includes(name), name + ' feeds the section')
  }
})

test('the office data really does carry a source for its rows', () => {
  const official = [].concat(OFFICIAL_INSURANCE_OFFICES, OFFICIAL_TRAFFIC_UNITS, OFFICIAL_COURTS, OFFICIAL_RTA_OFFICES, OFFICIAL_WATER_OFFICES)
  const withSource = official.filter(o => /^https:\/\//i.test(String(o.sourceUrl || o.coordinateSourceUrl || '')))
  assert.ok(withSource.length / official.length > 0.95, 'almost every office row names the page it was read from, ' + withSource.length + '/' + official.length)
  // The few rows without a page of their own are counted on the sources page, so removing the per-card line did not
  // remove the honesty: the reader still learns that some offices were never tied to a page.
  assert.match(read('src/components/SourcesPage.jsx'), /sources-offices-missing/)
  const hosts = new Set()
  for (const o of official) { try { hosts.add(new URL(o.sourceUrl || o.coordinateSourceUrl).hostname.replace(/^www\./, '')) } catch {} }
  for (const o of OFFICES_DIRECTORY) for (const s of (o.sources || [])) { try { hosts.add(new URL(s.url).hostname.replace(/^www\./, '')) } catch {} }
  assert.ok(hosts.size >= 10, 'the sources page has real sites to list, found ' + hosts.size)
})
