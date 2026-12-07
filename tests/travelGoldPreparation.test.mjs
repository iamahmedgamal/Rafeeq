import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('travel opens currencies and gold first with a separate free informational gold component',()=>{
 const source=fs.readFileSync('src/components/Abroad.jsx','utf8'),app=fs.readFileSync('src/App.jsx','utf8')
 assert.match(source,/initialSection = 'currency'/);assert.match(source,/\[\['currency',(?:'العملات والدهب'|trEn\('العملات والدهب', lang\))/)
 assert.match(source,/<LocalGold active=/)
 assert.doesNotMatch(source,/fetch\(['"`]https:\/\/getdaleelak/)
 assert.match(app,/setAbroadSection\(worshipIntent\?\.section\|\|'currency'\)/)
})
