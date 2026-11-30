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
 assert.match(nav,/\['tickets',`الدعم الفني`,'community'/)
})
