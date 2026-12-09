// 9 Dec: the pack manifest was the only request resolved against whatever host served the page. On the dashboard
// project that host answers 503, so content packs froze on the browser cache while every apiUrl call was live.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createPackClient } from '../src/utils/packClient.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('the manifest goes to the base the client was given', async () => {
  const urls = []
  const client = createPackClient({
    apiBase: 'https://rafeeq-eg.pages.dev',
    fetch: async (url) => { urls.push(String(url)); return { ok: true, json: async () => ({ schemaVersion: 1, classes: {} }) } }
  })
  try { await client.getManifest() } catch {}
  assert.ok(urls.length > 0, 'expected a manifest request')
  assert.ok(urls[0].startsWith('https://rafeeq-eg.pages.dev/api/account?action=pack_manifest'), urls[0])
})

test('a pack request goes to the same base, not a bare path', async () => {
  const urls = []
  const client = createPackClient({
    apiBase: 'https://rafeeq-eg.pages.dev',
    fetch: async (url) => { urls.push(String(url)); return { ok: true, json: async () => ({ schemaVersion: 1, classes: {} }) } }
  })
  try { await client.getManifest() } catch {}
  for (const u of urls) assert.ok(u.startsWith('https://'), u + ' must not be relative')
})

test('the shared client is built with the site origin, not the page origin', () => {
  const pack = read('src/utils/packClient.js')
  assert.match(pack, /export const packClient = createPackClient\(\{ apiBase: apiOrigin\(\) \}\)/)
  assert.match(pack, /import \{ apiOrigin \} from '\.\/apiBase\.js'/)
})

test('one place owns the origin rule and apiUrl uses it', () => {
  const base = read('src/utils/apiBase.js')
  assert.match(base, /export function apiOrigin\(\)/)
  assert.match(base, /return `\$\{apiOrigin\(\)\}\$\{cleanPath\}`/)
})
