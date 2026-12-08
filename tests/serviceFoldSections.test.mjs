// The papers screen ends with the papers. What is reference rather than action folds away, and the share
// buttons close the page instead of interrupting the reading. Nothing is deleted: every fold opens.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('the conditions and the offices fold, and stay in the app', () => {
  assert.match(app, /<details data-testid="service-conditions"/)
  assert.match(app, /<details data-testid="service-places-fold"/)
  assert.ok(app.includes('id="svc-places"'), 'the offices block still renders')
  assert.ok(app.includes('<Places id={cur.id}/>') && app.includes('<OfficesDirectory id={cur.id}/>'))
  assert.ok(app.includes('الشروط والتفاصيل من الجهة') && app.includes('المكاتب والخدمات القريبة'))
})

test('the share buttons close the page', () => {
  const share = app.indexOf('data-testid="service-share-card"')
  assert.ok(share > app.indexOf('data-testid="service-official-links"'), 'share comes after the official links')
  assert.ok(share > app.indexOf('data-testid="service-source-row"'), 'share comes after the source block')
})
