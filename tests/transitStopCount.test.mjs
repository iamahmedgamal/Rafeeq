import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/EnrDatedSamples.jsx', import.meta.url), 'utf8')

test('a train shows how many stops it makes, counted from the read itself', () => {
  assert.match(src, /import \{arabicCount, STATION_COUNT\} from '\.\.\/utils\/arabicCount'/)
  assert.match(src, /\{stops\?` · \$\{arabicCount\(stops\.route\.length,STATION_COUNT\)\}`:""\}/, 'the count rides on the train header')
  assert.match(src, /const stops=candidate\?\.fromDate===row\.dep\?candidate:null/, 'it is the same stop list the row already opened, so the number cannot disagree with it')
})
