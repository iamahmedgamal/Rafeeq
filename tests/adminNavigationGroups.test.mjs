import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../src/Admin.jsx',import.meta.url),'utf8')
test('every dashboard navigation entry belongs to a rendered sidebar group',()=>{
 const nav=source.slice(source.indexOf('const NAV=['),source.indexOf('].filter(x=>x[3])'))
 const groups=source.slice(source.indexOf('const NAV_GROUPS='),source.indexOf('const tabs=NAV.map'))
 const groupIds=new Set([...groups.matchAll(/\['([^']+)'\s*,/g)].map(m=>m[1]))
 const entries=[...nav.matchAll(/\['([^']+)'\s*,(?:'[^']*'|`[^`]*`)\s*,'([^']+)'/g)]
 assert.ok(entries.length>=25,'inspect the full navigation list')
 for(const [,id,group] of entries)assert.ok(groupIds.has(group),`${id} has no rendered group: ${group}`)
 // 2026-12-09: the four-group sidebar (2026-12-14) puts tickets in today's group, second after the overview, so the
 // guard checks that it still carries its open count and sits in a group the sidebar draws.
 assert.match(nav,/\['tickets',`الدعم الفني`,'today',can\(s,'tickets'\),openCount\]/)
 assert.match(nav,/\['deletions','طلبات حذف الحساب','today',top\]/)
})
