// What the server said, as opposed to what the HTTP status said.
//
// api/promo.js answers a redeemed code with {ok:true, packageName, expiresAt}. A 200 whose body says
// otherwise is not an activation: the code was not applied, and the screen that trusts the status
// tells him his plan is active with a date it never got. This is the one place that decides, so the
// play path, the code path and the tests read the same rule.
export function assertPromoActivation(data) {
  if (data?.ok !== true) throw new Error(data?.error || 'الكود ما اتفعّلش على السيرفر. جرّب تاني.')
  if (!Number.isFinite(Date.parse(String(data?.expiresAt || '')))) {
    throw new Error('الكود ما اتفعّلش على السيرفر (مفيش تاريخ صلاحية). جرّب تاني.')
  }
  return data
}
