// Ahmed's plan, section 6 item 1: editing content items was six steps per item, and allowDraftBoundary stopped a reviewer
// from fixing two request types and publishing them together. The screen now collects the changes in a cart and publishes
// them in one revision.
//
// What this pins: two changes land in one publication, the last edit to the same item wins, an entry that does not
// validate is named instead of silently dropped, and an empty cart publishes nothing.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applyContentCart } from '../src/utils/appContent.js'

const entry = (variantId, patch) => ({ serviceId: 'passport', variantId, patch, sourceUrl: 'https://example.test/source', sourceDate: '2026-12-22' })

test('two changes in the cart become one set of items, both applied', () => {
  const { items, applied, dropped } = applyContentCart([], [entry('normal', { note: 'أول تعديل' }), entry('urgent', { note: 'تاني تعديل' })])
  assert.equal(applied, 2)
  assert.deepEqual(dropped, [])
  assert.equal(items.length, 2)
  assert.deepEqual(items.map(row => row.variantId).sort(), ['normal', 'urgent'])
  assert.equal(items.find(row => row.variantId === 'normal').patch.note, 'أول تعديل')
})

test('the last edit to the same item wins, and it is one row not two', () => {
  const { items, applied } = applyContentCart([], [entry('normal', { note: 'قديم' }), entry('normal', { note: 'جديد' })])
  assert.equal(applied, 2)
  assert.equal(items.length, 1)
  assert.equal(items[0].patch.note, 'جديد')
})

test('a change is applied over the items already published, not over nothing', () => {
  const published = applyContentCart([], [entry('urgent', { note: 'منشور' })]).items
  const { items } = applyContentCart(published, [entry('normal', { note: 'مضاف' })])
  assert.equal(items.length, 2, 'the cart replaced the published items instead of adding to them')
  assert.ok(items.some(row => row.variantId === 'urgent' && row.patch.note === 'منشور'))
})

test('an entry that does not validate is named, never silently skipped', () => {
  const broken = { serviceId: 'passport', variantId: 'normal', patch: {}, sourceUrl: 'not-a-url', sourceDate: '' }
  const { applied, dropped, items } = applyContentCart([], [entry('urgent', { note: 'سليم' }), broken])
  assert.equal(applied, 1)
  assert.deepEqual(dropped, ['passport/normal'])
  assert.equal(items.length, 1)
})

test('an empty cart publishes nothing', () => {
  const { items, applied } = applyContentCart([], [])
  assert.equal(applied, 0)
  assert.deepEqual(items, [])
})

test('the screen publishes the cart once, and clears it after the publication lands', async () => {
  const { readFileSync } = await import('node:fs')
  const screen = readFileSync(new URL('../src/admin/AdminAppContent.jsx', import.meta.url), 'utf8')
  assert.match(screen, /applyContentCart\(items, cart\)/, 'the screen does not apply the cart')
  assert.match(screen, /data-testid="appcontent-cart"/, 'the cart has no panel')
  assert.match(screen, /setCart\(\[\]\)/, 'the cart is never cleared after publishing')
  assert.match(screen, /!dirty && !cart\.length/, 'leaving the screen with a cart does not ask')
  assert.doesNotMatch(screen, /onClick=\{save\}/, 'the single-item save button is back')
})

 // Exercise the actual handler bodies with isolated state/validation collaborators.
test('cart handler rejects invalid and empty entries before touching draft state; valid entry queues', async () => {
  const { readFileSync } = await import('node:fs')
  const screen = readFileSync(new URL('../src/admin/AdminAppContent.jsx', import.meta.url), 'utf8')
  const handler = screen.slice(screen.indexOf('  const addToCart = () => {'), screen.indexOf('  const reviewCart ='))
  const row = { serviceId: 'passport', variantId: 'normal', base: { name: 'old', docs: [], steps: [] } }
  let queued = 0, message = ''
  const bindings = {
    target: row, editable: [row], pick: 'passport/normal',
    form: { name: 'new', docs: '', steps: '', note: '', sourceUrl: 'invalid', sourceDate: '' },
    items: [], upsertContentItem: () => null, at: s => s, setMessage: s => { message = s },
    cart: [], setCart: () => { queued++ }, setDirty: () => {}, itemTitle: () => ''
  }
  const invoke = values => Function(...Object.keys(values), handler + '\nreturn addToCart()')(...Object.values(values))
  invoke(bindings)
  assert.equal(queued, 0)
  assert.match(message, /المصدر/)
  invoke({ ...bindings, form: { ...bindings.form, name: 'old' }, upsertContentItem: () => ({}) })
  assert.equal(queued, 0)
  assert.match(message, /مفيش تغيير/)
  invoke({ ...bindings, upsertContentItem: () => ({}) })
  assert.equal(queued, 1)
  assert.match(screen, /useAdminDraftProtection\(dirty \|\| cart.length > 0, busy\)/)
})

test('cart review never opens a partial publication', async () => {
  const { readFileSync } = await import('node:fs')
  const screen = readFileSync(new URL('../src/admin/AdminAppContent.jsx', import.meta.url), 'utf8')
  const handler = screen.slice(screen.indexOf('  const reviewCart = async () => {'), screen.indexOf('  const publish ='))
  let reviews = 0, message = ''
  const bindings = { cart: [{}, {}], dirty: false, items: [], at: s => s,
    setMessage: s => { message = s }, propose: () => { reviews++ },
    applyContentCart: () => ({ applied: 1, dropped: ['bad'], items: [] }) }
  // reviewCart asks the styled confirm now, which resolves a promise: the handler is awaited so the assertion reads
  // the state after the answer, not before it.
  const invoke = values => Function(...Object.keys(values), 'confirmAction', handler + '\nreturn reviewCart()')(...Object.values(values), () => Promise.resolve(true))
  await invoke(bindings)
  assert.equal(reviews, 0)
  assert.match(message, /مش صالحة/)
  await invoke({ ...bindings, applyContentCart: () => ({ applied: 2, dropped: [], items: [{}, {}] }) })
  assert.equal(reviews, 1)
})
