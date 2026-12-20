// A deploy that landed and nobody sees is not a deploy. build-info.json can name the new bundle while the HTML a
// browser actually receives still points at the previous one - the service worker answering the navigation from its
// own cache did exactly that twice on 20 Dec 2026, and a cache-busting query did not help. So the shell the browser
// gets and the build the site claims are compared here, by name, and a disagreement fails loudly with both names.
//
// Usage: node scripts/check-panel-shell.mjs [base]
//   base defaults to the dashboard (https://rafeeq-panel.pages.dev); pass another origin to check that one instead.
//
// Exit codes: 0 the shell points at the published bundle; 1 anything else - a shell naming another bundle, a shell
// naming none or several, or a page that would not load. "Could not check" is a failure, never a quiet pass.
const DEFAULT_BASE = 'https://rafeeq-panel.pages.dev'

// One answer for both callers (this CLI and check-deploy): the shell must name exactly the published main bundle.
export function compareShell(html, mainAsset) {
  const wanted = String(mainAsset || '').replace(/^\//, '')
  const named = [...new Set([...String(html || '').matchAll(/\/assets\/index-[A-Za-z0-9_-]+\.js/g)].map(m => m[0].slice(1)))]
  const ok = !!wanted && named.length === 1 && named[0] === wanted
  return { ok, named, wanted }
}

// Imported by check-deploy for compareShell; the CLI below runs only when this file is the entry point.
const asEntry = process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('scripts/check-panel-shell.mjs')
if (asEntry) {
  const base = (process.argv[2] || DEFAULT_BASE).replace(/\/+$/, '')
  const get = path => fetch(new URL(path, base), { signal: AbortSignal.timeout(20000), cache: 'no-store' })

  const fail = message => {
    console.error(`PANEL SHELL CHECK FAILED: ${message}`)
    process.exit(1)
  }

  const started = Date.now()
  const infoResponse = await get('/build-info.json').catch(error => fail(`build-info.json unreachable: ${error.message}`))
  if (!infoResponse.ok) fail(`build-info.json: HTTP ${infoResponse.status}`)
  const info = await infoResponse.json().catch(() => fail('build-info.json: not JSON'))
  const main = info.assetsHash?.main
  if (!main) fail('build-info.json carries no assetsHash.main, so there is nothing to compare the shell against')

  const shellResponse = await get('/').catch(error => fail(`shell unreachable: ${error.message}`))
  if (!shellResponse.ok) fail(`shell: HTTP ${shellResponse.status}`)
  const html = await shellResponse.text()

  const { ok, named } = compareShell(html, main)
  if (!ok) {
    fail(
      `the shell names ${named.length ? named.join(', ') : '(no index-*.js at all)'} but build-info.json names ` +
        `${String(main).replace(/^\//, '')} - a browser opening ${base} would load the older bundle`
    )
  }

  const asset = await get('/' + String(main).replace(/^\//, '')).catch(error => fail(`main bundle unreachable: ${error.message}`))
  if (!asset.ok) fail(`main bundle ${main}: HTTP ${asset.status}`)
  const bytes = (await asset.arrayBuffer()).byteLength

  console.log(`base              : ${base}`)
  console.log(`build sha         : ${info.sha}`)
  console.log(`shell names       : ${named[0]}`)
  console.log(`build-info names  : ${String(main).replace(/^\//, '')}`)
  console.log(`main bundle       : HTTP ${asset.status}, ${bytes} bytes`)
  console.log(`took              : ${((Date.now() - started) / 1000).toFixed(1)}s`)
}
