// 28 Dec 2026: `transport-clock` failed its first step on every tick with
//   `/home/runner/work/_temp/....sh: line 2: ${Math.round(ageHours)}h: bad substitution`
// The node script is passed as `node --input-type=module -e '...'`, and one of its English messages said "tomorrow's
// read". The apostrophe closed the shell's single-quoted string, so bash took over the rest of the script - a
// template literal became a shell expansion. The YAML was valid and the workflow looked fine; only running it showed
// this. So every workflow's shell script is parsed by bash here, and every embedded node script by node, without
// running anything.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import path from 'node:path'
import yaml from 'js-yaml'

const DIR = new URL('../.github/workflows/', import.meta.url).pathname
const files = readdirSync(DIR).filter(name => name.endsWith('.yml') || name.endsWith('.yaml'))
const steps = []
for (const name of files) {
  const doc = yaml.load(readFileSync(path.join(DIR, name), 'utf8'))
  for (const [jobId, job] of Object.entries(doc?.jobs || {})) {
    for (const step of job?.steps || []) {
      if (typeof step?.run === 'string') steps.push({ name, jobId, step: step.name || '(unnamed)', run: step.run })
    }
  }
}

const shellCheck = (script) => {
  const file = path.join(tmpdir(), `wf-${Math.random().toString(36).slice(2)}.sh`)
  writeFileSync(file, script)
  try {
    execFileSync('bash', ['-n', file], { stdio: 'pipe' })
    return ''
  } catch (error) {
    return String(error.stderr || error.message).split('\n').slice(0, 3).join(' | ')
  }
}

test('every workflow shell script parses as bash', () => {
  assert.ok(steps.length > 100, `steps read: ${steps.length}`)
  const broken = steps.map(s => ({ ...s, why: shellCheck(s.run) })).filter(s => s.why)
  assert.deepEqual(broken.map(s => `${s.name} · ${s.step}: ${s.why}`), [], 'a step script bash cannot parse never runs')
})

test('every node script embedded in a step parses as javascript', () => {
  const blocks = []
  for (const s of steps) {
    const re = /node (?:--input-type=module )?-e '([\s\S]*?)\n\s*'/g
    let m
    while ((m = re.exec(s.run))) blocks.push({ ...s, js: m[1] })
  }
  // A floor, not a count: it is here to prove the extractor found the blocks at all. It moved from >5 to >=5 on
  // 29 Dec 2026 when the publish guard became scripts/publish-keeps-days.mjs - one inline `node -e` block fewer, and
  // every remaining block still has to parse. The substance of this test is the loop below, not the number.
  assert.ok(blocks.length >= 5, `embedded node blocks found: ${blocks.length}`)
  const broken = []
  for (const b of blocks) {
    // An apostrophe inside the single-quoted argument ends it early: bash then expands the rest, which is what broke
    // transport-clock. If the extraction above swallowed it, the block will not parse - both signs are failures.
    if (b.js.includes("'")) broken.push(`${b.name} · ${b.step}: an apostrophe inside the single-quoted script`)
    const file = path.join(tmpdir(), `wf-${Math.random().toString(36).slice(2)}.mjs`)
    writeFileSync(file, b.js)
    try { execFileSync('node', ['--check', file], { stdio: 'pipe' }) } catch (error) { broken.push(`${b.name} · ${b.step}: ${String(error.stderr || '').split('\n')[0]}`) }
  }
  assert.deepEqual(broken, [])
})

// 29 Dec 2026 (main): «خطوة تقرير بتخرج بكود ١ لما اليوم يبقى ناقص. وظيفتها تقول النقص، مش تمنع. تخرج صفر دايمًا».
// The step that says how short a day is runs the same check as the gate, with --report, so it prints the count and the
// names and the run stays whatever it was. Without the flag the same script refuses the day and reds the run.
test('the short-day step reports, it does not refuse', () => {
  const wf = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const step = wf.split('Say how short the day is')[1] || ''
  assert.match(step.slice(0, 900), /check-transport-snapshot\.mjs --bus-complete --report/, 'the reporting step passes --report')
  assert.ok(!/--bus-complete --day/.test(step.slice(0, 900)), 'and it does not run the refusing form')
})
