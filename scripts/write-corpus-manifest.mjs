// Writes the cut record for this bundle: which corpus revision it was cut from, when, and what it holds.
// Read by the release check so "is correction X on a phone" is a comparison, not an unzip.
import fs from 'node:fs'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'

const CORPUS = 'docs/data/boycott-corpus-2026-12-05.json'
const OUT = 'public/data/corpus_manifest.json'

const raw = fs.readFileSync(CORPUS)
const sha = crypto.createHash('sha256').update(raw).digest('hex')
const data = JSON.parse(raw.toString('utf8'))
const rows = Array.isArray(data) ? data : (data.rows || [])
const live = rows.filter(r => r.action !== 'retire' && !r.superseded_by)
const verdicts = { yes: 0, no: 0, other: 0 }
for (const r of live) {
  if (r.bo === 'yes') verdicts.yes++
  else if (r.bo === 'no') verdicts.no++
  else verdicts.other++
}
// Rows carry no block id; the corpus names its last merged block at the top level. Both are recorded
// so a correction can be compared against the block it landed in.
// The corpus's own top-level batch label drifts from the rows it contains (it said BX418 while rows
// from BX420 onward were already inside), so it is recorded only as an unverified header field. The
// provenance keys that matter are the corpus sha256, its commit and cut_at. The highest block number
// present in the row ids is derived from the rows themselves and cannot drift.
const rowBlockNumbers = rows.map(r => Number(String(r.id || '').match(/^BX(\d+)/)?.[1] || 0)).filter(Boolean)
const highestRowBlock = rowBlockNumbers.length ? 'BX' + Math.max(...rowBlockNumbers) : null
const blocks = [...new Set([highestRowBlock, ...rows.map(r => r.block || r.batch)].filter(Boolean).map(String))].sort()
const git = args => { try { return execFileSync('git', args, { encoding: 'utf8' }).trim() } catch { return '' } }
const cairo = new Date(Date.now() + 2 * 3600 * 1000).toISOString().replace('Z', '+02:00')

const manifest = {
  schema: 1,
  corpus_file: CORPUS,
  corpus_sha256: sha,
  corpus_commit: git(['log', '-1', '--format=%cI %h', '--', CORPUS]) || null,
  git_head: git(['rev-parse', '--short', 'HEAD']) || null,
  cut_at: cairo,
  rows_total: rows.length,
  rows_live: live.length,
  verdicts,
  corpus_header_batch: data.batch || null, // unverified: the corpus's own field, known to drift
  highest_row_block: highestRowBlock,
  not_ruled: Array.isArray(data.not_ruled) ? data.not_ruled.length : 0,
  blocks_included: blocks,
}
fs.mkdirSync('public/data', { recursive: true })
fs.writeFileSync(OUT, JSON.stringify(manifest, null, 2) + '\n')
console.log(`corpus manifest: ${OUT}`)
console.log(`  rows ${manifest.rows_total} live ${manifest.rows_live} verdicts ${JSON.stringify(verdicts)}`)
console.log(`  corpus ${sha.slice(0, 16)} commit ${manifest.corpus_commit || 'unknown'} cut_at ${manifest.cut_at}`)
