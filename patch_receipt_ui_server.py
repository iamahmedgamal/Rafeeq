import io

# --- 2. The screen names the real ceiling instead of "1 MB".
p = 'src/components/SubscriptionCard.jsx'
s = io.open(p, encoding='utf-8').read()
old = """    if (file.size > MAX_RECEIPT_PDF_BYTES) throw new Error(en ? 'The PDF is larger than 1 MB. Compress it and try again.' : 'حجم ملف الـPDF أكبر من 1 ميجا. صغّره وجرّب تاني.')"""
new = """    // The number is the one the store allows, not a round one: a PDF at "1 MB" was accepted by the screen and refused
    // by the database, and the person saw a "try again" that could never work (23 Dec 2026).
    if (file.size > MAX_RECEIPT_PDF_BYTES) throw new Error(en ? `The PDF is larger than ${Math.round(MAX_RECEIPT_PDF_BYTES / 1024)} KB. Compress it and try again.` : `حجم ملف الـPDF أكبر من ${Math.round(MAX_RECEIPT_PDF_BYTES / 1024)} كيلو. صغّره وجرّب تاني.`)"""
assert s.count(old) == 1
s = s.replace(old, new, 1)
old2 = """    throw new Error(en ? `After shrinking it the receipt is still ${kb} KB, over the limit. Crop the part that shows the transfer and try again.` : `بعد الضغط الإيصال لسه ${kb} كيلو، أكبر من السقف. اقصّ الجزء اللي فيه التحويل وجرّب تاني.`)"""
new2 = """    throw new Error(en ? `After shrinking it the receipt is still ${kb} KB, over the ${Math.round(MAX_RECEIPT_BYTES / 1024)} KB limit. Crop the part that shows the transfer and try again.` : `بعد الضغط الإيصال لسه ${kb} كيلو، أكبر من السقف ${Math.round(MAX_RECEIPT_BYTES / 1024)} كيلو. اقصّ الجزء اللي فيه التحويل وجرّب تاني.`)"""
assert s.count(old2) == 1
s = s.replace(old2, new2, 1)
s = s.replace("import { isReceiptImage, isReceiptPdf, MAX_RECEIPT_IMAGE_BYTES, MAX_RECEIPT_PDF_BYTES } from '../utils/receiptImage'",
              "import { isReceiptImage, isReceiptPdf, MAX_RECEIPT_BYTES, MAX_RECEIPT_IMAGE_BYTES, MAX_RECEIPT_PDF_BYTES } from '../utils/receiptImage'", 1)
io.open(p, 'w', encoding='utf-8').write(s)

# --- 3. A receipt the store refuses for its size is not a "try again": it is a 413 that says what to do.
p = 'server/_paymentSubmission.js'
s = io.open(p, encoding='utf-8').read()
old3 = """  const failure = await written.json().catch(() => ({}))"""
new3 = """  const failure = await written.json().catch(() => ({}))
  // The store refuses a document over its size cap with 400 INVALID_ARGUMENT. That used to fall through to the 503
  // "try again", so an oversized receipt asked the person to repeat a step that could never succeed. It is a 413 now,
  // and it says which part is too big (23 Dec 2026).
  if (written.status === 400 && /maximum allowed size|too large|exceeds/i.test(String(failure?.error?.message || ''))) {
    return { status: 413, error: 'الإيصال أكبر من الحجم اللي بنقدر نحفظه. اقصّ الجزء اللي فيه التحويل أو صغّر الصورة وجرّب تاني.' }
  }"""
assert s.count(old3) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old3, new3, 1))
print('patched')
