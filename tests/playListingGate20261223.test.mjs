// Every store link in the product goes through one gate, and the gate says no until a listing is published.
//
// 23 Dec 2026: a review found three screens that handed out a Play address of their own — the Pro card, the blocking
// update screen and the updater's fallback — while play.google.com/store/apps/details?id=eg.rafeeq.app answered 404
// and the dashboard published playStoreEnabled:false. A store address in the code is a dead button the day the listing
// is not public, and a claim the site cannot keep. The address and the check now live in src/utils/playListing.js, and
// no screen renders a store link it did not get from the published settings.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { PLAY_LISTING_URL, PLAY_PACKAGE, isRafeeqPlayListing, publishedPlayListing } from '../src/utils/playListing.js'

const root = new URL('..', import.meta.url).pathname
const read = path => readFileSync(join(root, path), 'utf8')

function sources(dir = 'src', out = []) {
  for (const name of readdirSync(join(root, dir))) {
    const rel = dir + '/' + name
    const full = join(root, rel)
    if (statSync(full).isDirectory()) sources(rel, out)
    else if (/\.(js|jsx)$/.test(name)) out.push(rel)
  }
  return out
}

test('the listing is defined once, and the screens read it from there', () => {
  const owners = sources().filter(file => read(file).includes(`https://play.google.com/store/apps/details?id=`))
  assert.deepEqual(owners, ['src/utils/playListing.js'], 'a second store address is hardcoded in the source')
  assert.equal(PLAY_LISTING_URL, `https://play.google.com/store/apps/details?id=${PLAY_PACKAGE}`)
  // The old constants are gone: a screen that imported one would fail at build time, not at the store.
  for (const file of ['src/config.js', 'src/utils/playBilling.js', 'src/utils/releases.js', 'src/utils/updater.js']) {
    assert.ok(!read(file).includes('PLAY_STORE_URL'), file + ' still carries its own store constant')
    assert.ok(!/export const PLAY_LISTING_URL/.test(read(file)), file + ' defines the listing again')
  }
})

test('only Rafeeq own listing passes, not a short link or another app', () => {
  assert.equal(isRafeeqPlayListing(PLAY_LISTING_URL), true)
  for (const value of [
    'https://play.google.com/store/apps/details?id=com.other.app',
    'https://play.google.com/store/apps/details?id=eg.rafeeq.app&id=com.other.app',
    'https://play.google.com/store/search?q=rafeeq',
    'https://play.google.com/store/apps/details',
    'https://play.google.com.evil.test/store/apps/details?id=eg.rafeeq.app',
    'http://play.google.com/store/apps/details?id=eg.rafeeq.app',
    'https://rafeeq.example/play',
    '',
    null,
    undefined,
    42
  ]) assert.equal(isRafeeqPlayListing(value), false, `accepted a value that is not the listing: ${String(value)}`)
})

test('the published setting decides, and a switched-off or empty listing resolves to nothing', () => {
  const url = PLAY_LISTING_URL
  assert.equal(publishedPlayListing({ playStoreEnabled: true, playStoreUrl: url }), url)
  // The dashboard may omit the flag on an older document; a valid published URL is still the owner's decision.
  assert.equal(publishedPlayListing({ playStoreUrl: url }), url)
  assert.equal(publishedPlayListing({ playStoreEnabled: false, playStoreUrl: url }), '')
  assert.equal(publishedPlayListing({ playStoreEnabled: true, playStoreUrl: '' }), '')
  assert.equal(publishedPlayListing({ playStoreEnabled: true, playStoreUrl: 'https://play.google.com/store/apps/details?id=com.other.app' }), '')
  assert.equal(publishedPlayListing(null), '')
  assert.equal(publishedPlayListing(undefined), '')
})

test('the store build opens the listing it was handed only when that is Rafeeq listing, and nothing otherwise', () => {
  const updater = read('src/utils/updater.js')
  assert.ok(updater.includes("import { isRafeeqPlayListing } from './playListing.js'"), 'the updater checks the address it opens')
  assert.ok(updater.includes("const target = STORE_BUILD ? (isRafeeqPlayListing(url) ? url : '') : url"),
    'the store build opens a checked listing, not whatever URL it was handed')
  assert.ok(updater.includes('if (!target) return false'), 'with nothing honest to open it opens nothing')
})

test('the app screens take the published listing and say so when there is none', () => {
  const app = read('src/App.jsx')
  assert.ok(app.includes('const playListing=publishedPlayListing(remoteCfg)'), 'the update screens read the published listing')
  assert.ok(!app.includes('PLAY_LISTING_URL'), 'the app imports a store address of its own again')
  assert.ok(app.includes('STORE_BUILD&&!playListing'), 'a store build with no published listing is treated as a state')
  assert.ok(app.includes('الإصدار الجاي بيتنزّل من جوجل بلاي'), 'the update button says where the update comes from instead of opening a dead link')
  assert.ok(app.includes('playSettings={remoteCfg}'), 'the Pro card gets the same published settings')
  const card = read('src/components/SubscriptionCard.jsx')
  assert.ok(!card.includes('PLAY_STORE_URL'), 'the Pro card carries its own store address again')
  assert.ok(card.includes('const playListing = publishedPlayListing(playSettings)'), 'the Pro card gates on the published listing')
  assert.ok(card.includes('disabled className="inline-flex cursor-not-allowed'), 'with no listing the store button is disabled, not a link')
  // ProGate renders the same card; a gate that drops the settings would show a store button that can never open, even
  // after the listing is published. It passes them straight through.
  const gate = read('src/components/ProGate.jsx')
  assert.ok(gate.includes('playSettings = null'), 'the gate takes the settings')
  assert.ok(gate.includes('<SubscriptionCard playSettings={playSettings} />'), 'the gate hands them to the card')
})
