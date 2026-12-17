import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// src/admin/AdminHijri.jsx was referenced by nothing: no import, no lazy route, no nav entry, no tab branch.
// The screen that sets the Hijri month every installed app reads could not be opened from the dashboard at all.
// It is wired into the settings group, behind the same permission as the other settings pages.
const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the hijri screen is imported', () => {
  assert.match(admin, /const AdminHijri=lazy\(\(\)=>import\('\.\/admin\/AdminHijri'\)\)/)
})

test('the hijri tab is in the nav, in the settings group, behind settings permission', () => {
  assert.match(admin, /\['hijri','التقويم الهجري','(?:system|control)',can\(s,'settings'\)\]/)
})

test('the hijri tab renders the screen, not an empty panel', () => {
  assert.match(admin, /\{tab==='hijri'&&can\(s,'settings'\)&&<AdminHijri lang=\{lang\}\/>\}/)
})

test('the tab has an icon', () => {
  assert.match(admin, /hijri:CalendarDays/)
})
