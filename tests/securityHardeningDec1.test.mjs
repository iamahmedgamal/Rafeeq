import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {isAllowedOrigin} from '../server/_cors.js'
test('landing security headers ship only with the landing build',(t)=>{
 const v=fs.readFileSync('vite.config.js','utf8')
 assert.ok(v.includes("writeFileSync(join(out,'_headers')"))
 assert.ok(v.includes("apply:(_,env)=>landingOnly&&env.command==='build'"))
 // A dist/ directory left over from an older build is not evidence of what the build does now: it went red twice on
 // 2026-12-17 because a gitignored dist-site/ predated the edit and was compared to it. Compare only when the copy
 // is newer than the source it came from, and say out loud when it was skipped.
 const fresh = (built, source) => fs.existsSync(built) && fs.statSync(built).mtimeMs >= fs.statSync(source).mtimeMs
 if(fs.existsSync('dist-site/_headers')){
   if(fresh('dist-site/_headers','config/landing.headers'))assert.equal(fs.readFileSync('dist-site/_headers','utf8'),fs.readFileSync('config/landing.headers','utf8'))
   else t.diagnostic('skipped: dist-site/_headers predates config/landing.headers - run npm run build:site to compare it')
 }
 if(fs.existsSync('dist-dashboard/_headers')){
   if(fresh('dist-dashboard/_headers','public/_headers'))assert.equal(fs.readFileSync('dist-dashboard/_headers','utf8'),fs.readFileSync('public/_headers','utf8'))
   else t.diagnostic('skipped: dist-dashboard/_headers predates public/_headers - run npm run build:dashboard to compare it')
 }
 // public/_headers used to carry only the cache rules, and the security headers came from config/landing.headers for
 // the landing build alone. Ahmed changed that on 25 Dec 2026: «ضيف CSP حقيقي (مش Report-Only)، X-Frame-Options، HSTS،
 // X-Content-Type-Options، Referrer-Policy. خلّي بالك من إن الداشبورد والموقع على نفس الملف.» The file both hosts are
 // built from now carries them, so this test asserts the opposite of what it did: the policy is there, it is enforced,
 // and the cache rules that were its only job are still there. The landing build keeps its own copy as before.
 const pub=fs.existsSync('public/_headers')?fs.readFileSync('public/_headers','utf8'):''
 for(const line of ['X-Frame-Options: SAMEORIGIN','Content-Security-Policy:','Strict-Transport-Security: max-age=','X-Content-Type-Options: nosniff','Referrer-Policy: strict-origin-when-cross-origin'])assert.ok(pub.includes(line),'public/_headers must carry '+line)
 assert.ok(!pub.includes('Content-Security-Policy-Report-Only'),'the policy is enforced, not only reported')
 assert.ok(!pub.includes('X-Frame-Options: DENY'),'the dashboard previews the app in a same-origin frame')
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
