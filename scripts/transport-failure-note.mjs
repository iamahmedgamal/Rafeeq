// What the issue says about a failed transport run: read from the published index, never inferred from the failure.
// A run that stopped at the merge step on 23 Dec 2026 announced that 24 December was not published while the day was
// already in the index and being served (it had been read by hand at 02:56Z). The body now states what the index holds,
// so nobody is sent looking for a day that is there (23 Dec 2026).
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const carries = (side, day) => Array.isArray(side?.dates) && side.dates.includes(day)

export function failureNote({ day = 'unknown day', index = null, runUrl = '' } = {}) {
  const buses = carries(index?.buses, day)
  const trains = carries(index?.trains, day)
  const read = String(index?.meta?.readFinishedAt || '')
  const when = read || 'at an unrecorded time'
  const state = buses && trains ? 'published' : buses || trains ? 'partial' : 'missing'
  const lines = []
  if (state === 'published') {
    lines.push(`The nightly transport run failed, but ${day} is already in the published index (last read finished ${when}) and the site is serving it.`)
    lines.push('', 'No day is missing. The run stopped on one of its own steps; that step is what the log below is about.')
  } else if (state === 'partial') {
    lines.push(`The nightly transport run failed and ${day} is only half published: buses ${buses ? 'are' : 'are not'} in the index, trains ${trains ? 'are' : 'are not'} (last read finished ${when}).`)
  } else {
    lines.push(`The nightly transport run failed and ${day} is not in the published index (last read finished ${when}), so main still carries the previous snapshot.`)
  }
  lines.push('', `- run: ${runUrl || '(unknown)'}`, `- travel date this run was for: ${day}`, `- index state for that day: ${state}`)
  if (state !== 'published') {
    lines.push('', 'Re-run the workflow once the cause is clear, or run the read by hand; the site keeps serving the last good day in the meantime.')
  }
  return lines.join('\n')
}

export function readIndexFromGit(ref = 'origin/main') {
  try {
    return JSON.parse(execFileSync('git', ['show', `${ref}:public/data/transport-prices.index.json`], { encoding: 'utf8' }))
  } catch {
    return null
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [day, runUrl] = process.argv.slice(2)
  process.stdout.write(failureNote({ day, index: readIndexFromGit(), runUrl }) + '\n')
}
