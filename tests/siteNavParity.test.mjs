// The navigation exists twice: once in React (SiteLanding) and once as markup in the static pages, because a static
// page cannot import the list. This test is what keeps the copies honest: same links, same order, same words.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SITE_NAV } from '../src/data/siteNav.js'

const pages = ['../public/install.html', '../public/privacy.html']
const navLinks = html => {
  const start = html.indexOf('class="site-nav-links"')
  assert.ok(start > 0, 'no nav bar in the page')
  const end = html.indexOf('</nav>', start)
  return [...html.slice(start, end).matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map(m => [m[1], m[2]])
}

for (const page of pages) {
  test(`${page} carries the same nav links as the app, in the same order`, () => {
    const links = navLinks(readFileSync(new URL(page, import.meta.url), 'utf8'))
    assert.deepEqual(links, SITE_NAV.map(({ href, ar }) => [href, ar]))
  })
}

test('the landing page builds its nav from the shared list, not a second copy', () => {
  const src = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')
  assert.match(src, /\.\.\.SITE_NAV\.map\(/)
  assert.ok(!src.includes("['/services/', tx('دليل الخدمات'"), 'the old hand-written list is still there')
})

test('the install page leads with its nav bar and its heading, then the download box', () => {
  const html = readFileSync(new URL('../public/install.html', import.meta.url), 'utf8')
  assert.ok(html.indexOf('class="site-nav"') < html.indexOf('<h1>'), 'the nav bar comes before the heading')
  assert.ok(html.indexOf('<h1>') < html.indexOf('class="apk-release"'), 'the heading comes before the download box')
})
