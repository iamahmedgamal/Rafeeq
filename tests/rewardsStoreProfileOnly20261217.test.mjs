import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const center = readFileSync(new URL('../src/components/RewardsCenter.jsx', import.meta.url), 'utf8')
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const community = readFileSync(new URL('../src/components/Community.jsx', import.meta.url), 'utf8')

test('rewards store is profile-only and leaderboard stays in community', () => {
  assert.match(app, /<RewardsCenter lang=\{lang\} surface="profile"\/>/)
  assert.match(community, /<RewardsCenter lang=\{lang\} surface="community"\/>/)
  assert.match(center, /const view=surface==='community'\?'board':'store'/)
  // No board/store tab switcher remains anywhere in the component.
  assert.doesNotMatch(center, /setView/)
  assert.doesNotMatch(center, /\['board'.*\['store'/s)
})

test('visibility toggle belongs to the leaderboard surface', () => {
  assert.match(center, /surface==='community'&&<label/)
})
