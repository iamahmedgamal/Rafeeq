import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src=fs.readFileSync(new URL('../src/admin/AdminOverview.jsx',import.meta.url),'utf8')
test('events sample sizes come from the shared constants, no literal limits or 5000',()=>{
 assert.ok(!/limit\((300|1000|5000)\)/.test(src)); assert.ok(!src.includes('(5000)')); assert.ok(!/setEventsCap\((300|1000|5000)\)/.test(src))
 assert.ok(src.includes('limit(EVENTS_SAMPLE_LARGE)')&&src.includes('limit(EVENTS_SAMPLE_LIGHT)')&&src.includes("at('عينة أحداث أكبر ({n})', { n: fmtNum(EVENTS_SAMPLE_LARGE) })"))
})
test('both refresh buttons are gated and a quota result stops the events read',()=>{
 assert.ok(src.includes("guard('overview')")&&src.includes("guard('events')"))
 assert.ok(/if\(quotaSeen\.current\)\{note\('overview','quota'\)/.test(src))
})
test('a failed refresh keeps previous events and marks them stale',()=>{
 assert.ok(src.includes('setEventsStale(true)')&&src.includes('if(!Array.isArray(events))setEvents(undefined)'))
})
