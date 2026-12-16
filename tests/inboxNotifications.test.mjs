import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const api = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')

test('inbox times accept ISO strings and print dd/mm/yyyy', () => {
  assert.ok(app.includes('const tsSecs=') && app.includes("typeof t==='string'"))
  assert.ok(!app.includes("toLocaleDateString('ar-EG-u-nu-latn')"))
  assert.ok(app.includes("[tAgo(x.ts),isActionable?'اضغط لفتح المشاركة ←':''].filter(Boolean).join(' · ')"))
})

test('deleting a post or comment removes its inbox notifications', () => {
  assert.ok(api.includes('export async function removeInboxForTarget'))
  assert.equal((api.match(/await removeInboxForTarget\(/g) || []).length, 2)
})

test('orphan notification cleanup is owner only and only deletes dead targets', () => {
  const i = api.indexOf("action === 'admin_cleanup_orphan_notifications'")
  assert.ok(i > 0)
  const block = api.slice(i, i + 3000)
  // The owner check moved to the shared reader: the same three root addresses, plus any active grant.
  assert.ok(block.includes('isOwnerEmail(ownerEmail'))
  assert.ok(block.includes("['deleted', 'deleted_by_user']"))
  assert.ok(block.includes('dryRun'))
})

test('inputs marked outline-none never get the global square focus outline', () => {
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
  assert.ok(css.includes('input.outline-none:focus-visible'))
  assert.ok(css.includes('.rf-search input:focus-visible'))
})
