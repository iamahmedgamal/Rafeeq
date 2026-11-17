import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, serverError, toFsDoc, verifyUserToken } from './_firebaseAdmin.js'

const BUILTIN_TIPS = [
  { title: 'نصيحة رفيق — الشهر العقاري', body: 'احجز دورك في الشهر العقاري من تطبيق «أرغب في عمل توكيل» أو بوابة مصر الرقمية قبل ما تنزل عشان توفر وقتك.' },
  { title: 'نصيحة رفيق — تجديد البطاقة', body: 'تقدر تجدد بطاقة الرقم القومي أونلاين من بوابة مصر الرقمية لو نفس البيانات والعنوان من غير ما تروح السجل المدني.' },
  { title: 'تذكير رفيق — خزنة أوراقك', body: 'صوّر بطاقتك ورخصتك وجواز سفرك في خزنة رفيق وسجّل تاريخ الانتهاء عشان يوصلك تنبيه قبلها بـ 30 يوم.' },
  { title: 'نصيحة رفيق — المواصلات', body: 'قبل ما تتحرك، استخدم حاسبة تذاكر المترو في «أروح إزاي؟» وشوف أقرب محطة أو موقف لموقعك.' },
  { title: 'تذكير رفيق — صحة الأسرة', body: 'سجّل مواعيد أدوية وتطعيمات أولادك في «بيتك» وتابع الجرعات اليومية عشان مفيش جرعة تفوتك.' }
]

export default async function handler(req, res) {
  res.setHeader?.('Access-Control-Allow-Origin', '*')
  res.setHeader?.('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader?.('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT not configured' })

  const { action = 'ask', question = '' } = req.body || {}
  const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`

  try {
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }

    const cfgRes = await fetch(`${base}/settings/app`, { headers: fsHeaders })
    const cfg = cfgRes.ok ? fromFsDoc(await cfgRes.json()) : {}

    if (action === 'admin_generate_tips') {
      const staff = await requireStaff(req, 'settings')
      if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
      let tips = BUILTIN_TIPS
      const apiKey = process.env.GEMINI_API_KEY
      if (apiKey) {
        try {
          const gr = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: 'أعطني 5 نصائح قصيرة ومفيدة باللهجة المصرية لمستخدمي تطبيق رفيق (خدمات حكومية مصرية، مترو ومواصلات، صحة الأسرة، أو عبادات) بصيغة JSON array فيها title و body فقط بدون أي نص إضافي.' }] }]
            })
          })
          if (gr.ok) {
            const gj = await gr.json()
            const rawTxt = gj?.candidates?.[0]?.content?.parts?.[0]?.text || ''
            const m = rawTxt.match(/\[[\s\S]*\]/)
            if (m) {
              const parsed = JSON.parse(m[0])
              if (Array.isArray(parsed) && parsed.length) tips = parsed.slice(0, 5).map(t => ({ title: String(t.title || 'نصيحة رفيق').slice(0, 80), body: String(t.body || '').slice(0, 200) }))
            }
          }
        } catch {}
      }
      const nowIso = new Date().toISOString()
      for (const t of tips) {
        await fetch(`${base}/aiNotificationBank`, {
          method: 'POST',
          headers: fsHeaders,
          body: JSON.stringify({ fields: toFsDoc({ title: t.title, body: t.body, status: 'pending', createdAt: nowIso, createdBy: staff.email }) })
        }).catch(() => {})
      }
      return res.status(200).json({ ok: true, count: tips.length })
    }

    if (cfg.aiEnabled === false) return res.status(403).json({ error: 'المساعد الذكي متوقف حالياً من الإدارة.' })
    const user = await verifyUserToken(req)
    const uid = user?.uid || 'guest'
    const today = new Date().toISOString().slice(0, 10)

    let isPro = false
    if (user?.uid) {
      try {
        const sr = await fetch(`${base}/subscriptions/${encodeURIComponent(user.uid)}`, { headers: fsHeaders })
        if (sr.ok) {
          const sd = fromFsDoc(await sr.json())
          if (sd.tier === 'pro' && sd.status === 'active' && (!sd.expiresAt || new Date(sd.expiresAt).getTime() > Date.now())) isPro = true
        }
      } catch {}
    }

    const dailyLimit = isPro ? (Number(cfg.aiDailyProLimit) || 25) : (Number(cfg.aiDailyFreeLimit) || 5)
    const rlId = `ai_${uid}_${today}`
    const rlRes = await fetch(`${base}/rateLimits/${encodeURIComponent(rlId)}`, { headers: fsHeaders })
    const rlDoc = rlRes.ok ? fromFsDoc(await rlRes.json()) : { count: 0 }
    const used = Number(rlDoc.count || 0)

    if (used >= dailyLimit) {
      return res.status(200).json({ ok: true, fallback: true, remaining: 0, limit: dailyLimit, reason: 'daily_limit' })
    }

    const cleanQ = String(question || '').trim().slice(0, 400)
    if (!cleanQ) return res.status(400).json({ error: 'اكتب سؤالك أولاً' })

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return res.status(200).json({ ok: true, fallback: true, remaining: dailyLimit - used, limit: dailyLimit, reason: 'no_key' })
    }

    const gr = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `أنت «رفيق»، مساعد مصري ذكي عملي ومختصر جداً لتطبيق خدمات المصريين (مصالح حكومية، مواصلات، مترو، صحة الأسرة، مدارس، عبادات). أجب بالعامية المصرية المهذبة في 3-5 سطور واضحة ومباشرة على سؤال المستخدم:\n${cleanQ}`
          }]
        }]
      })
    })
    if (!gr.ok) {
      return res.status(200).json({ ok: true, fallback: true, remaining: dailyLimit - used, limit: dailyLimit, reason: 'api_error' })
    }
    const gj = await gr.json()
    const answer = gj?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
    if (!answer) {
      return res.status(200).json({ ok: true, fallback: true, remaining: dailyLimit - used, limit: dailyLimit })
    }

    await fetch(`${base}/rateLimits/${encodeURIComponent(rlId)}`, {
      method: 'PATCH',
      headers: fsHeaders,
      body: JSON.stringify({ fields: toFsDoc({ uid, date: today, count: used + 1, updatedAt: new Date().toISOString() }) })
    }).catch(() => {})

    return res.status(200).json({ ok: true, answer, remaining: Math.max(0, dailyLimit - used - 1), limit: dailyLimit, source: 'gemini' })
  } catch (e) {
    return serverError(res, e)
  }
}
