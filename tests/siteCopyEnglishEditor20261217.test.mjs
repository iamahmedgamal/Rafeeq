import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const admin = fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const faqEditor = fs.readFileSync(new URL('../src/admin/WebsiteFaqEditor.jsx', import.meta.url), 'utf8')
test('landing English copy is editable, saved and reviewed (Ahmed 2026-12-17)', () => {
  assert.match(admin, /\{at\('\{label\} بالإنجليزي',\{label:at\(label\)\}\)\}<input dir="ltr"/, 'an LTR English field beside every Arabic landing field')
  assert.match(admin, /setLandingEnglish\(old=>\(\{\.\.\.old,\[key\]:e\.target\.value\}\)\)/, 'typing updates the English draft')
  assert.match(admin, /Object\.fromEntries\(LANDING_COPY_KEYS\.map\(key=>\[key\+'En'/, 'English copy enters the settings payload')
  assert.match(admin, /\.\.\.LANDING_COPY_KEYS\.map\(key=>key\+'En'\)/, 'English keys are in the reviewed website save')
  assert.match(admin, /apd\[key\+'En'\]/, 'stored English copy is loaded back into the editor')
})
test('custom FAQ English fields exist in the editor', () => {
  for (const label of ['السؤال بالإنجليزي', 'الإجابة بالإنجليزي']) assert.ok(faqEditor.includes(label), label)
  assert.match(faqEditor, /dir=\{key\.endsWith\('En'\)\?'ltr':'rtl'\}/, 'English FAQ fields are LTR')
})
test('Arabic pasted into an English site field is refused before save/publish', () => {
  const live = fs.readFileSync(new URL('../src/admin/AdminLiveSettings.jsx', import.meta.url), 'utf8')
  const faqs = fs.readFileSync(new URL('../src/admin/websiteFaqs.js', import.meta.url), 'utf8')
  assert.match(admin, /LANDING_COPY_KEYS\.some\(key=>\/\[\\u0600-\\u06FF\]\/\.test\(String\(after\[key\+'En'\]/, 'landing English fields reject Arabic')
  assert.match(live, /arabicInEnglish/, 'banner/card English fields reject Arabic')
  assert.match(live, /\{at\('البنر بالإنجليزي'\)\}<input dir="ltr"/, 'banner English field is LTR')
  assert.match(faqs, /test\(r\.qEn/, 'FAQ English fields reject Arabic')
})
