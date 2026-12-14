import { fileURLToPath as nativeFilePath } from 'node:url'
// 9 Dec: a request built from a bare path goes to whatever host served the page. On the dashboard project that is
// ijimmy.pages.dev, which answers 503 for the API, so the one request that skipped apiUrl was the one that froze
// content packs. Every own-origin request must go through apiUrl.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = nativeFilePath(new URL('../src/', import.meta.url))
const walk = dir => readdirSync(dir).flatMap(n => {
  const p = join(dir, n)
  return statSync(p).isDirectory() ? walk(p) : [p]
})
const files = walk(root).filter(f => /\.(js|jsx)$/.test(f))

test('no file fetches a bare /api path', () => {
  const bad = []
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8')
    const hits = src.match(/fetch\(\s*['"`]\/api[^'"`]*['"`]/g) || []
    if (hits.length) bad.push(f.replace(root, 'src/') + ': ' + hits.join(' | '))
  }
  assert.deepEqual(bad, [])
})

test('the landing page release check asks the site origin', () => {
  const src = fs.readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')
  assert.match(src, /fetch\(apiUrl\('\/api\/account\?action=android_release'\)/)
  assert.match(src, /import \{ apiUrl \} from '\.\.\/utils\/apiBase\.js'/)
})

test('the pack client is not left on a bare relative base', () => {
  const src = fs.readFileSync(new URL('../src/utils/packClient.js', import.meta.url), 'utf8')
  assert.doesNotMatch(src, /createPackClient\(\)\s*$/)
})
