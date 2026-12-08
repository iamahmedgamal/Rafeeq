import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: the state badge and the sentence are two things. A dash and a space sit between them, so they can
// never read as one word («مفيش تعريفة منشورةالرسم بيتحدد…»).
test('the tariff badge is separated from its sentence, and the pair lives on the sources page', () => {
  const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
  assert.ok(!src.includes('</span>{shared.line}'), 'the badge still runs straight into the sentence on the card')
  assert.ok(!src.includes("{' — '}{shared.line}"), 'the pair no longer lives on the card at all')
  assert.ok(page.includes("{' — '}{fee.state.line}"), 'a dash sits between the badge and the sentence on the sources page')
  assert.ok(!page.includes('</span>{fee.state.line}'), 'and the badge still does not run into the sentence there')
})
