#!/usr/bin/env node
// The build gate: a push that changes nothing the site is built from should not spend a build.
//
// Three Cloudflare Pages projects build this repository, all with `npm run build` and the same tree. A commit that
// only touches docs, tests, workflows or the native app therefore cost three full builds and held the queue - a
// 36-minute build on 19 December took the free tier's whole allowance and blocked publishing for 16 minutes.
//
// This gate lives in the build script, not in the project settings: `docs/DASHBOARD_DEPLOY_RULE.md` rule 3 forbids
// changing the Cloudflare projects to avoid that, and the owner repeated it on 20 December. So Cloudflare still starts
// the build; it finishes in seconds instead of minutes.
//
// It is deliberately one-sided. Every uncertainty builds:
//   - no commit, no branch, not on Cloudflare          -> build
//   - no previous build to compare against             -> build
//   - the file list is missing or truncated            -> build
//   - the network is down, or GitHub answers with an error -> build
//   - a single changed file is not on the ignore list  -> build
//
// When it does skip, it exits 1: see the note at the end of main().
// A build that was not needed costs a few minutes. A build that was skipped when it was needed leaves the site on an
// old bundle, which is the failure the whole deploy rule exists to prevent.

import { execFileSync, spawnSync } from 'node:child_process'

/** Paths that no part of `npm run build` reads. Everything else is an input. */
export const IGNORED_PREFIXES = Object.freeze(['docs/', 'tests/', '.github/', 'app/', '.claude/'])

/** Root files the build does not read. */
export const IGNORED_FILES = Object.freeze(['.gitignore', '.editorconfig', '.gitattributes', 'CLAUDE.md'])

/** GitHub's compare API stops listing files past this count; a truncated list is not a decision. */
export const MAX_LISTED_FILES = 300

export function isIgnored(path) {
  const name = String(path || '')
  if (!name) return false
  if (IGNORED_FILES.includes(name)) return true
  if (IGNORED_PREFIXES.some(prefix => name.startsWith(prefix))) return true
  // A markdown file at the root or in docs is documentation. Markdown inside public/ or src/ is served, so it counts.
  if (name.endsWith('.md') && !name.startsWith('public/') && !name.startsWith('src/')) return true
  return false
}

/**
 * The files among `files` that a build reads.
 *
 * Next to `isIgnored` on purpose: `deploy check` kept its own copy of the ignore rule and drifted from it, so a docs
 * commit read as "1 file(s) the build reads" on 28 Dec 2026. Anything that asks "would a build read this?" asks here.
 */
export const buildInputs = (files = []) => (Array.isArray(files) ? files : []).filter(file => !isIgnored(file))

/**
 * The decision, with no network and no git: given the files that changed since the last build, should this build run?
 * `files === null` means the list could not be read, which is not the same as "nothing changed".
 */
export function decide({ files, onCloudflare = false, force = false, truncated = false } = {}) {
  if (force) return { build: true, reason: 'forced' }
  if (!onCloudflare) return { build: true, reason: 'not-a-cloudflare-build' }
  if (!Array.isArray(files)) return { build: true, reason: 'no-file-list' }
  if (truncated || files.length >= MAX_LISTED_FILES) return { build: true, reason: 'file-list-truncated' }
  if (!files.length) return { build: true, reason: 'no-files-to-compare' }
  const inputs = files.filter(file => !isIgnored(file))
  if (inputs.length) return { build: true, reason: `input-changed:${inputs[0]}`, inputs }
  return { build: false, reason: `no-input-changed:${files.length}-file(s)`, files }
}

const log = message => console.log(`[build-gate] ${message}`)

/** The project host a deployment belongs to, from the deployment URL Cloudflare sets. */
export function projectHost(deploymentUrl) {
  const text = String(deploymentUrl || '')
  const match = text.match(/^https?:\/\/(?:[a-z0-9-]+\.)?([a-z0-9-]+)\.pages\.dev/i)
  return match ? match[1].toLowerCase() : ''
}

async function getJson(url) {
  const response = await fetch(url, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'rafeeq-build-gate' } })
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
  return response.json()
}

/** The files that changed between the last deployed commit and this one, or null when that cannot be known. */
async function changedFiles({ repo, builtSha, headSha }) {
  if (!builtSha || !headSha) return null
  if (builtSha === headSha) return []
  const compare = await getJson(`https://api.github.com/repos/${repo}/compare/${builtSha}...${headSha}`)
  if (!Array.isArray(compare?.files)) return null
  const files = compare.files.map(entry => String(entry.filename || '')).filter(Boolean)
  return { files, truncated: files.length >= MAX_LISTED_FILES || Number(compare.total_commits) > 250 }
}

async function main() {
  const args = new Set(process.argv.slice(2))
  const env = process.env
  const onCloudflare = Boolean(env.CF_PAGES || env.CF_PAGES_COMMIT_SHA)
  const headSha = env.CF_PAGES_COMMIT_SHA || ''
  const host = projectHost(env.CF_PAGES_URL)

  if (!onCloudflare) {
    log('not a Cloudflare build, running the full build')
    return runFullBuild()
  }

  let builtSha = ''
  try {
    if (host) {
      const info = await getJson(`https://${host}.pages.dev/build-info.json`)
      builtSha = String(info?.sha || '')
      log(`last build on ${host}: ${builtSha.slice(0, 8) || 'none'}`)
    }
  } catch (error) {
    log(`could not read the last build (${error.message}), building`)
    return runFullBuild()
  }

  let changed = null
  try {
    changed = await changedFiles({ repo: env.RFQ_REPO || 'iamahmedgamal/Rafeeq', builtSha, headSha })
  } catch (error) {
    log(`could not read the changed files (${error.message}), building`)
    return runFullBuild()
  }

  const decision = decide({
    files: changed ? changed.files : null,
    truncated: Boolean(changed?.truncated),
    onCloudflare,
    force: args.has('--force') || env.RFQ_BUILD_GATE === 'off',
  })
  log(`decision: ${decision.build ? 'build' : 'skip'} (${decision.reason})`)
  if (decision.build) return runFullBuild()
  // Deliberately a failed build, not a successful empty one. A build that exits 0 without producing `dist/` either
  // fails the deployment anyway or publishes nothing, and one of those outcomes is the site going down for a commit
  // that changed no code. Failing here is unambiguous: the deployment is red, production keeps the build it has, and
  // the queue is free in seconds (main, 20 Dec 2026).
  log('nothing the site is built from changed: ending the build without one (exit 1, production unchanged)')
  return 1
}

function runFullBuild() {
  const result = spawnSync('npm', ['run', 'build:full'], { stdio: 'inherit', shell: false })
  if (result.error) {
    console.error(`[build-gate] could not run the build: ${result.error.message}`)
    return 1
  }
  return result.status ?? 1
}

// Only run when invoked as a script: the tests import the decision above without starting a build.
if (process.argv[1] && process.argv[1].endsWith('build-gate.mjs')) {
  main().then(code => process.exit(code)).catch(error => {
    console.error(`[build-gate] ${error?.stack || error}`)
    // A gate that fails open would skip a build it could not justify. It fails closed: the build runs.
    runFullBuild().then(fallback => process.exit(fallback)).catch(() => process.exit(1))
  })
}
