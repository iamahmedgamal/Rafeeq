// A channel is a value the data states, not something the prose is scanned for. This guard catches the next
// variant whose text says «حضور» while its channel is left unset, so the badge never goes silent on a paper
// list that already told the reader to attend in person.
import test from 'node:test'
import assert from 'node:assert/strict'
import {BUILTIN} from '../src/data/services.js'
import {VARIANTS} from '../src/data/variants.js'
import {submissionChannel} from '../src/utils/submissionChannel.js'

const HADOR = /حضور|في المكتب|بالمكتب/
const rowOf = sid => BUILTIN.find(x => x.id === sid) || {id: sid}

test('a variant that says حضور states its channel in the data', () => {
  const unset = []
  for (const [sid, vs] of Object.entries(VARIANTS)) for (const v of vs) {
    const c = submissionChannel(rowOf(sid), v)
    const text = String(c.text || '') + ' ' + String(v.office || '')
    if (HADOR.test(text) && !c.online && !c.office) unset.push(sid + '/' + v.id)
  }
  assert.deepEqual(unset, [], 'a variant says حضور while its channel is unset: ' + unset.join(', '))
})

test('an explicit channel is one of the two states, and it is what the app reads', () => {
  let stated = 0
  for (const [sid, vs] of Object.entries(VARIANTS)) for (const v of vs) {
    if (!('channel' in v)) continue
    stated++
    assert.ok(['office', 'online'].includes(v.channel), sid + '/' + v.id + ': channel is ' + v.channel)
    const c = submissionChannel(rowOf(sid), v)
    assert.equal(c.online, v.channel === 'online', sid + '/' + v.id + ': the stated channel is not what the app reads')
    assert.equal(c.unsettled, false, sid + '/' + v.id + ': a stated channel is never unsettled')
  }
  assert.ok(stated >= 2, 'no variant states its channel, so the override is untested')
})
