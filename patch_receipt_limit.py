import io

# --- 1. One ceiling, derived from the document limit, used by the client, the API and the reply path.
p = 'src/utils/receiptImage.js'
s = io.open(p, encoding='utf-8').read()
old = """export function isReceiptImage(value) {
  return typeof value === 'string' && value.length <= 1400000 &&
    /^data:image\\/(?:jpeg|png|webp|gif|avif|bmp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value)
}

export const MAX_RECEIPT_PDF_BYTES = 1000000"""
new = """// A receipt is stored as a data URL in ONE document (paymentReceipts/{id}, fields uid + data), and a document is capped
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
    /^data:image\\/(?:jpeg|png|webp|gif|avif|bmp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value)
}

export const MAX_RECEIPT_PDF_BYTES = MAX_RECEIPT_BYTES"""
assert s.count(old) == 1
s = s.replace(old, new, 1)
old2 = """  if (typeof value !== 'string' || value.length > 1400000 ||"""
new2 = """  if (typeof value !== 'string' || value.length > MAX_RECEIPT_DATA_URL_CHARS ||"""
assert s.count(old2) == 1
s = s.replace(old2, new2, 1)
io.open(p, 'w', encoding='utf-8').write(s)
print('receiptImage patched')
