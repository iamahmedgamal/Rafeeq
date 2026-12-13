import { resolve } from 'node:path'
// The host answers /version.json with the file that shipped in dist. That file carried the release version and the
// Android build number and nothing about the code, so after a deploy that changed the code it still answered the same
// thing - which reads as "nothing shipped". This writes the commit and the build time into the served copy.
// `build` is left exactly as the release set it: the in-app update check compares it with the installed build.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function webVersionJson(base, webBuild, now = new Date()) {
  const out = { ...(base && typeof base === 'object' ? base : {}) }
  if (webBuild && webBuild.version) out.version = webBuild.version
  if (webBuild && webBuild.build != null) out.build = webBuild.build
  out.webSha = webBuild && webBuild.sha ? webBuild.sha : ''
  out.webBuiltAt = now.toISOString()
  return out
}

// A build plugin, so every build stamps the copy it ships and nobody has to remember to run it.
export function webBuildStamp({ defaults, webBuild, root = process.cwd() } = {}) {
  let output = join(root, 'dist')
  return {
    name: 'rafeeq-web-build-stamp',
    configResolved(config) { output = resolve(config.root, config.build.outDir) },
    closeBundle() {
      const out = join(output, 'version.json')
      if (!existsSync(out)) return
      const base = defaults || JSON.parse(readFileSync(out, 'utf8'))
      writeFileSync(out, JSON.stringify(webVersionJson(base, webBuild), null, 2) + '\n')
    },
  }
}
