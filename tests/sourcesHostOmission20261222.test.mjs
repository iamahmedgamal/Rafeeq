// A host is not a defect. On 22 Dec 2026 the sources list lost two whole hosts for reasons a retry would have
// cleared: nosi.gov.eg answered 503 once (and is cited 2393 times in the data) and nile.eg lost its root over a
// single 404 path. The owner's rule, stated the same day: retry first, and a host leaves only when every one of its
// cited paths fails; one dead path is a dead path, not a dead host.
//
// This guard reads the generator's own tables rather than the pages, so it holds for both pages and for any page
// built later from the same list.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const root = new URL('..', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')
const gen = read('scripts/gen-government-sources.mjs')

test('no host leaves the list for a failure a retry could clear', () => {
  // The only host-level omission left is the one no retry can change: an expired certificate on every path.
  const hosts = [...gen.matchAll(/^\s*\['([a-z0-9.-]+)', '([^']+)'\]/gm)].map(m => ({ host: m[1], why: m[2] }))
    .filter(h => h.host.includes('.'))
  assert.deepEqual(hosts.map(h => h.host), ['psm.gov.eg'])
  assert.match(hosts[0].why, /every path/, 'a host-level omission must say that every path fails')
  for (const gone of ['nosi.gov.eg', 'nile.eg']) {
    assert.ok(!hosts.some(h => h.host === gone), gone + ' must not be omitted as a host')
  }
})

test('a blocked link is matched exactly, not by host prefix', () => {
  // The 22 Dec defect was prefix blocking: every path on nosi.gov.eg left because one path failed. An exact-URL
  // table can only remove the link that was measured, so a good path on the same host cannot be caught by it.
  const fn = gen.slice(gen.indexOf('const sourceOmitted'), gen.indexOf('// A day the reader sees is written in words'))
  assert.match(fn, /OMITTED_SOURCES\.has\(u\)/, 'an omitted link must be matched exactly')
  assert.equal((fn.match(/endsWith\(/g) || []).length, 1, 'the only prefix match left is the host table')
  assert.match(fn, /for \(const \[blocked, why\] of OMITTED_HOSTS\)/, 'and that prefix match runs over OMITTED_HOSTS')
})

test('the pages print the insurance authority again, and not the one dead nile.eg page', () => {
  for (const page of ['public/official-sources.html', 'public/official-sources-play.html']) {
    const html = read(page)
    const nosi = new Set([...html.matchAll(/href="(https:\/\/[^"]*nosi\.gov\.eg[^"]*)"/g)].map(m => m[1]))
    assert.ok(nosi.size >= 5, page + ' must carry the cited nosi.gov.eg pages, found ' + nosi.size)
    assert.ok(!html.includes('%d8%a7%d9%84%d8%aa%d9%82%d8%a7%d8%a6%d9%89-%d9%84%d9%84%d9%85%d9%86%d8%aa%d8%ac%d8%a7%d8%aa-%d8%a7%d9%84%d8%a8%d8%aa%d8%b1-3'),
      page + ' must not print the nile.eg page that answers 404')
  }
})
