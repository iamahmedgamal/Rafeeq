import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

// Ahmed 2026-12-17: one calm name per family — «خلّص ورقك» for paperwork,
// «دليل المنتجات» for products, no duplicate or politically-loaded naming.
const roots = ['src', '../native-widgets/app/src/main', 'public']
const banned = ['بدّل منتجك', 'دليل المنتجات والمقاطعة', 'مقاطعة المنتجات', 'دليل المنتجات والبدائل', 'ورقك ومصالحك', 'ورقك والمصالح']
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(jsx?|kt|html)$/.test(name)) out.push(p)
  }
  return out
}
test('no duplicate or loaded section labels remain', () => {
  const hits = []
  for (const root of roots) for (const f of walk(root)) {
    // The sanitizer definitions name the banned labels to drop dashboard titles
    // saved before the unification; every other occurrence is a live label.
    const s = readFileSync(f, 'utf8').split('\n').filter(line => !line.includes('BANNED_LABELS')).join('\n')
    for (const b of banned) if (s.includes(b)) hits.push(`${f}: ${b}`)
  }
  assert.deepEqual(hits, [])
})
test('a dashboard title saved before the unification is dropped, not displayed', async () => {
  const { liveConfiguration, isBannedLabel } = await import('../src/utils/liveControl.js')
  const cfg = liveConfiguration({ schemaVersion: 1, cards: [
    { id: 'products', title: 'بدّل منتجك' },
    { id: 'services', title: 'ورقك ومصالحك' },
    { id: 'transit', title: 'مواصلات' },
  ] })
  assert.equal(cfg.cards[0].title, '')
  assert.equal(cfg.cards[1].title, '')
  assert.equal(cfg.cards[2].title, 'مواصلات')
  assert.ok(isBannedLabel(' بدّل منتجك '))
  assert.ok(!isBannedLabel('دليل المنتجات'))
})
test('unified labels are present on home surfaces', () => {
  const app = readFileSync('src/App.jsx', 'utf8')
  assert.ok(app.includes("t:'خلّص ورقك'"))
  assert.ok(app.includes("t:'دليل المنتجات'"))
})
