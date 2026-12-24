import { createHash, randomUUID } from 'node:crypto'
import { fromFsDoc, isSafeId, partialUpdateWrite } from './_firebaseAdmin.js'
import { memberPointsLedgerId, memberPointsLedgerWrite } from './_pointsLedger.js'
import { profilePointsIncrementWrite } from './_communityProfile.js'
import { cairoPeriod } from './_rewards.js'
import { storedNotification } from './_notificationTemplatesStore.js'
import { reportName, validMissCode } from '../src/utils/barcodeMiss.js'
import { STATION_STATES, SUGGESTION_TYPES, reviewProblem, suggestionPoints, stationCoordinateProblem } from '../src/utils/suggestions.js'

// One commit per decision: the row that was reviewed, the audit line that says who decided, and — when the
// decision is an acceptance — the ledger row, the balance that moved, the inbox message and the month counter
// that make the award a fact rather than a number on a screen. A partial write would leave a balance with no
// reason behind it, which is the one thing a points ledger cannot survive.
const increment = (name, values) => ({
  update: { name, fields: {} },
  updateMask: { fieldPaths: [] },
  updateTransforms: Object.entries(values).map(([fieldPath, value]) => ({ fieldPath, increment: { integerValue: String(value) } }))
})

const precondition = raw => (raw ? { updateTime: raw.updateTime } : { exists: false })

async function readDoc(base, path, headers) {
  const response = await fetch(`${base}/${path}`, { headers })
  if (response.status === 404) return { missing: true, raw: null }
  if (!response.ok) return { failed: true, raw: null }
  const raw = await response.json()
  return raw?.updateTime ? { raw } : { failed: true, raw: null }
}

// The same id the app writes for a barcode it could not place: the SHA-256 of the code. Every device that reports
// the same code lands on one document, and the counter is how many reports that document has seen.
export const barcodeMissId = gtin => createHash('sha256').update(String(gtin)).digest('hex')

// One more report for a code. The first report may already be there (the app writes it directly), so this is an
// increment, not a create: a missing document starts at 1, an existing one moves by one. Nothing here links the
// code to the account that reported it; the uid is only used by the caller's rate limit.
export async function countBarcodeMiss({ base, path, headers, gtin, name, appVersion, now = new Date().toISOString() }) {
  const code = String(gtin || '')
  if (!validMissCode(code)) return { status: 400, error: 'الباركود غير صالح' }
  const id = barcodeMissId(code)
  const label = reportName(name)
  const version = String(appVersion || '').trim().slice(0, 24)
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const current = await readDoc(base, `barcodeMisses/${id}`, headers)
    if (current.failed) return { status: 503, error: 'تعذر قراءة سجل الباركود' }
    if (current.missing) {
      const write = partialUpdateWrite(`${path}/barcodeMisses/${id}`, {
        gtin: code,
        ...(label ? { name: label } : {}),
        ...(version ? { appVersion: version } : {}),
        count: 1
      }, { exists: false })
      write.updateTransforms = [
        { fieldPath: 'ts', setToServerValue: 'REQUEST_TIME' },
        { fieldPath: 'lastAt', setToServerValue: 'REQUEST_TIME' }
      ]
      const committed = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes: [write] }) })
      if (committed.ok) return { status: 200, count: 1, created: true }
      if (committed.status !== 409 && committed.status !== 412) return { status: 503, error: 'تعذر تسجيل البلاغ' }
      continue
    }
    const row = fromFsDoc(current.raw)
    const count = Math.min(9999, (Number(row.count) || 1) + 1)
    const patch = { count }
    // The first name a code was reported under is kept: a later report of the same code does not rename it, and an
    // empty one never overwrites a name that is already there.
    if (label && !String(row.name || '').trim()) patch.name = label
    if (version) patch.appVersion = version
    const write = partialUpdateWrite(`${path}/barcodeMisses/${id}`, patch, { updateTime: current.raw.updateTime })
    write.updateTransforms = [{ fieldPath: 'lastAt', setToServerValue: 'REQUEST_TIME' }]
    const committed = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes: [write] }) })
    if (committed.ok) return { status: 200, count, created: false }
    if (committed.status !== 409 && committed.status !== 412) return { status: 503, error: 'تعذر تسجيل البلاغ' }
  }
  return { status: 409, error: 'البلاغ بيتسجل من جهاز تاني في نفس اللحظة. جرّب تاني.' }
}

