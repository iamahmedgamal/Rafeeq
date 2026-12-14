import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { trEn } from '../src/utils/i18nContent.js'
import { rateSourceNote, RATE_NOTE_GENEH, RATE_NOTE_DELAYED } from '../src/utils/rateSourceNote.js'

const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))
const screen = fs.readFileSync(path.join(root, 'src/components/Abroad.jsx'), 'utf8')
const arabic = /[\u0600-\u06FF]/

test('a Geneh central-bank snapshot says so, and stays a reference rate', () => {
  const note = rateSourceNote({ source: 'geneh.app', rateType: 'cbe-sell', providerDelayMs: 3600000 })
  assert.equal(note.id, 'geneh')
  assert.equal(note.template, RATE_NOTE_GENEH)
  assert.match(note.template, /البنك المركزي/)
  assert.match(note.template, /مش سعر تنفيذ/)
  const en = trEn(note.template, 'en')
  assert.ok(!arabic.test(en), 'the English line must exist')
})

test('a delayed provider is called indicative, with its delay and its own timestamp', () => {
  const note = rateSourceNote({ source: 'exchangerate.dev', rateType: 'delayed-indicative', providerDelayMs: 900000 })
  assert.equal(note.id, 'delayed')
  assert.equal(note.delayMinutes, 15)
  const line = note.template.replace('{delay}', String(note.delayMinutes)).replace('{time}', '08/12/2026 10:20')
  assert.match(line, /استرشادي/)
  assert.match(line, /15 دقيقة/)
  assert.match(line, /مش سعر البنك المركزي/)
  assert.match(line, /08\/12\/2026 10:20/)
  const en = trEn(RATE_NOTE_DELAYED, 'en')
  assert.ok(!arabic.test(en))
  assert.match(en, /\{delay\}/)
})

test('an unknown source gets no sentence rather than a claim', () => {
  assert.equal(rateSourceNote({ source: 'somewhere.else', rateType: 'cbe-sell' }), null)
  assert.equal(rateSourceNote({ source: 'exchangerate.dev' }), null)
  assert.equal(rateSourceNote(null), null)
  assert.ok(screen.includes('rateSourceNote(rates)'), 'the screen must read the note from the snapshot')
  assert.ok(!screen.includes("trEn('سعر بيع البنك المركزي للاستعلام، مش سعر تنفيذ في البنك.'"), 'the fixed sentence must be gone')
})
