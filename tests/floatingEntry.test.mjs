import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('active and maintenance assistant entries share scroll pass-through and safe-area placement without a dock',()=>{
 const source=fs.readFileSync('src/components/AiAssistant.jsx','utf8'),app=fs.readFileSync('src/App.jsx','utf8')
 assert.match(source,/export function MaintenanceAssistantEntry/)
 assert.equal((source.match(/const scrolling\s*=\s*useFloatingScroll\(\)/g)||[]).length,2)
 assert.equal((source.match(/pointerEvents:scrolling\?'none':'auto'/g)||[]).length,2)
 assert.equal((source.match(/bottom:'calc\(78px \+ env\(safe-area-inset-bottom, 0px\)\)'/g)||[]).length,2)
 assert.match(app,/<MaintenanceAssistantEntry lang=\{lang\}/)
 assert.doesNotMatch(app,/assistant-floating-dock|assistant-scroll-viewport/)
})
