// The install page prints the APK's sha256 to whoever is about to download it. That number came from
// android-release.json - the release pipeline's own manifest - and nothing checked it against the file a visitor
// actually gets. A stale or mistyped manifest publishes a wrong fingerprint for the file someone is installing, which
// is the same family as a sha256 taken from another copy: a number that describes something other than what it sits
// beside (Ahmed, 20 Dec 2026).
//
// This is the check. It reads the manifest, downloads the published asset once, hashes the bytes as they arrive and
// compares. It runs in the verification round, not on every build: the download is the whole cost.
//
// Usage: node scripts/check-apk-hash.mjs [--tag v2.11.1] [--keep <path>]
//   --tag   check a specific release instead of the latest
//   --keep  write the downloaded APK here (for a manual look) instead of discarding it
//
// Exit codes: 0 the published hash matches the published file; 1 anything else - a mismatch, a missing manifest, a
// missing hash, or a download that did not finish. "Could not check" is a failure, never a quiet pass.
import { createHash } from 'node:crypto'
import { createWriteStream, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const REPO = 'iamahmedgamal/Rafeeq-eg'
const API = `https://api.github.com/repos/${REPO}/releases`
const APK = 'rafeeq.apk'
const MANIFEST = 'android-release.json'

const arg = name => {
  const at = process.argv.indexOf(`--${name}`)
  return at > -1 && process.argv[at + 1] ? process.argv[at + 1] : ''
}

const fail = message => {
  console.error(`APK HASH CHECK FAILED: ${message}`)
  process.exit(1)
}

const tag = arg('tag')
const url = tag ? `${API}/tags/${tag}` : `${API}/latest`
const headers = { accept: 'application/vnd.github+json', 'user-agent': 'rafeeq-apk-hash-check' }

const started = Date.now()
let release
try {
  const res = await fetch(url, { headers })
  if (!res.ok) fail(`${url} answered ${res.status}`)
  release = await res.json()
} catch (error) {
  fail(`could not read the release: ${error.message}`)
}

const assets = Array.isArray(release?.assets) ? release.assets : []
const apk = assets.find(a => a?.name === APK)
const manifest = assets.find(a => a?.name === MANIFEST)
if (!apk?.browser_download_url) fail(`${release?.tag_name || url} has no ${APK} asset`)
if (!manifest?.browser_download_url) fail(`${release?.tag_name || url} has no ${MANIFEST}, so there is no hash to check`)

let declared = ''
try {
  const res = await fetch(manifest.browser_download_url, { headers: { accept: 'application/json' } })
  if (!res.ok) fail(`${MANIFEST} answered ${res.status}`)
  const info = await res.json()
  declared = String(info?.apkSha256 || '').toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(declared)) fail(`${MANIFEST} carries no usable apkSha256 (got «${declared}»)`)
} catch (error) {
  fail(`could not read ${MANIFEST}: ${error.message}`)
}

// Downloaded once, hashed while it streams: the file is tens of megabytes, and holding it in memory to hash it is
// memory the build does not need to spend.
const keep = arg('keep')
const dir = keep ? '' : mkdtempSync(path.join(tmpdir(), 'rafeeq-apk-'))
const target = keep || path.join(dir, APK)
const hash = createHash('sha256')
let bytes = 0
try {
  const res = await fetch(apk.browser_download_url, { headers: { 'user-agent': 'rafeeq-apk-hash-check' }, redirect: 'follow' })
  if (!res.ok) fail(`${APK} answered ${res.status}`)
  const out = keep ? createWriteStream(keep) : null
  for await (const chunk of res.body) {
    hash.update(chunk)
    bytes += chunk.length
    if (out) out.write(chunk)
  }
  if (out) await new Promise(resolve => out.end(resolve))
} catch (error) {
  fail(`could not download ${APK}: ${error.message}`)
} finally {
  if (dir) rmSync(dir, { recursive: true, force: true })
}

const actual = hash.digest('hex')
const seconds = ((Date.now() - started) / 1000).toFixed(1)
if (apk.size && bytes !== Number(apk.size)) fail(`${APK} is ${bytes} bytes and the release says ${apk.size}`)
if (actual !== declared) fail(`${APK} is ${actual} and ${MANIFEST} says ${declared} (${release.tag_name})`)

console.log(`apk hash ok ${release.tag_name}: ${actual.slice(0, 16)}… (${bytes} bytes, downloaded and hashed in ${seconds}s)`)
