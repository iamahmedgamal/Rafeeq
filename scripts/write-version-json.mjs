// The web stamp the site serves at /version.json: the app build a browser compares itself against. It was a file a
// person edited - after build 531 was published it still said 493, so a web copy would have offered an update to a build
// it already had. It is written from the release receipt now, by the same workflow that writes settings/app, so the two
// cannot name different builds.
//
// Only the fields the receipt owns are touched: the notes are editorial copy a person writes, and `bundleUrl` and
// anything else the file carries stay as they are.
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const VERSION_JSON = fileURLToPath(new URL('../public/version.json', import.meta.url))
const PACKAGE_JSON = fileURLToPath(new URL('../package.json', import.meta.url))
const SW_JS = fileURLToPath(new URL('../public/sw.js', import.meta.url))
const UPDATER_JS = fileURLToPath(new URL('../src/utils/updater.js', import.meta.url))

// The build number lives in four files, and the suite refuses a tree where they disagree. Moving one of them from the
// receipt and leaving the other three behind is the drift that made /version.json say 493 after 531 shipped, so the
// writer moves all four together and regenerates the licences page that prints the same number.
export function stampEverywhere(build, { read = readFileSync, write = writeFileSync } = {}) {
  const n = Number(build)
  if (!Number.isSafeInteger(n) || n <= 0) throw new Error('build is not a positive integer')
  const changes = []
  const pkg = JSON.parse(read(PACKAGE_JSON, 'utf8'))
  if (Number(pkg.buildNumber) !== n) { pkg.buildNumber = n; write(PACKAGE_JSON, JSON.stringify(pkg, null, 2) + '\n'); changes.push('package.json') }
  const sw = read(SW_JS, 'utf8')
  const swNext = sw.replace(/rafeeq-v2_\d+-app/, `rafeeq-v2_${n}-app`)
  if (swNext !== sw) { write(SW_JS, swNext); changes.push('public/sw.js') }
  const up = read(UPDATER_JS, 'utf8')
  const upNext = up.replace(/(VITE_RAFEEQ_WEB_BUILD\?\.build \|\| )\d+/, `$1${n}`)
  if (upNext !== up) { write(UPDATER_JS, upNext); changes.push('src/utils/updater.js') }
  return changes
}

/** The receipt's fields as /version.json states them, over whatever the file already says. */
export function versionJsonFromReceipt(base, receipt) {
  const out = { ...(base && typeof base === 'object' ? base : {}) }
  if (typeof receipt?.version === 'string' && /^\d+\.\d+\.\d+$/.test(receipt.version)) out.version = receipt.version
  if (Number.isSafeInteger(Number(receipt?.build)) && Number(receipt.build) > 0) out.build = Number(receipt.build)
  if (/^https:\/\/github\.com\//.test(String(receipt?.apkUrl || ''))) out.apkUrl = receipt.apkUrl
  return out
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href
if (isMain) {
  const receiptPath = process.argv[2]
  if (!receiptPath) {
    console.error('usage: node scripts/write-version-json.mjs <android-release.json>')
    process.exit(2)
  }
  const receipt = JSON.parse(readFileSync(receiptPath, 'utf8'))
  const before = JSON.parse(readFileSync(VERSION_JSON, 'utf8'))
  const after = versionJsonFromReceipt(before, receipt)
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    writeFileSync(VERSION_JSON, JSON.stringify(after, null, 2) + '\n')
    console.log('version.json now names build ' + after.build + ' (was ' + before.build + ')')
  } else {
    console.log('version.json already names build ' + after.build)
  }
  // Run every time, not only when version.json moved: the four files can disagree even when this one is already right,
  // and that disagreement is what the suite refuses.
  const moved = stampEverywhere(after.build)
  console.log(moved.length ? 'moved with it: ' + moved.join(', ') : 'the other three files already name this build')
  if (moved.length) execFileSync('node', ['licences/build.mjs'], { stdio: 'inherit' })
}
