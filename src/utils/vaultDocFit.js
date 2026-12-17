// A scan that will not fit in the cloud copy is re-encoded smaller until it does, and the person is told
// once that it was squeezed. A document that still will not fit stays on the phone and the screen says so
// in words, at the moment it is added: it is never quietly left out of the copy. Nothing here drops a
// page or a field to make the numbers work, and the raw size limit is not raised: 700 KB of ciphertext is
// already 933 KB in base64, and the document ceiling is 1 MiB.
import { MAX_CLOUD_DOC_BYTES, planCloudDoc } from './vaultCloud.js'
import { vt } from './vaultI18n.js'

// The first step is what the scanner already produced; the rest are the retries, biggest first. The last
// step is as small as a page can go and still be read as a lab report.
export const FIT_STEPS = Object.freeze([
  { scale: 1, quality: 0.82 },
  { scale: 0.86, quality: 0.7 },
  { scale: 0.72, quality: 0.6 },
  { scale: 0.6, quality: 0.5 },
])

// The three notices are Arabic source keys: Vault.jsx translates them at render with vt(),
// so a language switch is never frozen into an import-time constant.
export const FIT_NOTICE = 'اتضغطت شوية عشان تتحفظ على حسابك'
export const TOO_LARGE_NOTICE = 'المستند أكبر من النسخة السحابية — محفوظ على التليفون بس'
// The upload queue is retried on its own, so a queue that keeps failing looks exactly like a queue that
// is waiting for the network. A refusal by the server's rules is not that: it will never succeed with
// this account, so it is said out loud once instead of retried in silence.
export const FLUSH_DENIED_NOTICE = 'السيرفر رفض رفع المستندات المستنية على حسابك — محفوظة على التليفون، وسجّل دخول بالحساب صاحب الخزنة عشان تترفع'

// Every reason a document or the lock can be refused for, in words the person holding the phone can act
// on. An empty line means there is nothing to say: the copy is off because they turned it off.
export function cloudRefusalNotice(reason) {
  if (reason === 'too-large') return vt(TOO_LARGE_NOTICE)
  if (reason === 'conflict') return vt('فيه نسخة أحدث على حسابك — المستند ده محفوظ على التليفون')
  if (reason === 'unreachable') return vt('مش قادرين نوصل لحسابك دلوقتي — المستند محفوظ على التليفون وهيترفع لما النت يرجع')
  if (reason === 'queued') return vt('المستند محفوظ على التليفون وفي طابور الرفع، هيت رفع لما النت يرجع')
  if (reason === 'not-signed-in') return vt('المستند محفوظ على التليفون بس — سجّل دخول عشان يترفع على حسابك')
  if (reason === 'denied') return vt('السيرفر رفض النسخة السحابية للحساب ده — المستند محفوظ على التليفون')
  if (reason === 'off') return ''
  if (reason === 'bad-lock') return vt('قفل الخزنة على حسابك مش صالح — المستند محفوظ على التليفون بس')
  if (reason === 'no-created-at' || reason === 'not-sealed' || reason === 'no-id') return vt('المستند ده مش جاهز للرفع — محفوظ على التليفون بس')
  return vt('المستند اتحفظ على التليفون بس، ومش على حسابك')
}

// Seal the document, and if the sealed copy is over the limit, re-encode its pages smaller and seal again
// until it fits or the steps run out. `seal` is the vault's own sealer; `reencode(plainRow, step)` returns
// the same document with its pages re-encoded, or null when it cannot (a page that will not load).
// Returns the row that should be saved on the phone, the sealed row to upload, and whether it was squeezed.
export async function fitForCloud({ row, seal, reencode, limit = MAX_CLOUD_DOC_BYTES, steps = FIT_STEPS } = {}) {
  if (!row || typeof row !== 'object' || typeof row.id !== 'string' || !row.id) {
    return { ok: false, reason: 'no-id', row, sealed: null, shrunk: false, bytes: 0 }
  }
  if (typeof seal !== 'function') return { ok: false, reason: 'not-sealed', row, sealed: null, shrunk: false, bytes: 0 }
  let plain = row
  let sealed = await seal(plain)
  let plan = planCloudDoc(sealed)
  if (plan.ok && plan.bytes <= limit) return { ok: true, reason: '', row: plain, sealed, shrunk: false, bytes: plan.bytes }
  const retries = Array.isArray(steps) ? steps.slice(1) : []
  if (typeof reencode !== 'function' || retries.length === 0) {
    return { ok: false, reason: plan.ok ? 'too-large' : plan.reason, row: plain, sealed, shrunk: false, bytes: plan.bytes || 0 }
  }
  let shrunk = false
  for (const step of retries) {
    let smaller = null
    try { smaller = await reencode(plain, step) } catch { smaller = null }
    if (!smaller) continue
    plain = smaller
    sealed = await seal(plain)
    plan = planCloudDoc(sealed)
    shrunk = true
    if (plan.ok && plan.bytes <= limit) return { ok: true, reason: '', row: plain, sealed, shrunk: true, bytes: plan.bytes }
  }
  return { ok: false, reason: 'too-large', row: plain, sealed, shrunk, bytes: plan.bytes || 0 }
}
