import io

# ---------- Item 6: the cron secret is compared in constant time, the way the repo already does it.
p = 'api/promo.js'
s = io.open(p, encoding='utf-8').read()
old = """      if (!cronSecret || req.headers.authorization !== `Bearer ${cronSecret}`) return res.status(401).json({ error: 'auth' })"""
new = """      // Constant-time, through the helper this repo already uses for its other cron endpoint (money path review, 23 Dec
      // 2026). The secret is long, so this was never the likeliest hole; two comparisons for one secret is still one too
      // many when the safe one is already written.
      if (!secretMatches(req.headers.authorization, cronSecret)) return res.status(401).json({ error: 'auth' })"""
assert s.count(old) == 1
s = s.replace(old, new, 1)
s = s.replace("import { applyCors } from '../server/_cors.js'",
              "import { applyCors } from '../server/_cors.js'\nimport { secretMatches } from '../server/_statsSnapshot.js'", 1)

# ---------- Item 7: an eight-character floor, and one answer for a wrong code and a stopped one.
old7 = """      if (code.length < 4 || code.length > 32) return res.status(400).json({ error: 'صيغة الكود غير صحيحة' })

      const promoRes = await fetch(`${base}/promoCodes/${encodeURIComponent(code)}`, { headers: fsHeaders })
      if (!promoRes.ok) return res.status(404).json({ error: 'كود الخصم غير موجود' })
      const promoDoc = await promoRes.json()
      const promo = fromFsDoc(promoDoc)

      if (promo.reservedForUid && promo.reservedForUid !== user.uid) return res.status(404).json({ error: 'كود الخصم غير موجود' })
      if (!promo.active || promo.paused || promo.revoked) return res.status(400).json({ error: 'هذا الكود متوقف حالياً' })"""
new7 = """      // Eight, not four: the dashboard mints codes of about 50 bits, so the floor only decides what a guesser is allowed
      // to try, and four characters made the hourly attempt cap the only thing standing in the way (23 Dec 2026).
      if (code.length < 8 || code.length > 32) return res.status(400).json({ error: 'صيغة الكود غير صحيحة' })

      // One answer for a code that does not exist, one that belongs to someone else, and one that is stopped: a
      // different reply for each told a guesser which codes are real (money path review, 23 Dec 2026).
      const NOT_AVAILABLE = 'كود الخصم غير موجود أو مش متاح'
      const promoRes = await fetch(`${base}/promoCodes/${encodeURIComponent(code)}`, { headers: fsHeaders })
      if (!promoRes.ok) return res.status(404).json({ error: NOT_AVAILABLE })
      const promoDoc = await promoRes.json()
      const promo = fromFsDoc(promoDoc)

      if (promo.reservedForUid && promo.reservedForUid !== user.uid) return res.status(404).json({ error: NOT_AVAILABLE })
      if (!promo.active || promo.paused || promo.revoked) return res.status(404).json({ error: NOT_AVAILABLE })"""
assert s.count(old7) == 1
s = s.replace(old7, new7, 1)

# ---------- Item 3: days a code adds to a Play subscription survive a refund.
old3 = """            lastCode: code,
            updatedAt: nowIso
          }, subDoc ? { updateTime: subDoc.updateTime } : { exists: false }),"""
new3 = """            lastCode: code,
            updatedAt: nowIso,
            // A code redeemed on top of a Play purchase is a term of its own. carriedTerm reads carriedOverExpiresAt
            // for a google_play subscription, so leaving it alone meant a later refund took the code's days with it and
            // the person lost days they had paid for or been given (money path review, 23 Dec 2026).
            ...(String(curSub?.source || '') === 'google_play' ? { carriedOverExpiresAt: expiresAt, carriedOverSource: 'promo' } : {})
          }, subDoc ? { updateTime: subDoc.updateTime } : { exists: false }),"""
assert s.count(old3) == 1
s = s.replace(old3, new3, 1)
io.open(p, 'w', encoding='utf-8').write(s)

# ---------- Item 6, second place.
p = 'api/account.js'
s = io.open(p, encoding='utf-8').read()
old6b = """      if (secret && (req.headers.authorization || '') === `Bearer ${secret}`) return { ok: true, by: 'cron' }"""
new6b = """      // Constant time, the same helper promo.js uses (money path review, 23 Dec 2026).
      if (secretMatches(req.headers.authorization, secret)) return { ok: true, by: 'cron' }"""
assert s.count(old6b) == 1
s = s.replace(old6b, new6b, 1)
if "secretMatches" not in s.split("\n\n")[0]:
    # add the import after the first import line
    lines = s.split("\n")
    for i, line in enumerate(lines):
        if line.startswith("import "):
            lines.insert(i + 1, "import { secretMatches } from '../server/_statsSnapshot.js'")
            break
    s = "\n".join(lines)
io.open(p, 'w', encoding='utf-8').write(s)
print('patched 6, 7, 3')
