import test from 'node:test'
import assert from 'node:assert/strict'
import { isReservedUsername, RESERVED_USERNAMES } from '../src/utils/usernames.js'

test('digit and underscore spoofs of role names are reserved', () => {
  for (const name of ['adm1n', 'a_d_m_i_n', 'supp0rt', 'r4feeq', 'm0derator', 'off1cial_team']) assert.equal(isReservedUsername(name), true, name)
})
test('religious and government terms are reserved by exact match only', () => {
  for (const name of ['allah', 'quran', 'azhar', 'egypt', 'masr', 'police', 'moi', 'ministry']) assert.equal(isReservedUsername(name), true, name)
  for (const name of ['egyptian_dev', 'masrawy_fan', 'azharfan', 'policeman_ali', 'mohamed', 'ahmed', 'omar']) assert.equal(isReservedUsername(name), false, name)
})
test('ordinary names and existing cases are unchanged', () => {
  for (const name of ['ahmedgamal', 'mohamedali', 'family_helper', 'metrofan', 'sally', 'nadia_1']) assert.equal(isReservedUsername(name), false, name)
  for (const name of ['admin', '_admin2', 'rafeeq_team', 'support123', 'aaa', '11111', '123456', 'abcdef', 'vip']) assert.equal(isReservedUsername(name), true, name)
  assert.ok(RESERVED_USERNAMES.length > 80)
})
