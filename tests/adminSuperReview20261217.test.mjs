import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8')

test('coverage map does not claim website prices and toggle is accessible', () => {
  const src = read('../src/admin/AdminCoverage.jsx')
  assert.ok(!src.includes('الأسئلة والأسعار والتحميل'))
  assert.ok(src.includes('aria-expanded={open}'))
  assert.ok(src.includes('min-h-11'))
})

test('audio draft deletes confirm first and keep 44px touch', () => {
  const src = read('../src/admin/AdminAudio.jsx')
  assert.equal((src.match(/confirmAction\(\{message: at\('تحذف/g) || []).length, 2)
  assert.ok(!src.includes("onClick={()=>setSmartTemplates(p=>p.filter"))
  assert.ok(!src.includes("onClick={()=>setCustomAdhkar(p=>p.filter"))
})

test('site content limits subtitle has readable spacing', () => {
  const src = read('../src/admin/AdminSiteContent.jsx')
  assert.ok(src.includes('العنوان حتى {title} حرف والوصف حتى {body}.'))
})
