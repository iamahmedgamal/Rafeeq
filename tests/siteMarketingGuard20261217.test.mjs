// Muse 17 Dec: the site must carry no prices and no paid tier, but a government or service fee is information a
// reader came for, not marketing. The guard has one explicit exception, and it is pinned here in both directions.
import test from 'node:test'
import assert from 'node:assert/strict'
import { isSiteMarketingSafe, siteTextForLang } from '../src/utils/siteMarketingGuard.js'

test('a government or service fee passes the guard', () => {
  for (const text of ['رسوم الخدمة 50 جنيه', 'رسم استخراج شهادة الميلاد 100 جنيه', 'Service fee 50 EGP', 'تكلفة التجديد 250 جنيه'])
    assert.equal(isSiteMarketingSafe(text), true, text)
})

test('a plan price or a paid-tier pitch is refused, fee word or not', () => {
  for (const text of ['خطة شهرية 39 جنيه', 'اشترك في Pro بـ99 جنيه', 'Subscription plans from $9.9', 'اشتراك شهري 49 جنيه', 'Get Pro features'])
    assert.equal(isSiteMarketingSafe(text), false, text)
})

test('a currency amount with no fee context is refused', () => {
  for (const text of ['وفّر 50 جنيه', '39 جنيه في الشهر']) assert.equal(isSiteMarketingSafe(text), false, text)
})

test('the English field never carries Arabic, and a blocked string reaches the site as nothing', () => {
  assert.equal(siteTextForLang('خلّص ورقك', 'en'), '')
  assert.equal(siteTextForLang('خطة شهرية 39 جنيه', 'ar'), '')
  assert.equal(siteTextForLang('مواعيد القطارات محدثة', 'ar'), 'مواعيد القطارات محدثة')
})

test('the absolute free claim is refused in the wordings the site itself removed, the precise one passes', () => {
  for (const text of ['رفيق مجاني', 'رفيق تطبيق مجاني', 'رفيق تطبيق مصري مجاني، من غير حساب', 'تطبيق مجاني',
    'Rafeeq is free', 'Rafeeq is a free app', 'a free Egyptian app', 'Free, and works without an account'])
    assert.equal(isSiteMarketingSafe(text), false, text)
  for (const text of ['تحميل رفيق واستخدامه الأساسي مجانًا، ومن غير حساب', 'الخدمة مجانية',
    'Downloading Rafeeq and using its basic features are free, with no account needed', 'Free download'])
    assert.equal(isSiteMarketingSafe(text), true, text)
})
