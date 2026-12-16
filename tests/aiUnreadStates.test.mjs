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
  // Changed on purpose on 2026-12-10: a stat value is a number or a short state word. «مفيش عدّاد مؤكد» is a
  // sentence (159px at 19px) and it overflowed the 139px stat cell, which pushed the whole page sideways on a
  // 390px screen. The value is now the state word and the same sentence is the card's foot, so the count still
  // names an unread source instead of printing a dash that reads as zero.
  assert.match(src, /const convCount = field => conversationCounts == null \? at\('لسه'\) : conversationCounts\[field\] == null \? at\('مفيش'\) : fmtNum\(conversationCounts\[field\], lang\)/)

  assert.match(src, /const convCountFoot = \(field, normal\) => conversationCounts == null \? at\('لسه ما اتقرأش من الخادم'\) : conversationCounts\[field\] == null \? at\('مفيش عدّاد مؤكد في السجل المحمّل'\) : normal/)
  assert.doesNotMatch(src, /\? fmtNum\(c\.questions\) : '—'/)
  assert.match(src, /عدد رسائلها مش مسجل/)
  assert.match(src, /العدد لسه ما اتقرأش/)
  assert.match(src, /القياس والكاش لسه ما اتقرأوش/)
})
