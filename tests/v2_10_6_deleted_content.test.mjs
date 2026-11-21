import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const rules = fs.readFileSync('firestore.rules', 'utf8')
const community = fs.readFileSync('src/components/Community.jsx', 'utf8')
const api = fs.readFileSync('api/community.js', 'utf8')
test('post rules do not let ordinary readers see deleted content', () => {
  const block = rules.slice(rules.indexOf('match /communityPosts/{pid}'), rules.indexOf('match /referralCodes/'))
  assert.match(block, /resource\.data\.status == 'active'/)
  assert.match(block, /can\('community'\)/)
  assert.doesNotMatch(block, /get\('status'/)
  assert.match(block, /communityPosts\/\$\(pid\)\)\.data\.status == 'active'/)
})
test('client queries filter on status so they satisfy the rules', () => {
  assert.equal((community.match(/where\('status', '==', 'active'\)/g) || []).length >= 3, true)
})
test('delete_item records deletedAt', () => { assert.match(api, /deletedAt: nowIso/) })
