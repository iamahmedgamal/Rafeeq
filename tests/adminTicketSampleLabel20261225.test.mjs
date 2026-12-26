import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {adminText} from '../src/admin/adminI18n.js'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const admin=read('src/Admin.jsx'),nav=read('src/admin/AdminNavigation.jsx'),guide=read('src/admin/AdminGuide.jsx')
test('the parent no longer labels its bounded open-ticket sample as a global total',()=>{
 assert.match(admin,/ticketsLoaded:true,ticketsReadAt:Date.now\(\)/)
 assert.match(admin,/at\('\{n\} تذكرة مفتوحة في آخر عينة محملة'/)
 assert.match(admin,/at\('آخر قراءة لعينة التذاكر: \{date\}'/)
 assert.match(nav,/k==='tickets'\?at\('\{n\} تذكرة مفتوحة في آخر عينة محملة'/)
 assert.match(guide,/في آخر عينة محملة، مش كل التذاكر/)
 assert.match(admin,/limit\(150\)/) // listener and CSV/User360 scope deliberately unchanged
 assert.equal(adminText('en','{n} تذكرة مفتوحة في آخر عينة محملة',{n:7}),'7 open tickets in the last loaded sample')
 assert.equal(adminText('en','آخر قراءة لعينة التذاكر: {date}',{date:'2026-12-25'}),'Last ticket sample read: 2026-12-25')
})
