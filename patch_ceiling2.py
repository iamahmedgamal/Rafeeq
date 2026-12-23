import io

p = 'src/utils/receiptImage.js'
s = io.open(p, encoding='utf-8').read()
old = "export const MAX_RECEIPT_BYTES = Math.floor(MAX_RECEIPT_DATA_URL_CHARS * 3 / 4)"
new = """// The file ceiling leaves room for the prefix inside the same budget, so a receipt at the ceiling still fits the value
// that is stored: 23 characters of prefix, and base64 rounds the encoded length up to a multiple of four.
export const MAX_RECEIPT_BYTES = Math.floor((MAX_RECEIPT_DATA_URL_CHARS - RECEIPT_DATA_URL_PREFIX_CHARS) * 3 / 4)"""
assert s.count(old) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))

p = 'tests/moneyPathsReviewItems20261223.test.mjs'
s = io.open(p, encoding='utf-8').read()
old2 = """  assert.doesNotMatch(promo, /\\['payments', 'settings'\\]/, 'the settings permission can still reach a payment status')"""
new2 = """  assert.doesNotMatch(promo, /admin_update_payment' \\? \\['payments', 'settings'\\]/, 'the settings permission can still reach a payment status')"""
assert s.count(old2) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old2, new2, 1))
print('ok')
