// Publishes the data packs without a session.
//
// 29 Dec 2026 (main, from Ahmed): «مش هنقعد إحنا نجرى وراه» - a publish that needs the owner sitting in front of the
// dashboard is not automation, and every data change that waits for a session waits for the owner. The dashboard door
// stays; this is the second door, and it carries a stronger claim than a session: the service account the rest of the
// API already uses (server/_firebaseAdmin.js), passed to the same publish body through `publishPacksWithAccess`.
//
// Nothing about a publish changes here: the versions are the content's own hashes, a publish that moves nothing writes
// nothing, a pack over the row cap is refused, and each write quotes the version it replaces.
//
// Usage: node scripts/publish-packs.mjs [--only prayerCard,cardTemplates] [--dry-run]
import { readFileSync } from 'node:fs'
import { getServiceAccount, getGoogleAccessToken } from '../server/_firebaseAdmin.js'
import { verdictSeedFromCatalogue } from '../src/admin/productVerdictEdits.js'
import { createFirestoreAccess, publishPacksWithAccess } from '../server/_packs.js'
import { PACK_CLASSES } from '../src/utils/packManifest.js'

const args = process.argv.slice(2)
const value = name => {
  const i = args.indexOf(`--${name}`)
  return i > -1 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : ''
}
const only = value('only').split(',').map(name => name.trim()).filter(Boolean)
if (only.length) {
  // A name the server does not serve is a caller bug, not a request to publish everything.
  const unknown = only.filter(name => !PACK_CLASSES.includes(name))
  if (unknown.length) {
    console.error(`::error::not a pack class: ${unknown.join(', ')}`)
    process.exit(2)
  }
}

const sa = getServiceAccount()
if (!sa || !sa.client_email) {
  console.error('::error::FIREBASE_SERVICE_ACCOUNT is not set, so nothing was published')
  process.exit(2)
}

const access = createFirestoreAccess(sa, { accessToken: () => getGoogleAccessToken(sa) })

// The verdict pack's document had exactly one writer: the admin screen. Nobody ever saved an edit there, so the document
// never existed and the pack could never publish - a class with a floor, a validator and no content (29 Dec 2026,
// measured: the publish found nothing to write).
//
// This fills the empty case from the catalogue in the repository, using the screen's own builder - the same rules, the
// same refusals, no second copy. It never overwrites: a document that exists was written by a person, and a person's edit
// outranks anything a build produces (main, 29 Dec 2026: «البناء التلقائى يملأ الفاضى بس»).
const VERDICT_PATH = 'settings/productVerdicts'
async function seedVerdicts({ dryRun }) {
  const existing = await access.readDoc(VERDICT_PATH)
  if (existing && existing.ok === true) return { seeded: false, reason: 'document-present', path: VERDICT_PATH }
  const catalogue = JSON.parse(readFileSync('public/data/products.json', 'utf8'))
  const rows = Array.isArray(catalogue) ? catalogue : (catalogue.items || catalogue.products || [])
  const { document, skipped, withoutVerdict } = verdictSeedFromCatalogue(rows)
  if (!dryRun) {
    const written = await access.writeDoc(VERDICT_PATH, document, { updateTime: null })
    if (!written || written.ok !== true) {
      console.error('::error::the verdict document could not be created, so nothing was published')
      process.exit(1)
    }
  }
  return {
    seeded: !dryRun,
    dryRun,
    path: VERDICT_PATH,
    rows: document.count,
    skipped: skipped.length,
    withoutVerdict,
    floor: document.floor,
  }
}

if (args.includes('--dry-run')) {
  // A dry run reads everything a publish reads and writes nothing: the shape it prints is the shape a real publish
  // would write, which is the only way to answer "what would this change" without changing it.
  const planned = []
  const readOnly = {
    readDoc: access.readDoc,
    readCollection: access.readCollection,
    countCollection: access.countCollection,
    writeDoc: async (path, data) => { planned.push({ path, bytes: JSON.stringify(data).length }); return { ok: true } },
  }
  const seeding = (!only.length || only.includes('productVerdicts')) ? await seedVerdicts({ dryRun: true }) : null
  if (seeding) console.log('verdict seed: ' + JSON.stringify(seeding))
  const result = await publishPacksWithAccess(readOnly, { only: only.length ? only : null, actor: 'publish-packs (dry run)' })
  console.log(JSON.stringify({ ...result, dryRun: true, wouldWrite: planned }, null, 1))
  process.exit(result.status >= 400 ? 1 : 0)
}

const seeding = (!only.length || only.includes('productVerdicts')) ? await seedVerdicts({ dryRun: false }) : null
if (seeding) console.log('verdict seed: ' + JSON.stringify(seeding))
const result = await publishPacksWithAccess(access, { only: only.length ? only : null, actor: 'publish-packs workflow' })
console.log(JSON.stringify(result, null, 1))
if (result.status >= 400) process.exit(1)
