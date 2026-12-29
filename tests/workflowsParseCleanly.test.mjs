// A workflow file has to be readable by the thing that runs it, not only by the thing that wrote it.
//
// 29 Dec 2026: the resume step was given a second `env:` block above the one it already had. `yaml.safe_load` kept the
// last key and said nothing, `bash -n` passed on the step's script, and all four repository gates were green - and
// GitHub refused to start the workflow at all: run 52464918760 (event=push on 6ab9e254) finished `failure` with zero
// jobs. A duplicate key in a mapping is invalid YAML, and nothing in this repository was checking for it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { parseDocument } from 'yaml'

const DIR = new URL('../.github/workflows/', import.meta.url)

test('every workflow file parses with no duplicate keys, and has jobs', () => {
  const files = readdirSync(DIR).filter((name) => /\.ya?ml$/.test(name)).sort()
  assert.ok(files.length > 0, 'there are workflows to check')
  for (const name of files) {
    const text = readFileSync(new URL(name, DIR), 'utf8')
    const doc = parseDocument(text, { uniqueKeys: true })
    assert.deepEqual(doc.errors.map((error) => error.message), [], `${name} does not parse cleanly`)
    const body = doc.toJS() || {}
    assert.ok(body.jobs && Object.keys(body.jobs).length > 0, `${name} defines at least one job`)
  }
})

test('the check catches the duplicate that stopped the daily run', () => {
  const broken = `name: t
jobs:
  refresh:
    runs-on: ubuntu-latest
    steps:
      - name: Resume from the last checkpoint
        id: resume
        env:
          TRAVEL: \${{ steps.dates.outputs.travel }}
        env:
          TRAVEL: \${{ steps.dates.outputs.travel }}
        run: echo hi
`
  const doc = parseDocument(broken, { uniqueKeys: true })
  assert.equal(doc.errors.length, 1, 'the duplicate key is an error, not a silent overwrite')
  assert.match(doc.errors[0].message, /Map keys must be unique|unique/i)
})
