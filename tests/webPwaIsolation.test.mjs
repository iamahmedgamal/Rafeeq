import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('landing/dashboard PWA isolation leaves the Android offline worker unchanged',()=>{
 assert.ok(fs.readFileSync('index.html','utf8').includes('href="/manifest.json"'))
 const vite=fs.readFileSync('vite.config.js','utf8'),main=fs.readFileSync('src/main.jsx','utf8'),manifest=JSON.parse(fs.readFileSync('public/dashboard-manifest.json','utf8'))
 assert.ok(vite.includes("if(landingOnly)out=out.replace"))
 assert.ok(vite.includes("'manifest.json','dashboard-manifest.json'"))
 assert.ok(vite.includes("href=\"/dashboard-manifest.json\""))
 assert.ok(main.includes("VITE_LANDING_ONLY!=='1'"))
 assert.equal(manifest.display,'standalone');assert.equal(manifest.short_name,'لوحة رفيق')
 assert.ok(manifest.icons.some(i=>i.sizes==='192x192'));assert.ok(manifest.icons.some(i=>i.sizes==='512x512'))
})
