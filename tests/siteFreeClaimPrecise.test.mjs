import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { isSiteMarketingSafe } from '../src/utils/siteMarketingGuard.js'

// Ahmed 2026-12-18: the free claim is precise only — «تحميل رفيق واستخدامه
// الأساسي مجانًا، ومن غير حساب» — never an absolute «رفيق مجاني». 3a08fa51
// restored it on help/about/services; this pins the landing, support,
// install, terms and the dashboard guard so it cannot drift back anywhere.
const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('dashboard copy cannot put the absolute free claim back on the site', () => {
  for (const bad of [
    'رفيق مجاني وبيشتغل من غير حساب.',
    'رفيق مجاني وبيفضل مجاني للكل.',
    'مجاني، من غير حساب، وغير رسمي.',
    'مجاني وبيشتغل من غير حساب.',
    'Rafeeq is free and works without an account.',
    'Free, no account, unofficial.',
    'A free app for Egypt.'
  ]) assert.equal(isSiteMarketingSafe(bad), false, bad)
})

test('the precise claim and ordinary fee sentences stay allowed', () => {
  for (const good of [
    'تحميل رفيق واستخدامه الأساسي مجانًا، ومن غير حساب.',
    'الأقسام الأساسية مجانية.',
    'الخدمة مجانية في مكتب الشهر العقاري.',
    'Downloading Rafeeq and using its basic features are free, with no account needed.',
    'The core sections are free.'
  ]) assert.equal(isSiteMarketingSafe(good), true, good)
})

test('built-in site surfaces carry the precise claim, not the absolute one', () => {
  const surfaces = [
    'index.html', 'src/site/SiteLanding.jsx',
    'public/support/index.html', 'public/en/support/index.html',
    'public/install.html', 'public/en/install.html',
    'public/terms.html', 'public/en/terms.html'
  ]
  for (const path of surfaces) {
    const text = read(path)
    for (const bad of ['رفيق مجاني', 'Rafeeq is free', 'free Egyptian app', 'تطبيق مصري مجاني', 'every user gets the same app'])
      assert.equal(text.includes(bad), false, path + ' still says: ' + bad)
  }
  assert.ok(read('src/site/SiteLanding.jsx').includes('تحميل رفيق واستخدامه الأساسي مجانًا'))
  assert.ok(read('public/support/index.html').includes('تحميل رفيق واستخدامه الأساسي مجانًا'))
  assert.ok(read('public/en/install.html').includes('Downloading Rafeeq and using its basic features are free'))
})
