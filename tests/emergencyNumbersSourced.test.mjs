import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { EMERGENCY } from '../src/data/services.js'

// An emergency number a reader dials has to come from the authority that runs it. Each row carries the page that
// prints the number, and a number nobody could attribute was removed rather than kept on trust.
const PRESS = /(^|\.)(vetogate|almasryalyoum|youm7|masrawy|elwatannews|akhbarelyom|shorouknews|alwafd|elbalad|dostor|ahram|rosaelyoussef)\./
const host = u => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return '' } }

test('every emergency number carries the page that publishes it', () => {
  assert.ok(EMERGENCY.length > 0)
  const seen = new Set()
  for (const row of EMERGENCY) {
    const [name, number, note, src] = row
    assert.ok(name && number, `row ${JSON.stringify(row)} has no name or number`)
    assert.equal(seen.has(number), false, `number ${number} appears twice`)
    seen.add(number)
    assert.ok(note && String(note).trim(), `${name} has no note`)
    assert.ok(src && typeof src.url === 'string', `${name} carries no source page`)
    assert.ok(/^https?:\/\//.test(src.url), `${name} source is not a page: ${src.url}`)
    assert.equal(src.date, '2026-12-08', `${name} source carries no read date`)
    assert.equal(PRESS.test(host(src.url)), false, `${name} is sourced to a news site: ${host(src.url)}`)
  }
})

test('the child helpline stays, sourced to an official governorate page while the council site is down', () => {
  const row = EMERGENCY.find(([, number]) => number === '16000')
  assert.ok(row, 'the child helpline is missing: the reader looking for it needs the number more than the citation')
  const src = row[3]
  assert.equal(host(src.url), 'giza.gov.eg', 'the child helpline is sourced to something other than an official governorate page')
  assert.ok(/\/Boards\/Council%20for%20Motherhood\//.test(src.url), 'the source is not the governorate page about the council')
})

test('each tile shows its own number and its own source', () => {
  const src = readFileSync('src/App.jsx', 'utf8')
  assert.ok(src.includes('{sourceLink(src)}'), 'the emergency tiles render no source')
  assert.ok(src.includes('sourceLink=src=>src&&src.url?<a href={src.url}'), 'the source link does not use the row it belongs to')
  assert.ok(!src.includes('href={\'tel:\'+p} className="rf-press') || src.includes('sourceLink(src)'), 'a tile dials without naming its source')
})
