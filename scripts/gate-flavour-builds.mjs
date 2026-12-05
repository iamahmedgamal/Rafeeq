// Step two of the build gate: the two flavour builds, each as its own child process, one at a time.
//
// This used to live inside tests/playHealthStrip.test.mjs, in the same process as the strip/privacy
// assertions. That measured two unrelated things at once and the full-flavour build ended up competing
// with the test runner for RAM, so the gate failed on a memory collision rather than on a defect.
// The strip/privacy invariants stay in the test file (seconds, no build child); the builds live here,
// where each one runs alone and its exit code is what the gate reads.
//
// Memory, measured on a 1982 MB box with no swap (see docs/BUILD-MEMORY.md):
//   - default V8 heap (951 MB): the full build dies with "Reached heap limit Allocation failed" while
//     transforming 2347 modules.
//   - 3072 MB, 1600 MB and 1200 MB, when the build shares the box with the test runner: the child is
//     killed by the kernel ("Killed", exit 137). The 1200 MB run took 376 s and left 26 MB free.
//   - 1600 MB, standalone: 2347 modules, 253 assets, 2m 42s, peak about 1.36 GB RSS. That is the value
//     kept below, and it is the reason the build is a step of its own.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

// The Google Play flavour (VITE_PLAY_BUILD=1) must carry no health feature; the GitHub/website build keeps all of them.
// Sentinels are strings that exist only in health modules. Generic words (تطعيم, صحة, أدوية) are NOT used: visa guides,
// government services and emergency numbers legitimately mention them and stay in both flavours.
const SENTINELS = [
  'rfq_fam_meds', 'rfq_fam_members', 'rfq_fam_growth', 'rfq_fam_labs', 'rfq_fam_fevers', 'rfq_fam_vitals', 'قراءاتي', 'بطاقة طوارئ QR', 'مشاركات الصحة', 'daily health', 'الصحة اليومية', 'rfq_med_grace_end',
  'generateFamilyHealthCardPng', 'الأدوية والجرعات', 'سجل الحرارة', 'تذكير دواء', 'تذكيرات الدواء',
  'متابعة الأدوية', 'rafeeq-medications', 'تذكيرات الأسرة', 'نصائح تربوية وصحة الأسرة'
]
// The admin dashboard (lazy chunks named Admin*) is operator tooling, not a user feature, and ships in both flavours.
const IGNORED_CHUNK = /^(Admin|admin)/
const FULL_HEAP_MB = 1600

let failures = 0
let killed = 0
const ok = msg => console.log('PASS ' + msg)
const bad = msg => { failures += 1; console.log('FAIL ' + msg) }
// A kernel kill is this box running out of RAM, not a defect in the build. Say so where the gate output is read.
const BOX_NOTE = 'FAILS ON THIS BOX: the build peaked at about 1.36 GB against 1982 MB of RAM with no swap, and the ' +
  'kernel killed it. The result depends on the page cache, so it is not reproducible here and this box cannot be the ' +
  'gate for it. Not a code defect: run step two on a runner with at least about 2 GB free. See docs/BUILD-MEMORY.md.'
const reportBuildFailure = err => { bad(err.message); if (err.killed) { killed += 1; console.log(BOX_NOTE) } }

function build({ play, heapMb }) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), play ? 'rf-play-' : 'rf-full-'))
  const env = { ...process.env }
  delete env.VITE_PLAY_BUILD
  delete env.NODE_OPTIONS
  if (play) env.VITE_PLAY_BUILD = '1'
  if (heapMb) env.NODE_OPTIONS = '--max-old-space-size=' + heapMb
  const started = Date.now()
  try {
    execFileSync('npx', ['vite', 'build', '--outDir', out, '--emptyOutDir'], {
      env, stdio: 'pipe', timeout: 900000, maxBuffer: 64 * 1024 * 1024
    })
  } catch (err) {
    const detail = String(err.stderr || err.message || err).trim().split('\n').slice(-4).join(' / ')
    fs.rmSync(out, { recursive: true, force: true })
    const wrapped = new Error((play ? 'play' : 'full') + ' flavour build failed: ' + detail)
    wrapped.killed = err.signal === 'SIGKILL' || /Killed|SIGKILL/.test(detail)
    throw wrapped
  }
  const seconds = Math.round((Date.now() - started) / 1000)
  const dir = path.join(out, 'assets')
  const chunks = fs.readdirSync(dir).filter(f => f.endsWith('.js') && !IGNORED_CHUNK.test(f))
  const text = chunks.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n')
  fs.rmSync(out, { recursive: true, force: true })
  return { text, chunks, seconds }
}

// Full flavour first, on the freshest box: it is the memory-heavy one.
try {
  const full = build({ play: false, heapMb: FULL_HEAP_MB })
  ok('full flavour built with a ' + FULL_HEAP_MB + ' MB heap in ' + full.seconds + ' s (' + full.chunks.length + ' chunks)')
  const missing = ['rfq_fam_meds', 'تذكير دواء'].filter(s => !full.text.includes(s))
  if (missing.length) bad('full flavour lost ' + missing.join(' | '))
  else ok('full flavour keeps the health sentinels')
  if (full.chunks.some(f => /^Family-/.test(f))) ok('full flavour keeps the Family hub chunk')
  else bad('full flavour has no Family- chunk')
} catch (err) {
  reportBuildFailure(err)
}

try {
  const play = build({ play: true, heapMb: 0 })
  ok('play flavour built in ' + play.seconds + ' s (' + play.chunks.length + ' chunks)')
  const leaked = SENTINELS.filter(s => play.text.includes(s))
  if (leaked.length) bad('health strings leaked into the Play bundle: ' + leaked.join(' | '))
  else ok('Play bundle carries no health sentinel (' + SENTINELS.length + ' checked)')
  if (play.chunks.some(f => /^Family-/.test(f))) bad('Family hub chunk must not exist in the Play bundle')
  else ok('Play bundle has no Family- chunk')
} catch (err) {
  reportBuildFailure(err)
}

if (failures) {
  console.log('FLAVOUR BUILD GATE FAILS (' + failures + ' failed' + (killed ? ', including a kernel kill: see FAILS ON THIS BOX' : '') + ')')
  process.exit(1)
}
console.log('FLAVOUR BUILD GATE PASS')
