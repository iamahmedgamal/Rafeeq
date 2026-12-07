import { isValidHttpsUrl } from './dataValidation.js'

export function catalogEvidence(record={}, now=Date.now(), maxAgeDays=180) {
  record ||= {}
  // The corpus names its review date checkedAt. verifiedAt and lastVerified stay because two call sites build a
  // record on the fly (a bus row's sourceDocumentDate, a train row's scheduleVerifiedAt) and hand it in under that
  // name. A row that carries neither has no review date: the fare and schedule stamps are gates, not dates.
  const date=record.checkedAt||record.verifiedAt||record.lastVerified||''
  const source=[record.sourceUrl,record.source,record.url,record.link].find(isValidHttpsUrl)
  const time=typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)?Date.parse(date):NaN
  if(!source||!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date||time>now)return {state:'unknown',date:'',source}
  return {state:now-time>maxAgeDays*86400_000?'stale':'recorded',date,source}
}
