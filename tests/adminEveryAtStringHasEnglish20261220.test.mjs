import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ADMIN_EN } from '../src/admin/adminI18n.js'

// The dashboard in English mode renders `at('...')` through ADMIN_EN and falls back to the Arabic when there is no
// entry, so a missing entry is Arabic on an English screen and nothing else reports it: the string is wrapped, the
// screen compiles, and only a person reading English sees it. This test is that person.

const ARABIC = /[\u0600-\u06FF]/
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')

function adminFiles() {
  const files = []
  for (const dir of ['src', 'src/admin']) {
    for (const name of fs.readdirSync(new URL(`../${dir}/`, import.meta.url))) {
      // 22 Dec 2026: the scan used to pick dashboard files by name - /Admin/i plus four named exceptions - so 40
      // files under src/admin that render in English mode were never read (LiveTableEditor was one, with 37 Arabic
      // strings on an English screen). Everything under src/admin is a dashboard screen or a panel of one, so all of
      // it is read now. src/*.jsx keeps the name rule: that directory also holds the app's own screens.
      if (/\.jsx$/.test(name) && (dir === 'src/admin' || /Admin/i.test(name))) files.push(`${dir}/${name}`)
      // A dashboard panel whose file name does not start with Admin is held to the same rule: the bundled transit
      // editor is where a correction to a bundled row is written, and it renders in English mode too.
      if (name === 'bundledTransitEditor.jsx') files.push(`${dir}/${name}`)
      // The offices editor is the same case: it writes a correction to a bundled-directory row and renders in English.
      if (name === 'OfficeCorrectionEditor.jsx') files.push(`${dir}/${name}`)
      // The offices sync panel is a dashboard screen by name only; it renders in English too.
      if (name === 'OfficeCatalogSync.jsx') files.push(`${dir}/${name}`)
      // Muse #43: the live table editor renders in English mode and uses adminText/at, and it was the one dashboard
      // panel the scan did not read.
      if (name === 'LiveTableEditor.jsx') files.push(`${dir}/${name}`)
    }
  }
  return files
}

test('every Arabic string handed to at() has an English entry', () => {
  const missing = new Map()
  let total = 0
  for (const file of adminFiles()) {
    const src = stripComments(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'))
    for (const m of src.matchAll(/\bat\(\s*'((?:[^'\\\n]|\\.)*)'|\bat\(\s*"((?:[^"\\\n]|\\.)*)"/g)) {
      const text = (m[1] ?? m[2] ?? '').replace(/\\n/g, '\n')
      if (!ARABIC.test(text)) continue
      total += 1
      if (!(text in ADMIN_EN) && !missing.has(text)) missing.set(text, file)
    }
  }
  assert.ok(total > 4000, `at() strings scanned: ${total}`)
  const list = [...missing.entries()].map(([text, file]) => `${file}: ${text}`).join('\n')
  assert.equal(missing.size, 0, `at() strings with no English entry:\n${list}`)
})

test('no English entry contains Arabic', () => {
  for (const [key, value] of Object.entries(ADMIN_EN)) {
    assert.doesNotMatch(value, ARABIC, `the English for «${key}» carries Arabic`)
  }
})
