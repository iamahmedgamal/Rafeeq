import { isValidHttpsUrl } from './dataValidation.js'

export function catalogEvidence(record={}, now=Date.now(), maxAgeDays=180) {
  record ||= {}
  // The corpus names its review date checkedAt. verifiedAt and lastVerified stay because two call sites build a
  // record on the fly (a bus row's sourceDocumentDate, a train row's scheduleVerifiedAt) and hand it in under that
  // name. A row that carries neither has no review date: the fare and schedule stamps are gates, not dates.
  const date=record.checkedAt||record.verifiedAt||record.lastVerified||''
  const source=[record.sourceUrl,record.source,record.url,record.link].find(isValidHttpsUrl)
  const time=typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)?Date.parse(date):NaN
  // The stamp is a calendar day, `now` is an instant. Comparing the day's midnight-UTC instant with `now` called a
  // review done today "future" for every hour the reader's zone runs ahead of UTC, so a fresh record read as
  // unconfirmed. Compare days, and allow one day of slack for the reader's zone; the guard is here to catch a
  // mistyped month or year, not to police a same-day stamp.
  const latestDay=new Date(now+86400_000).toISOString().slice(0,10)
  if(!source||!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date||date>latestDay)return {state:'unknown',date:'',source}
  return {state:now-time>maxAgeDays*86400_000?'stale':'recorded',date,source}
}
