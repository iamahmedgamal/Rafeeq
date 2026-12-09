// An audit line that could not be written used to be dropped by an empty catch, and the sync still answered
// ok:true with nothing to say about it. The work really did happen, so the response is not a failure — it just
// has to carry the fact that the trace is missing.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { writeAudit } from '../api/sync-schools.js'

const withFetch = async (fetcher, run) => {
  const original = globalThis.fetch
  globalThis.fetch = fetcher
  try { return await run() } finally { globalThis.fetch = original }
}

test('a refused audit write answers false instead of vanishing', async () => {
  assert.equal(await withFetch(async () => new Response('nope', { status: 500 }), () => writeAudit('https://fs.test/documents', {}, { action: 'x' })), false)
  assert.equal(await withFetch(async () => { throw new Error('offline') }, () => writeAudit('https://fs.test/documents', {}, { action: 'x' })), false)
})

test('an audit write the server took answers true', async () => {
  const ok = await withFetch(
    async () => Response.json({ name: 'projects/p/databases/(default)/documents/auditLog/abc' }),
    () => writeAudit('https://fs.test/documents', {}, { action: 'x' })
  )
  assert.equal(ok, true)
})

test('both school responses say whether the audit line landed', () => {
  const source = readFileSync(new URL('../api/sync-schools.js', import.meta.url), 'utf8')
  assert.equal((source.match(/const auditFailed = !\(await writeAudit\(/g) || []).length, 2, 'both the sync and the restore path go through it')
  assert.equal((source.match(/^\s*auditFailed,$/gm) || []).length, 2, 'and both responses carry the flag')
  assert.equal(/await addDocument\(base, fsHeaders, 'auditLog'[\s\S]{0,600}?\} catch \{\}/.test(source), false, 'no empty catch left around an audit write')
})
