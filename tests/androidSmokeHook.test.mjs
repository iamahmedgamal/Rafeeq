import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// The generated MainActivity (inline in android-apk.yml) carries the CI smoke hook
// that seeds rfq_perms_done so the first-run permissions sheet never blocks the
// navigation smoke: the sheet's subtree is invisible to uiautomator and its modal
// ate every nav tap on builds after 2.10.53/388 (proven 03/12/2026, runs
// 47161204177 and 47172003037). The hook must stay inert on normal launches.
const workflow=fs.readFileSync(new URL('../.github/workflows/android-apk.yml',import.meta.url),'utf8')
const script=fs.readFileSync(new URL('../scripts/test-android-native-smoke.py',import.meta.url),'utf8')
const app=fs.readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')

test('rfq_smoke hook is gated on the launch extra and defaults to off',()=>{
 const gate=workflow.indexOf('getBooleanExtra("rfq_smoke", false)')
 assert.notEqual(gate,-1,'MainActivity must read the rfq_smoke extra with default false')
 const seed=workflow.indexOf("localStorage.setItem('rfq_perms_done','1')")
 assert.notEqual(seed,-1,'the hook seeds rfq_perms_done')
 assert.ok(seed>gate,'seeding must happen inside the rfq_smoke gate, never unconditionally')
 assert.match(workflow,/onPageLoaded\(WebView webView\)/,'seeding waits for the page to load before touching localStorage')
})

test('every app launch in the navigation smoke passes --ez rfq_smoke true',()=>{
 const starts=script.match(/'am','start','-W','-n',package\+'\/\.MainActivity'[^\n]*/g)
 assert.ok(starts&&starts.length>=3,'expected the cold start, the provider-death restart and the relaunch')
 for(const line of starts)assert.match(line,/'--ez','rfq_smoke','true'/)
})

test('the flag the hook seeds is the flag the app reads',()=>{
 assert.match(app,/localStorage\.getItem\('rfq_perms_done'\)!=='1'/,'App.jsx must keep gating the first-run sheet on rfq_perms_done')
})
