import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

test('unwired public preview page showing cancelled بيتك stays deleted', () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'public/preview')), false)
})

test('no link points at the deleted preview page', () => {
  const hits = []
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (/\.(jsx?|html|xml|txt|json)$/.test(e.name)) {
        const s = fs.readFileSync(p, 'utf8')
        if (s.includes('/preview/screens') || s.includes('preview/screens/index')) hits.push(path.relative(ROOT, p))
      }
    }
  }
  walk(path.join(ROOT, 'src'))
  walk(path.join(ROOT, 'public'))
  assert.deepEqual(hits, [])
})
