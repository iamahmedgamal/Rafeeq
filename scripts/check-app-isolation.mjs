// App isolation check: the build fails if one app's section can reach another app's data.
//
// The dashboard puts five separate products behind one frame. Each one has its own database, its own auth project
// and its own staff grants, so a single shared query or a single stray import is how their data starts mixing. This
// script walks the shell's own source and refuses the import that would do it, before anything is built or deployed.
//
// The rules, all of them enforced here rather than trusted to review:
//   1. A section (src/shell/sections/<app>/) may import: its own folder, the shell's shared presentation
//      (src/shell/ui/, src/shell/apps.js, src/shell/useShellRoute.js, src/shell/look.js), and its OWN state record.
//      Rafeeq's section may also import what is outside src/shell: that is Rafeeq's own app and console.
//   2. A state record (src/shell/state/<app>.js) imports nothing at all. It is a written record of what an app is,
//      not a query.
//   3. Shell chrome (src/shell/*.js, src/shell/*.jsx at the top level) imports no app's state record, no app's
//      section, no Firebase client and no src/data module. The frame holds no data.
//   4. No file may import another app's state record, section folder or data client.
//   5. No shell file imports Firebase except the Rafeeq console, which is the existing dashboard and already has it.
//
// Usage: node scripts/check-app-isolation.mjs [--json]
// Exit codes: 0 clean, 1 at least one violation, 2 the check could not run (a missing directory is a failure too:
// a check that silently finds nothing to check is not a pass).
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { join, relative, resolve, dirname } from 'node:path'

const ROOT = resolve(new URL('..', import.meta.url).pathname)
const SHELL = join(ROOT, 'src/shell')
const APPS = ['rafeeq', 'tellmetoo', 'cvlineo', 'readvoxa', 'kaffini']

const problems = []
const fail = (file, message) => problems.push(`${relative(ROOT, file)}: ${message}`)

function walk(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap(name => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? walk(full) : /\.(jsx?|mjs)$/.test(name) ? [full] : []
  })
}

// A specifier is either relative (resolved against the importing file) or a bare package name.
function resolveSpecifier(from, spec) {
  if (!spec.startsWith('.')) return null
  const base = resolve(dirname(from), spec)
  for (const candidate of [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`, `${base}/index.jsx`]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return base
}

// Static imports, re-exports and dynamic import() all count: a lazy section is still an import.
function importsOf(source) {
  const found = new Set()
  const patterns = [
    /import\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g,
    /export\s+[^'"]*?\s+from\s+['"]([^'"]+)['"]/g,
    /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ]
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) found.add(match[1])
  }
  return [...found]
}

const appOfPath = file => {
  const rel = relative(SHELL, file).replace(/\\/g, '/')
  const sectionMatch = /^sections\/([^/]+)\//.exec(rel)
  if (sectionMatch) return sectionMatch[1]
  const stateMatch = /^state\/([^/]+)\.js$/.exec(rel)
  if (stateMatch) return stateMatch[1]
  const dataMatch = /^data\/([^/]+)\//.exec(rel)
  if (dataMatch) return dataMatch[1]
  return null
}

if (!existsSync(SHELL)) {
  console.error('APP ISOLATION CHECK FAILED: src/shell does not exist, so there was nothing to check.')
  process.exit(2)
}

const files = walk(SHELL)
if (!files.length) {
  console.error('APP ISOLATION CHECK FAILED: no source files under src/shell.')
  process.exit(2)
}

for (const app of APPS) {
  if (!existsSync(join(SHELL, 'sections', app))) {
    console.error(`APP ISOLATION CHECK FAILED: the ${app} section folder is missing. A section that does not exist cannot be isolated.`)
    process.exit(2)
  }
  if (!existsSync(join(SHELL, 'state', `${app}.js`)) && app !== 'rafeeq') {
    console.error(`APP ISOLATION CHECK FAILED: src/shell/state/${app}.js is missing.`)
    process.exit(2)
  }
}

for (const file of files) {
  const source = readFileSync(file, 'utf8')
  const owner = appOfPath(file)
  const rel = relative(SHELL, file).replace(/\\/g, '/')
  const isTopLevelChrome = !rel.includes('/')

  for (const spec of importsOf(source)) {
    const target = resolveSpecifier(file, spec)
    const targetRel = target ? relative(SHELL, target).replace(/\\/g, '/') : ''

    // Rule 2: a state record is a written record, not a query.
    if (rel.startsWith('state/') && spec.startsWith('.')) {
      fail(file, `a state record imports "${spec}" — state records import nothing`)
      continue
    }

    // Rule 5: Firebase belongs to the console that already had it.
    const isFirebase = spec.startsWith('firebase/') || spec === '../firebase' || spec === '../../firebase' || spec === '../../../firebase'
    if (isFirebase && !rel.startsWith('sections/rafeeq/')) {
      fail(file, `imports Firebase ("${spec}") outside the Rafeeq console`)
    }

    if (!spec.startsWith('.')) continue

    // Rule 3: the frame holds no data and no app's record. Mounting a section is the frame's whole job, so
    // sections/ is the one thing it may reach — a section, never that section's state record or data client.
    if (isTopLevelChrome && (targetRel.startsWith('state/') || targetRel.startsWith('data/'))) {
      fail(file, `the shell frame imports an app's own module ("${spec}")`)
      continue
    }

    // Rule 4: never another app's state record, section folder or data client.
    const targetApp = targetRel ? appOfPath(target) : null
    if (targetApp && owner && targetApp !== owner) {
      fail(file, `imports "${spec}" which belongs to ${targetApp}, not ${owner}`)
      continue
    }
    if (targetApp && !owner && targetRel.startsWith('state/')) {
      fail(file, `imports "${spec}" — an app's state record, from outside any app section`)
      continue
    }

    // Rule 1: a section may reach its own folder, the shared presentation, and its own record. Nothing else.
    if (rel.startsWith('sections/')) {
      const allowed =
        targetRel.startsWith(`sections/${owner}/`) ||
        targetRel.startsWith('ui/') ||
        targetRel === 'apps.js' ||
        targetRel === 'useShellRoute.js' ||
        targetRel === 'look.js' ||
        targetRel === 'state/' + `${owner}.js` ||
        (owner === 'rafeeq' && targetRel.startsWith('../'))
      if (!allowed) {
        fail(file, `imports "${spec}" which a section is not allowed to reach (${targetRel || 'unresolved'})`)
      }
    }
  }
}

const report = { checked: files.length, apps: APPS, problems }
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 2))
} else if (problems.length) {
  console.error(`APP ISOLATION CHECK FAILED: ${problems.length} problem(s) in ${files.length} files`)
  for (const problem of problems) console.error(`  - ${problem}`)
} else {
  console.log(`App isolation OK: ${files.length} shell files, ${APPS.length} apps, every import stays inside its own app.`)
}
process.exit(problems.length ? 1 : 0)
