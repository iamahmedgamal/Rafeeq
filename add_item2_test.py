import io

p = 'tests/moneyPathsReviewItems20261223.test.mjs'
s = io.open(p, encoding='utf-8').read()
s += """
test('a purchase with no account id is logged, not refused, until the app sends one', () => {
  // The decision on 23 Dec 2026: implement the protection, do not remove it - but refusing the absence today would break
  // people who are paying, because the current app never sends obfuscatedExternalAccountId. So the absence is recorded
  // on every purchase, and the check tightens once the app sends it.
  assert.match(promo, /console\\.warn\\('\\[play\\] purchase arrived with no obfuscatedExternalAccountId'/, 'the absence is not recorded')
  assert.match(promo, /if \\(!ent\\.accountId\\) \\{/, 'the absence is not detected')
  assert.match(promo, /mayClaimPlayToken\\(\\{ tokenOwner, accountId: ent\\.accountId, uid: user\\.uid \\}\\)/, 'the token-owner check was removed')
  // The dashboard's refund and undo controls follow the same flag as activation.
  const admin = read('src/AdminPromos.jsx')
  const refund = admin.slice(admin.indexOf("status: 'refunded'") - 400, admin.indexOf("status: 'refunded'"))
  assert.match(refund, /!canApprove/, 'the refund control is still open to a member')
})
"""
io.open(p, 'w', encoding='utf-8').write(s)
print('ok')
