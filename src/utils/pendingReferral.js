// A referral code is money for the person who invited you, and it used to be claimed with a
// fire-and-forget call after the username step: `.catch(() => {})` meant a dropped request lost the code
// and told nobody. The person who invited a friend never got their points, and the friend never knew.
//
// So the code goes to the device first, the claim is retried at the first chance (a signed-in account, a
// connection that came back), and the code is only forgotten once the server answered that it took it.
// While it is still waiting, «حسابي» carries one calm line and a retry button, next to the invite code.
const KEY = 'rfq_referral_pending'

const clean = code => String(code || '').trim().toUpperCase()

export function pendingReferral(storage) {
  try { return clean(storage?.getItem(KEY)) } catch { return '' }
}

export function rememberReferral(storage, code) {
  const value = clean(code)
  if (!value) return ''
  try { storage?.setItem(KEY, value) } catch {}
  return value
}

export function forgetReferral(storage) {
  try { storage?.removeItem(KEY) } catch {}
}

// claim is injected so the rule can be tested without a network: it resolves true only when the server
// said it took the code. Anything else, including a throw, leaves the code on the device to try again.
export async function claimPendingReferral({ storage, claim } = {}) {
  const code = pendingReferral(storage)
  if (!code) return { state: 'none', code: '' }
  let accepted = false
  try { accepted = (await claim(code)) === true } catch { accepted = false }
  if (!accepted) return { state: 'failed', code }
  forgetReferral(storage)
  return { state: 'claimed', code }
}
