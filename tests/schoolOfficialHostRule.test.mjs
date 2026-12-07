import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isOfficialGovernmentHost, schoolPortalLabel } from '../src/utils/officialGovernmentHost.js'

test('school portal host predicate only accepts gov.eg and its subdomains', () => {
  assert.equal(isOfficialGovernmentHost('gov.eg'), true)
  assert.equal(isOfficialGovernmentHost('x.gov.eg'), true)
  assert.equal(isOfficialGovernmentHost('GOV.EG'), true)
  assert.equal(isOfficialGovernmentHost('X.GOV.EG'), true)
  assert.equal(isOfficialGovernmentHost('gov.eg.example.com'), false)
  assert.equal(isOfficialGovernmentHost('GOV.EG.EXAMPLE.COM'), false)
  assert.equal(isOfficialGovernmentHost('example.com/?next=gov.eg'), false)
})

test('school link label follows the host predicate and the component parses only the URL hostname', () => {
  assert.equal(schoolPortalLabel('x.gov.eg'), 'البوابة الرسمية ←')
  assert.equal(schoolPortalLabel('gov.eg.example.com'), 'زيارة الموقع ←')
  const source = readFileSync('src/components/Schools.jsx', 'utf8')
  assert.match(source, /new URL\(g\.url\)\.hostname/)
  assert.match(source, /schoolPortalLabel\(host\)/)
})
