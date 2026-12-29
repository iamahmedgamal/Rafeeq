// The publish step's guard: a publish never costs a day main already serves.
//
// The rule itself lives in scripts/merge-main-days.mjs (`daysMissingFrom`), because the checkpoint applies the same
// one before it pushes - a rule kept in two places drifts (29 Dec 2026). This file is only the command line around it:
// the workflow compares the index about to be pushed with main's own index and stops before the push.
import { readFileSync } from 'node:fs'

import { daysMainPublishes, daysMissingFrom } from './merge-main-days.mjs'

const arg = (name) => {
  const at = process.argv.indexOf(`--${name}`)
  return at > -1 && process.argv[at + 1] ? process.argv[at + 1] : ''
}

const mainPath = arg('main')
const snapshotPath = arg('snapshot')
if (!mainPath || !snapshotPath) {
  console.error('::error::publish-keeps-days needs --main and --snapshot')
  process.exit(2)
}

const main = JSON.parse(readFileSync(mainPath, 'utf8'))
const snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8'))

const lost = daysMissingFrom(main, snapshot)
if (lost.length) {
  console.error(`::error::the snapshot does not hold ${lost.join(', ')}, which main publishes today. Not publishing: a day would disappear.`)
  process.exit(1)
}
console.log(`every day on main is in the snapshot (${daysMainPublishes(main).size} checked)`)
