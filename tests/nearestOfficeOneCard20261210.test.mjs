// أحمد، 10 ديسمبر، بند 20: «أقرب مكتب ليا» يدوس فيروح على مكتب واحد على طول — الأقرب — بكارته مفتوحة،
// ومفيش قايمة في النص. الزر كان بيرتّب تلات مكاتب تحت عنوان «أقرب المكاتب (مسافة خط مستقيم تقريبية)».
// المكوّن بقى بياخد `single` من كل مكان بيندرج فيه، والقايمة مابقتش توصل من أي زر.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { nearestAcross } from '../src/utils/nearest.js'

const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const component = fs.readFileSync(new URL('../src/components/NearestOffice.jsx', import.meta.url), 'utf8')

const callSites = [...app.matchAll(/<NearestOffice\b[^>]*\/>/g)].map(m => m[0])

test('every place the nearest-office control is mounted asks for one office', () => {
  assert.ok(callSites.length >= 2, 'the two entry points are still there')
  for (const site of callSites) assert.match(site, /\bsingle\b/, `this entry point can still open a list: ${site}`)
})

test('the single card is one office, not a ranked list', () => {
  const pools = [{ kind: 'office', label: 'مكتب', items: [
    { id: 'a', name: 'الهرم', lat: 29.9, lng: 31.1 },
    { id: 'b', name: 'وسط الجيزة', lat: 30.0, lng: 31.2 },
    { id: 'c', name: 'الجيزة', lat: 30.1, lng: 31.3 }
  ] }]
  const one = nearestAcross(pools, 29.95, 31.15, { perKind: 1, total: 1 })
  assert.equal(one.length, 1, 'one office comes back')
  const three = nearestAcross(pools, 29.95, 31.15, { perKind: 3, total: 3 })
  assert.equal(three.length, 3, 'the old ranking still works for anything that asks for it')
})

test('the single card does not carry the list wording', () => {
  assert.match(component, /\{!single&&<span[^}]*مسافة خط مستقيم تقريبية/, 'the list parenthetical is behind !single')
  assert.match(component, /data-testid=\{single \? 'nearest-office-one' : 'nearest-office-list'\}/, 'the two states stay distinguishable')
})

test('the one office arrives as an open card, not a row to tap', () => {
  assert.match(component, /\{single && h\.item\.hours &&/, 'the office hours are on the card')
  assert.match(component, /\{single && h\.item\.address &&/, 'and its address when the record has one')
  assert.match(component, /single \? 'space-y-1 py-3' : 'flex items-center justify-between gap-2 py-2 text-xs'/, 'single stacks the card; the list keeps compact rows')
  assert.match(component, /\{single && telHref\(h\.item\.phone\) &&/, 'a phone the record carries becomes one call chip on the card')
})
