import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('moderation inventories use stable cursor paging and independent failure guards, not timestamp exclusion',()=>{const s=fs.readFileSync(new URL('../src/AdminTransit.jsx',import.meta.url),'utf8');for(const x of ["orderBy('__name__')",'startAfter(pages[key].cursor)','limit(size+1)',"pages.routes.state!=='ready'",'تحميل 50 اقتراح آخر','تحميل 40 بلاغ آخر','بحث البلاغات المحمّلة','readEpoch.current[key]!==ticket'])assert(s.includes(x));assert(!s.includes("orderBy('createdAt'")&&!s.includes("orderBy('ts'"))})
