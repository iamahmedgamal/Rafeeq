// Defect 23: a staged radar row took its source from item.link first, and a Google News item's link is a
// news.google.com redirect rather than the publisher's page. The publisher URL the feed names wins, and a bare
// redirect is stored as no source at all instead of as a link nobody can check.
import test from 'node:test'
import assert from 'node:assert/strict'
import { radarSourceUrl, isNewsRedirect } from '../src/admin/radarSource.js'

const news = 'https://news.google.com/rss/articles/CBMiFictional?oc=5'

test('a Google News redirect is never stored as a source', () => {
  assert.equal(radarSourceUrl({ link: news, sourceUrl: '' }), '')
  assert.equal(radarSourceUrl({ link: news }), '')
  assert.equal(radarSourceUrl({ link: news, sourceUrl: news }), '')
})

test('the publisher URL the feed names wins over the redirect', () => {
  assert.equal(radarSourceUrl({ link: news, sourceUrl: 'https://www.cabinet.gov.eg/news/1' }), 'https://www.cabinet.gov.eg/news/1')
})

test('a direct link is kept when there is no publisher field', () => {
  assert.equal(radarSourceUrl({ link: 'https://www.nat.gov.eg' }), 'https://www.nat.gov.eg')
  assert.equal(radarSourceUrl({ sourceUrl: 'https://obs.enr.gov.eg' }), 'https://obs.enr.gov.eg')
  assert.equal(radarSourceUrl({}), '')
  assert.equal(radarSourceUrl(null), '')
})

test('the redirect test is host based, not a substring', () => {
  assert.equal(isNewsRedirect(news), true)
  assert.equal(isNewsRedirect('http://news.google.com/x'), true)
  assert.equal(isNewsRedirect('https://notnews.google.com.example/x'), false)
  assert.equal(isNewsRedirect('https://www.google.com/search?q=news'), false)
})
