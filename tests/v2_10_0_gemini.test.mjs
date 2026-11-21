import assert from 'node:assert/strict'
import test from 'node:test'
import { GEMINI_MODELS, callGeminiWithFallback } from '../api/ai.js'

const withFetch = async (impl, fn) => { const old = globalThis.fetch; globalThis.fetch = impl; try { return await fn() } finally { globalThis.fetch = old } }
const ok = text => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 })

test('fixed free-model list has no retired or deprecated model and no dynamic discovery call', async () => {
  assert.deepEqual(GEMINI_MODELS, ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'])
  const urls = []
  await withFetch(async u => { urls.push(String(u)); return ok('تمام') }, () => callGeminiWithFallback('k', 'q'))
  assert.equal(urls.length, 1)
  assert.match(urls[0], /models\/gemini-3\.6-flash:generateContent/)
  assert.ok(!urls.some(u => /v1beta\/models\?/.test(u)))
})

test('fallback moves to the next model on 404/429/empty and stops on a bad key (mocked, no network)', async () => {
  const seen = []
  const r = await withFetch(async u => {
    const m = String(u).match(/models\/([^:]+):/)[1]; seen.push(m)
    if (m === 'gemini-3.6-flash') return new Response('{"error":{"message":"not found"}}', { status: 404 })
    if (m === 'gemini-3.5-flash-lite') return new Response('{"error":{"message":"quota"}}', { status: 429 })
    if (m === 'gemini-3.1-flash-lite') return ok('')
    return ok('رد')
  }, () => callGeminiWithFallback('k', 'q'))
  assert.equal(r.ok, true); assert.equal(r.model, 'gemini-2.5-flash-lite'); assert.equal(seen.length, 4)
  const seen2 = []
  const bad = await withFetch(async u => { seen2.push(u); return new Response('{"error":{"message":"API key not valid"}}', { status: 400 }) }, () => callGeminiWithFallback('k', 'q'))
  assert.equal(bad.ok, false); assert.equal(seen2.length, 1)
})
