import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { DESK_PAGE } from '../src/admin/pagedSources.js'
const source=fs.readFileSync(new URL('../src/AdminDesk.jsx',import.meta.url),'utf8')
test('support history pages beyond300 retain rows and stable timestamp ties',()=>{
 assert.match(source,/orderBy\('ts','desc'\),orderBy\('__name__','desc'\)/)
 // The first page is one page of the size the older batches already use, so the guard follows the shared constant
 // instead of a literal: raising it is a change in one place.
 assert.equal(DESK_PAGE, 100)
 assert.match(source,/limit\(DESK_PAGE\+1\)/);assert.match(source,/startAfter\(pageCursor\)/);assert.match(source,/limit\(size\+1\)/)
 assert.match(source,/if\(!pageStarted.current\)/);assert.match(source,/getDocFromServer\(change.doc.ref\)/)
 assert.match(source,/pageEpoch.current\+\+/);assert.match(source,/pageLock.current/)
 assert.match(source,/التذاكر القديمة المحمّلة مش باشتراك مباشر/)
})

test('ticket all-ID scope is bounded and preserves failed scope/page plus exact retry',()=>{assert.match(source,/orderBy\(documentId\(\),'asc'\)/);assert.match(source,/listRetry.current=\{append,scope:nextScope\}/);assert.match(source,/readTickets\(listRetry.current.append,listRetry.current.scope\)/);assert.match(source,/if\(!mounted.current\|\|epoch!==pageEpoch.current\)return/);assert.match(source,/replyDirty&&!window.confirm/);assert.match(source,/scope,listReload/);assert.match(source,/setListReload\(value=>value\+1\)/)})
