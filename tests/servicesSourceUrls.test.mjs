import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'

// Collect every digital.gov.eg URL the services data carries, at any depth.
function collect(node, out = []) {
  if (typeof node === 'string') {
    if (node.startsWith('https://digital.gov.eg/') || node.startsWith('http://digital.gov.eg/')) out.push(node)
  } else if (Array.isArray(node)) {
    for (const item of node) collect(item, out)
  } else if (node && typeof node === 'object') {
    for (const value of Object.values(node)) collect(value, out)
  }
  return out
}

test('every digital.gov.eg URL in the services data is a complete https address', () => {
  const urls = [...new Set(collect(BUILTIN))]
  assert.ok(urls.length > 100, 'expected the services data to carry its official portal links')
  for (const url of urls) {
    assert.match(url, /^https:\/\/digital\.gov\.eg\//, 'official portal links must be https: ' + url)
    assert.doesNotMatch(url, /%[0-9A-Fa-f]?$/, 'truncated percent escape: ' + url)
    assert.doesNotThrow(() => decodeURIComponent(url), 'undecodable URL: ' + url)
    assert.ok(!decodeURIComponent(url).includes('\uFFFD'), 'broken UTF-8 in URL: ' + url)
  }
})

test('the power-of-attorney for cases (self) row points at one canonical service page', () => {
  const row = BUILTIN.find(r => r.id === 'legal-aid-notary')
  assert.ok(row, 'the cases power-of-attorney row must exist')
  assert.equal(row.link, row.sourceUrl, 'link and sourceUrl must not drift apart')
  assert.ok(decodeURIComponent(row.link).endsWith('/تحرير-توكيل-عام-في-القضايا-عن-نفسه'), 'unexpected slug: ' + decodeURIComponent(row.link))
  assert.ok(Array.isArray(row.extraSources) && row.extraSources.some(u => decodeURIComponent(u).endsWith('/تحرير-توكيل-عام-في-القضايا-بصفة')), 'the (بصفة) variant must stay cited as a separate page')
})
