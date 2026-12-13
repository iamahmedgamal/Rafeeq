import { resolve } from 'node:path'
// The host answers /version.json with the file that shipped in dist. That file carried the release version and the
// Android build number and nothing about the code, so after a deploy that changed the code it still answered the same
// thing - which reads as "nothing shipped". This writes the commit and the build time into the served copy.
// `build` is left exactly as the release set it: the in-app update check compares it with the installed build.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// One source for the release number: public/version.json. The Pages project's environment once pinned
// VITE_ANDROID_RELEASE_VERSION / _BUILD, and a stale pin silently outranked the file on main - the deploy shipped
// new code (a new webSha) while /version.json kept naming the old build, which reads as "nothing shipped". The
// only build that may name a different number is the Play/APK flavour, and it says so with PLAY_VERSION_*.
export function resolveWebVersion({ defaults = {}, env = {}, playFlavour = false } = {}) {
  const playName = playFlavour && typeof env.PLAY_VERSION_NAME === 'string' ? env.PLAY_VERSION_NAME : ''
  const playCode = playFlavour ? Number(env.PLAY_VERSION_CODE) : NaN
  return {
    version: playName || (typeof defaults.version === 'string' ? defaults.version : ''),
    build: Number.isFinite(playCode) && playCode > 0 ? playCode : Number(defaults.build || 0),
    // Named rather than silent: if the environment disagrees with the file, whoever reads the build log can see it.
    ignored: !playFlavour && (env.VITE_ANDROID_RELEASE_VERSION || env.VITE_ANDROID_RELEASE_BUILD)
      ? { version: env.VITE_ANDROID_RELEASE_VERSION || '', build: env.VITE_ANDROID_RELEASE_BUILD || '' }
      : null,
  }
}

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
