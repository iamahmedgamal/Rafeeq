import crypto from 'node:crypto'
import { applyCors } from './_cors.js'
import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, serverError, toFsDoc, verifyUserToken } from './_firebaseAdmin.js'

const BUILTIN_TIPS = [
  { title: 'نصيحة رفيق — الشهر العقاري', body: 'احجز دورك في الشهر العقاري من تطبيق «أرغب في عمل توكيل» أو بوابة مصر الرقمية قبل ما تنزل عشان توفر وقتك.' },
  { title: 'نصيحة رفيق — تجديد البطاقة', body: 'تقدر تجدد بطاقة الرقم القومي أونلاين من بوابة مصر الرقمية لو نفس البيانات والعنوان من غير ما تروح السجل المدني.' },
  { title: 'تذكير رفيق — خزنة أوراقك', body: 'صوّر بطاقتك ورخصتك وجواز سفرك في خزنة رفيق وسجّل تاريخ الانتهاء عشان يوصلك تنبيه قبلها بـ 30 يوم.' },
  { title: 'نصيحة رفيق — المواصلات', body: 'قبل ما تتحرك، استخدم حاسبة تذاكر المترو في «أروح إزاي؟» وشوف أقرب محطة أو موقف لموقعك.' },
  { title: 'تذكير رفيق — صحة الأسرة', body: 'سجّل مواعيد أدوية وتطعيمات أولادك في «بيتك» وتابع الجرعات اليومية عشان مفيش جرعة تفوتك.' }
]

export function guestKeyFromReq(req) {
  const ip = String(req?.headers?.['x-forwarded-for'] || req?.socket?.remoteAddress || 'unknown').split(',')[0].trim()
  return 'guest_' + crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16)
}

// Pure helper exported for automated privacy tests: only question + verified Rafeeq catalog snippets enter prompt (never Vault/Family).

async function loadVerifiedServicesContext(base, fsHeaders, question) {
  try {
    const r = await fetch(`${base}/services?pageSize=60`, { headers: fsHeaders })
    if (!r.ok) return ''
    const j = await r.json()
    const docs = (j.documents || []).map(fromFsDoc)
    const words = String(question || '').toLowerCase().split(/\s+/).filter(w => w.length > 2).slice(0, 6)
    const matched = docs.filter(d => {
      const hay = `${d.name || ''} ${d.note || ''} ${(d.docs || []).join(' ')}`.toLowerCase()
      return words.some(w => hay.includes(w))
    }).slice(0, 4)
    return matched.map(d => `- ${d.name}: ${(d.docs || []).slice(0, 4).join('، ')}${d.note ? ' | ' + d.note : ''}`).join('\n').slice(0, 1600)
  } catch { return '' }
}

export function buildSafeGeminiPrompt(question, safeContext = '') {
  const cleanQ = String(question || '').trim().slice(0, 400)
  const cleanCtx = String(safeContext || '').trim().slice(0, 1800)
  return `أنت «رفيق»، مساعد مصري عملي لتطبيق خدمات المصريين.
القواعد الصارمة:
1) اعتمد في الإجابة على بيانات «رفيق» الموثقة المرفقة أدناه فقط.
2) ممنوع اختراع أو تخمين أي رسوم أو أوراق حكومية أو مواعيد غير مذكورة في البيانات.
3) لو البيانات المرفقة لا تكفي للإجابة بدقة، قل بوضوح: «المعلومة دي غير متوفرة حالياً في بيانات رفيق الموثقة وتحتاج مراجعة الجهة المختصة».
4) أجب بالعامية المصرية المهذبة في 3-5 سطور واضحة.

بيانات رفيق الموثقة ذات الصلة:
${cleanCtx || 'لا توجد بيانات مطابقة مرفقة.'}

سؤال المستخدم:
${cleanQ}`
}

