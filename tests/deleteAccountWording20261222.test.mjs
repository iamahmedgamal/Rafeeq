// The deletion pages told the user the request "is carried out automatically after 7 days". The code does not do that:
// seven days is when the request becomes eligible (api/account.js, scheduledFor), the queue runs after that, a large
// account is drained over several passes, and the sign-in account is removed last, once the data is gone. A page that
// promises a finished deletion on day seven is wrong for every account, and wrong for a long time for a heavy one.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const pages = [
  'public/delete-account.html',
  'public/delete-account-play.html',
  'public/en/delete-account.html',
  'public/privacy.html',
  'public/privacy-play.html',
  'public/en/privacy.html',
  'public/privacy-play-en.html'
]
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')

// Wording that claims the deletion is finished on a schedule.
const promises = [
  /أوتوماتيك بعد 7/,
  /بيتنفّذ بعد 7/,
  /carried out automatically/,
  /carried out after 7 days/,
  /carried out 7 days later/,
  /runs automatically after 7 days/,
  /before the day it is carried out/
]

test('no page promises a deletion that finishes on a schedule', () => {
  for (const page of pages) {
    const html = read(page)
    for (const pattern of promises) assert.doesNotMatch(html, pattern, `${page} still promises ${pattern}`)
  }
})

test('every page says execution starts after seven days, and none promises a total duration', () => {
  for (const page of pages) {
    const html = read(page)
    assert.match(html, /بيبدأ|execution starts/, `${page} does not say when execution starts`)
    assert.doesNotMatch(html, /خلال 7 أيام|within 7 days|في 7 أيام/, `${page} promises a duration`)
  }
})

test('the deletion pages say a large account is handled in stages and the sign-in account goes last', () => {
  for (const page of ['public/delete-account.html', 'public/delete-account-play.html', 'public/en/delete-account.html']) {
    const html = read(page)
    assert.match(html, /على مراحل|in stages/, `${page} does not say a large account is drained in stages`)
    assert.match(html, /مفيش مدة مضمونة|No total duration is guaranteed/, `${page} does not say the duration is not guaranteed`)
  }
})
