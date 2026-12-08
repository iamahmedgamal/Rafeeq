import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const grid = app.split('\n').find(line => line.includes('data-avatar-card={a.id}'))
const gridRef = app.split('\n').find(line => line.includes('ref={gridRef}'))

test('the avatar picker draws no green square around any avatar', () => {
  assert.ok(grid, 'the avatar grid is still there')
  assert.doesNotMatch(grid, /ring-2 ring-brand/)
  assert.doesNotMatch(grid, /bg-mint-wash/)
})

test('the chosen avatar is marked with a check instead', () => {
  assert.match(grid, /data-avatar-selected="1"/)
  assert.match(grid, /strokeWidth="2.2"/)
})

test('a Pro avatar keeps its small PRO badge under the artwork', () => {
  assert.match(grid, /text-brass/)
  assert.match(grid, /\{lk&&<ProLockIcon size=\{8\}\/>\}/)
})
