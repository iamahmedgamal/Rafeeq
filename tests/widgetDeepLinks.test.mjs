import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parseAppDeepLink, deepLinkRouteFromParams } from '../src/utils/appDeepLinks.js'

const dir = new URL('../android-src/eg/rafeeq/app/', import.meta.url)
const providers = readdirSync(dir).filter(f => f.endsWith('WidgetProvider.java'))

test('every deep link any home-screen widget opens still routes in the app', () => {
  const links = new Set()
  for (const f of providers) {
    const src = readFileSync(new URL(f, dir), 'utf8')
    for (const m of src.matchAll(/"(tab=[^"]+)"/g)) links.add(m[1])
    for (const m of src.matchAll(/eg\.rafeeq\.app:\/\/open\?([^"'\s]+)/g)) links.add(m[1])
  }
  assert.ok(providers.length >= 5, 'providers found: ' + providers.join(','))
  assert.ok(links.size >= 5, 'widget links found: ' + [...links].join(' '))
  for (const q of links) {
    const route = parseAppDeepLink('eg.rafeeq.app://open?' + q)
    assert.ok(route && route.targetTab, `widget link no longer routes: ${q}`)
  }
})

test('the expenses widget "+" link lands on the expenses tab with the add form focused', () => {
  assert.deepEqual(deepLinkRouteFromParams(new URLSearchParams('tab=bills&sub=expenses&add=1')),
    { targetTab: 'expenses', billsSub: 'expenses', expenseAdd: true })
  assert.deepEqual(deepLinkRouteFromParams(new URLSearchParams('tab=bills&sub=expenses')),
    { targetTab: 'expenses', billsSub: 'expenses', expenseAdd: false })
})
