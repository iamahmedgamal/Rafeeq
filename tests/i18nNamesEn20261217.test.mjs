import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { EN_SERVICES, EN_OFFICE_CATS, officeDisplayName, schoolDisplayNameEn, schoolLatinName } from '../src/utils/i18nContent.js'
import { BUILTIN } from '../src/data/services.js'
import { SCHOOLS } from '../src/data/schools.js'
import { EGYPTSCHOOLS_INFO_RAW } from '../src/data/schoolsEgyptSchoolsInfo.js'

const ARABIC = /[\u0600-\u06FF]/

test('every government service has a faithful English name, no Arabic leak', () => {
  assert.equal(BUILTIN.length, 103)
  for (const s of BUILTIN) {
    const en = EN_SERVICES[s.id]?.name
    assert.ok(en, `missing English name: ${s.id}`)
    assert.ok(!ARABIC.test(en), `Arabic in English name: ${s.id}`)
  }
})

test('every office row gets an English descriptor and keeps its Arabic name', async () => {
  let offices = []
  for (const f of readdirSync('src/data/offices')) {
    if (!f.endsWith('.js')) continue
    const m = await import('../src/data/offices/' + f)
    if (m.ROWS) offices.push(...m.ROWS)
  }
  // 24 Dec 2026: the offices merge added the coordinate pass's 930 rows to the directory, so the register
  // moves with it: 4,444 -> 5,374. The rule this test guards did not change - every row still needs an
  // English category and an English display name, and the loop below still checks all of them.
  // 5,374 became 5,369 on 26 Dec 2026: the coordinate audit rejected five rows (3 civil, 2 traffic) and they were
  // deleted rather than kept with a pin nobody could vouch for. The directory is the sum of the section files.
  assert.equal(offices.length, 5369)
  for (const o of offices) {
    assert.ok(EN_OFFICE_CATS[o.cat], `untranslated office category: ${o.cat}`)
    const shown = officeDisplayName(o, 'en')
    assert.ok(shown.startsWith(EN_OFFICE_CATS[o.cat] + ' — '), o.id)
    assert.ok(shown.endsWith(o.name), `Arabic name dropped: ${o.id}`)
    assert.equal(officeDisplayName(o, 'ar'), o.name)
  }
})

test('every school shows English first and keeps its Arabic name', () => {
  for (const arr of [SCHOOLS, EGYPTSCHOOLS_INFO_RAW]) {
    for (const s of arr) {
      const shown = schoolDisplayNameEn(s, 'en')
      assert.notEqual(shown, s.name, s.id)
      assert.ok(shown.endsWith(s.name), `Arabic name dropped: ${s.id}`)
      assert.ok(!ARABIC.test(shown.split(' — ')[0]), `Arabic in English head: ${s.id}`)
      assert.equal(schoolDisplayNameEn(s, 'ar'), s.name)
    }
  }
  // Latin name already in the data wins over the type descriptor.
  assert.equal(schoolLatinName('مدارس هارفرد مصر - Harvard Egypt College (HEC)'), 'Harvard Egypt College (HEC)')
  assert.equal(schoolLatinName('المدرسة المصرية اليابانية بزهراء مدينة نصر (EJS Nasr City)'), 'EJS Nasr City')
  assert.equal(schoolLatinName('مدرسة النور'), '')
})
