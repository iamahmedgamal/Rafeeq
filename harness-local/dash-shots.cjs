// Local-only capture of the admin dashboard against the emulator + synthetic seed. No production reads.
// Usage: node harness-local/dash-shots.cjs  (emulators must already be running, vite dev must already be running)
const { spawnSync } = require('node:child_process')
const root = require('node:path').resolve(__dirname, '..')
const URL = process.env.DASH_URL || 'http://127.0.0.1:5173/#admin'
const OUT = process.env.DASH_OUT || '/downloads/dash'
const SCREENS = (process.env.DASH_SCREENS || '').split(',').filter(Boolean)
const CLICK = process.env.DASH_CLICK || ''
// Optional: cut the browser off from Firestore before the click, to see what a failed read looks like.
const BLOCK = process.env.DASH_BLOCK || ''

const steps = []
const ev = (code, wait = 150) => steps.push({ eval: code, wait })

ev(`(async()=>{for(let i=0;i<120;i++){if(document.querySelector('#admin-main')||document.querySelector('.rf-admin-gate-btn'))break;await new Promise(r=>setTimeout(r,100))}if(document.querySelector('#admin-main'))return 'already';if(!window.__rfqDevSignIn)return 'no-helper';await window.__rfqDevSignIn('iamahmedgamal.ag@gmail.com','local-dev-only-123');return 'signed'})()`, 3000)
ev(`(async()=>{for(let i=0;i<200;i++){if(document.querySelector('#admin-main'))return true;await new Promise(r=>setTimeout(r,100))}throw Error('admin absent: '+document.body.innerText.slice(0,300))})()`, 100)

const nav = (label) => `(()=>{const b=[...document.querySelectorAll('nav button')].filter(x=>x.textContent.trim()===${JSON.stringify(label)});if(!b.length)return 'notfound:'+${JSON.stringify(label)};b[0].click();return 'ok'})()`

const targets = SCREENS.length ? SCREENS : ['الرئيسية']
for (const label of targets) {
  steps.push({ viewport: [1440, 1000] })
  ev(nav(label), 1800)
  steps.push({ shot: `${OUT}-${targets.indexOf(label)}-desktop.png` })
  // Optional: press a named button and capture what the screen looks like after it.
  if (BLOCK) steps.push({ block: [BLOCK] })
  if (CLICK) { steps.push({ tap: CLICK }); ev('true', 2500); steps.push({ shot: `${OUT}-${targets.indexOf(label)}-opened.png` }) }
  steps.push({ viewport: [390, 844] })
  ev(`window.scrollTo(0,0);true`, 300)
  steps.push({ shot: `${OUT}-${targets.indexOf(label)}-mobile.png` })
}

const r = spawnSync('node', [root + '/harness-local/cdp-driver.cjs', URL, `${OUT}-final.png`, JSON.stringify(steps)], {
  // api.github.com is let through by default: the release and download cards read it, and a capture that
  // blocks it shows «لسه» for numbers production has had for days.
  encoding: 'utf8', timeout: 110000, env: { ...process.env, ALLOW_HOSTS: process.env.ALLOW_HOSTS || 'api.github.com', QA_BROWSER_ONLY: '1', SEED: `localStorage.setItem('tour_done','1');` }
})
console.log(r.stdout || '')
if (r.stderr) console.error(r.stderr.slice(0, 1200))
process.exitCode = r.status || 0
