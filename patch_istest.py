import io

p = 'api/promo.js'
s = io.open(p, encoding='utf-8').read()
old = """      if (isTest !== undefined) patch.isTest = Boolean(isTest)"""
new = """      if (isTest !== undefined) {
        // isTest decides whether the request can be activated at all: a real transfer marked as a test can never be
        // approved ("تعذر تفعيل طلب تجريبي"), and a test one marked real passes as paid. The owner is the only role that
        // activates a transfer (server/_paymentReview), so it is the only role that may move this flag - otherwise a
        // member holding just the settings permission could decide a money outcome (money path review, 23 Dec 2026).
        if (staff.role !== 'owner') return res.status(403).json({ error: 'تحويل الطلب بين تجريبي وحقيقي محتاج المالك.' })
        patch.isTest = Boolean(isTest)
      }"""
assert s.count(old) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))
print('patched')
