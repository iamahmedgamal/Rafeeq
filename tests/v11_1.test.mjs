import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DICT} from '../src/utils/i18nData.js'

test('i18n dictionary provides complete AR and EN keys',()=>{
  const arKeys=Object.keys(DICT.ar)
  const enKeys=Object.keys(DICT.en)
  assert.deepEqual(arKeys,enKeys)
  assert.ok(arKeys.length>=20)
  assert.ok(!DICT.ar.supportProject.includes('مجان'))
})

test('App.jsx uses ErrorBoundary and clean Services initialization',()=>{
  const app=readFileSync('src/App.jsx','utf8')
  assert.ok(app.includes('ErrorBoundary'))
  assert.ok(!app.includes('),[feePick'))
  assert.ok(!app.includes('ساعد في استمرار رفيق مجاناً'))
  assert.ok(app.includes('Array.isArray'))
})

test('AdminCharts renders real SVG polyline charts and sw.js bumped cache',()=>{
  const charts=readFileSync('src/AdminCharts.jsx','utf8')
  assert.ok(charts.includes('<polyline'))
  assert.ok(charts.includes('<polygon'))
  const sw=readFileSync('public/sw.js','utf8')
  assert.ok(sw.includes('rafeeq-v11_1-app'))
})
