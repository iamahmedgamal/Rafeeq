import io

p = 'server/_paymentReply.js'
s = io.open(p, encoding='utf-8').read()
old = """  const latest=await fetch(`${base}/paymentRequests/${requestId}`,{headers})"""
new = """  // The attachment is a data URL in one document, exactly like the receipt: a store that refuses it for its size must
  // not come back as "the request changed, resend" - that is a loop with no exit (23 Dec 2026).
  if(commit.status===400&&/maximum allowed size|too large|exceeds/i.test(String((await commit.json().catch(()=>({})))?.error?.message||''))){
    return fail(413,'المرفق أكبر من الحجم اللي بنقدر نحفظه. صغّر الصورة أو ارفع ملف أصغر وجرّب تاني.')
  }
  const latest=await fetch(`${base}/paymentRequests/${requestId}`,{headers})"""
assert s.count(old) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))
print('patched')
