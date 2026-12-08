export const TICKET_STATUS_META = {
  open: { label: 'قيد المراجعة', tone: 'gold' },
  answered: { label: 'تم الرد', tone: 'emerald' },
  closed: { label: 'مقفولة', tone: 'neutral' }
}

export function canReplyToTicket(ticket) {
  if (!ticket) return false
  return ticket.status !== 'closed'
}

export function getTicketReceiptKey(ticket, ownerUid, revision = 0) {
  if (!ownerUid || !ticket?.id || ticket.uid !== ownerUid || ticket.unreadUser !== true) return null
  const stamp = ticket.updatedAt || ticket.ts
  const version = typeof stamp === 'string' ? stamp : [stamp?.seconds ?? null, stamp?.nanoseconds ?? null]
  return JSON.stringify([ownerUid, ticket.id, version, revision])
}

export function getTicketStatusMeta(status) {
  return TICKET_STATUS_META[status] || TICKET_STATUS_META.open
}
