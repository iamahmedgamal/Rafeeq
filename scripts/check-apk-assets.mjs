// A release is only shippable when the web bundle inside it is complete.
//
// cap copy happily copies whatever dist holds, so a dist that vite was still writing - or one whose build
// died halfway - becomes an APK with missing artwork and missing JS. Three builds shipped that way on
// 2026-12-08. This runs after vite build and before signing, and it fails the release instead.
//
// It runs twice: in prebuild with --skip-missing (a dist that is not there yet is not an error), and
// straight after vite build, where a short dist stops the build.
//
// The five folders the app cannot lose pages from are compared against the exact number of files they
// carry today, not against a floor: a missing service page or a missing school page is a broken screen,
// and a floor of 800 entries passed a dist that was 136 pages short on 2026-12-10.
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const dir = args.find(a => !a.startsWith('--')) || 'dist'
const skipMissing = args.includes('--skip-missing')
// The Play build prunes part of public/ on purpose, so it checks the same required entries without the floor.
const FLOOR = args.includes('--no-floor') ? 0 : 800
// Hosting files. Cloudflare Pages consumes them at deploy time and never serves them back, so a dist
// pulled from a Pages preview cannot carry them. Their absence is a warning, not a failed build.
const HOSTING_FILES = ['404.html', '_redirects', '_routes.json']
const REQUIRED_FILES = ['index.html', 'manifest.json', 'version.json']
const REQUIRED_DIRS = ['brand-logos', 'product-logos', 'rank-insignia', 'services', 'brand', 'transit', 'profile-starter']
// Measured on 2026-12-10 (build 431), brand-logos re-measured 2026-12-15 after the 32 Muse logos landed.
const EXPECTED_FILES = { services: 109, schools: 27, transit: 16, 'brand-logos': 166, 'product-logos': 116 }

const walk = (root, rel = '') => {
  let out = []
  for (const entry of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
    const next = rel ? path.join(rel, entry.name) : entry.name
    out.push({ path: next, isDir: entry.isDirectory() })
    if (entry.isDirectory()) out = out.concat(walk(root, next))
  }
  return out
}

if (!fs.existsSync(dir)) {
  if (skipMissing) {
    console.log(`check-apk-assets: ${dir} is not there yet, nothing to check`)
    process.exit(0)
  }
  console.error(`check-apk-assets: ${dir} does not exist. Run the build first.`)
  process.exit(1)
}

const walked = walk(dir)
const entries = walked.map(e => e.path)
const files = walked.filter(e => !e.isDir).map(e => e.path)
const problems = []
const warnings = []
if (FLOOR && entries.length < FLOOR) problems.push(`${dir} has ${entries.length} entries, expected at least ${FLOOR}`)
for (const name of REQUIRED_FILES) if (!entries.includes(name)) problems.push(`${name} is missing`)
for (const name of HOSTING_FILES) if (!entries.includes(name)) warnings.push(`${name} is not in ${dir} (hosting file, Pages serves it itself)`)
for (const name of REQUIRED_DIRS) {
  const inside = files.filter(f => f.startsWith(name + path.sep))
  if (!inside.length) problems.push(`${name}/ is missing or empty`)
}
const counts = {}
for (const [name, want] of Object.entries(EXPECTED_FILES)) {
  const have = files.filter(f => f.startsWith(name + path.sep)).length
  counts[name] = have
  // The Play bundle prunes part of public/ before this runs, so the exact counts only apply to the
  // direct-APK bundle.
  if (!args.includes('--no-floor') && have !== want) problems.push(`${name}/ has ${have} files, expected exactly ${want}`)
}
const js = files.filter(f => f.startsWith('assets' + path.sep) && f.endsWith('.js'))
if (!js.length) problems.push('assets/*.js is missing: the app bundle never finished writing')

const summary = Object.entries(counts).map(([name, have]) => `${name} ${have}/${EXPECTED_FILES[name]}`).join(', ')
console.log(`check-apk-assets: ${entries.length} entries, ${files.length} files, ${js.length} JS files`)
console.log(`check-apk-assets: ${summary}`)
for (const line of warnings) console.warn('check-apk-assets: warning: ' + line)
if (problems.length) {
  console.error('check-apk-assets: this dist must not be packaged or signed:')
  for (const line of problems) console.error('  - ' + line)
  process.exit(1)
}
console.log('check-apk-assets: ok')
