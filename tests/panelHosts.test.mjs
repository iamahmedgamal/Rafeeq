import test from 'node:test'
import assert from 'node:assert/strict'
import { isPanelHost, PANEL_ORIGINS } from '../src/utils/panelHosts.js'
import { isAllowedOrigin } from '../server/_cors.js'

test('panel hosts open the dashboard, public hosts do not', () => {
  for (const h of ['rafeeq-panel.pages.dev', 'ijimmy.pages.dev', 'abc123.ijimmy.pages.dev']) assert.equal(isPanelHost(h), true, h)
  for (const h of ['rafeeq-eg.pages.dev', 'localhost', '', 'ijimmy.pages.dev.evil.com', 'evilijimmy.pages.dev', 'a.b.ijimmy.pages.dev']) assert.equal(isPanelHost(h), false, h)
})
test('panel origins are allowed by CORS', () => {
  for (const o of PANEL_ORIGINS) assert.equal(isAllowedOrigin(o), true, o)
  assert.equal(isAllowedOrigin('https://evilijimmy.pages.dev'), false)
})

test('a dashboard preview origin is allowed by CORS', () => {
  for (const o of ['https://687f949a.ijimmy.pages.dev', 'https://687f949a.rafeeq-panel.pages.dev', 'https://feat-x.rafeeq-panel.pages.dev']) assert.equal(isAllowedOrigin(o), true, o)
  for (const o of ['https://evilijimmy.pages.dev', 'https://ijimmy.pages.dev.evil.com', 'https://a.b.ijimmy.pages.dev', 'http://687f949a.ijimmy.pages.dev']) assert.equal(isAllowedOrigin(o), false, o)
})
