// The publishing build writes its own number into the three files that carry one, so the repo describes the artifact
// that exists instead of a number somebody typed. It reads the release plan that produced the APK (version, build) and
// rewrites public/version.json, package.json and the service-worker cache name. It never moves backwards: a plan whose
// number is below what the files already say is refused rather than written, because that would advertise an older
// build than the one that just shipped.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const semver = /^\d+\.\d+\.\d+$/

export function versionFiles({ version, build }, files) {
  if (!semver.test(String(version || ''))) throw new Error('release plan has no semver version')
  if (!Number.isSafeInteger(build) || build <= 0) throw new Error('release plan has no positive build')
  const cache = `rafeeq-v2_${build}-app`
  const versionJson = { ...files.versionJson, version, build }
  const pkg = { ...files.packageJson, version }
  let sw = files.sw
  const current = sw.match(/const APP_CACHE = '([^']*)'/)
  if (!current) throw new Error('service worker has no APP_CACHE to update')
  const previous = current[1]
  sw = sw.replace(current[0], `const APP_CACHE = '${cache}'`)
  if (previous !== cache && !new RegExp(`'${previous}'`).test(sw.split('\n')[2] || '')) {
    // The old cache name must stay in the purge list, or every install keeps the previous bundle forever.
    sw = sw.replace(/const LEGACY_APP_CACHES = \[/, `const LEGACY_APP_CACHES = ['${previous}', `)
  }
  return {
    versionJson: JSON.stringify(versionJson, null, 2) + '\n',
    packageJson: JSON.stringify(pkg, null, 2) + '\n',
    sw,
  }
}

function main() {
  const planPath = process.argv[2]
  if (!planPath || !existsSync(planPath)) throw new Error('usage: write-release-version.mjs <android-plan.json>')
  const plan = JSON.parse(readFileSync(planPath, 'utf8'))
  const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
  const files = {
    versionJson: JSON.parse(readFileSync(path.join(root, 'public/version.json'), 'utf8')),
    packageJson: JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')),
    sw: readFileSync(path.join(root, 'public/sw.js'), 'utf8'),
  }
  const current = Number(files.versionJson.build || 0)
  if (Number(plan.build) < current) {
    throw new Error(`refusing to move the repo backwards: plan build ${plan.build} is below ${current}`)
  }
  const next = versionFiles(plan, files)
  writeFileSync(path.join(root, 'public/version.json'), next.versionJson)
  writeFileSync(path.join(root, 'package.json'), next.packageJson)
  writeFileSync(path.join(root, 'public/sw.js'), next.sw)
  console.log(`wrote ${plan.version} / ${plan.build} into version.json, package.json and sw.js`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
