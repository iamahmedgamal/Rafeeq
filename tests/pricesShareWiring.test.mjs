import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const r = f => readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8')

test('Abroad passes the live fx and gold snapshot to the prices card', () => {
  const s = r('Abroad.jsx')
  assert.match(s, /import ShareCardButton from '\.\/ShareCardButton'/)
  assert.match(s, /import \{ appPricesCardSpec \} from '\.\.\/utils\/shareCardSpecs'/)
  assert.match(s, /appPricesCardSpec\(\{ rates, gold: goldData\?\.snapshot, goldStale: !!goldData\?\.stale, fxStale: !!rates\?\.stale \}\)/)
  assert.match(s, /<LocalGold active=\{section==='currency'\} onData=\{setGoldData\} lang=\{lang\}\/>/)
})

test('LocalGold reports its snapshot without changing how it renders', () => {
  const s = r('LocalGold.jsx')
  assert.match(s, /LocalGold\(\{active=true,onData,lang='ar'\}\)/)
  assert.match(s, /onData\?\.\(\{snapshot,stale:!!value\?\.stale\}\)/)
  assert.ok(s.indexOf('onData?.(') < s.indexOf('return <section'))
})
