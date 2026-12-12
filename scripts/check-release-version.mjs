// The website's version line must describe the newest release, not a number someone remembered to bump.
// The code lives in iamahmedgamal/Rafeeq and the releases live in iamahmedgamal/Rafeeq-eg (see notes/repositories.md).
// Each release publishes android-release.json beside the APK at a public URL: no token, no api.github.com quota.
//
// Two rules, both from the parent:
//  1. A manifest that cannot be fetched never fails a build. Network error, 404, a moved path, an unreadable body:
//     carry on and say the version could not be checked. Publishing is how the app ships.
//  2. Only a manifest that answers and disagrees is a real mismatch, and then the build stops and prints both numbers.
//     Set RAFEEQ_ALLOW_STALE_VERSION=1, or commit a file named .release-gate-off, for an urgent publish.
// The manifest carries only the newest release, so this gate can say that the site is behind but not by how many.
//
// Released build and next versionCode are two different numbers, and public/version.json carries only the released one.
// 397 is the build on the release page: it exists, it has bytes, its sha256 is in the manifest beside it.
// 398 is the versionCode set in the repo for the next APK, so that the next build can install over what is on phones.
// If this file ever carries 398 before 398 exists, the app's own update check (utils/updater.js, which compares against
// the manifest at /api/account?action=android_release) offers every installed user an update to a build nobody can
// download, and the download fails in their hands. A stale line is merely wrong; a phantom update is wrong and
// actionable. Bump this file after the release exists, never before, and never to make this check pass.
// A version change touches four things, not one. public/version.json, package.json and the service worker cache name
// are the obvious three; the fourth is the generated licences page, whose footer prints the release number
// (`public/licences/index.html`). `licences:check` runs inside `prebuild`, so changing the number without running
// `node licences/build.mjs` fails the Cloudflare build — that is exactly how the 2.10.56 / 398 alignment broke
// `rafeeq-panel` on 1efe14c6 while the site deploy stayed green. Order for any bump: write the number, run
// `node licences/build.mjs`, then `licences:check` and `check:generated`.
import { readFileSync, existsSync } from 'node:fs'
import { DOWNLOAD_VERSION_SOURCE } from './install-meta.mjs'
export const MANIFEST_URL = 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/android-release.json'
export const parseVersion = v => { const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(v || '').trim()); return m ? [+m[1], +m[2], +m[3]] : null }
const cmp = (a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2])
// Pure decision, so it can be tested without a network.
export function compareRelease(site, manifest) {
  const s = parseVersion(site?.version), m = parseVersion(manifest?.version)
  if (!s || !m) return { state: 'unknown', reason: 'unreadable-version' }
  const order = cmp(s, m)
  const builds = [Number(site?.build), Number(manifest?.build)]
  const buildText = builds.every(Number.isInteger) ? ` (Build ${builds[0]} مقابل Build ${builds[1]})` : ''
  if (order > 0) return { state: 'ahead', site: site.version, manifest: manifest.version }
  if (order === 0) return { state: 'current', site: site.version, manifest: manifest.version }
  return { state: 'behind', site: site.version, manifest: manifest.version, message: `الموقع على v${site.version}${buildText}، وأحدث إصدار v${manifest.version}${buildText ? '' : ''}` }
}
export async function readManifest(fetcher = fetch) {
  try {
    const r = await fetcher(MANIFEST_URL, { signal: AbortSignal.timeout(8000) })
    if (!r.ok) return null
    const body = await r.json()
    return parseVersion(body?.version) ? body : null
  } catch { return null }
}
// The gate's decision, kept pure so it can be tested without a network. A site behind the release is
// the original defect: it hands over an old file under a new promise. A site ahead of the release is
// only honest while the download block takes its version from the release manifest - when it takes the
// site's own number instead, the page names a build nobody can download, which is what happened twice
// on 06/12/2026.
export function gateFails(verdict, downloadSource = DOWNLOAD_VERSION_SOURCE) {
  if (verdict?.state === 'behind') return true
  if (verdict?.state === 'ahead' && downloadSource !== 'release-manifest') return true
  return false
}
const off = () => process.env.RAFEEQ_ALLOW_STALE_VERSION === '1' || existsSync(new URL('../.release-gate-off', import.meta.url))
async function main() {
  const site = JSON.parse(readFileSync(new URL('../public/version.json', import.meta.url), 'utf8'))
  const manifest = await readManifest()
  if (!manifest) { console.log(`release version: تعذر التحقق من أحدث إصدار. الموقع على v${site.version} (Build ${site.build}).`); return 0 }
  const verdict = compareRelease(site, manifest)
  if (verdict.state === 'behind') {
    console.log(`release version: ${verdict.message}`)
    if (off()) { console.log('release version: البوابة متوقفة (RAFEEQ_ALLOW_STALE_VERSION أو .release-gate-off)، والبناء مكمل.'); return 0 }
    console.log('release version: الموقع متأخر عن أحدث إصدار. حدّث public/version.json أو أوقف البوابة للنشر الطارئ.')
    return 1
  }
  if (gateFails(verdict)) {
    console.log(`release version: الموقع على v${site.version}، وأحدث إصدار منشور v${manifest.version}، وبلوك التحميل بياخد رقمه من نسخة الموقع مش من الإصدار المنشور.`)
    if (off()) { console.log('release version: البوابة متوقفة (RAFEEQ_ALLOW_STALE_VERSION أو .release-gate-off)، والبناء مكمل.'); return 0 }
    console.log('release version: البوابة واقفة. خلّي بلوك التحميل ياخد رقمه من الإصدار المنشور.')
    return 1
  }
  console.log(`release version: v${site.version} (Build ${site.build}) — ${verdict.state === 'ahead' ? 'أحدث من آخر إصدار منشور، وبلوك التحميل بيسمّي الإصدار المنشور' : 'مطابق لأحدث إصدار'}.`)
  return 0
}
if (process.argv[1] && process.argv[1].endsWith('check-release-version.mjs')) process.exit(await main())
