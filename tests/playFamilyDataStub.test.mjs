import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

// The Play build failed its own gate: a vaccine name reached the app chunk through HomeHub's static import of
// src/data/family.js. The module is aliased to an empty stub in the Play and landing builds now, so the strings never
// enter the bundle and the importers stay as they are.
const config = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8')
const stub = readFileSync(new URL('../src/data/family.play-stub.js', import.meta.url), 'utf8')
const real = readFileSync(new URL('../src/data/family.js', import.meta.url), 'utf8')

const names = [...real.matchAll(/^export const (\w+)/gm)].map(m => m[1])

test('the stub exports every name the real module exports', () => {
  assert.deepEqual(names.sort(), ['FAMILY_VACCINES', 'FIRST_AID_GUIDES', 'LEGACY_VACCINE_RECORDS', 'PARENTING_QA', 'PARENTING_TIPS', 'WHO_GROWTH'].sort())
  for (const name of names) assert.match(stub, new RegExp('export const ' + name + ' ='))
})

test('the stub carries none of the health copy', () => {
  assert.ok(!stub.includes('التهاب الكبد'), 'the stub itself carries a vaccine name')
  assert.ok(!stub.includes('تطعيم'))
})

test('the alias is switched on for the play and landing builds only', () => {
  assert.match(config, /\.\.\.\(playBuild\|\|landingOnly\?\{resolve:\{alias:\[\{find:\/\^\\\.\\\.\\\/data\\\/family/);
  assert.match(config, /replacement:resolve\(process\.cwd\(\),'src\/data\/family\.play-stub\.js'\)/)
})

test('every importer uses the specifier the alias matches', () => {
  const dirs = ['../src/components', '../src/utils', '../src/admin']
  const hits = []
  for (const dir of dirs) {
    let files = []
    try { files = readdirSync(new URL(dir, import.meta.url)) } catch { continue }
    for (const file of files) {
      if (!/\.jsx?$/.test(file)) continue
      const body = readFileSync(new URL(dir + '/' + file, import.meta.url), 'utf8')
      for (const m of body.matchAll(/from '(\.\.\/data\/family(?:\.js)?)'/g)) hits.push([file, m[1]])
    }
  }
  assert.ok(hits.length >= 2, 'expected to find the family importers')
  const alias = /^\.\.\/data\/family(\.js)?$/
  for (const [file, spec] of hits) assert.match(spec, alias, file + ' imports ' + spec)
})
