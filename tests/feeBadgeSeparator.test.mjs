import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: the state badge and the sentence are two things. A dash and a space sit between them, so they can
// never read as one word («مفيش تعريفة منشورةالرسم بيتحدد…»).
test('the tariff badge is separated from its sentence', () => {
  const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.ok(!src.includes('</span>{shared.line}'), 'the badge still runs straight into the sentence')
  assert.ok(src.includes("{' — '}{shared.line}"), 'no dash between the badge and the sentence')
})
