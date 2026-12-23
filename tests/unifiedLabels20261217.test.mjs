import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { stripNonCode } from './helpers/stripNonCode.mjs'

// Ahmed 2026-12-17: one calm name per family — «خلّص ورقك» for paperwork,
// «دليل المنتجات» for products, no duplicate or politically-loaded naming.
const siblingRoot = '../native-widgets/app/src/main'
const roots = ['src', siblingRoot, 'public']
const localRoots = roots.filter(root => root !== siblingRoot)
const banned = ['بدّل منتجك', 'دليل المنتجات والمقاطعة', 'مقاطعة المنتجات', 'دليل المنتجات والبدائل', 'ورقك ومصالحك', 'ورقك والمصالح']
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(jsx?|kt|html)$/.test(name)) out.push(p)
  }
  return out
}
function scanHits(rootList) {
  const hits = []
  for (const root of rootList) for (const f of walk(root)) {
    const s = stripNonCode(readFileSync(f, 'utf8'))
    for (const b of banned) if (s.includes(b)) hits.push(`${f}: ${b}`)
  }
  return hits
}
function scan(t, rootList) {
  let scanned = 0
  for (const root of rootList) for (const _f of walk(root)) scanned++
  t.diagnostic(`scanned ${scanned} file(s) under ${rootList.join(', ')}`)
  return scanned
}
test('no duplicate or loaded section labels remain (this repo)', t => {
  // The native app lives in a sibling checkout this repo does not carry; that root is
  // covered by its own test below, which skips (visibly) when the checkout is absent.
  const scanned = scan(t, localRoots)
  assert.ok(scanned > 0, 'the scan found no files at all - a green result would mean nothing')
  assert.deepEqual(scanHits(localRoots), [])
})
test('no duplicate or loaded section labels remain (native app sibling checkout)', { skip: existsSync(siblingRoot) ? false : `${siblingRoot} not present - sibling checkout, nothing scanned` }, t => {
  scan(t, [siblingRoot])
  assert.deepEqual(scanHits([siblingRoot]), [])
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

test('the scan reads code, not comments or the banned list itself', () => {
  const source = [
    '// a comment that mentions بدّل منتجك is documentation, not a label',
    '/* and a block comment that names دليل المنتجات والمقاطعة is the same */',
    'const BANNED_LABELS = setOf(',
    '    "بدّل منتجك",',
    '    "دليل المنتجات والمقاطعة",',
    ')',
    'val title = "دليل المنتجات" // the live label stays',
  ].join('\n')
  const cleaned = stripNonCode(source)
  assert.equal(cleaned.includes('بدّل منتجك'), false, 'a commented label is still counted')
  assert.equal(cleaned.includes('دليل المنتجات والمقاطعة'), false, 'a member of the banned list is still counted')
  assert.equal(cleaned.includes('دليل المنتجات'), true, 'a live label is dropped too')
  assert.equal(cleaned.includes('// the live label stays'), false, 'a trailing comment survives')
})
