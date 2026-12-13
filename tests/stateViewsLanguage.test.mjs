import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { trEn } from '../src/utils/i18nContent.js'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const views = read('src/components/ui/StateViews.jsx')

// A shared state view that prints its own action label in Arabic puts an Arabic button under an English sentence.
// The app ships two locales, Arabic and English (EN_UI in src/utils/i18nContent.js is the only other locale map),
// so both are checked here: the label follows the caller's lang, and the Arabic default is what a caller that does
// not pass a lang still gets.

test('the retry label and the default titles follow the caller language', () => {
  assert.equal(trEn('إعادة المحاولة', 'en'), 'Try again')
  assert.equal(trEn('إعادة المحاولة', 'ar'), 'إعادة المحاولة')
  assert.notEqual(trEn('لسه مفيش حاجة هنا.', 'en'), 'لسه مفيش حاجة هنا.')
  assert.notEqual(trEn('تعذر إتمام الطلب', 'en'), 'تعذر إتمام الطلب')
  // an unknown language falls back to the Arabic it was given, never to an empty label
  assert.equal(trEn('إعادة المحاولة', 'fr'), 'إعادة المحاولة')
})

test('the shared views take a lang and translate what they print', () => {
  assert.match(views, /export function EmptyState\(\{[^}]*lang = 'ar' \}\)/)
  assert.match(views, /export function ErrorState\(\{[^}]*lang = 'ar' \}\)/)
  assert.match(views, /\{trEn\('إعادة المحاولة', lang\)\}/, 'the retry label goes through trEn')
  assert.ok(!/>\s*إعادة المحاولة\s*</.test(views), 'the retry label is no longer a bare Arabic literal')
  assert.match(views, /\{trEn\(title, lang\)\}/, 'the title goes through trEn')
  assert.match(views, /\{trEn\(description, lang\)\}/, 'the description goes through trEn')
})

test('the callers that know the language pass it down', () => {
  const community = read('src/components/CommunityTransit.jsx')
  assert.match(community, /communityView === COMMUNITY_READ\.EMPTY && <EmptyState lang=\{lang\}/, 'the community empty state takes the language')
  assert.match(community, /onRetry=\{retryRead\}\s*\n\s*lang=\{lang\}/, 'the community error state takes the language')
  const app = read('src/App.jsx')
  assert.match(app, /function Support\(\{[^}]*lang='ar'\}\)/, 'Support takes the language')
  assert.match(app, /onRetry=\{retryTickets\} lang=\{lang\}\/>/, 'the support error state passes it on')
  assert.match(app, /olderError=\{ticketSource\.olderError\} lang=\{lang\}\/>/, 'the support screen is given it by its caller')
})
