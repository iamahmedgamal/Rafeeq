import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync('src/components/BudgetPanel.jsx','utf8')
test('budget history exposes older rows and identifies delete action',()=>{
 assert.match(source,/slice\(0,visibleEntries\)/)
 assert.match(source,/setVisibleEntries\(count=>count\+20\)/)
 assert.match(source,/اعرض حركات أقدم/)
 assert.match(source,/aria-label=\{et\('حذف الحركة: \{note\}',\{note:ex\.note\}\)\}/)
 assert.match(source,/setVisibleEntries\(8\)/)
 assert.doesNotMatch(source,/budget.rows.slice\(0,8\)/)
})
