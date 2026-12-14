import { fileURLToPath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// A field whose whole value is «غير محدد» or «غير متوفر» is a placeholder, and a placeholder that reaches a screen
// is worse than no line at all. The same words inside a sentence are a different thing and stay: «العام الدراسي
// غير محدد» and «المشغل غير محدد في المصدر» say what the source does not publish, which is the honest answer.
// So this guard catches a whole value, a bare list element, a fallback and bare screen text — never prose.
// It exists because the office lists carried 78 such values in categories no service mounts yet; one mapping
// would have printed them, and a row with no group must now print nothing instead of a word.

const WORDS = ['غير محدد', 'غير متوفر']
const SRC = new URL('../src/', import.meta.url)

const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? walk(join(dir, entry.name))
    : /\.(js|jsx)$/.test(entry.name) ? [join(dir, entry.name)] : [])

const shapes = word => [
  ['a field value', new RegExp('["\']?[A-Za-z_$][\\w$]*["\']?\\s*:\\s*(["\'])' + word + '\\1')],
  ['a bare list element', new RegExp('(?:^|[,\\[(])\\s*(["\'])' + word + '\\1(?=\\s*[,\\])}])', 'm')],
  ['a fallback value', new RegExp('(?:\\|\\||\\?\\?)\\s*(["\'])' + word + '\\1')],
  ['bare screen text', new RegExp('>\\s*' + word + '\\s*<')],
]

test('no source file carries a bare placeholder value: a missing fact prints no line, not a word', () => {
  const found = []
  for (const file of walk(fileURLToPath(SRC))) {
    const text = readFileSync(file, 'utf8')
    if (!WORDS.some(word => text.includes(word))) continue
    const lines = text.split('\n')
    for (const word of WORDS) {
      for (const [what, re] of shapes(word)) {
        lines.forEach((line, i) => {
          if (re.test(line)) found.push(what + ' at ' + file.replace(fileURLToPath(SRC), 'src/') + ':' + (i + 1) + ' :: ' + word)
        })
      }
    }
  }
  assert.deepEqual(found, [], 'a placeholder value is back:\n' + found.join('\n'))
})
