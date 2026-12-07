// v1.4.0 visual identity & UX: guard the design system and make sure no section was lost.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const read = p => fs.readFileSync(p, 'utf8')
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])
const app = read('src/App.jsx')
const css = read('src/index.css')

test('design tokens: brand colors come from CSS variables, for every theme', () => {
  const tw = read('tailwind.config.js')
  for (const k of ['brand', 'nile', 'paper', 'line', 'mint-wash', 'brass', 'night', 'night-2', 'night-line']) assert.ok(tw.includes(`v('${k}')`), k)
  for (const th of ['classic', 'royal_gold', 'emerald_night', 'midnight_indigo', 'burgundy_velvet', 'royal_violet']) assert.ok(css.includes(`[data-theme="${th}"]`), th)
  assert.ok(!css.includes('!important;\n}\n[data-theme]:not'), 'old !important override layer removed')
})

test('no hard-coded legacy brand hex classes remain in components', () => {
  const offenders = walk('src').filter(f => /\.(jsx?|tsx?)$/.test(f) && !f.endsWith('Journeys.jsx')).filter(f => /-\[#(168B78|0F7566|123F46|0B1215|111C21|1E4D54|F7F8F4|E9EEE9)\]/i.test(read(f)))
  assert.deepEqual(offenders, [])
})

test('every section that existed in v1.3.0 is still rendered and reachable', () => {
  const rendered = new Set([...app.matchAll(/\{(?:HEALTH_FEATURES&&)?tab==='(\w+)'&&</g)].map(m => m[1]))
  for (const k of ['home', 'services', 'transit', 'family', 'worship', 'bills', 'community', 'vault', 'schools', 'abroad', 'goals', 'emergency', 'inbox', 'suggest', 'profile']) assert.ok(rendered.has(k), k)
  const cards = [...app.matchAll(/\{id:'(\w+)',t:'/g)].map(m => m[1])
  assert.deepEqual(cards, ['community', 'expenses', 'cards', 'products', 'services', 'transit', 'worship', 'family', 'bills', 'vault', 'schools', 'emergency', 'goals', 'abroad'])
})

test('app shell: docked tab bar, section title + help in the app bar', () => {
  assert.ok(app.includes('rf-tabbar') && app.includes("aria-current={active?'page':undefined}"))
  assert.ok(app.includes('sectionTitle(tab)') && app.includes('setHelpSignal'))
  assert.ok(read('src/components/SectionTutorial.jsx').includes('export const hasTutorial'))
})

test('hooks are declared before the onboarding early return (no hook-order crash)', () => {
  const onb = app.indexOf('handleDisclaimerAgree}>')
  assert.ok(onb > 0)
  assert.ok(app.indexOf('const [topToast,setTopToast]=useState(null)') < onb)
  assert.ok(app.indexOf('const [helpSignal,setHelpSignal]=useState(0)') < onb)
})

test('family page leads with the family data; sharing and reminders follow', () => {
  const fam = read('src/components/Family.jsx')
  const switcher = fam.indexOf('{/* Family Switcher */}')
  assert.ok(switcher >= 0)
  assert.ok(switcher < fam.indexOf('<FamilyHousehold '))
})