// Accepting or rejecting one suggestion. `expected` is the updateTime the dashboard last read, so two reviewers
// working on the same row cannot both win: the second is told the row changed instead of overwriting the first.
export async function reviewSuggestion({
  base, path, headers, suggestionId, decision, source = '', reasonCode = '', note = '', staff, expected, coords = null, now = new Date().toISOString()
}) {
  if (!isSafeId(suggestionId)) return { status: 400, error: 'معرّف الاقتراح غير صالح' }
  const problem = reviewProblem({ decision, source, reasonCode, note })
  if (problem) return { status: 400, error: problem }
  const loaded = await readDoc(base, `suggestions/${suggestionId}`, headers)
  if (loaded.failed) return { status: 503, error: 'تعذر تحميل الاقتراح' }
  if (loaded.missing) return { status: 404, error: 'الاقتراح مش موجود' }
  if (expected && String(expected) !== String(loaded.raw.updateTime)) {
    return { status: 409, error: 'الاقتراح اتغيّر من آخر عرض. حدّث القائمة وراجع النسخة الجديدة.' }
  }
  const row = fromFsDoc(loaded.raw)
  if ((row.status || 'pending') !== 'pending') return { status: 409, error: 'الاقتراح اتراجع قبل كده' }

  // The kind decides whether acceptance needs a point on the map, and the kind is only known once the row is read.
  const targetKind = String(row?.target?.kind || '')
  if (decision === 'accepted' && targetKind === 'station') {
    const problem = reviewProblem({ decision, source, reasonCode, note, targetKind, coords })
    if (problem) return { status: 400, error: problem }
  }
  const uid = String(row.uid || '')
  // Nobody decides on their own submission: the points, the store balance and the badge would be self-awarded. The
  // rewards engine has the same rule for the same reason (independent review, P1).
  if (isSafeId(uid) && staff?.uid && uid === String(staff.uid)) return { status: 403, error: 'مينفعش تراجع اقتراح كتبته بنفسك. حد تاني يراجعه.' }
  const accept = decision === 'accepted'
  // points.awarded is the count the accept branch below writes (`{ awarded: points, ... }`), so asking whether it
  // is literally true could never answer yes and the flag guarded nothing (review, 24 Dec 2026).
  const alreadyAwarded = Number(row?.points?.awarded) > 0
  const award = accept && !alreadyAwarded && isSafeId(uid)
  let points = 0
  if (award) {
    const settingsResponse = await fetch(`${base}/settings/app`, { headers })
    if (!settingsResponse.ok && settingsResponse.status !== 404) return { status: 503, error: 'تعذر تحميل إعدادات النقاط' }
    const settings = settingsResponse.ok ? fromFsDoc(await settingsResponse.json()) : {}
    const check = suggestionPoints(settings)
    if (!check.ok) return { status: 409, error: check.error }
    points = check.points
  }

  const review = {
    by: String(staff?.email || '').slice(0, 120),
    at: now,
    decision,
    source: accept ? String(source || '').trim() : '',
    reasonCode: accept ? '' : String(reasonCode || ''),
    note: String(note || '').trim().slice(0, 300)
  }
  const ledgerId = points > 0 ? memberPointsLedgerId({ uid, category: 'suggestion', refId: suggestionId }) : ''
  const patch = { status: decision, review, updatedAt: now }
  // Who put the station on the map, and when. The row keeps both so the point can be questioned later by the person
  // who is answerable for it, not by whoever reads it next.
  if (accept && targetKind === 'station') {
    patch.station = {
      state: STATION_STATES.established,
      lat: Number(coords.lat),
      lng: Number(coords.lng),
      enteredBy: review.by,
      enteredAt: now
    }
  }
  if (points > 0) patch.points = { awarded: points, ledgerId, at: now }
  const writes = [partialUpdateWrite(`${path}/suggestions/${suggestionId}`, patch, { updateTime: loaded.raw.updateTime })]

  writes.push(partialUpdateWrite(`${path}/auditLog/${randomUUID()}`, {
    action: 'suggestion_review',
    detail: `${suggestionId} → ${decision}${points > 0 ? ` (+${points})` : ''}`,
    by: review.by,
    ts: now
  }, { exists: false }))

  if (points > 0) {
    const ledger = memberPointsLedgerWrite({
      root: path, id: ledgerId, uid, delta: points, reason: `اقتراح مقبول: ${SUGGESTION_TYPES[row.type] || row.type || ''}`, actor: review.by, at: now
    })
    if (!ledger) return { status: 500, error: 'تعذر بناء قيد النقاط' }
    writes.push(ledger)
    // The profile carries the number the app shows; the balance is what the rewards store spends from; the month
    // row is what the leaderboard reads. One award moves all three, or none of them.
    writes.push(await profilePointsIncrementWrite({ base, headers, name: `${path}/communityProfiles/${uid}`, uid, points, now }))
    writes.push(increment(`${path}/pointsBalances/${uid}`, { balance: points, reputationXp: points }))
    writes.push(increment(`${path}/pointsMonths/${cairoPeriod(new Date(now)).slice(0, 7)}/members/${uid}`, { reputationXp: points }))
    const reward = await storedNotification('suggestion_reward', { points: String(points), type: SUGGESTION_TYPES[row.type] || 'اقتراح' })
    if (reward) {
      const message = partialUpdateWrite(`${path}/messages/${randomUUID()}`, {
        title: reward.title,
        body: reward.body,
        kind: 'inbox',
        to: 'group',
        toUids: [uid],
        targetTab: 'profile',
        from: 'suggestion_reward'
      }, { exists: false })
      message.updateTransforms = [{ fieldPath: 'ts', setToServerValue: 'REQUEST_TIME' }]
      writes.push(message)
    }
  }

  const committed = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  if (committed.ok) return { status: 200, points }
  const failure = await committed.json().catch(() => null)
  if (committed.status === 409 || failure?.error?.status === 'FAILED_PRECONDITION') {
    return { status: 409, error: 'الاقتراح اتغيّر أثناء المراجعة. حدّث القائمة وجرّب تاني.' }
  }
  return { status: 503, error: 'تعذر حفظ القرار. جرّب تاني بعد ما تتأكد من الاتصال.' }
}

