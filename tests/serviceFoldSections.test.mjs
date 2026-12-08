// The papers screen ends with the papers. What is reference rather than action folds away, and the share
// buttons close the page instead of interrupting the reading. Nothing is deleted: every fold opens.
// The offices fold is the one fold that could open on nothing: both blocks inside it render null when the
// service has no places and no office list, and on most services it had neither. Ahmed, 8 Dec.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { hasNearbyBlock } from '../src/utils/serviceNearby.js'
import { BUILTIN } from '../src/data/services.js'
import { PLACES_BY_SERVICE } from '../src/data/places.js'
import { OFFICE_CATS_BY_SERVICE, HIDDEN_OFFICE_CATS } from '../src/utils/officeCats.js'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

// An element is found by what it is, not by the order of the attributes inside its tag: adding an id used to
// break this file and push someone into rearranging real code to keep the assertion happy.
const tagAt = testid => {
  const at = app.indexOf(`data-testid="${testid}"`)
  assert.ok(at > 0, `no element carries data-testid="${testid}"`)
  const open = app.lastIndexOf('<details', at)
  assert.ok(open > 0 && app.slice(open, at).indexOf('>') < 0, `${testid} is the opening tag of a details element`)
  return {at, open, tag: app.slice(open, app.indexOf('>', at))}
}
const guardBefore = (open, re, message) => assert.match(app.slice(Math.max(0, open - 90), open), re, message)

test('the conditions and the offices fold, and stay in the app', () => {
  tagAt('service-conditions')
  const offices = tagAt('service-places-fold')
  guardBefore(offices.open, /hasNearbyBlock\(cur\.id,appContent\.items\)\s*&&\s*$/, 'the offices fold is rendered only when one of the two blocks inside it has something to draw')
  assert.ok(app.includes('id="svc-places"'), 'the offices block still renders')
  assert.ok(app.includes('<Places id={cur.id} lang={lang}/>') && app.includes('<OfficesDirectory id={cur.id} lang={lang}/>'))
  assert.ok(app.includes('الشروط والتفاصيل من الجهة') && app.includes('المكاتب والخدمات القريبة'))
})

test('a service with no places and no office list gets no fold', () => {
  const ids = BUILTIN.map(s => s.id)
  // The three the review opened on an empty box.
  for (const id of ['travel-movements-cert', 'lost-driving-license', 'legal-aid-notary']) {
    assert.ok(ids.includes(id), `${id} is a real service`)
    assert.equal(hasNearbyBlock(id, []), false, `${id} has neither, so the fold must not render`)
  }
  const draws = ids.filter(id => hasNearbyBlock(id, []))
  const expected = [...new Set([...Object.keys(PLACES_BY_SERVICE), ...Object.keys(OFFICE_CATS_BY_SERVICE).filter(id => !HIDDEN_OFFICE_CATS.includes(OFFICE_CATS_BY_SERVICE[id]))])].filter(id => ids.includes(id)).sort()
  assert.deepEqual(draws.sort(), expected, 'the fold shows exactly on the services where a block inside it draws')
  assert.ok(draws.length < ids.length / 2, `most services have nothing to fold: ${draws.length} of ${ids.length}`)
})

test('the share buttons close the page', () => {
  const share = app.indexOf('data-testid="service-share-card"')
  assert.ok(share > app.indexOf('data-testid="service-official-links"'), 'share comes after the official links')
  assert.ok(share > app.indexOf('data-testid="service-source-row"'), 'share comes after the source block')
})
