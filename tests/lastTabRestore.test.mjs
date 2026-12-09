import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// Ahmed, 9 Dec: the trains tab should open on itself, not on the home screen. Every tab change already wrote
// the tab to rfq_last_tab, but nothing read it back, so each launch started on home.
const src = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('the app opens on the tab the person left, when it is still a live tab', () => {
  assert.match(src, /const \[tab,setTab\]=useState\(\(\)=>\{const last=ls\.get\('rfq_last_tab'\);return VALID_TABS\.includes\(last\)\?last:'home'\}\)/, 'the stored tab is not restored')
  assert.ok(!src.includes("const [tab,setTab]=useState('home')"), 'the tab is hardcoded to home again')
})
