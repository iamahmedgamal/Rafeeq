// The thank-you is a send, not a save: only the notification service knows whether it was accepted, so
// its own answers decide whether the screen may say «اتبعت». adminApi resolves on failure too, with
// {ok:false,error}, which is how a refused send used to read as a delivered thank-you.
export function thanksOutcome(responses = []) {
  const sent = responses.reduce((sum, response) => sum + (response?.ok ? Number(response.sent) || 0 : 0), 0)
  const refused = responses.find(response => !response?.ok)
  if (refused) return { ok: false, sent, error: refused.error || 'إرسال الشكر ما اتأكدش.' }
  if (!(sent > 0)) return { ok: false, sent, error: 'خدمة الإشعارات ما أكدتش أي إرسال.' }
  return { ok: true, sent, error: '' }
}