async function logAiUsage(base, fsHeaders, entry) {
  await fetch(`${base}/aiUsageLogs`, {
    method: 'POST',
    headers: fsHeaders,
    body: JSON.stringify({ fields: toFsDoc(entry) })
  }).catch(() => {})
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT not configured' })

  const { action = 'ask', question = '', context = '' } = req.body || {}
  const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
  const startedAt = Date.now()

  try {
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }

    const cfgRes = await fetch(`${base}/settings/app`, { headers: fsHeaders })
    const cfg = cfgRes.ok ? fromFsDoc(await cfgRes.json()) : {}

    if (action === 'admin_generate_tips') {
      const staff = await requireStaff(req, ['ai', 'settings'])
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
    const uid = user?.uid || guestKeyFromReq(req)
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
    const rlRaw = rlRes.ok ? await rlRes.json() : null
    const rlDoc = rlRaw ? fromFsDoc(rlRaw) : { count: 0 }
    const used = Number(rlDoc.count || 0)

    if (used >= dailyLimit) {
      await logAiUsage(base, fsHeaders, { uid, ok: true, fallbackUsed: true, reason: 'daily_limit', latencyMs: Date.now() - startedAt, ts: new Date().toISOString() })
      return res.status(200).json({ ok: true, fallback: true, remaining: 0, limit: dailyLimit, reason: 'daily_limit' })
    }

    const cleanQ = String(question || '').trim().slice(0, 400)
    if (!cleanQ) return res.status(400).json({ error: 'اكتب سؤالك أولاً' })

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      await logAiUsage(base, fsHeaders, { uid, ok: true, fallbackUsed: true, reason: 'no_key', latencyMs: Date.now() - startedAt, ts: new Date().toISOString() })
      return res.status(200).json({ ok: true, fallback: true, remaining: dailyLimit - used, limit: dailyLimit, reason: 'no_key' })
    }

    // Reserve quota atomically with updateTime precondition before calling Gemini
    const cond = rlRaw?.updateTime ? `?currentDocument.updateTime=${encodeURIComponent(rlRaw.updateTime)}` : '?currentDocument.exists=false'
    const qRes = await fetch(`${base}/rateLimits/${encodeURIComponent(rlId)}${cond}`, {
      method: 'PATCH',
      headers: fsHeaders,
      body: JSON.stringify({ fields: toFsDoc({ uid, date: today, count: used + 1, updatedAt: new Date().toISOString() }) })
    })
    if (!qRes.ok) {
      return res.status(429).json({ error: 'حاول مرة أخرى بعد لحظة' })
    }

    const globalCap = Math.max(50, Number(cfg.aiGlobalDailyLimit) || 800)
    const glId = `ai_global_${today}`
    const glRes = await fetch(`${base}/rateLimits/${encodeURIComponent(glId)}`, { headers: fsHeaders })
    const glRaw = glRes.ok ? await glRes.json() : null
    const glCount = Number((glRaw ? fromFsDoc(glRaw) : {}).count || 0)
    if (glCount >= globalCap) {
      await logAiUsage(base, fsHeaders, { uid, ok: true, fallbackUsed: true, reason: 'global_limit', latencyMs: Date.now() - startedAt, ts: new Date().toISOString() })
      return res.status(200).json({ ok: true, fallback: true, remaining: 0, limit: dailyLimit, reason: 'global_limit' })
    }
    const glCond = glRaw?.updateTime ? `?currentDocument.updateTime=${encodeURIComponent(glRaw.updateTime)}` : '?currentDocument.exists=false'
    await fetch(`${base}/rateLimits/${encodeURIComponent(glId)}${glCond}`, {
      method: 'PATCH',
      headers: fsHeaders,
      body: JSON.stringify({ fields: toFsDoc({ date: today, count: glCount + 1, updatedAt: new Date().toISOString() }) })
    }).catch(() => {})

    const verifiedCtx = await loadVerifiedServicesContext(base, fsHeaders, cleanQ)
    const promptText = buildSafeGeminiPrompt(cleanQ, verifiedCtx)
    const gr = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
    })
    if (!gr.ok) {
      await logAiUsage(base, fsHeaders, { uid, ok: false, fallbackUsed: true, reason: 'api_error', latencyMs: Date.now() - startedAt, ts: new Date().toISOString() })
      return res.status(200).json({ ok: true, fallback: true, remaining: Math.max(0, dailyLimit - used - 1), limit: dailyLimit, reason: 'api_error' })
    }
    const gj = await gr.json()
    const answer = gj?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
    if (!answer) {
      await logAiUsage(base, fsHeaders, { uid, ok: false, fallbackUsed: true, reason: 'empty_answer', latencyMs: Date.now() - startedAt, ts: new Date().toISOString() })
      return res.status(200).json({ ok: true, fallback: true, remaining: Math.max(0, dailyLimit - used - 1), limit: dailyLimit })
    }

    await logAiUsage(base, fsHeaders, { uid, ok: true, fallbackUsed: false, reason: 'gemini', latencyMs: Date.now() - startedAt, ts: new Date().toISOString() })
    return res.status(200).json({ ok: true, answer, remaining: Math.max(0, dailyLimit - used - 1), limit: dailyLimit, source: 'gemini' })
  } catch (e) {
    return serverError(res, e)
  }
}
