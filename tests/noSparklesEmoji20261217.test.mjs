import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

// 2026-12-17: the generic AI sparkle and ✨/🔥 emoji read as machine-made. Rafeeq uses its own
// mark or a meaning icon (Moon fasting, Crown Pro, Zap quick actions, Heart personal care,
// MessageCircle assistant) and plain text in notifications and shares.
const SRC = new URL('../src/', import.meta.url).pathname
const files = []
const walk = dir => { for (const name of readdirSync(dir)) { const p = join(dir, name); if (statSync(p).isDirectory()) walk(p); else if (/\.(jsx|js)$/.test(name)) files.push(p) } }
walk(SRC)

test('no Sparkles icon and no sparkle/fire emoji anywhere in web UI or share text', () => {
  const hits = []
  for (const f of files) {
    const s = readFileSync(f, 'utf8')
    if (/Sparkles|✨|🔥/.test(s)) hits.push(f)
  }
  assert.deepEqual(hits, [])
})

test('replacements carry meaning or the Rafeeq mark', () => {
  const read = p => readFileSync(join(SRC, p), 'utf8')
  assert.match(read('components/AiAssistant.jsx'), /<img src="\/icon\.svg"[^>]*width=\{11\}/)
  assert.match(read('components/ProLimitCard.jsx'), /<Crown size=\{15\}/)
  assert.match(read('components/Worship.jsx'), /<Moon size=\{15\} \/>\{fasting\.title\}/)
  assert.match(read('components/LifeTimeline.jsx'), /<Zap size=\{20\} \/>/)
  assert.match(read('components/ProductsDirectory.jsx'), /personal: Heart/)
  assert.match(read('admin/AdminOverview.jsx'), /icon=\{MessageCircle\}/)
})
