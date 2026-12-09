import { isFresh, lastReadText, pageFootParts } from './pagedSources'

// The line that says when a page was read, how much of it is loaded, and whether there is more. Each part is a
// no-wrap unit and the row wraps between parts, so on a phone «خلص» never lands alone on a line of its own.
// `label` names which list the count belongs to: on the invitations screen three different counts share one page,
// and an unlabelled «محمّل 8» read as the number of invitations.
export default function FootLine({ at, foot, label }) {
  const { count, state } = pageFootParts(foot)
  return (
    <span role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="whitespace-nowrap">{lastReadText(at)}{isFresh(at) ? ' · من الكاش' : ''}</span>
      <span className="whitespace-nowrap">{label ? `${label}: ${count}` : count}</span>
      {state && <span className="whitespace-nowrap">{state}</span>}
    </span>
  )
}
