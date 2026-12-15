import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('verified brand follow links appear in profile and existing feedback popup without new tracking or cadence',()=>{
 // Defaults moved behind the published-data boundary; keep the same four URLs and no-tracking rule.
 const defaults=fs.readFileSync('src/data/publishedAreaDefaults.js','utf8')
 const source=fs.readFileSync('src/components/SocialLinks.jsx','utf8'),app=fs.readFileSync('src/App.jsx','utf8')
 for(const url of ['https://www.facebook.com/app.rafeeq','https://www.instagram.com/app.rafeeq/','https://www.threads.com/@app.rafeeq','https://x.com/app_rafeeq'])assert.ok(defaults.includes(url))
 assert.equal((app.match(/<SocialLinks lang=/g)||[]).length,2);assert.match(source,/noopener noreferrer/);assert.doesNotMatch(source,/fetch\(|addDoc|onClick/)
})

test('landing socials default to Ahmed official accounts, dashboard wins',()=>{
 const landing=fs.readFileSync('src/site/SiteLanding.jsx','utf8')
 for(const url of ['https://www.facebook.com/app.rafeeq','https://www.instagram.com/app.rafeeq/','https://www.tiktok.com/@app.rafeeq','https://www.threads.com/@app.rafeeq','https://x.com/app_rafeeq'])assert.ok(landing.includes(url),url)
 assert.match(landing,/cfg\.fbUrl \|\|/)
})
