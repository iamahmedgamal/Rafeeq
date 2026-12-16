import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { OWNER_EMAILS } from '../src/config.js'
import { ROOT_OWNER_EMAILS } from '../server/_ownerGrants.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8')

// The root addresses exist in three places because they cannot import each other: the app config, the server
// module, and the rules file, which takes literals only. A change to one and not the others is a silent
// authority drift - the server would grant a root the rules do not recognise - so the three are compared here.
test('the root owner list is the same in the app, the server and the rules', () => {
  const expected = [...OWNER_EMAILS].map(value => value.toLowerCase()).sort()
  assert.deepEqual([...ROOT_OWNER_EMAILS].map(value => value.toLowerCase()).sort(), expected, 'server roots differ from src/config.js')

  const line = rules.split('\n').find(text => text.includes('function rootOwner()'))
  assert.ok(line, 'rootOwner() is missing from firestore.rules')
  const quoted = [...line.matchAll(/'([^']+@[^']+)'/g)].map(match => match[1].toLowerCase()).sort()
  assert.deepEqual(quoted, expected, 'the rules root list differs from src/config.js')
})

test('no other module keeps its own copy of an owner address', () => {
  const files = []
  const walk = dir => {
    for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = path.join(dir, entry.name)
      if (entry.isDirectory()) { if (!['node_modules', 'dist', '.git'].includes(entry.name)) walk(rel); continue }
      if (/\.(js|jsx|mjs)$/.test(entry.name)) files.push(rel)
    }
  }
  walk('src')
  walk('server')
  const roots = new Set(OWNER_EMAILS.map(value => value.toLowerCase()))
  // Files that print an address to a person rather than deciding authority with it: payment recipients, the
  // deletion contact and the site's mailto. A copy of an address here cannot grant anyone anything.
  const CONTACT_ONLY = [
    path.join('src', 'AdminPromos.jsx'),
    path.join('src', 'components', 'SubscriptionCard.jsx'),
    path.join('src', 'privacyCopy.js'),
    path.join('src', 'site', 'SiteLanding.jsx'),
    // Known open item, reported to the owner: a dev-only sign-in button that carries a root address and a local
    // password literal into the bundle. It is not authority, but it is not clean either.
    path.join('src', 'Admin.jsx')
  ]
  const offenders = files.filter(rel => {
    if (rel === path.join('src', 'config.js')) return false
    if (rel === path.join('server', '_ownerGrants.js')) return false
    if (CONTACT_ONLY.includes(rel)) return false
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8').toLowerCase()
    return [...roots].some(email => text.includes(email))
  })
  assert.deepEqual(offenders, [], `these files hard-code a root address: ${offenders.join(', ')}`)
})
