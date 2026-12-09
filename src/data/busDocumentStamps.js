// The day a governorate document says it was last updated, printed on the document's own last line.
// A fare read from a document prints two days: the document's own stamp, and the day we read it. Without
// the document's day the reader cannot tell a fresh fare from a stale one.
export const BUS_DOCUMENT_STAMPS = {
  'https://www.cairo.gov.eg/media/m4iicmrn/nakl_gama3y.pdf': '12 مارس 2026',
}

export const busDocumentStamp = source => BUS_DOCUMENT_STAMPS[String(source || '').trim()] || ''
