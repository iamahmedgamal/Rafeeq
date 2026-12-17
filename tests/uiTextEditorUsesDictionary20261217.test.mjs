// 17 Dec, Muse's ruling: raw Arabic inside a component becomes a dictionary key, never a hardcoded English
// string. Measured in the English dashboard, UiTextEditor printed «تعديل منشور» and «النص الأصلي» next to
// English labels, because that one line rendered literals instead of going through at().
// The guard is general for this screen: any Arabic on a line must be inside at(), so the next literal someone
// types here fails the test instead of shipping.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync('src/admin/UiTextEditor.jsx', 'utf8')
const arabic = /[\u0600-\u06FF]/

test('UiTextEditor shows no Arabic that skipped the dictionary', () => {
  const offenders = []
  src.split('\n').forEach((line, i) => {
    if (!arabic.test(line)) return
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return // a comment may explain in Arabic
    if (line.includes('at(')) return // translated on this line
    offenders.push((i + 1) + ': ' + line.trim())
  })
  assert.deepEqual(offenders, [], 'raw Arabic in UiTextEditor')
})

test('both stored/original labels come from the dictionary', () => {
  assert.match(src, /at\(stored\?/, 'the stored/original label does not go through at()')
})
