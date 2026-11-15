export const TICKET_STATUS_META = {
  open: { label: 'قيد المراجعة', tone: 'gold' },
  answered: { label: 'تم الرد', tone: 'emerald' },
  closed: { label: 'مقفولة', tone: 'neutral' }
}

export function canReplyToTicket(ticket) {
  if (!ticket) return false
  return ticket.status !== 'closed'
}

export function getTicketStatusMeta(status) {
  return TICKET_STATUS_META[status] || TICKET_STATUS_META.open
}
