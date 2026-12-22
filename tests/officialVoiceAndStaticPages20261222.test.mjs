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
// 22 Dec 2026: this scanned the top level of public/ only, so the English pages and every generated directory (help,
// support, about, schools, transit) were never read. Measured today: 170 html pages under public/, against the 5 the
// top level holds. The scan is recursive now, and the one page it flags is the help page's question heading, which the
// guard reads as a question rather than a claim.
const htmlPages = (dir, base = dir, out = []) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = new URL(entry.name + (entry.isDirectory() ? '/' : ''), dir)
    if (entry.isDirectory()) htmlPages(full, base, out)
    else if (entry.name.endsWith('.html')) out.push(full)
  }
  return out
}

test('a question about being free is a question, not the claim', () => {
  assert.equal(hasAbsoluteFreeClaim('هل التطبيق مجاني؟'), false)
  assert.equal(hasAbsoluteFreeClaim('Is the app free?'), false)
  assert.equal(hasAbsoluteFreeClaim('التطبيق مجاني'), true)
  assert.equal(hasAbsoluteFreeClaim('Rafeeq is free'), true)
})

test('no static public page carries the absolute free claim', () => {
  const dir = new URL('../public/', import.meta.url)
  const pages = htmlPages(dir)
  assert.ok(pages.length > 100, `public html pages found: ${pages.length}`)
  const offenders = []
  for (const url of pages) {
    const name = url.pathname.split('/public/')[1]
    const html = readFileSync(url, 'utf8')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
    // The terminator stays on the sentence: the guard reads a trailing ؟ or ? as a question, and splitting it off
    // first turned the help page's question heading into a claim.
    for (const sentence of html.match(/[^.!?؟\n]+[.!?؟]?/g) || []) {
      const text = sentence.trim()
      if (text.length < 3) continue
      if (hasAbsoluteFreeClaim(text)) offenders.push(`${name}: ${text.slice(0, 90)}`)
    }
  }
  assert.deepEqual(offenders, [], `static pages carrying the absolute free claim:\n${offenders.join('\n')}`)
})
