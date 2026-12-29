// Every sha256 in the index is a promise about a file on disk. This checks the promises, and nothing else.
//
// 29 December 2026: the 30th's train chunks were re-read and rewritten while the set kept the previous run's hashes,
// and the gate refused the day with `train-1230-01.json: sha256 is 63ce17b92be4… and the index says 9a65c48cedb8…` -
// once per run, for a reason nobody could see from the app. The rule that was missing is small enough to state in one
// line, and it is worth its own check because it is cheap: the index describes the files, so the files decide.
//
// Usage: node scripts/check-index-digests.mjs [--index public/data/transport-prices.index.json]
// Exits 1 and names every file whose bytes are not the bytes the index records.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}

const indexFile = arg('index', 'public/data/transport-prices.index.json')
if (!existsSync(indexFile)) {
  console.error(`::error::${indexFile} is not there, so no digest can be checked`)
  process.exit(1)
}
const DIR = path.join(path.dirname(indexFile), 'transportPrices')

const index = JSON.parse(readFileSync(indexFile, 'utf8'))
const problems = []
const verified = new Set()

// The index nests these lists three deep (buses.sets[day].origins[], meta.sets.trainsByDate[day].files[], and the
// header's trains.origins[]), so the walk looks for the shape rather than for a path: anything that names a file and
// carries a 64-hex digest is a promise, wherever it sits.
const isDigest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const walk = (node, trail) => {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    node.forEach((item, i) => walk(item, `${trail}[${i}]`))
    return
  }
  const digest = isDigest(node.sha256) ? node.sha256 : ''
  const name = typeof node.file === 'string' ? node.file : (typeof node.name === 'string' ? node.name : '')
  if (digest && name) {
    const side = name.startsWith('train-') ? 'train' : name.startsWith('bus-') ? 'bus' : ''
    if (side) {
      const file = path.join(DIR, side, name)
      if (!existsSync(file)) {
        problems.push(`${trail}: ${name} is named in the index and is not on disk`)
      } else {
        const got = createHash('sha256').update(readFileSync(file)).digest('hex')
        if (got !== digest) problems.push(`${name}: sha256 is ${got.slice(0, 12)}… and the index says ${digest.slice(0, 12)}…`)
        else verified.add(name)
      }
    }
  }
  for (const [key, value] of Object.entries(node)) walk(value, `${trail}.${key}`)
}

walk(index, 'index')

if (problems.length) {
  for (const problem of problems) console.error(`::error::${problem}`)
  console.log(JSON.stringify({ file: indexFile, verified: verified.size, problems: problems.length }))
  process.exit(1)
}
console.log(JSON.stringify({ file: indexFile, verified: verified.size, problems: 0 }))
