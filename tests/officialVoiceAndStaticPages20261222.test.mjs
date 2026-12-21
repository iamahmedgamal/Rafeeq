// Muse #48 and #44/#47 (22 Dec): who may speak as Rafeeq, and the one public surface the marketing guard never reads.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { canSpeakAsOfficial } from '../api/community.js'
import { hasAbsoluteFreeClaim } from '../src/utils/siteMarketingGuard.js'

const ADMIN = 'https://firestore.test/v1/projects/p/databases/(default)/documents'

function stubAdmins (doc) {
  const original = globalThis.fetch
  globalThis.fetch = async url => {
    if (String(url).includes('/admins/')) return new Response(JSON.stringify(doc), { status: 200 })
    if (String(url).includes('/ownerGrants/')) return new Response('{}', { status: 404 })
    return new Response('{}', { status: 404 })
  }
  return () => { globalThis.fetch = original }
}
const adminDoc = perms => ({ name: 'x', fields: { role: { stringValue: 'staff' }, perms: { mapValue: { fields: Object.fromEntries(Object.entries(perms).map(([k, v]) => [k, { booleanValue: v }])) } } } })
const user = { email: 'someone@rafeeq.example', emailVerified: true, uid: 'u1' }

test('any staff permission used to mean the official voice; only the community permission does now', async () => {
  let restore = stubAdmins(adminDoc({ prices: true }))
  try { assert.equal(await canSpeakAsOfficial(ADMIN, {}, user), false, 'a price reviewer is not the official voice') } finally { restore() }
  restore = stubAdmins(adminDoc({ community: true }))
  try { assert.equal(await canSpeakAsOfficial(ADMIN, {}, user), true, 'a community moderator may post as Rafeeq') } finally { restore() }
  restore = stubAdmins(adminDoc({ community: false, services: true, settings: true }))
  try { assert.equal(await canSpeakAsOfficial(ADMIN, {}, user), false, 'several other permissions still do not add up to it') } finally { restore() }
})

test('an unverified address is never the official voice, whatever the admin row says', async () => {
  const restore = stubAdmins(adminDoc({ community: true }))
  try {
    assert.equal(await canSpeakAsOfficial(ADMIN, {}, { ...user, emailVerified: false }), false)
    assert.equal(await canSpeakAsOfficial(ADMIN, {}, { email: '', emailVerified: true }), false)
  } finally { restore() }
})

// The guard reads dashboard content. public/*.html is hand-written and never passes through it, so an absolute
// "free" claim could land in a legal page and nothing would notice. The full guard cannot run over those pages (they
// name the paid tier on purpose, in the Play subscription disclosure), so this pins the one claim Ahmed ruled out.
test('no static public page carries the absolute free claim', () => {
  const dir = new URL('../public/', import.meta.url)
  const pages = readdirSync(dir).filter(name => name.endsWith('.html'))
  assert.ok(pages.length >= 5, `public html pages found: ${pages.length}`)
  const offenders = []
  for (const name of pages) {
    const html = readFileSync(new URL(name, dir), 'utf8')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
    for (const sentence of html.split(/[.!?؟\n]+/)) {
      const text = sentence.trim()
      if (text.length < 3) continue
      if (hasAbsoluteFreeClaim(text)) offenders.push(`${name}: ${text.slice(0, 90)}`)
    }
  }
  assert.deepEqual(offenders, [], `static pages carrying the absolute free claim:\n${offenders.join('\n')}`)
})
