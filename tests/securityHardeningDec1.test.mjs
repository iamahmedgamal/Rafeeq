import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {isAllowedOrigin} from '../server/_cors.js'
test('landing security headers ship only with the landing build',()=>{
 const v=fs.readFileSync('vite.config.js','utf8')
 assert.ok(v.includes("writeFileSync(join(out,'_headers')"))
 assert.ok(v.includes("apply:(_,env)=>landingOnly&&env.command==='build'"))
 if(fs.existsSync('dist-site/_headers'))assert.equal(fs.readFileSync('dist-site/_headers','utf8'),fs.readFileSync('config/landing.headers','utf8'))
 if(fs.existsSync('dist-dashboard/_headers'))assert.equal(fs.readFileSync('dist-dashboard/_headers','utf8'),fs.readFileSync('public/_headers','utf8'))
 // public/_headers now exists, but only to keep the two build manifests out of the edge cache. The landing
 // security headers still come from config/landing.headers and are still written for the landing build alone.
 const pub=fs.existsSync('public/_headers')?fs.readFileSync('public/_headers','utf8'):''
 for(const line of ['X-Frame-Options','Content-Security-Policy','Strict-Transport-Security','Permissions-Policy'])assert.ok(!pub.includes(line),'public/_headers must not carry '+line)
 assert.match(pub,/^\/version\.json$/m)
 assert.match(pub,/^\/build-info\.json$/m)
 assert.match(pub,/no-store/)
})
test('legacy Vercel routes redirect and cannot receive CORS privileges',()=>{
 const v=JSON.parse(fs.readFileSync('vercel.json','utf8'))
 assert.deepEqual(v.redirects,[{source:'/:path*',destination:'https://rafeeq-eg.pages.dev/:path*',permanent:false}])
 assert.equal(v.crons.length,0)
 for(const origin of ['https://rafeeq-eg.vercel.app','https://rafeeq-iamahmedgamalag-1645.vercel.app','https://rafeeq-demo-iamahmedgamalag-1645.vercel.app'])assert.equal(isAllowedOrigin(origin),false)
})
test('Landing Pages framing protection is enforced while resource CSP is report-only',()=>{
 const h=fs.readFileSync('config/landing.headers','utf8')
 assert.ok(h.includes('X-Frame-Options: SAMEORIGIN'))
 assert.ok(h.includes("Content-Security-Policy: frame-ancestors 'self'"))
 assert.ok(h.includes('Content-Security-Policy-Report-Only: default-src'))
 assert.ok(h.includes('Permissions-Policy: geolocation=(), camera=(), microphone=()'))
 assert.ok(h.includes('Strict-Transport-Security: max-age=31536000'))
})
