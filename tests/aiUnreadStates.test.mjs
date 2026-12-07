import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminAI.jsx', import.meta.url), 'utf8')
const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the assistant settings lock and name the unread state until the settings were read', () => {
  assert.match(src, /إعدادات المساعد ما اتقرتش من الخادم، فالأرقام تحت مش القيم الحالية/)
  assert.match(src, /<fieldset disabled=\{!settingsReady\} className="min-w-0">/)
  assert.match(src, /disabled=\{!settingsReady\} onClick=\{onSave\}/)
  assert.match(admin, /settingsReady=\{settingsReady\} reloadSettings=\{\(\)=>loadStatic\(false,\['settings'\],true\)\}/)
})

test('the assistant counts name an unread source instead of a dash', () => {
  // Changed on purpose: the four count cells printed an em dash before the counts landed, which reads as zero.
  // They now name the state in the same words the rest of this screen already uses.
  assert.match(src, /const convCount = field => conversationCounts == null \? 'لسه ما اتقرأش' : conversationCounts\[field\] == null \? 'مفيش عدّاد مؤكد' : fmtNum\(conversationCounts\[field\]\)/)
  assert.doesNotMatch(src, /\? fmtNum\(c\.questions\) : '—'/)
  assert.match(src, /عدد رسائلها مش مسجل/)
  assert.match(src, /العدد لسه ما اتقرأش/)
  assert.match(src, /القياس والكاش لسه ما اتقرأوش/)
})
