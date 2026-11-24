import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read=name=>fs.readFileSync(new URL('../src/admin/'+name,import.meta.url),'utf8')
test('version reader uses stable identity and51 lookahead, no date exclusion or101 ceiling',()=>{
 const s=read('versionPages.js');assert.match(s,/VERSION_PAGE_SIZE=50/);assert.match(s,/orderBy\(documentId\(\)\)/);assert.match(s,/startAfter\(after\)/);assert.match(s,/limit\(VERSION_PAGE_SIZE\+1\)/);assert.match(s,/new Map/)
})
for(const name of ['SchoolHistory.jsx','FamilyGuideHistory.jsx','TransportHistory.jsx'])test(name+' retains rows and captured identity for paged retry',()=>{
 const s=read(name);assert.match(s,/append\?history\?\.id:id.trim\(\)/);assert.match(s,/mergeVersionEntries\(previous.entries,page.entries\)/);assert.match(s,/after:append\?history\?\.cursor:null/);assert.match(s,/onClick=\{\(\)=>load\(true\)\}/);assert.match(s,/مش لقطة ثابتة/);assert.doesNotMatch(s,/limit\(101\)/)
})
test('dashboard card multi-action rows wrap within mobile widths',()=>{assert.match(read('ui.jsx'),/flex min-w-0 max-w-full flex-wrap items-center gap-1.5/)})
