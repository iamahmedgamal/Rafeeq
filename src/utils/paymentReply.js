// The reply to a payment review is a message the owner believes reached the team.
//
// api/promo.js answers {ok:true, duplicate} when it recorded the reply. A 200 whose body says
// anything else means it did not, and the screen must not say «تم إرسال الاستكمال» on the status
// alone. Kept out of the component so the rule is testable without a browser.
export async function submitPaymentReply({ url, token, requestId, round, text, attachment, fetchImpl = fetch } = {}) {
  if (!url) throw new Error('تعذر إرسال الاستكمال: العنوان ناقص.')
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ action: 'reply_payment_request', requestId, round, text, attachment }),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result?.error || 'تعذر إرسال الاستكمال.')
  if (result?.ok !== true) throw new Error(result?.error || 'الرد ما اتسجلش على السيرفر. جرّب تاني.')
  return result
}
