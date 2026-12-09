import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// A day a reader sees is written in words: «10 ديسمبر 2026», not 10/12/2026. The intercity catalog copy lives
// inside this one data file, so every day it prints is checked here; the machine keeps yyyy-mm-dd, which this
// scan never matches. The lookarounds keep it off a path inside a URL, where a slash-date is not a printed day.
test('no day in the transit catalog copy is printed as numbers', () => {
  const src = fs.readFileSync(new URL('../src/data/transit.js', import.meta.url), 'utf8')
  const days = src.match(/(?<![\d/-])\d{1,2}\/\d{1,2}\/20\d{2}(?![\d/-])/g) || []
  assert.deepEqual(days, [], 'these days print as numbers instead of words: ' + days.slice(0, 8).join(', '))
})
