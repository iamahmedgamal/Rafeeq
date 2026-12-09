// Ticket kind and status are internal ids. Printing them as they are put latin words like «message» and «open»
// in front of an Arabic-speaking customer, so every id goes through a word here. An unknown id still answers in
// Arabic - a raw id is never the fallback.
const KIND_LABELS = { message: 'رسالة', reply: 'رد', suggestion: 'اقتراح', complaint: 'شكوى', report: 'بلاغ', support: 'استفسار', feedback: 'رأي', question: 'سؤال', other: 'استفسار' }
const STATUS_LABELS = { open: 'تحتاج رد', answered: 'تم الرد', closed: 'مغلقة' }
export const ticketKindLabel = kind => KIND_LABELS[kind] || 'رسالة'
export const ticketStatusLabel = status => STATUS_LABELS[status] || 'حالة غير معروفة'
