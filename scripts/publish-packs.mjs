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
import { getServiceAccount, getGoogleAccessToken } from '../server/_firebaseAdmin.js'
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
  const result = await publishPacksWithAccess(readOnly, { only: only.length ? only : null, actor: 'publish-packs (dry run)' })
  console.log(JSON.stringify({ ...result, dryRun: true, wouldWrite: planned }, null, 1))
  process.exit(result.status >= 400 ? 1 : 0)
}

const result = await publishPacksWithAccess(access, { only: only.length ? only : null, actor: 'publish-packs workflow' })
console.log(JSON.stringify(result, null, 1))
if (result.status >= 400) process.exit(1)
