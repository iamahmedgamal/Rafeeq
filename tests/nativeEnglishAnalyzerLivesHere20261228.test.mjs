// The English gate reads the app's Kotlin, and the analyzer used to live only in the app's repository. A gate that lives
// in the repository it audits can be relaxed by the change it is supposed to catch, so the analyzer travels here and the
// web tool prefers this copy. 28 Dec 2026: two shapes went uncounted and their English lines sat unused in the
// dictionary - a `when` whose last arm is data rather than a literal, and a helper function whose Arabic label is handed
// to tr(...) at the call site.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

const tool = readFileSync('scripts/english-surface-coverage.mjs', 'utf8')
const analyzer = existsSync('scripts/native-english-coverage.py') ? readFileSync('scripts/native-english-coverage.py', 'utf8') : ''

test('the analyzer travels with this repository and the tool prefers it', () => {
  assert.ok(analyzer, 'scripts/native-english-coverage.py is missing')
  assert.match(tool, /const local = path\.join\(/)
  assert.match(tool, /fs\.existsSync\(local\) \? local : path\.join\(nativeRoot/)
})

test('a when arm that is a literal counts even when another arm is data', () => {
  assert.match(analyzer, /arms=\[source\[j\+1\] for j,arm in enumerate\(source\[:-1\]\) if arm\.text=='->' and j\+1<len\(source\)\]/)
  assert.match(analyzer, /arms=\[a for a in arms if a\.kind=='string'\]/)
})

test('a helper that returns Arabic labels and is handed to tr counts its literals', () => {
  assert.match(analyzer, /def label_helpers\(tokens\)/)
  assert.match(analyzer, /label_fns=label_helpers\(t\)/)
  assert.match(analyzer, /source\[0\]\.text in label_fns/)
})

test('an if whose other arm is an identifier still counts its literal arm', () => {
  assert.match(analyzer, /if head and head\[0\]\.kind=='string':/)
  assert.match(analyzer, /if else_at is not None and else_at\+1<len\(a\) and a\[else_at\+1\]\.kind=='string':/)
})
