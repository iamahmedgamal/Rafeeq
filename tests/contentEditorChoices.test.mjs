import test from 'node:test'
import assert from 'node:assert/strict'
import {CONTENT_EDITOR_CHOICES as choices,CONTENT_EDITOR_GROUPS as groups,contentEditorMatches as find} from '../src/admin/contentEditorChoices.js'
test('every editor identity is unique, grouped, and every group has an editor',()=>{assert.ok(choices.length>0);assert.equal(new Set(choices.map(r=>r[0])).size,choices.length);assert.equal(new Set(groups.map(g=>g[0])).size,groups.length);for(const row of choices)assert.ok(groups.some(g=>g[0]===row[2]),row[0]+' has no declared group');for(const group of groups)assert.ok(choices.some(row=>row[2]===group[0]),group[0]+' has no editor');assert.deepEqual(find(''),choices)})
test('content editor Arabic normalized search matches all words, no invented empty fallback',()=>{assert.ok(find('تَأْشِيرَات').length>0);assert.ok(find('رسوم تقديم').some(r=>r[0]==='variantLogistics'));assert.deepEqual(find('لقاحات').map(r=>r[0]),['familyVaccines']);assert.equal(find('غيرموجودنهائيا').length,0);assert.deepEqual(find('SCHOOLguide').map(r=>r[0]),['schoolGuide'])})

import {readFileSync} from 'node:fs'
test('picker exactly covers actual editor dispatch modes and NOTE_KINDS',()=>{
 const source=readFileSync(new URL('../src/admin/AdminAppContent.jsx',import.meta.url),'utf8')
 const notes=source.slice(source.indexOf('const NOTE_KINDS = ['),source.indexOf('const keyText'))
 const noteKinds=[...notes.matchAll(/kind:\s*'([^']+)'/g)].map(m=>m[1])
 const dispatch=source.slice(source.indexOf("    {mode==='orphanContent'?"),source.indexOf('    <Card title="التعديلات المنشورة"'))
 const literalModes=[...dispatch.matchAll(/mode\s*===\s*'([^']+)'/g)].map(m=>m[1])
 const groupedModes=[...dispatch.matchAll(/\[([^\]]+)\]\.includes\(mode\)/g)].flatMap(m=>[...m[1].matchAll(/'([^']+)'/g)].map(x=>x[1]))
 const actual=[...new Set([...literalModes,...groupedModes,...noteKinds])].sort()
 assert.equal(new Set(actual).size,actual.length)
 assert.deepEqual(choices.map(r=>r[0]).sort(),actual)
})
