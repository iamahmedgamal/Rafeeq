import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('active and maintenance assistant entries occupy real flow space and cannot cover bill controls',()=>{
 const source=fs.readFileSync('src/components/AiAssistant.jsx','utf8'),app=fs.readFileSync('src/App.jsx','utf8')
 assert.match(source,/export function MaintenanceAssistantEntry/)
 assert.equal((source.match(/style=\{\{position:'relative'\}\}/g)||[]).length,2)
 assert.doesNotMatch(source,/opacity:scrolling|bottom:'calc\(78px/)
 assert.match(app,/mb-3 flex min-h-11 justify-end/)
 assert.match(app,/<MaintenanceAssistantEntry lang=\{lang\}/)
})
