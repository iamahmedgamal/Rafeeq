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
 // 2026-12-09: the six-group sidebar moved tickets into the daily group (the owner opens it every day), so the
 // guard now checks that it still carries a badge and sits in a group the sidebar draws. 2026-12-12: the badge
 // became a flag, because the number behind it counted one page of tickets rather than the queue, so what this
 // line pins is the flag on the daily entry.
 assert.match(nav,/\['tickets',`الدعم الفني`,'daily',can\(s,'tickets'\),d\.ticketsLoaded&&openCount>0\]/)
})
