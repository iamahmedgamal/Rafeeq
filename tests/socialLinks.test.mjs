import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('verified brand follow links appear in profile and existing feedback popup without new tracking or cadence',()=>{
 const source=fs.readFileSync('src/components/SocialLinks.jsx','utf8'),app=fs.readFileSync('src/App.jsx','utf8')
 for(const url of ['https://www.facebook.com/app.rafeeq','https://www.instagram.com/app.rafeeq/','https://www.threads.com/@app.rafeeq','https://x.com/app_rafeeq'])assert.ok(source.includes(url))
 assert.equal((app.match(/<SocialLinks lang=/g)||[]).length,2);assert.match(source,/noopener noreferrer/);assert.doesNotMatch(source,/fetch\(|addDoc|onClick/)
})
