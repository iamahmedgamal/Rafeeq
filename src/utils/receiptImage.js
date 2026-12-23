// A receipt is stored as a data URL in ONE document (paymentReceipts/{id}, fields uid + data), and a document is capped
// at 1,048,576 bytes. Base64 carries three bytes for every four characters, so the ceiling is the document limit minus
// the room the rest of the document needs, times three quarters - about 765 KB of file.
//
// It used to be "1 MB" in the screen and in the API while the document cap was 1,048,576: a 780 KB receipt passed every
// check, was refused by the store, and came back to the person as a 503 "try again" that could never succeed (money
// path review, 23 Dec 2026). The number is now computed here, once, and everything that judges a receipt uses it.
export const FIRESTORE_DOC_LIMIT_BYTES = 1048576
// The uid, the field names and the JSON around the value. Measured on the receipt document: uid is 28 characters and
// the envelope is under 100 bytes, so this is generous on purpose.
export const RECEIPT_DOC_RESERVE_BYTES = 4096
export const MAX_RECEIPT_DATA_URL_CHARS = FIRESTORE_DOC_LIMIT_BYTES - RECEIPT_DOC_RESERVE_BYTES
export const MAX_RECEIPT_BYTES = Math.floor(MAX_RECEIPT_DATA_URL_CHARS * 3 / 4)

export function isReceiptImage(value) {
  return typeof value === 'string' && value.length <= MAX_RECEIPT_DATA_URL_CHARS &&
    /^data:image\/(?:jpeg|png|webp|gif|avif|bmp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value)
}

export const MAX_RECEIPT_PDF_BYTES = MAX_RECEIPT_BYTES
// Phone photos are 2-4 MB; anything far beyond that is refused before it is read into memory and decoded,
// so a huge or decompression-bomb image cannot take the tab down before the shrink step ever runs.
export const MAX_RECEIPT_IMAGE_BYTES = 12 * 1024 * 1024

export function isReceiptPdf(value) {
  if (typeof value !== 'string' || value.length > MAX_RECEIPT_DATA_URL_CHARS ||
      !/^data:application\/pdf;base64,JVBERi0[A-Za-z0-9+/]*={0,2}$/.test(value)) return false
  try {
    const data = atob(value.split(',')[1])
    return data.length <= MAX_RECEIPT_PDF_BYTES && /^%PDF-\d\.\d/.test(data) && /%%EOF\s*$/.test(data.slice(-1024))
  } catch { return false }
}

export function cleanPaymentReference(value) {
  const digits = '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'
  const text = typeof value === 'string' ? value.normalize('NFKC').trim().toUpperCase().replace(/[٠-٩۰-۹]/g, char => digits.indexOf(char) % 10).replace(/[\s-]/g, '') : ''
  return /^[A-Z0-9]{5,64}$/.test(text) ? text : ''
}

