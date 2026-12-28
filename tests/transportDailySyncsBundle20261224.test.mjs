// The nightly path published the index and never synced the app bundle: sync-bundle-transport lived only in
// transport-refresh.yml. On 24 December 2026 the index carried 25 December while src/data still carried 23 and 24, so
// main was red on transportPricesAsset.test and the app showed a day the site no longer did. Two tests caught it by
// accident of timing; this one holds the structure that let it happen (Ahmed, 24 Dec 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = name => readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), 'utf8')
const SYNC = 'node scripts/sync-bundle-transport.mjs --keep-buses 3 --keep-trains 1 --write'

test('both transport paths copy the published days into the app bundle, with the same flags', () => {
  const daily = read('transport-daily.yml')
  const manual = read('transport-refresh.yml')
  assert.ok(daily.includes(SYNC), 'the nightly run does not sync the bundle')
  assert.ok(manual.includes(SYNC), 'the manual run does not sync the bundle')
  const flags = src => (src.match(/sync-bundle-transport\.mjs[^\n]*/g) || []).map(line => line.trim())
  assert.deepEqual(flags(daily), flags(manual), 'the two paths sync with different flags')
})

test('the operator file is regenerated from the bundle in both paths, not left stale', () => {
  // The bundle is not the only file derived from the data: src/data/transportOperators.json is generated from
  // src/data/transportPrices.index.json. Left out of the sync step it goes stale on every data publish and
  // tests/transportOperators.test.mjs reddens main (24 Dec 2026).
  const gen = 'node scripts/gen-transport-operators.mjs'
  for (const name of ['transport-daily.yml', 'transport-refresh.yml']) {
    const src = read(name)
    assert.ok(src.includes(gen), `${name} does not regenerate the operator file`)
    assert.ok(src.indexOf(gen) > src.indexOf('sync-bundle-transport.mjs'), `${name} regenerates operators before the bundle is synced`)
  }
})

test('the nightly run commits the bundle it just synced', () => {
  const daily = read('transport-daily.yml')
  // The train set has its own commit since 28 Dec 2026 (main: «القطرات والباصات كوميتين منفصلين»), and it comes first,
  // so this looks inside the snapshot commit instead of taking the first `git add` in the file. What the test holds is
  // unchanged: the commit that publishes a synced bundle stages the bundle, both indexes and the operator file.
  const stepAt = daily.indexOf('- name: Commit the snapshot to the transport-data branch')
  const commitStep = daily.slice(stepAt, daily.indexOf('- name: Publish to main', stepAt))
  // Since 28 Dec 2026 the step keeps the read on a red gate too, so it names the paths it stages in a variable and the
  // green branch is the one that carries the bundle (main: «القراءة اللي حصلت تتحفظ دايمًا»). The substance is
  // unchanged: the commit that publishes a synced bundle stages the bundle, both indexes and the operator file.
  const greenPaths = (commitStep.match(/paths="[^"]*"/g) || []).find(line => line.includes('src/data/transportPrices')) || ''
  assert.ok(greenPaths.includes('src/data/transportPrices'), 'the nightly commit stages the app bundle')
  assert.ok(greenPaths.includes('src/data/transportPrices.index.json'), 'the nightly commit stages the bundle index')
  assert.ok(greenPaths.includes('public/data/transport-prices.index.json'), 'and the published index')
  assert.ok(greenPaths.includes('src/data/transportOperators.json'), 'and the operator file generated from it')
  assert.match(commitStep, /git add \$paths/, 'and it stages them')
  const syncAt = daily.indexOf(SYNC)
  const commitAt = daily.indexOf('git add public/data/transport-prices.index.json')
  assert.ok(syncAt > -1 && commitAt > syncAt, 'the bundle is synced before it is committed')
})

test('the publish step still runs after both, and nothing new is forced onto main', () => {
  const daily = read('transport-daily.yml')
  assert.ok(daily.indexOf('git push origin HEAD:main') > daily.indexOf(SYNC), 'publish comes last')
  assert.ok(!/git push --force origin HEAD:main/.test(daily), 'main is never forced')
})