// Discarding is not deleting. A row a reviewer removes keeps its text, its author and the reason it went: the queue
// can answer «who dropped this and why» a month later, which a deleted document cannot. Works for a suggestion and
// for a barcode report, which is why the collection is a parameter.
export async function discardRow({ base, path, headers, collection, id, reason = '', staff, now = new Date().toISOString() }) {
  const name = String(collection || '')
  if (!['suggestions', 'barcodeMisses'].includes(name)) return { status: 400, error: 'الصف المطلوب مش من الطابور' }
  if (!isSafeId(id)) return { status: 400, error: 'معرّف الصف غير صالح' }
  const loaded = await readDoc(base, `${name}/${id}`, headers)
  if (loaded.failed) return { status: 503, error: 'تعذر تحميل الصف' }
  if (loaded.missing) return { status: 404, error: 'الصف مش موجود' }
  const row = fromFsDoc(loaded.raw)
  if (row.status === 'discarded') return { status: 409, error: 'الصف مشطوب قبل كده' }
  if (name === 'suggestions' && (row.status || 'pending') !== 'pending') {
    return { status: 409, error: 'الاقتراح اتراجع قبل كده — المشطوب للصفوف المستنية بس' }
  }
  const at = now
  const by = String(staff?.email || '').slice(0, 120)
  const note = String(reason || '').trim().slice(0, 300)
  const writes = [
    partialUpdateWrite(`${path}/${name}/${id}`, { status: 'discarded', discardedBy: by, discardedAt: at, ...(note ? { discardReason: note } : {}) }, { updateTime: loaded.raw.updateTime }),
    partialUpdateWrite(`${path}/auditLog/${randomUUID()}`, {
      action: name === 'suggestions' ? 'suggestion_discard' : 'barcode_miss_discard',
      detail: `${id}${note ? ` — ${note}` : ''}`,
      by,
      ts: at
    }, { exists: false })
  ]
  const committed = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  if (committed.ok) return { status: 200 }
  const failure = await committed.json().catch(() => null)
  if (committed.status === 409 || failure?.error?.status === 'FAILED_PRECONDITION') {
    return { status: 409, error: 'الصف اتغيّر أثناء الشطب. حدّث القائمة وجرّب تاني.' }
  }
  return { status: 503, error: 'تعذر شطب الصف. جرّب تاني.' }
}
