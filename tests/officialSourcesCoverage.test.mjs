import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { PLAY_FEATURE_SOURCES } from '../scripts/gen-government-sources.mjs'

// The two source pages are generated from the catalogue, so the catalogue is the only thing that decides what
// appears on them. Nothing here pins a number: the expected list is read from src/data/services.js, so the test
// stays right when the catalogue grows or shrinks, and fails only when a page stops matching it - an article
// added by hand, a service with no article, or a page left behind after the catalogue changed.
const decode = s => String(s ?? '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'")

// Every article opens with its <h2>; the shared-document entries carry id="shared-N" and are documents cited by
// more than one record, not services, so they are counted apart.
const articles = html => html.match(/<article\b[^>]*>[\s\S]*?<\/h2>/g) || []
const serviceNames = html => articles(html)
  .filter(a => !/id="shared-/.test(a))
  .map(a => decode((a.match(/<h2>([\s\S]*?)<\/h2>/) || [])[1] || ''))

const read = f => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8')

test('one article per catalogue service, and no article the catalogue does not own', () => {
  const catalogue = BUILTIN.map(s => s.name).sort()
  const full = serviceNames(read('official-sources.html')).sort()
  assert.deepEqual(full, catalogue, 'every service has its article and nothing else does')
  assert.equal(new Set(full).size, full.length, 'no service is printed twice')
})

test('the Play page lists the same services, plus only the feature sections it names', () => {
  const catalogue = BUILTIN.map(s => s.name).sort()
  const features = PLAY_FEATURE_SOURCES.map(s => s.title).sort()
  assert.deepEqual(serviceNames(read('official-sources-play.html')).sort(), [...catalogue, ...features].sort(),
    'the Play page carries every service and exactly the feature sections the generator defines')
})
