// A release is only shippable when the web bundle inside it is complete.
//
// cap copy happily copies whatever dist holds, so a dist that vite was still writing - or one whose build
// died halfway - becomes an APK with missing artwork and missing JS. Three builds shipped that way on
// 2026-12-08. This runs after the build and before signing, and it fails the release instead.
import fs from 'node:fs'
import path from 'node:path'

const dir = process.argv[2] || 'dist'
// The Play build prunes part of public/ on purpose, so it checks the same required entries without the floor.
const FLOOR = process.argv.includes('--no-floor') ? 0 : 800
const REQUIRED_DIRS = ['brand-logos', 'product-logos', 'rank-insignia', 'services', 'brand', 'transit', 'profile-starter']
const REQUIRED_FILES = ['index.html', '404.html', '_redirects', '_routes.json', 'manifest.json', 'version.json']

const walk = (root, rel = '') => {
  let out = []
  for (const entry of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
    const next = rel ? path.join(rel, entry.name) : entry.name
    out.push(next)
    if (entry.isDirectory()) out = out.concat(walk(root, next))
  }
  return out
}

if (!fs.existsSync(dir)) {
  console.error(`check-apk-assets: ${dir} does not exist. Run the build first.`)
  process.exit(1)
}

const entries = walk(dir)
const problems = []
if (FLOOR && entries.length < FLOOR) problems.push(`${dir} has ${entries.length} entries, expected at least ${FLOOR}`)
for (const name of REQUIRED_FILES) if (!entries.includes(name)) problems.push(`${name} is missing`)
for (const name of REQUIRED_DIRS) {
  const files = entries.filter(e => e.startsWith(name + path.sep))
  if (!files.length) problems.push(`${name}/ is missing or empty`)
}
const js = entries.filter(e => e.startsWith('assets' + path.sep) && e.endsWith('.js'))
if (!js.length) problems.push('assets/*.js is missing: the app bundle never finished writing')

console.log(`check-apk-assets: ${entries.length} entries, ${js.length} JS files, ${REQUIRED_DIRS.length} asset dirs checked`)
if (problems.length) {
  console.error('check-apk-assets: this dist must not be packaged or signed:')
  for (const line of problems) console.error('  - ' + line)
  process.exit(1)
}
console.log('check-apk-assets: ok')
