// The overview needs one number from the tickets queue, not a stream.
//
// The desk keeps its own live subscription to the tickets collection while someone is working the queue
// (src/Admin.jsx, gated on the tickets tab). The overview only has to answer "how many are open", so it asks
// for a count once when it opens: a count is billed at one read per thousand documents counted, so this is
// one or two reads per overview open instead of a listener that runs the whole time the dashboard is open.
//
// Two sources can answer, and they must not disagree silently. The refresh path counts every queue and its
// number wins when it has one; the mount-time count answers when the refresh has not run. Whichever side has
// a number is the number, and the state that comes back is the state of the side that produced it.

const hasValue = row => row && row.value != null

export function overviewTicketCount(queueCounts, ticketCount) {
  if (hasValue(queueCounts?.tickets)) return queueCounts.tickets.value
  if (hasValue(ticketCount)) return ticketCount.value
  return null
}

export function overviewTicketState(queueCounts, ticketCount) {
  if (hasValue(queueCounts?.tickets)) return queueCounts.tickets.state || 'settled'
  if (hasValue(ticketCount)) return ticketCount?.state || 'settled'
  return queueCounts?.tickets?.state || ticketCount?.state || 'not_requested'
}

// The queue row shows a count for the ticket queue even before the full refresh has run, and stays a
// missing reading for every other queue rather than borrowing the ticket number.
export function overviewQueueRowCount(queueCounts, ticketCount, tab) {
  if (tab === 'tickets') {
    if (hasValue(queueCounts?.tickets)) return queueCounts.tickets
    if (hasValue(ticketCount) || ticketCount?.state) return ticketCount
    return queueCounts?.tickets
  }
  return queueCounts?.[tab]
}
