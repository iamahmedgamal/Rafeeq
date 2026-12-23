import io

# ---- Item 2: log every purchase that arrives with no account id, without rejecting it yet.
p = 'api/promo.js'
s = io.open(p, encoding='utf-8').read()
old = """      if (!mayClaimPlayToken({ tokenOwner, accountId: ent.accountId, uid: user.uid })) return res.status(409).json({ error: 'الاشتراك ده مربوط بحساب تاني' })"""
new = """      // The app does not send obfuscatedExternalAccountId yet, so this check passes on every real purchase today: it only
      // bites once a client starts sending it. The absence is logged on every purchase so the real coverage can be
      // measured before the check is tightened - refusing the absence now would break people who are paying (decision,
      // 23 Dec 2026: implement, do not remove).
      if (!ent.accountId) {
        console.warn('[play] purchase arrived with no obfuscatedExternalAccountId', { uid: user.uid, productId: ent.productId, token: tokId })
      }
      if (!mayClaimPlayToken({ tokenOwner, accountId: ent.accountId, uid: user.uid })) return res.status(409).json({ error: 'الاشتراك ده مربوط بحساب تاني' })"""
assert s.count(old) == 1
s = s.replace(old, new, 1)
io.open(p, 'w', encoding='utf-8').write(s)

# ---- The refund and the undo are the owner's, so their buttons follow the same flag as activation.
p = 'src/AdminPromos.jsx'
s = io.open(p, encoding='utf-8').read()
old2 = """<button type="button" disabled={!!reviewing} onClick={() => updatePaymentStatus(rq, { status: 'refunded' })}"""
new2 = """<button type="button" disabled={!!reviewing || !canApprove} title={canApprove ? undefined : at('سحب الاشتراك أو تفعيله محتاج المالك')} onClick={() => updatePaymentStatus(rq, { status: 'refunded' })}"""
assert s.count(old2) == 1
s = s.replace(old2, new2, 1)
old3 = """<button type="button" disabled={!!reviewing} onClick={() => updatePaymentStatus(rq, { status: 'activated', undoRefund: true })}"""
new3 = """<button type="button" disabled={!!reviewing || !canApprove} title={canApprove ? undefined : at('سحب الاشتراك أو تفعيله محتاج المالك')} onClick={() => updatePaymentStatus(rq, { status: 'activated', undoRefund: true })}"""
assert s.count(old3) == 1
s = s.replace(old3, new3, 1)
old4 = """<button type="button" disabled={!!reviewing} onClick={() => updatePaymentStatus(rq, { isTest: !rq.isTest })}"""
new4 = """<button type="button" disabled={!!reviewing || !canApprove} title={canApprove ? undefined : at('تحويل الطلب بين تجريبي وحقيقي محتاج المالك')} onClick={() => updatePaymentStatus(rq, { isTest: !rq.isTest })}"""
assert s.count(old4) == 1
s = s.replace(old4, new4, 1)
io.open(p, 'w', encoding='utf-8').write(s)
print('patched item 2 and the dashboard buttons')
