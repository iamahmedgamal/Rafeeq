import io

# ---- 1. The data URL prefix is part of the budget.
p = 'src/utils/receiptImage.js'
s = io.open(p, encoding='utf-8').read()
old = """export const MAX_RECEIPT_DATA_URL_CHARS = FIRESTORE_DOC_LIMIT_BYTES - RECEIPT_DOC_RESERVE_BYTES"""
new = """// The prefix ('data:image/jpeg;base64,' is 23 characters, 'data:application/pdf;base64,' is 28) is part of the stored
// value, so it is part of the budget: without it the ceiling was 21 bytes too generous, and the file that fitted the
// number was refused a moment later by the shape check, which reported it as unreadable instead of too large.
export const RECEIPT_DATA_URL_PREFIX_CHARS = 32
export const MAX_RECEIPT_DATA_URL_CHARS = FIRESTORE_DOC_LIMIT_BYTES - RECEIPT_DOC_RESERVE_BYTES - RECEIPT_DATA_URL_PREFIX_CHARS"""
assert s.count(old) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))

# ---- 2 and 3: promo.js
p = 'api/promo.js'
s = io.open(p, encoding='utf-8').read()

# 2. An oversized receipt is refused as oversized, before the commit, not as a bad format.
old2 = """      const cleanReceipt = isReceiptImage(receiptData) || isReceiptPdf(receiptData) ? receiptData : ''"""
new2 = """      // Size first, shape second: a well-formed receipt that is too large for the document it lands in is a 413 that says
      // so, and only a value that is not a receipt at all is a 400. Before this, an oversized receipt came back as
      // "attach a valid image or PDF within the allowed size", which does not tell the payer what to change (23 Dec 2026).
      const receiptLooksRight = typeof receiptData === 'string' && /^data:(?:image\\/(?:jpeg|png|webp|gif|avif|bmp)|application\\/pdf);base64,/.test(receiptData)
      if (receiptLooksRight && receiptData.length > MAX_RECEIPT_DATA_URL_CHARS) {
        return res.status(413).json({ error: 'الإيصال أكبر من الحجم اللي بنقدر نحفظه. اقصّ الجزء اللي فيه التحويل أو صغّر الصورة وجرّب تاني.' })
      }
      const cleanReceipt = isReceiptImage(receiptData) || isReceiptPdf(receiptData) ? receiptData : ''
      if (receiptData && !cleanReceipt && !receiptLooksRight) return res.status(400).json({ error: 'ارفق صورة إيصال أو PDF صالح.' })"""
assert s.count(old2) == 1
s = s.replace(old2, new2, 1)
s = s.replace("import { isReceiptImage, isReceiptPdf } from '../src/utils/receiptImage.js'",
              "import { isReceiptImage, isReceiptPdf, MAX_RECEIPT_DATA_URL_CHARS } from '../src/utils/receiptImage.js'", 1)

# 3. The side door: the payments permission decides money, and refund/activate are the owner's.
old3 = """    const staff = await requireStaff(req, action === 'admin_update_payment' ? ['payments', 'settings'] : 'settings')"""
new3 = """    // admin_update_payment changes a payment's status, and a status can take Pro away (refunded revokes the plan) or
    // give it (activated). That is the payments permission, not the content-settings one: a member with settings alone
    // could withdraw Pro from a paying account through this door after the isTest door was closed (23 Dec 2026).
    const staff = await requireStaff(req, action === 'admin_update_payment' ? 'payments' : 'settings')"""
assert s.count(old3) == 1
s = s.replace(old3, new3, 1)

old3b = """      if (isTest !== undefined) {"""
new3b = """      // Refunding and activating move money in opposite directions, and both are the owner's alone - the same rule as
      // reviewPayment and admin_revoke_sub. A member may still move a request to rejected/cancelled, which only blocks
      // activation, and that is already refused to non-owners by the status check above.
      if (['refunded', 'activated'].includes(String(newStatus || '')) && staff.role !== 'owner') {
        return res.status(403).json({ error: 'سحب الاشتراك أو تفعيله محتاج المالك.' })
      }
      if (isTest !== undefined) {"""
assert s.count(old3b) == 1
s = s.replace(old3b, new3b, 1)
io.open(p, 'w', encoding='utf-8').write(s)
print('patched 1, 2, 3')
