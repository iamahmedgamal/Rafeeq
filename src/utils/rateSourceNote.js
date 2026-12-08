// The exchange-rate line under the prices has to describe the snapshot that is actually on screen. A fixed
// sentence claimed the central-bank rate even when the numbers came from a delayed provider, so the source
// decides the wording now, and a snapshot this app does not know gets no sentence at all instead of a claim.
export const RATE_NOTE_GENEH = 'سعر بيع البنك المركزي كما ينشره جنيه، متأخر لحد ساعة. للاستعلام، مش سعر تنفيذ في البنك.'
export const RATE_NOTE_DELAYED = 'سعر استرشادي من exchangerate.dev، متأخر {delay} دقيقة، ومش سعر البنك المركزي. وقت المصدر: {time}.'

export function rateSourceNote(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null
  if (snapshot.source === 'geneh.app' && snapshot.rateType === 'cbe-sell') {
    return { id: 'geneh', template: RATE_NOTE_GENEH, delayMinutes: 60 }
  }
  if (snapshot.source === 'exchangerate.dev') {
    const delay = Number(snapshot.providerDelayMs)
    if (!Number.isFinite(delay) || delay <= 0) return null
    return { id: 'delayed', template: RATE_NOTE_DELAYED, delayMinutes: Math.round(delay / 60000) }
  }
  return null
}
