import io

# The first test compared the byte ceiling to the character budget without the data-URL prefix, so it passed while the
# real ceiling was 21 bytes too generous. It now builds a real data URL and checks the stored value against the document.
p = 'tests/moneyPathsReview20261223.test.mjs'
s = io.open(p, encoding='utf-8').read()
old = """  assert.ok(MAX_RECEIPT_BYTES * 4 / 3 <= MAX_RECEIPT_DATA_URL_CHARS, 'the byte ceiling does not fit the character budget')"""
new = """  // A real data URL, prefix included: 'data:image/jpeg;base64,' is 23 characters and it is stored with the value, so a
  // budget without it lets a file through that the shape check then refuses as unreadable.
  const atCeiling = dataUrlOf(MAX_RECEIPT_BYTES)
  assert.ok(atCeiling.length <= MAX_RECEIPT_DATA_URL_CHARS, `a receipt at the byte ceiling is ${atCeiling.length} characters, over the ${MAX_RECEIPT_DATA_URL_CHARS} budget`)
  assert.equal(isReceiptImage(atCeiling), true, 'a receipt at the byte ceiling must be accepted')
  const oneOver = dataUrlOf(MAX_RECEIPT_BYTES + 3)
  assert.ok(oneOver.length > MAX_RECEIPT_DATA_URL_CHARS, 'the ceiling does not actually bind')"""
assert s.count(old) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))

# Items 2 and 3 of the second review round.
p = 'tests/moneyPathsReviewItems20261223.test.mjs'
s = io.open(p, encoding='utf-8').read()
s += """
test('an oversized receipt is refused as oversized before the commit, and a bad shape is still a bad shape', () => {
  // The 413 used to depend on the store's own message, which nobody had confirmed. The length is checked where the
  // receipt is judged, so the reply is a 413 with what to change, and a value that is not a receipt at all stays a 400.
  assert.match(promo, /receiptData\\.length > MAX_RECEIPT_DATA_URL_CHARS/, 'the length is not checked before the commit')
  assert.match(promo, /res\\.status\\(413\\)/, 'an oversized receipt does not answer 413')
  assert.match(promo, /receiptLooksRight && receiptData\\.length/, 'the size check does not run before the shape check')
  assert.match(promo, /ارفق صورة إيصال أو PDF صالح\\./, 'a bad shape lost its own message')
})

test('admin_update_payment needs the payments permission, and refund or activate needs the owner', () => {
  // The isTest door was closed while the status door stood open: refunded revokes the plan and activated grants it.
  assert.doesNotMatch(promo, /\\['payments', 'settings'\\]/, 'the settings permission can still reach a payment status')
  assert.match(promo, /action === 'admin_update_payment' \\? 'payments' : 'settings'/, 'the payment action does not require payments')
  assert.match(promo, /\\['refunded', 'activated'\\]\\.includes\\(String\\(newStatus \\|\\| ''\\)\\) && staff\\.role !== 'owner'/, 'a member can still refund or activate')
  const admin = read('src/AdminPromos.jsx')
  assert.match(admin, /canApprove/, 'the refund control is not tied to the owner check in the dashboard')
})
"""
io.open(p, 'w', encoding='utf-8').write(s)
print('patched tests')
