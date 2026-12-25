import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const panel = fs.readFileSync(new URL('../src/AdminAudience.jsx', import.meta.url), 'utf8')
const start = panel.indexOf('مراجعة الحملة')
const confirmBlock = panel.slice(start, start + 2400)

test('the confirmation names the channel, not only the stored kind', () => {
  assert.ok(/القناة:[\s\S]{0,400}confirmation\.push/.test(confirmBlock), 'the channel line must say what actually goes out')
  assert.ok(/confirmation\.kind==='popup'/.test(confirmBlock), 'a popup send must not read as an inbox send')
})

test('a push send says how many notification records it can reach', () => {
  assert.ok(/سجلات إشعارات مربوطة: \{count\}',\{count:confirmation\.pushCount\|\|0\}/.test(confirmBlock))
})

test('a plan that reaches nobody never opens the dialog', () => {
  assert.ok(/const reach=channel\.push\?pushCount:/.test(panel), 'reach is the selected channel count, not the loaded audience')
  assert.ok(panel.indexOf('const channel=announcementChannel')<panel.indexOf('const reach=channel.push'), 'normalized effective channel governs reach before review')
  assert.ok(/if\(!reach\)\{setSt\(/.test(panel), 'zero reach stops before review')
  assert.ok(/confirmDisabled=\{sending\|\|!!sendError\|\|!confirmation\?\.reach\|\|\(confirmation\?\.all&&typedCount\.trim\(\)!==String\(confirmation\?\.loaded\|\|0\)\)\}/.test(panel), 'and the confirm button stays shut, and stays shut for everyone until the count is typed')
})
