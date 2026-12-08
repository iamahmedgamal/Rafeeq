import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const panel = fs.readFileSync(new URL('../src/AdminPromos.jsx', import.meta.url), 'utf8')
const admin = fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the panel knows who may mint Pro', () => {
  assert.ok(admin.includes("canApprove={role==='owner'}"), 'only the owner reaches the screen with approval rights')
})

test('a non-owner never sees the create or extend form', () => {
  const gate = panel.indexOf('{canApprove&&<>')
  const create = panel.indexOf("<form onSubmit={generate}")
  const extend = panel.indexOf("<form onSubmit={extendSub}")
  assert.ok(gate > 0 && create > gate && extend > gate, 'both forms must sit inside the owner-only block')
  assert.ok(panel.includes('إنشاء أكواد البرومو وتمديد Pro للمالك بس'), 'and the screen must say why the forms are missing')
})
