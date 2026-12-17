// The community points rules are a map read by key. The screen used to seed every key with a client default and write
// the whole map back, so a key the stored settings never carried could be saved to the server as 0 points. A missing
// key now stays missing: it is named on the screen and left out of the save.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the screen starts from nothing read instead of client defaults', () => {
  assert.equal(src.includes('useState({post:0,comment:0'), false, 'no seeded defaults for the points map')
  assert.ok(src.includes('const [ptsCfg,setPtsCfg]=useState({})'))
})

test('only keys the stored settings carry are read into the form', () => {
  assert.ok(src.includes('const readPointsRules=raw=>Object.fromEntries(POINTS_KEYS.filter(([key])=>Number.isFinite(raw?.[key])).map(([key])=>[key,String(raw[key])]))'))
  assert.ok(src.includes('setPtsCfg(readPointsRules(apd.communityPointsRules))'))
})

test('a missing key is named on the screen and is never a zero', () => {
  assert.equal(src.includes('ptsCfg[k]??0'), false)
  assert.ok(src.includes('مش مسجّل في الإعدادات المحفوظة، ومش هيتكتب'))
})

test('the save writes only the keys that were read, as numbers', () => {
  assert.ok(src.includes('communityPointsRules:Object.fromEntries(Object.entries(ptsCfg).map(([key,value])=>[key,Number(value)]))'))
  assert.equal(src.includes('communityPointsRules:ptsCfg,'), false, 'the raw form map is no longer written whole')
})

test('an unreadable value stops the save instead of being coerced to zero', () => {
  assert.ok(src.includes("if(after.communityPointsRules&&Object.values(after.communityPointsRules).some(value=>!Number.isInteger(value)||value<0))throw Error(at('قواعد النقط محتاجة عدد صحيح غير سالب لكل قيمة مقروءة.'))"))
})
