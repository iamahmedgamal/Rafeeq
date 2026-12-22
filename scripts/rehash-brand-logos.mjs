#!/usr/bin/env node
/**
 * rehash-brand-logos.mjs — re-measures the brand-logo records against the files on disk.
 *
 * Two records claim what the artwork is:
 *   1. docs/data/brand-logos-2026-12-20.tsv — the manifest, with each file's byte size and sha256.
 *   2. src/data/brandLogos*.js — the registries, with originalSha256 (bytes as retrieved) and displaySha256 (bytes
 *      shipped), plus a one-line transformation note.
 *
 * Why it exists: the 20 Dec batch was saved at full resolution and a handful of files ran from 100KB to 900KB for a
 * mark drawn at 40px in the app. Those files were re-encoded smaller (same artwork, fewer pixels), which changes the
 * bytes and the hash of what ships. Editing the hashes by hand would be a lie about what was verified; measuring them
 * again from disk is the same check the records already claim, run again after the files changed.
 *
 * The original hash is never touched: the file as retrieved is still the file as retrieved. What changes is the
 * display hash, and the transformation note that sits next to it, which has to stop saying "stored in its original
 * format and size" once that is no longer true.
 *
 * Usage: node scripts/rehash-brand-logos.mjs [--check]
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MANIFEST = 'docs/data/brand-logos-2026-12-20.tsv'
const DIR = 'public/brand-logos'
const REGISTRIES = [
  'src/data/brandLogos.js',
  'src/data/brandLogosBatch2.js',
  'src/data/brandLogosBatch3.js',
  'src/data/brandLogosCommons.js',
  'src/data/brandLogosCompanies.js',
  'src/data/brandLogosFirstParty.js',
  'src/data/brandLogosMuse.js',
]
const RESCALED = 're-encoded smaller for page weight; artwork unchanged, original bytes at originalSha256'
const RESCALED_SHORT = 're-encoded smaller for page weight; artwork unchanged'
const check = process.argv.includes('--check')

const digestOf = file => createHash('sha256').update(readFileSync(file)).digest('hex')
const headDigest = name => {
  try {
    return createHash('sha256').update(execFileSync('git', ['show', `HEAD:${DIR}/${name}`], { cwd: root, maxBuffer: 1 << 28 })).digest('hex')
  } catch { return null }
}
const onDisk = new Map()
for (const name of readdirSync(path.join(root, DIR))) {
  if (name.endsWith('.json')) continue
  onDisk.set(name, digestOf(path.join(root, DIR, name)))
}

// 1. the manifest: byte size and sha256 per row
const text = readFileSync(path.join(root, MANIFEST), 'utf8')
const [header, ...lines] = text.trim().split('\n')
const columns = header.split('\t')
const iFile = columns.indexOf('file')
const iBytes = columns.indexOf('bytes')
const iSha = columns.indexOf('sha256')
if (iFile < 0 || iBytes < 0 || iSha < 0) throw new Error('manifest is missing file/bytes/sha256 columns')

const manifestChanges = []
const rows = lines.map(line => {
  const cells = line.split('\t')
  const file = path.join(root, DIR, cells[iFile])
  if (!existsSync(file)) throw new Error(`${cells[iFile]} is in the manifest but not on disk`)
  const bytes = readFileSync(file)
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  if (cells[iBytes] !== String(bytes.length) || cells[iSha] !== sha256) {
    manifestChanges.push(`${cells[iFile]}: ${cells[iBytes]} -> ${bytes.length} bytes`)
    cells[iBytes] = String(bytes.length)
    cells[iSha] = sha256
  }
  return cells.join('\t')
})
const nextManifest = [header, ...rows].join('\n') + '\n'

// 2. the registries: displaySha256 and the transformation note, per entry that points at a file on disk
const registryChanges = []
const staleRecords = []
const nextRegistries = new Map()
for (const rel of REGISTRIES) {
  const file = path.join(root, rel)
  if (!existsSync(file)) continue
  const before = readFileSync(file, 'utf8')
  let after = before
  // Each entry names its file on a "src" line; displaySha256 follows it inside the same entry, so the file a hash
  // describes is the nearest "src" path before it. Pair entries carry srcLight/srcDark as well, and their display hash
  // describes src, which is the path this resolves to.
  const hashPattern = /("?displaySha256"?): "([a-f0-9]{64})"/g
  let match
  while ((match = hashPattern.exec(after)) !== null) {
    const before = after.slice(0, match.index)
    // the entry's own src, not its srcLight/srcDark pair variants: a display hash describes the file the entry shows
    const srcMatches = [...before.matchAll(/(?<![A-Za-z])"?src"?:\s*"\/brand-logos\/([^"]+)"/g)]
    if (!srcMatches.length) continue
    const name = srcMatches[srcMatches.length - 1][1]
    const sha = onDisk.get(name)
    if (!sha) continue
    const current = match[2]
    if (current === sha) continue
    // Only a record that matched the file before this run is this run's to rewrite. A record that already disagreed
    // with the file before the re-encode is a defect of its own, and blessing whatever is on disk would bury it.
    const head = headDigest(name)
    if (!head || current !== head) {
      staleRecords.push(`${path.basename(rel)} ${name}: records ${current.slice(0, 12)}, the file at HEAD is ${(head || 'missing').slice(0, 12)}`)
      continue
    }
    after = after.slice(0, match.index) + `${match[1]}: "${sha}"` + after.slice(match.index + match[0].length)
    registryChanges.push(`${path.basename(rel)} ${name}: display sha256 ${current.slice(0, 12)} -> ${sha.slice(0, 12)}`)
    // the note next to a re-encoded file has to say what happened to it, and has to keep what it already said: a note
    // recording a crop is still true after a resize, and "stored in its original format and size" is not true at all
    const noteAt = after.indexOf('transformation', match.index)
    const noteEnd = noteAt >= 0 ? after.indexOf('\n', noteAt) : -1
    if (noteAt >= 0 && noteEnd > noteAt) {
      const quoted = after[noteAt - 1] === '"'
      const noteStart = quoted ? noteAt - 1 : noteAt
      const line = after.slice(noteAt, noteEnd)
      const valueStart = line.indexOf(quoted ? '"' : "'", line.indexOf(':') + 1)
      const valueEnd = line.lastIndexOf(quoted ? '"' : "'")
      const previous = valueStart >= 0 && valueEnd > valueStart ? line.slice(valueStart + 1, valueEnd) : ''
      const note = previous.includes('none') || !previous ? RESCALED : `${previous}; ${RESCALED_SHORT}`
      const rendered = quoted ? `"transformation": ${JSON.stringify(note)},` : `transformation: ${JSON.stringify(note)},`
      after = after.slice(0, noteStart) + rendered + after.slice(noteEnd)
    }
    hashPattern.lastIndex = match.index + 1
  }
  if (after !== before) nextRegistries.set(rel, after)
}

if (check) {
  const stale = manifestChanges.length + registryChanges.length + staleRecords.length
  if (stale) {
    console.log(`brand logo records are stale (${stale}):`)
    for (const line of [...manifestChanges, ...registryChanges, ...staleRecords]) console.log('  ' + line)
    process.exit(1)
  }
  console.log(`brand logo records ok: ${rows.length} manifest rows, ${REGISTRIES.length} registries`)
  process.exit(0)
}

writeFileSync(path.join(root, MANIFEST), nextManifest)
for (const [rel, body] of nextRegistries) writeFileSync(path.join(root, rel), body)
console.log(`manifest: ${rows.length} rows, ${manifestChanges.length} changed`)
for (const line of manifestChanges) console.log('  ' + line)
console.log(`registries: ${registryChanges.length} display hashes changed`)
for (const line of registryChanges) console.log('  ' + line)
if (staleRecords.length) {
  console.log(`registries: ${staleRecords.length} records already disagreed with the file before this run, left alone`)
  for (const line of staleRecords) console.log('  ' + line)
}
